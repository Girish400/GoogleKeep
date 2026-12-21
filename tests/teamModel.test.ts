import { it, expect } from "vitest";
import { transition, profile } from "../src/teamStore";
import { avatar } from "../src/teamModel";
it("uses Google identity and rejects tracking URLs", () => {
  expect(
    profile({
      uid: "a",
      email: "Me@Example.com",
      displayName: "Sam",
      photoURL: null,
    }),
  ).toMatchObject({ name: "Sam", email: "me@example.com" });
  expect(avatar("https://evil.example/avatar")).toBe("");
  expect(avatar("https://lh3.googleusercontent.com/a")).toBeTruthy();
});
it("records assignment and completion independently", () => {
  const input = { assignee: "b", done: false, text: "tea", due: "" };
  const first = transition("a", null, input);
  expect(first.assignedBy).toBe("a");
  const second = transition(
    "b",
    { ...first, id: "one" },
    { ...input, done: true },
  );
  expect(second.completedBy).toBe("b");
  expect(second.assignedBy).toBe("a");
  const next = transition(
    "c",
    { ...second, id: "one" },
    { ...input, assignee: "c" },
  );
  expect(next.completedBy).toBe("");
  expect(next.assignedBy).toBe("c");
  expect(
    transition("b", { ...next, id: "one" }, { ...input, assignee: "" })
      .assignedBy,
  ).toBe("");
});
