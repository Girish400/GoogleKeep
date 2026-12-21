import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import Team from "../src/Team";
import type { TeamPage, TeamState, Board, Person } from "../src/teamModel";
afterEach(cleanup);
const me: Person = {
  uid: "a",
  name: "Ari",
  role: "owner",
  photo: "",
  email: "a@example.test",
};
const other: Person = {
  ...me,
  uid: "b",
  role: "viewer",
  name: "Bo",
  email: "b@example.test",
};
const board: Board = {
  id: "1",
  actor: "a",
  deleted: false,
  at: "",
  owner: me.uid,
  title: "Trip",
  content: "Plans",
  people: [me, other],
  history: [],
  tasks: [
    {
      id: "t",
      actor: "a",
      text: "Pack",
      assignedBy: "a",
      assignee: "b",
      done: false,
      due: "",
      completedBy: "",
      at: "",
    },
  ],
  invites: [],
};
function show(
  changes: Partial<TeamState> = {},
  page: TeamPage = "Shared notes",
) {
  const team: TeamState = {
    me,
    boards: [board],
    selected: "1",
    invites: [],
    error: "",
    create: vi.fn(),
    edit: vi.fn(),
    task: vi.fn(),
    removeTask: vi.fn(),
    invite: vi.fn(),
    respond: vi.fn(),
    cancel: vi.fn(),
    remove: vi.fn(),
    destroy: vi.fn(),
    ...changes,
  };
  render(<Team team={team} page={page} select={vi.fn()} search="" />);
  return team;
}
function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}
function type(name: string, value: string) {
  fireEvent.change(screen.getByLabelText(name), { target: { value } });
}
it("allows choosing a single member and due date", async () => {
  const team = show();
  type("New task", "Book");
  type("Find a person", "Bo");
  type("Assign to", "b");
  type("Due date", "2030-05-01");
  click("Add task");
  await waitFor(() =>
    expect(team.task).toHaveBeenCalledWith(board, null, {
      text: "Book",
      done: false,
      assignee: "b",
      due: "2030-05-01",
    }),
  );
});
it("shows read-only notes and tasks to viewers", () => {
  show({ me: other });
  expect(screen.getByText("Plans")).toBeTruthy();
  expect((screen.getByRole("checkbox") as HTMLInputElement).disabled).toBe(
    true,
  );
  expect(screen.queryByText("Invite")).toBeNull();
  expect(screen.queryByText("Add task")).toBeNull();
});
it("keeps unsaved text on failure", async () => {
  show({ edit: vi.fn().mockRejectedValue(new Error("Retry later")) });
  type("Note text", "Draft");
  click("Save changes");
  expect(await screen.findByText("Retry later")).toBeTruthy();
  expect(screen.getByDisplayValue("Draft")).toBeTruthy();
});
it("lists only assigned tasks", () => {
  show({ selected: "" }, "My tasks");
  expect(screen.queryByText("Pack")).toBeNull();
  cleanup();
  show({ selected: "" }, "Assigned by me");
  expect(screen.getByText("Pack")).toBeTruthy();
});
it("accepts an in-app invitation", async () => {
  const invite = {
    id: "i",
    board: "2",
    email: me.email,
    role: "editor" as const,
    senderEmail: "owner@example.org",
  };
  const team = show({ selected: "", invites: [invite] });
  click("Accept");
  await waitFor(() => expect(team.respond).toHaveBeenCalledWith(invite, true));
});
it("lets editors change completion but keeps invitations owner-only", async () => {
  const edited = {
    ...board,
    people: [me, { ...other, role: "editor" as const }],
  };
  const team = show({ me: other, boards: [edited] });
  expect(screen.queryByText("Invite")).toBeNull();
  fireEvent.click(screen.getByRole("checkbox"));
  await waitFor(() =>
    expect(team.task).toHaveBeenCalledWith(edited, board.tasks[0], {
      text: "Pack",
      done: true,
      due: "",
      assignee: "b",
    }),
  );
});
it("can send an editor invitation", async () => {
  const team = show();
  type("Google account email", "test@example.test");
  type("Access", "editor");
  click("Invite");
  await waitFor(() =>
    expect(team.invite).toHaveBeenCalledWith(
      board,
      "test@example.test",
      "editor",
    ),
  );
});
it("searches notes by task due date", () => {
  const team = show({
    selected: "",
    boards: [{ ...board, tasks: [{ ...board.tasks[0], due: "2030-05-01" }] }],
  });
  cleanup();
  render(
    <Team team={team} page="Shared notes" select={vi.fn()} search="2030-05" />,
  );
  expect(screen.queryByText("Trip")).toBeTruthy();
});
it("describes an empty task list", () => {
  show({ selected: "" }, "My tasks");
  expect(screen.queryByText("No tasks assigned to you yet")).toBeTruthy();
});
