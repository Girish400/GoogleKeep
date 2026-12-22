import {
  collection,
  deleteField,
  doc,
  query,
  where,
  onSnapshot,
  orderBy,
  limit,
  writeBatch,
  runTransaction,
  type Firestore,
  type Transaction,
  type WriteBatch,
  type DocumentReference,
} from "firebase/firestore";
import { tripFields } from "./tripModel";
import type { User } from "firebase/auth";
import { z } from "zod";
import {
  avatar,
  boardSchema,
  invitation,
  seat,
  eventSchema,
  taskSchema,
  type TeamState,
  type Board,
  type Person,
  type Task,
  type Changes,
} from "./teamModel";
export function profile(
  user: Pick<User, "uid" | "email" | "displayName" | "photoURL">,
): Person {
  const email = user.email?.toLowerCase() || "";
  return {
    uid: user.uid,
    email,
    name: (user.displayName?.trim() || email.split("@")[0] || "Member").slice(
      0,
      500,
    ),
    photo: avatar(user.photoURL || ""),
    role: "owner",
  };
}
type Writer = { set: (ref: DocumentReference, data: object) => unknown };
const now = () => new Date().toISOString();
export function transition(actor: string, old: Task | null, input: Changes) {
  return {
    text: input.text,
    due: input.due,
    assignee: input.assignee,
    done: input.done,
    assignedBy: !input.assignee
      ? ""
      : input.assignee === old?.assignee
        ? old.assignedBy
        : actor,
    completedBy: !input.done ? "" : old?.done ? old.completedBy : actor,
    actor,
    at: now(),
  };
}
const stale =
  "This changed on another device. Review the latest version and retry.";
