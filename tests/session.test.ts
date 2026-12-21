import { it, expect, vi } from "vitest";
import { Session } from "../src/session";
import { newNote } from "../src/model";
const empty = { notes: [], labels: [] };
it("debounces writes and retains edits across a failed save", async () => {
  const s = new Session(() => {});
  const write = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockResolvedValue(undefined);
  s.write = write;
  s.receive(empty);
  s.change({ notes: [newNote()], labels: [] });
  expect(write).not.toHaveBeenCalled();
  await s.flush();
  expect(s.status).toMatch(/failed/i);
  expect(s.data.notes.length).toBe(1);
  await s.flush();
  expect(s.status).toBe("Saved");
  s.stop();
});
it("keeps independent remote additions when resolving conflicts", () => {
  const s = new Session(() => {});
  const n = newNote(),
    other = newNote();
  s.receive({ notes: [n], labels: [] });
  s.change({ notes: [{ ...n, title: "mine" }], labels: [] });
  s.receive({ notes: [{ ...n, title: "theirs" }, other], labels: [] });
  expect(s.conflict).toBeTruthy();
  expect(s.data.notes[0].title).toBe("mine");
  s.resolve(true);
  expect(s.data.notes).toHaveLength(2);
  expect(s.data.notes[0].title).toBe("mine");
  s.stop();
});
