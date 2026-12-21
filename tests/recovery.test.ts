import { it, expect, vi } from "vitest";
import { Session } from "../src/session";
import { newNote } from "../src/model";
it("does not recreate a draft after another tab clears it", () => {
  const s = new Session(() => {});
  s.persistent = true;
  s.update("test");
  localStorage.clear();
  s.change({ notes: [newNote()], labels: [] });
  expect(localStorage.getItem(s.key)).toBeNull();
  expect(s.persistent).toBe(false);
});
it("clears stale storage when quota is exceeded", () => {
  const s = new Session(() => {});
  s.persistent = true;
  s.update("test");
  const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw Error();
  });
  s.change({ notes: [newNote()], labels: [] });
  spy.mockRestore();
  expect(localStorage.getItem(s.key)).toBeNull();
  expect(s.persistent).toBe(false);
});
it("rejects oversized imports before mutation", () => {
  const s = new Session(() => {});
  s.change({ notes: Array.from({ length: 401 }, () => newNote()), labels: [] });
  expect(s.data.notes).toHaveLength(0);
});
