/** @vitest-environment jsdom */
import { useState } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { it, afterEach, expect, vi } from "vitest";
import App from "../src/App";
import type { Data } from "../src/model";
function Demo() {
  const [data, change] = useState<Data>({ notes: [], labels: [] });
  const noop = () => {};
  return (
    <App
      {...{
        data,
        change,
        status: "Offline",
        connected: false,
        connect: noop,
        disconnect: noop,
        retry: noop,
        persistent: false,
        toggleDrafts: noop,
        conflict: false,
        resolve: noop,
        notifications: noop,
      }}
    />
  );
}
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}
function type(name: string, value: string) {
  fireEvent.change(screen.getByLabelText(name), { target: { value } });
}
it("searches across archived notes and restores a trashed note", () => {
  render(<Demo />);
  click("New note");
  type("Title", "Mango");
  type("Note", "smoothie");
  click("Done");
  click("Archive");
  expect(screen.queryByRole("article")).toBeNull();
  type("Search notes", "smooth");
  expect(screen.getByText("smooth").tagName).toBe("MARK");
  click("Move to trash");
  click("Trash");
  vi.spyOn(window, "confirm").mockReturnValue(false);
  click("Delete forever");
  click("Restore");
  click("Notes");
  expect(screen.getByText("Mango")).toBeTruthy();
});
it("orders completed items below open ones and converts to text", () => {
  render(<Demo />);
  click("New checklist");
  type("List item 1", "Lime");
  click("Add item");
  type("List item 2", "Pear");
  fireEvent.click(
    within(screen.getByRole("dialog")).getByRole("checkbox", { name: "Lime" }),
  );
  expect(screen.getByDisplayValue("Pear")).toBe(
    screen.getByLabelText("List item 1"),
  );
  click("Convert to text");
  expect((screen.getByLabelText("Note") as HTMLTextAreaElement).value).toBe(
    "Pear\nLime",
  );
});

it("filters a labeled reminder and undoes archive", () => {
  render(<Demo />);
  expect(
    screen.getByRole("button", { name: "Sign in with Google" }),
  ).toBeTruthy();
  vi.spyOn(window, "prompt").mockReturnValue("Fruit");
  click("New label");
  click("New note");
  type("Title", "Peach");
  const modal = within(screen.getByRole("dialog"));
  click("Assign labels");
  fireEvent.click(modal.getByRole("button", { name: "Fruit" }));
  click("Color");
  click("rose");
  click("Add reminder");
  type("Reminder", "2020-02-02T12:00");
  click("Done");
  click("Reminders");
  expect(screen.getByText(/Overdue/)).toBeTruthy();
  click("Fruit");
  click("Filter");
  click("mint");
  expect(screen.queryByRole("article")).toBeNull();
  click("rose");
  click("Archive");
  click("Undo");
  expect(screen.getByText("Peach")).toBeTruthy();
});
