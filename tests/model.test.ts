import { it, expect } from "vitest";
import { newNote, parseImport, search, csv, stamp } from "../src/model";
it("matches text, title, list and labels independent of case", () => {
  const note = {
    ...newNote(),
    title: "Tea",
    content: "Coffee",
    items: [{ id: crypto.randomUUID(), content: "Milk", completed: false }],
    labels: ["List"],
  };
  for (const q of ["TEA", "coffee", "Milk", "list"])
    expect(search(note, q)).toBe(true);
  expect(search(note, "juice")).toBe(false);
});
it("escapes CSV and rejects invalid imports, duplicates and orphan labels", () => {
  const note = { ...newNote(), title: " =1+1", content: '"hello"' };
  const data = { notes: [note], labels: [] };
  expect(csv(data)).toContain('"\' =1+1"');
  expect(csv(data)).toContain('""hello""');
  expect(parseImport(JSON.stringify(data)).notes[0].id).not.toBe(note.id);
  for (const notes of [[note, note], [{}], [{ ...note, labels: ["missing"] }]])
    expect(() => parseImport(JSON.stringify({ notes, labels: [] }))).toThrow();
  expect(() => parseImport("bad")).toThrow();
});
it("increments only changed records", () => {
  const a = newNote(),
    b = newNote();
  const data = stamp(
    { notes: [a, b], labels: [] },
    { notes: [{ ...a, title: "new" }, b], labels: [] },
  );
  expect(data.notes.map((n) => n.version)).toEqual([2, 1]);
});
