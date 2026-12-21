import type { Data, Note } from "./model";
export class Conflict extends Error {
  constructor() {
    super(
      "Another device changed this data. Review both copies before saving.",
    );
  }
}

// Ignore object key order, but preserve checklist and label order.
export function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  return (
    Object.keys(a).length === Object.keys(b).length &&
    Object.entries(a).every(
      ([key, value]) =>
        Object.hasOwn(b, key) && equal(value, Reflect.get(b, key)),
    )
  );
}
export function choose<T>(base: T, local: T, remote: T, prefer?: boolean): T {
  if (equal(base, local)) return remote;
  if (equal(base, remote) || equal(local, remote)) return local;
  if (prefer !== undefined) return prefer ? local : remote;
  throw new Conflict();
}
export function index(notes: Note[]) {
  const result = new Map(notes.map((n) => [n.id, n]));
  if (result.size !== notes.length) throw new Error("Duplicate note ID");
  return result;
}
export function merge(
  base: Data,
  local: Data,
  remote: Data,
  prefer?: boolean,
): Data {
  const before = index(base.notes),
    mine = index(local.notes),
    theirs = index(remote.notes);
  const notes: Note[] = [];
  for (const id of new Set([...mine.keys(), ...theirs.keys()])) {
    const note = choose(before.get(id), mine.get(id), theirs.get(id), prefer);
    if (note) notes.push(note);
  }
  const labels = choose(base.labels, local.labels, remote.labels, prefer);
  if (prefer !== undefined)
    return {
      notes,
      labels: [...new Set([...labels, ...notes.flatMap((n) => n.labels)])],
    };
  checkLabels(notes, labels);
  return { notes, labels };
}
export function checkLabels(notes: Note[], labels: string[]) {
  const known = new Set(labels);
  if (notes.some((note) => note.labels.some((label) => !known.has(label))))
    throw new Conflict();
}
