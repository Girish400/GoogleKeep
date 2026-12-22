import { readFileSync } from "node:fs";
import { env } from "node:process";
import { test } from "node:test";
import {
  assertFails as deny,
  assertSucceeds as allow,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  where,
  setLogLevel,
} from "firebase/firestore";

test("private notes and shared board authorization", async (t) => {
  if (!/^(127\.0\.0\.1|localhost):\d+$/.test(env.FIRESTORE_EMULATOR_HOST ?? ""))
    throw Error("Local Firestore emulator required");
  const sandbox = await initializeTestEnvironment({
    projectId: "demo-folio",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
  t.after(() => sandbox.cleanup());
  await sandbox.clearFirestore();
  setLogLevel("silent");
  const email = (uid) => uid + "@example.org";
  const client = (uid, verified = true, provider = "google.com") =>
    sandbox
      .authenticatedContext(uid, {
        email: email(uid),
        email_verified: verified,
        firebase: { sign_in_provider: provider },
      })
      .firestore();
  const guest = sandbox.unauthenticatedContext().firestore(),
    owner = client("owner"),
    editor = client("editor"),
    viewer = client("viewer"),
    other = client("other");
  const board = "00000001-2222-4333-8444-555555555555",
    path = "folioBoards/" + board,
    taskPath = path + "/tasks/0",
    history = path + "/history/",
    seatPath = "folioSeats/" + board + "_";
  const at = new Date().toISOString();
  const seat = (uid, role) => ({
    board,
    uid,
    email: email(uid),
    name: uid,
    photo: "",
    role,
    invite: uid === "owner" ? "" : uid,
  });
  const invite = (uid, role) => ({
    board,
    email: email(uid),
    role,
    senderEmail: email("owner"),
  });
  const event = (actor) => ({ actor, name: actor, action: "Joined", at });
  const metadata = {
    title: "Board",
    content: "",
    owner: "owner",
    actor: "owner",
    at,
    deleted: false,
  };
  const task = {
    text: "Task",
    assignee: "",
    assignedBy: "",
    completedBy: "",
    due: "",
    done: false,
    actor: "owner",
    at,
  };
  const find = (db, path, key, value) =>
    getDocs(query(collection(db, path), where(key, "==", value)));
  const settings = "folioUsers/owner/settings/labels",
    note = "folioUsers/owner/notes/" + board;
  await allow(setDoc(doc(owner, settings), { labels: [] }));
  await allow(
    setDoc(doc(owner, note), {
      id: board,
      title: "",
      content: "",
      items: [],
      checklist: false,
      color: "paper",
      pinned: false,
      archived: false,
      trashed: false,
      created: at,
      updated: at,
      reminder: "",
      labels: [],
      version: 1,
    }),
  );
  await deny(getDoc(doc(other, settings)));
  await deny(getDoc(doc(editor, note)));
  await deny(deleteDoc(doc(guest, note)));
  await deny(setDoc(doc(owner, path), metadata));
  await deny(setDoc(doc(owner, seatPath + "owner"), seat("owner", "owner")));
  const batch = writeBatch(owner);
  batch.set(doc(owner, path), metadata);
  batch.set(doc(owner, seatPath + "owner"), seat("owner", "owner"));
  batch.set(doc(owner, history + "first"), event("owner"));
  for (let i = 0; i < 100; i++)
    batch.set(doc(owner, path + "/tasks/" + i), task);
  await allow(batch.commit());
  for (const db of [guest, other]) {
    await deny(getDoc(doc(db, path)));
    await deny(getDoc(doc(db, taskPath)));
    await deny(find(db, "folioSeats", "board", board));
  }
  await deny(getDocs(collection(owner, "folioBoards")));
  await deny(deleteDoc(doc(owner, seatPath + "owner")));
  await deny(updateDoc(doc(owner, path), { extra: true }));
  await deny(updateDoc(doc(owner, path), { owner: "other" }));
  const pending = doc(owner, "folioInvites/other");
  await deny(
    setDoc(pending, {
      ...invite("other", "viewer"),
      senderEmail: email("editor"),
    }),
  );
  await deny(setDoc(pending, invite("other", "owner")));
  await allow(setDoc(pending, invite("other", "viewer")));
  await allow(deleteDoc(pending));
  await allow(setDoc(pending, invite("other", "viewer")));
  await allow(deleteDoc(doc(other, "folioInvites/other")));
  function accept(db, uid, role) {
    const batch = writeBatch(db);
    batch.set(doc(db, seatPath + uid), seat(uid, role));
    batch.delete(doc(db, "folioInvites/" + uid));
    batch.set(doc(db, history + uid), event(uid));
    return batch.commit();
  }
  for (const [db, uid, role] of [
    [editor, "editor", "editor"],
    [viewer, "viewer", "viewer"],
  ]) {
    const id = "folioInvites/" + uid;
    await allow(setDoc(doc(owner, id), invite(uid, role)));
    await deny(updateDoc(doc(owner, id), { role: "owner" }));
    await deny(getDoc(doc(other, id)));
    const stolen = writeBatch(other);
    stolen.set(doc(other, seatPath + "other"), {
      ...seat("other", role),
      invite: uid,
    });
    stolen.delete(doc(other, id));
    await deny(stolen.commit());
    await deny(accept(client(uid, false), uid, role));
    await allow(find(owner, "folioInvites", "board", board));
    await allow(find(db, "folioInvites", "email", email(uid)));
    await deny(find(client(uid, false), "folioInvites", "email", email(uid)));
    await deny(accept(client(uid, true, "password"), uid, role));
    await deny(setDoc(doc(db, seatPath + uid), seat(uid, role)));
    await deny(accept(db, uid, role === "viewer" ? "editor" : "owner"));
    await allow(accept(db, uid, role));
    await allow(find(db, "folioSeats", "uid", uid));
    await allow(find(db, "folioSeats", "board", board));
    await deny(find(db, "folioInvites", "board", board));
    await allow(getDoc(doc(db, path)));
    await allow(getDocs(collection(db, path + "/tasks")));
    await allow(getDocs(collection(db, path + "/history")));
    await deny(updateDoc(doc(db, seatPath + uid), { role: "owner" }));
    await deny(
      setDoc(doc(db, "folioInvites/other"), invite("other", "editor")),
    );
  }
  await deny(updateDoc(doc(viewer, path), { title: "No", actor: "viewer" }));
  await deny(updateDoc(doc(viewer, taskPath), { text: "No", actor: "viewer" }));
  await deny(deleteDoc(doc(viewer, taskPath)));
  await deny(setDoc(doc(viewer, history + "fake"), event("owner")));
  await deny(setDoc(doc(viewer, history + "arbitrary"), event("viewer")));
  await deny(deleteDoc(doc(owner, history + "first")));
  await deny(updateDoc(doc(editor, path), { deleted: true, actor: "editor" }));
  await allow(
    updateDoc(doc(editor, path), { title: "Updated", actor: "editor" }),
  );
  const trip = {
    date: "2028-02-29",
    origin: "Park",
    budget: "50.00",
    currency: "USD",
    meals: [],
    stops: [
      { id: board, time: "10:00", place: "Trail", details: "", cost: "" },
    ],
  };
  const outing = doc(owner, "folioBoards/00000002-2222-4333-8444-555555555555");
  const tripBatch = writeBatch(owner);
  tripBatch.set(outing, { ...metadata, trip });
  tripBatch.set(doc(owner, "folioSeats/" + outing.id + "_owner"), {
    ...seat("owner", "owner"),
    board: outing.id,
  });
  await allow(tripBatch.commit());
  await deny(getDoc(doc(other, outing.path)));
  await deny(updateDoc(doc(viewer, path), { actor: "viewer", trip }));
  for (const bad of [
    { date: "2027-02-29" },
    { stops: [] },
    { currency: "ZZZ" },
    { budget: "-1" },
    { meals: Array(16).fill({}) },
    { unexpected: true },
  ]) {
    await deny(updateDoc(outing, { trip: { ...trip, ...bad } }));
  }
  const item = doc(editor, taskPath);
  await deny(updateDoc(item, { text: "spoof" }));
  await deny(updateDoc(item, { actor: "editor", due: "2026-13-31" }));
  await deny(updateDoc(item, { actor: "editor", text: "a".repeat(2001) }));
  await deny(updateDoc(item, { actor: "editor", secret: true }));
  await deny(
    updateDoc(item, {
      actor: "editor",
      assignee: "other",
      assignedBy: "editor",
    }),
  );
  await deny(
    updateDoc(item, {
      actor: "editor",
      assignee: "viewer",
      assignedBy: "owner",
    }),
  );
  await allow(
    updateDoc(item, {
      actor: "editor",
      assignee: "viewer",
      assignedBy: "editor",
      due: "2026-12-24",
    }),
  );
  await deny(updateDoc(item, { done: true, completedBy: "viewer" }));
  await allow(updateDoc(item, { done: true, completedBy: "editor" }));
  await deny(
    updateDoc(doc(owner, taskPath), { actor: "owner", completedBy: "owner" }),
  );
  await allow(
    updateDoc(doc(owner, taskPath), { actor: "owner", text: "Updated" }),
  );
  await deny(deleteDoc(doc(editor, seatPath + "viewer")));
  await allow(deleteDoc(doc(owner, seatPath + "viewer")));
  await deny(getDoc(doc(viewer, path)));
  await deny(accept(viewer, "viewer", "viewer"));
  await deny(updateDoc(item, { actor: "editor", text: "stale" }));
  await allow(
    updateDoc(item, {
      actor: "editor",
      assignee: "",
      assignedBy: "",
      done: false,
      completedBy: "",
    }),
  );
  await allow(deleteDoc(item));
  await deny(deleteDoc(doc(owner, path)));
  await allow(setDoc(pending, invite("other", "editor")));
  const tombstone = writeBatch(owner);
  tombstone.update(doc(owner, path), { deleted: true, actor: "owner" });
  tombstone.set(doc(owner, history + "deleted"), {
    ...event("owner"),
    action: "deleted",
  });
  await allow(tombstone.commit());
  await deny(accept(other, "other", "editor"));
  await deny(setDoc(doc(owner, history + "late"), event("owner")));
  await allow(getDoc(doc(editor, path)));
  await deny(setDoc(doc(owner, path), metadata));
  await deny(setDoc(doc(owner, taskPath), task));
  await deny(getDocs(collection(editor, path + "/history")));
});
