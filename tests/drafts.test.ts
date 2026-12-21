import { it, expect, vi } from "vitest";
import { Session, empty } from "../src/session";
import { newNote } from "../src/model";
it("requires opt-in, reloads a draft and removes stored data", () => {
  const s = new Session(() => {});
  s.change({ notes: [newNote()], labels: [] });
  expect(localStorage.getItem(s.key)).toBeNull();
  const confirm = vi
    .spyOn(window, "confirm")
    .mockReturnValueOnce(false)
    .mockReturnValueOnce(true);
  s.toggle();
  expect(s.persistent).toBe(false);
  s.toggle();
  const next = new Session(() => {});
  next.load(s.key);
  expect(next.data).toEqual(s.data);
  next.toggle();
  expect(localStorage.getItem(s.key)).toBeNull();
  confirm.mockRestore();
});
it("protects local unsaved edits while in flight and offline", async () => {
  const s = new Session(() => {});
  let finish!: () => void;
  s.write = () => new Promise<void>((r) => (finish = r));
  s.receive(empty);
  const n = newNote();
  s.change({ notes: [n], labels: [] });
  const save = s.flush();
  s.change({ notes: [{ ...n, title: "after" }], labels: [] });
  finish();
  await save;
  expect(s.dirty).toBe(true);
  expect(s.data.notes[0].title).toBe("after");
  const offline = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  await s.flush();
  expect(s.status).toBe("Offline");
  offline.mockRestore();
  s.stop();
});
