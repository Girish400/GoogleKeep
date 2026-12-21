import { beforeEach, expect, test, vi } from "vitest";
import { Conflict, merge, save, watch } from "../src/store";
import { newNote, type Data } from "../src/model";
import type { Firestore } from "firebase/firestore";

const docs = new Map<string, unknown>();
beforeEach(() => {
  docs.clear();
  listeners.clear();
});
const listeners = new Map<string, (value: unknown) => void>();
function snapshot(path: string) {
  return {
    ref: path,
    id: path.split("/").pop(),
    exists: () => docs.has(path),
    data: () => docs.get(path),
    metadata: { fromCache: false, hasPendingWrites: false },
  };
}
vi.mock("firebase/firestore", () => {
  const path = (_: unknown, ...parts: string[]) => parts.join("/");
  return {
    doc: path,
    collection: path,
    runTransaction: (
      _: unknown,
      run: (transaction: unknown) => Promise<unknown>,
    ) =>
      run({
        get: async (key: string) => snapshot(key),
        set: (key: string, value: unknown) => docs.set(key, value),
        delete: (key: string) => docs.delete(key),
      }),
    onSnapshot: (
      key: string,
      _: unknown,
      callback: (value: unknown) => void,
    ) => {
      listeners.set(key, callback);
      return () => listeners.delete(key);
    },
    onSnapshotsInSync: (_: unknown, callback: () => void) => {
      listeners.set("sync", callback);
      return () => listeners.delete("sync");
    },
  };
});
const empty: Data = { notes: [], labels: [] };
const a = { ...newNote(), title: "first" };
const b = { ...newNote(), title: "second" };
const base = { ...empty, notes: [a, b] };
const changed = { ...a, title: "changed" };
test("preserves unrelated remote edits and local deletions", () => {
  expect(
    merge(
      base,
      { ...empty, notes: [a] },
      { notes: [changed, b], labels: ["work"] },
    ),
  ).toEqual({ notes: [changed], labels: ["work"] });
});
test("conflicts on competing edits, edit against delete and divergent labels", () => {
  for (const notes of [[{ ...a, title: "other" }, b], [b]]) {
    expect(() =>
      merge(base, { ...empty, notes: [changed, b] }, { ...empty, notes }),
    ).toThrow(Conflict);
  }
  expect(() =>
    merge(empty, { ...empty, labels: ["a"] }, { ...empty, labels: ["b"] }),
  ).toThrow(Conflict);
});
test("already applied changes are idempotent", () => {
  expect(merge(base, empty, empty)).toEqual(empty);
  expect(merge(empty, base, base)).toEqual(base);
});
const db = {} as Firestore;
const labels = "folioUsers/user/settings/labels";
test("saves labels once and protects an intervening edit", async () => {
  const local = { ...empty, labels: ["one"] };
  await save(db, "user", empty, local);
  expect(docs.get(labels)).toEqual({ labels: ["one"] });
  await expect(save(db, "user", empty, local)).resolves.toEqual(local);
  await expect(
    save(db, "user", empty, { ...empty, labels: ["two"] }),
  ).rejects.toThrow(Conflict);
  expect(docs.get(labels)).toEqual({ labels: ["one"] });
});
test("waits for both server snapshots, rejects malformed data and unsubscribes", () => {
  const receive = vi.fn(),
    fail = vi.fn();
  const stop = watch(db, "user", receive, fail);
  docs.set(labels, { labels: ["work"] });
  listeners.get(labels)!(snapshot(labels));
  const sync = () => listeners.get("sync")!(undefined);
  sync();
  expect(receive).not.toHaveBeenCalled();
  const notes = listeners.get("folioUsers/user/notes")!;
  notes({ docs: [], metadata: { fromCache: true, hasPendingWrites: false } });
  sync();
  expect(receive).not.toHaveBeenCalled();
  notes({ docs: [], metadata: { fromCache: false, hasPendingWrites: false } });
  sync();
  expect(receive).toHaveBeenCalledWith({ notes: [], labels: ["work"] });
  docs.set(labels, { labels: [1] });
  listeners.get(labels)!(snapshot(labels));
  sync();
  expect(fail).toHaveBeenCalled();
  expect(receive).toHaveBeenCalledTimes(1);
  stop();
  expect(listeners.size).toBe(0);
});
test("creates edits and removes notes without replacing independent remote edits", async () => {
  const first = newNote(),
    second = newNote();
  const key = "folioUsers/user/notes/" + first.id,
    other = "folioUsers/user/notes/" + second.id;
  const initial = { ...empty, notes: [first, second] };
  await save(db, "user", empty, initial);
  expect(docs.get(key)).toEqual(first);
  const remote = { ...second, title: "remote" };
  docs.set(other, remote);
  const mine = { ...first, title: "local" };
  const next = { ...empty, notes: [mine, second] };
  await save(db, "user", initial, next);
  expect(docs.get(key)).toEqual(mine);
  expect(docs.get(other)).toEqual(remote);
  await expect(save(db, "user", initial, empty)).rejects.toThrow(Conflict);
  expect(docs.get(key)).toEqual(mine);
  await save(db, "user", next, { ...empty, notes: [second] });
  expect(docs.has(key)).toBe(false);
  expect(docs.get(other)).toEqual(remote);
});
test("fails before any writes on invalid or oversized changes", async () => {
  const note = newNote();
  const key = "folioUsers/user/notes/" + note.id;
  await expect(
    save(db, "user", empty, {
      ...empty,
      notes: [note, newNote(), { ...newNote(), title: "x".repeat(501) }],
    }),
  ).rejects.toThrow();
  await expect(
    save(db, "user", empty, {
      ...empty,
      notes: [note, ...Array.from({ length: 400 }, () => newNote())],
    }),
  ).rejects.toThrow();
  expect(docs.has(key)).toBe(false);
});
test("prevents an assignment from silently restoring a concurrently removed label", async () => {
  const original = { notes: [], labels: ["work"] };
  const local = {
    notes: [{ ...newNote(), labels: ["work"] }],
    labels: ["work"],
  };
  expect(() => merge(original, local, empty)).toThrow(Conflict);
  docs.set(labels, { labels: [] });
  await expect(save(db, "user", original, local)).rejects.toThrow(Conflict);
});

test("repairs a retained orphan label while editing its existing note", async () => {
  const n = { ...newNote(), labels: ["work"] };
  docs.set("folioUsers/user/notes/" + n.id, n);
  docs.set(labels, { labels: [] });
  await save(
    db,
    "user",
    { notes: [n], labels: ["work"] },
    { notes: [{ ...n, title: "edit" }], labels: ["work"] },
  );
  expect(docs.get(labels)).toEqual({ labels: ["work"] });
});
