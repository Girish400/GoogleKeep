import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import Trip from "../src/Trip";
import { blankTrip } from "../src/tripModel";
afterEach(cleanup);
function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}
const trip = blankTrip();
trip.title = "Hill walk";
trip.date = "2030-07-12";
Object.assign(trip.stops[0], { time: "15:20", place: "Summit" });

it("validates a guest draft, previews it in time order and keeps edits", () => {
  const onDraft = vi.fn();
  const { container } = render(
    <Trip initial={blankTrip()} onDraft={onDraft} />,
  );
  click("Preview itinerary");
  expect(screen.getByRole("alert")).toBeTruthy();
  fill("Trip title", trip.title);
  fill("Date", trip.date);
  fill("Budget", "10");
  fill("Place 1", "Summit");
  fill("Time 1", "15:20");
  fill("Cost 1", "12.10");
  click("Add stop");
  fill("Place 2", "Cafe");
  fill("Time 2", "09:00");
  expect(container.querySelector('form[data-unsaved="true"]')).toBeTruthy();
  click("Preview itinerary");
  expect(screen.getByText(/over budget/i)).toBeTruthy();
  expect(container.querySelector("li")?.textContent).toContain("Cafe");
  expect(screen.getByText("Download itinerary")).toBeTruthy();
  click("Edit trip");
  click("Remove stop 1");
  expect(screen.getByDisplayValue("Summit")).toBeTruthy();
  expect(onDraft).toHaveBeenLastCalledWith(
    expect.objectContaining({ title: trip.title }),
  );
});
it("retains a failed edit against the original revision", async () => {
  const save = vi.fn().mockRejectedValue(new Error("New revision"));
  const next = vi.fn();
  const { rerender } = render(<Trip initial={trip} save={save} />);
  click("Edit trip");
  fill("Notes", "Pack lunch");
  rerender(<Trip initial={{ ...trip, title: "Remote edit" }} save={next} />);
  click("Save trip");
  expect(await screen.findByText("New revision")).toBeTruthy();
  expect(next).not.toHaveBeenCalled();
  expect(screen.getByDisplayValue("Pack lunch")).toBeTruthy();
  click("Cancel");
  expect(screen.getByText("Remote edit")).toBeTruthy();
});
it("keeps viewers in summary mode", () => {
  render(<Trip initial={trip} readOnly />);
  expect(screen.queryByText("Edit trip")).toBeNull();
  expect(screen.getByText("Summit")).toBeTruthy();
});
it("counts food in the budget and exports the guest preview locally", async () => {
  const initial = blankTrip();
  const guestDraft = {
    ...trip,
    budget: "4",
    meals: [
      {
        id: crypto.randomUUID(),
        place: "Lake",
        meal: "Lunch",
        time: "12:30",
        menu: "Pasta",
        diet: "Vegetarian",
        cost: "5",
      },
    ],
  };
  const { container } = render(
    <Trip initial={initial} guestDraft={guestDraft} />,
  );
  click("Preview itinerary");
  expect(screen.getByText(/over budget/)).toBeTruthy();
  const createObjectURL = vi
    .fn<(blob: Blob) => string>()
    .mockReturnValue("blob:trip");
  vi.stubGlobal("URL", { createObjectURL, revokeObjectURL: vi.fn() });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  vi.useFakeTimers();
  try {
    click("Download itinerary");
    expect(container.querySelector('form[data-unsaved="true"]')).toBeNull();
    const text = await createObjectURL.mock.calls[0][0].text();
    expect(text).toContain("Summit");
    expect(text).toContain("Vegetarian");
    vi.runOnlyPendingTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:trip");
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  }
});
