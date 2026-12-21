import { dataSchema, stamp, type Data } from "./model";
import { merge, Conflict } from "./merge";
import { z } from "zod";
export const empty: Data = { notes: [], labels: [] };
const normalize = (d: Data) => [
  d.labels,
  [...d.notes].sort((a, b) => a.id.localeCompare(b.id)),
];
const same = (a: Data, b: Data) =>
  a === b || JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));
export class Session {
  base = empty;
  data = empty;
  conflict?: Data;
  status = "Sign in to sync";
  key = "folio:guest";
  persistent = false;
  busy = false;
  ready = false;
  write?: (base: Data, data: Data) => Promise<unknown>;
  refresh?: () => void;
  unsubscribe?: () => void;
  private timer?: ReturnType<typeof setTimeout>;
  private attempt = 0;
  private dead = false;
  private stored: string | null = null;
  private pending?: Data;
  notify: () => void;
  constructor(notify: () => void) {
    this.notify = notify;
  }
  get dirty() {
    return !same(this.base, this.data);
  }
  load(key: string) {
    this.key = key;
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const d = z
          .object({ base: dataSchema, data: dataSchema })
          .parse(JSON.parse(raw));
        this.stored = raw;
        this.base = d.base;
        this.data = d.data;
        this.persistent = true;
        this.status = "Draft on device";
      }
    } catch {
      this.status = "Cannot read draft";
    }
  }
  update(status: string) {
    if (this.dead) return;
    this.status = status;
    if (this.persistent)
      try {
        if (localStorage.getItem(this.key) !== this.stored) {
          this.persistent = false;
          this.status = "Draft changed in another tab · export";
        } else {
          const raw = JSON.stringify({ base: this.base, data: this.data });
          localStorage.setItem(this.key, raw);
          this.stored = raw;
        }
      } catch {
        this.persistent = false;
        this.status = "Storage full · export now";
        try {
          localStorage.removeItem(this.key);
          this.stored = null;
        } catch {
          this.status = "Clear browser data manually";
        }
      }
    this.notify();
  }
  toggle() {
    try {
      if (this.persistent) {
        localStorage.removeItem(this.key);
        this.stored = null;
      } else if (
        !confirm(
          "Store unencrypted drafts in this browser? Anyone using this profile or another app on this origin could read them. Turn off to clear.",
        )
      )
        return;
      this.persistent = !this.persistent;
      this.update(
        this.write
          ? this.status
          : this.persistent
            ? "Draft on device"
            : "Sign in to sync",
      );
    } catch {
      this.update("Storage unavailable");
    }
  }
  change(next: Data) {
    try {
      const proposed = stamp(this.data, next);
      const previous = new Map(this.base.notes.map((n) => [n.id, n]));
      const changes = proposed.notes.filter((n) => {
        const old = previous.get(n.id);
        previous.delete(n.id);
        return JSON.stringify(old) !== JSON.stringify(n);
      });
      if (
        changes.length + previous.size > 400 ||
        new TextEncoder().encode(
          JSON.stringify([...changes, ...previous.values()]),
        ).length > 6000000
      ) {
        this.update("Invalid batch · max 400 changes or 6 MB");
        return;
      }
      this.data = proposed;
    } catch {
      this.update("Invalid edit · check length or labels");
      return;
    }
    this.attempt = 0;
    this.schedule();
  }
  schedule(delay = 850) {
    clearTimeout(this.timer);
    if (this.conflict) return;
    if (!this.write)
      return this.update(
        this.persistent ? "Draft on device" : "Unsaved · sign in",
      );
    if (!navigator.onLine) return this.update("Offline");
    if (!this.ready) return this.update("Synchronizing");
    if (!this.dirty) return this.update("Saved");
    this.update("Unsaved changes");
    this.timer = setTimeout(() => void this.flush(), delay);
  }
  receive(remote: Data, prefer?: boolean) {
    if (this.dead) return;
    if (this.busy) {
      this.pending = remote;
      return;
    }
    this.ready = true;
    try {
      const result = merge(this.base, this.data, remote, prefer);
      if (result.labels.length > 100 && prefer !== undefined) {
        if (
          !confirm(
            "More than 100 merged labels. Keep only the selected version of the entire notebook?",
          )
        )
          return;
        this.data = prefer ? this.data : remote;
      } else this.data = dataSchema.parse(result);
      this.conflict = undefined;
      this.base = remote;
      this.schedule();
    } catch {
      this.conflict = remote;
      this.update("Conflict detected");
    }
  }
  resolve(local: boolean) {
    if (this.conflict) this.receive(this.conflict, local);
  }
  async flush() {
    clearTimeout(this.timer);
    if (this.dead || this.busy || this.conflict) return;
    if (!this.write || !this.ready || !navigator.onLine || !this.dirty)
      return this.schedule();
    const sent = this.data;
    this.busy = true;
    this.update("Saving");
    try {
      await this.write(this.base, sent);
      if (this.dead) return;
      this.base = sent;
      this.attempt = 0;
      this.busy = false;
      // Re-read if a listener fired mid-commit: it may describe the pre-commit state.
      if (this.pending && this.refresh) {
        this.pending = undefined;
        this.refresh();
      } else this.schedule();
    } catch (e) {
      this.busy = false;
      if (this.dead) return;
      if (this.pending) {
        const pending = this.pending;
        this.pending = undefined;
        this.receive(pending);
        if (this.conflict) return;
      }
      if (e instanceof Conflict && this.attempt++ < 2) {
        this.refresh?.();
        return;
      }
      this.update(navigator.onLine ? "Sync failed · retry" : "Offline");
      if (this.attempt++ < 3 && navigator.onLine)
        this.timer = setTimeout(
          () => void this.flush(),
          1000 * 2 ** this.attempt + Math.random() * 500,
        );
    }
  }
  stop() {
    this.dead = true;
    clearTimeout(this.timer);
    this.unsubscribe?.();
  }
}