export function connectTeam(
  db: Firestore,
  me: Person,
  emit: (state: TeamState) => void,
  alert: (message: string) => void,
) {
  const actor = me.uid,
    boards = collection(db, "folioBoards"),
    seats = collection(db, "folioSeats"),
    invites = collection(db, "folioInvites");
  const member = (id: string, uid = actor) => doc(seats, id + "_" + uid);
  const board = (id: string) => doc(boards, id);
  const log = (batch: Writer, id: string, action: string) =>
    batch.set(doc(collection(board(id), "history")), {
      actor,
      name: me.name,
      action: action.slice(0, 500),
      at: now(),
    });
  const stamp = () => ({ actor, at: now() });
  function online() {
    if (navigator.onLine === false)
      throw Error("Reconnect to change shared notes.");
  }
  async function commit(fn: (batch: WriteBatch) => void) {
    online();
    const batch = writeBatch(db);
    fn(batch);
    try {
      await batch.commit();
    } catch {
      throw Error("Could not save. Check your connection and access.");
    }
  }
  async function update(
    ref: DocumentReference,
    at: string,
    fn: (tx: Transaction) => void,
  ) {
    online();
    try {
      await runTransaction(db, async (tx) => {
        const current = await tx.get(ref);
        if (!current.exists() || current.data().at !== at) throw Error(stale);
        fn(tx);
      });
    } catch (e) {
      throw Error(
        e instanceof Error && e.message === stale
          ? stale
          : "Could not save. Check membership and retry.",
        { cause: e },
      );
    }
  }
  const state: TeamState = {
    me,
    boards: [],
    invites: [],
    selected: "",
    error: "",
    async create(note, trip) {
      const fields = trip ? tripFields(trip) : {};
      const id = crypto.randomUUID();
      await commit((batch) => {
        batch.set(board(id), {
          owner: actor,
          title: note?.title || "",
          content: note?.content || "",
          ...fields,
          deleted: false,
          ...stamp(),
        });
        batch.set(member(id), { ...me, board: id, role: "owner", invite: "" });
        for (const item of note?.items || []) {
          batch.set(doc(collection(board(id), "tasks")), {
            ...transition(actor, null, {
              text: item.content,
              assignee: "",
              done: item.completed,
              due: "",
            }),
            at: now(),
          });
        }
        log(
          batch,
          id,
          trip
            ? "Planned a day trip"
            : note
              ? "Created a shared copy"
              : "Created the note",
        );
      });
      return id;
    },
    edit(b, { title, content, trip }) {
      return update(board(b.id), b.at, (tx) => {
        tx.update(board(b.id), {
          ...(trip ? tripFields(trip) : { title, content }),
          ...stamp(),
        });
        log(tx, b.id, trip ? "Updated the day trip" : "Edited the note");
      });
    },
    task(b, old, input) {
      const ref = old
        ? doc(board(b.id), "tasks", old.id)
        : doc(collection(board(b.id), "tasks"));
      const data = transition(actor, old, input);
      const changes = [
        !old ? "Added" : old.text !== input.text ? "Edited" : "",
        old?.done !== input.done && input.done
          ? "Completed"
          : old?.done && !input.done
            ? "Reopened"
            : "",
        old?.due !== input.due && input.due ? "Due " + input.due : "",
        old?.assignee !== input.assignee
          ? input.assignee
            ? "Assigned to " +
              b.people.find((p) => p.uid === input.assignee)?.name
            : old
              ? "Unassigned"
              : ""
          : "",
      ].filter(Boolean);
      const write = (tx: Writer) => {
        tx.set(ref, data);
        log(tx, b.id, (changes.join(" · ") || "Updated") + " — " + data.text);
      };
      return old ? update(ref, old.at, write) : commit(write);
    },
    removeTask(b, t) {
      const ref = doc(board(b.id), "tasks", t.id);
      return update(ref, t.at, (tx) => {
        tx.delete(ref);
        log(tx, b.id, "Removed task — " + t.text);
      });
    },
    async invite(b, raw, role) {
      const email = raw.trim().toLowerCase();
      if (!z.email().safeParse(email).success)
        throw Error("Enter a valid Google account email.");
      if (
        b.people.some((p) => p.email === email) ||
        b.invites.some((i) => i.email === email)
      )
        throw Error("Already invited or a member.");
      await commit((batch) => {
        batch.set(doc(invites), {
          board: b.id,
          email,
          role,
          senderEmail: me.email,
        });
        log(batch, b.id, "Invited a " + role);
      });
    },
    respond(i, accept) {
      return commit((batch) => {
        if (accept) {
          batch.set(member(i.board), {
            ...me,
            role: i.role,
            board: i.board,
            invite: i.id,
          });
          log(batch, i.board, "Joined");
        }
        batch.delete(doc(invites, i.id));
      });
    },
    cancel(i) {
      return commit((batch) => {
        batch.delete(doc(invites, i.id));
        log(batch, i.board, "Cancelled an invitation");
      });
    },
    remove(b, p) {
      return commit((batch) => {
        batch.delete(member(b.id, p.uid));
        for (const i of b.invites.filter((i) => i.email === p.email))
          batch.delete(doc(invites, i.id));
        log(batch, b.id, "Removed " + p.name);
      });
    },
    destroy(b) {
      return update(board(b.id), b.at, (tx) => {
        for (const i of b.invites) tx.delete(doc(invites, i.id));
        tx.update(board(b.id), {
          title: "",
          content: "",
          deleted: true,
          ...(b.trip ? { trip: deleteField() } : {}),
          ...stamp(),
        });
        log(tx, b.id, "Deleted the shared note");
      });
    },
  };
  const live = new Map<string, Board>();
  const stops = new Map<string, () => void>();
  let closed = false;
  function publish() {
    if (!closed)
      emit({
        ...state,
        boards: [...live.values()].sort((a, b) => b.at.localeCompare(a.at)),
      });
  }
  function failed() {
    state.error = "Some shared data could not load. Check access or reconnect.";
    publish();
  }
  function guarded(fn: () => void) {
    try {
      fn();
    } catch {
      failed();
    }
  }
  function listen(id: string) {
    const ref = board(id);
    let details: (() => void)[] = [];
    const clear = () => {
      details.forEach((stop) => stop());
      details = [];
      live.delete(id);
      publish();
    };
    function denied() {
      clear();
      state.error = "Access changed. Reconnect to refresh shared notes.";
      publish();
    }
    const stop = onSnapshot(
      ref,
      (s) =>
        guarded(() => {
          if (!s.exists() || s.data().deleted) {
            clear();
            return;
          }
          const data = boardSchema.parse({ ...s.data(), id });
          const existing = live.get(id);
          if (existing) {
            live.set(id, { ...existing, ...data });
            publish();
            return;
          }
          live.set(id, {
            ...data,
            people: [],
            tasks: [],
            history: [],
            invites: [],
          });
          function patch(fields: Partial<Board>) {
            const b = live.get(id);
            if (b) {
              live.set(id, { ...b, ...fields });
              publish();
            }
          }
          let prior: Task[] | undefined;
          details.push(
            onSnapshot(
              query(seats, where("board", "==", id)),
              (s) =>
                guarded(() =>
                  patch({
                    people: s.docs.map((d) => {
                      const p = seat.parse(d.data());
                      return { ...p, photo: avatar(p.photo) };
                    }),
                  }),
                ),
              denied,
            ),
            onSnapshot(
              collection(ref, "tasks"),
              { includeMetadataChanges: true },
              (s) =>
                guarded(() => {
                  const tasks = s.docs
                    .map((d) => taskSchema.parse({ ...d.data(), id: d.id }))
                    .sort((a, b) => a.at.localeCompare(b.at));
                  if (prior && !s.metadata.fromCache)
                    for (const t of tasks)
                      if (
                        t.assignee === actor &&
                        t.assignedBy !== actor &&
                        !t.done &&
                        prior.find((a) => a.id === t.id)?.assignee !== actor
                      )
                        alert("A task was assigned to you");
                  if (!s.metadata.fromCache) prior = tasks;
                  patch({ tasks });
                }),
              denied,
            ),
            onSnapshot(
              query(
                collection(ref, "history"),
                orderBy("at", "desc"),
                limit(100),
              ),
              (s) =>
                guarded(() =>
                  patch({
                    history: s.docs.map((d) =>
                      eventSchema.parse({ ...d.data(), id: d.id }),
                    ),
                  }),
                ),
              denied,
            ),
          );
          if (data.owner === actor)
            details.push(
              onSnapshot(
                query(invites, where("board", "==", id)),
                (s) =>
                  guarded(() =>
                    patch({
                      invites: s.docs.map((d) =>
                        invitation.parse({ ...d.data(), id: d.id }),
                      ),
                    }),
                  ),
                denied,
              ),
            );
          publish();
        }),
      () => {
        clear();
        failed();
      },
    );
    stops.set(id, () => {
      stop();
      clear();
    });
  }
  const mine = onSnapshot(
    query(seats, where("uid", "==", actor)),
    { includeMetadataChanges: true },
    (s) =>
      guarded(() => {
        // An optimistic seat is not yet authorized for board reads.
        if (s.metadata.hasPendingWrites || s.metadata.fromCache) return;
        const ids = new Set(s.docs.map((d) => seat.parse(d.data()).board));
        for (const [id, stop] of stops)
          if (!ids.has(id)) {
            stop();
            stops.delete(id);
          }
        for (const id of ids) if (!stops.has(id)) listen(id);
        publish();
      }),
    () => {
      for (const stop of stops.values()) stop();
      stops.clear();
      failed();
    },
  );
  const inbox = onSnapshot(
    query(invites, where("email", "==", me.email)),
    (s) =>
      guarded(() => {
        state.invites = s.docs.map((d) =>
          invitation.parse({ ...d.data(), id: d.id }),
        );
        publish();
      }),
    failed,
  );
  publish();
  return () => {
    closed = true;
    mine();
    inbox();
    stops.forEach((stop) => stop());
  };
}
