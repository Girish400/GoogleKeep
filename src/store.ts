import {
  collection,
  doc,
  onSnapshot,
  onSnapshotsInSync,
  runTransaction,
  type Firestore,
  type DocumentSnapshot,
  type SnapshotMetadata,
} from "firebase/firestore";
import { noteSchema, labelsSchema, type Data, type Note } from "./model";

import { choose, equal, index, checkLabels } from "./merge";
export { Conflict, merge } from "./merge";
function readNote(snap: DocumentSnapshot) {
  const note = noteSchema.parse(snap.data());
  if (note.id !== snap.id) throw new Error("Mismatched note ID");
  return note;
}
function readLabels(snap: DocumentSnapshot) {
  return labelsSchema.parse(snap.exists() ? snap.data()?.labels : []);
}
export function watch(
  db: Firestore,
  uid: string,
  receive: (data: Data) => void,
  fail: (e: unknown) => void,
) {
  let notes: Note[] | undefined, labels: string[] | undefined;
  let dirty = false;
  function confirmed<T>(metadata: SnapshotMetadata, read: () => T) {
    if (metadata.fromCache || metadata.hasPendingWrites) return;
    try {
      const value = read();
      dirty = true;
      return value;
    } catch (error) {
      fail(error);
    }
  }
  const options = { includeMetadataChanges: true };
  const stopNotes = onSnapshot(
    collection(db, "folioUsers", uid, "notes"),
    options,
    (s) => {
      notes = confirmed(s.metadata, () => s.docs.map(readNote));
    },
    fail,
  );
  const stopLabels = onSnapshot(
    doc(db, "folioUsers", uid, "settings", "labels"),
    options,
    (s) => {
      labels = confirmed(s.metadata, () => readLabels(s));
    },
    fail,
  );
  const stopSync = onSnapshotsInSync(db, () => {
    if (dirty && notes && labels) {
      dirty = false;
      // An assignment on a previously unrelated note may commit just before a label removal.
      // Keep that note accessible even when its label is absent from settings.
      const all = labelsSchema.safeParse([
        ...new Set([...labels, ...notes.flatMap((n) => n.labels)]),
      ]);
      if (all.success) receive({ notes, labels: all.data });
      else fail(all.error);
    }
  });
  return () => {
    stopSync();
    stopNotes();
    stopLabels();
  };
}

export async function save(
  db: Firestore,
  uid: string,
  base: Data,
  local: Data,
): Promise<Data> {
  const before = index(base.notes),
    after = index(local.notes);
  const ids = [...new Set([...before.keys(), ...after.keys()])].filter(
    (id) => !equal(before.get(id), after.get(id)),
  );
  const labelsChanged = !equal(base.labels, local.labels);
  if (!labelsChanged && !ids.length) return local;
  // Reject oversized changes before writing so a failed save cannot partially commit.
  const encoder = new TextEncoder();
  let bytes = 0;
  const refs = ids.map((id) => {
    const note = after.get(id);
    const old = before.get(id);
    const parsed = noteSchema.parse(note ?? old);
    bytes += encoder.encode(JSON.stringify(parsed)).length;
    return doc(db, "folioUsers", uid, "notes", id);
  });
  if (ids.length > 400 || bytes > 6_000_000)
    throw new Error("Save fewer changes at once.");
  const assigned = ids.flatMap((id) => after.get(id) ?? []);
  const settings =
    labelsChanged || assigned.some((n) => n.labels.length)
      ? doc(db, "folioUsers", uid, "settings", "labels")
      : undefined;
  if (settings) labelsSchema.parse(local.labels);
  await runTransaction(db, async (tx) => {
    const snapshots = await Promise.all(refs.map((ref) => tx.get(ref)));
    const labels = settings ? readLabels(await tx.get(settings)) : base.labels;
    const changes = snapshots.filter((s) => {
      const current = s.exists() ? readNote(s) : undefined;
      const desired = choose(before.get(s.id), after.get(s.id), current);
      return !equal(current, desired);
    });
    const desiredLabels = choose(base.labels, local.labels, labels);
    // Only repair a missing label already attached to a confirmed document.
    const retained = snapshots.flatMap((s) =>
      s.exists()
        ? readNote(s).labels.filter((l) => after.get(s.id)?.labels.includes(l))
        : [],
    );
    const nextLabels = labelsSchema.parse([
      ...new Set([...desiredLabels, ...retained]),
    ]);
    checkLabels(assigned, nextLabels);
    for (const snapshot of changes) {
      const next = after.get(snapshot.id);
      if (next) tx.set(snapshot.ref, next);
      else tx.delete(snapshot.ref);
    }
    if (settings && !equal(labels, nextLabels))
      tx.set(settings, { labels: nextLabels });
  });
  return local;
}
