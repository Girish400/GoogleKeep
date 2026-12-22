import { it, expect } from "vitest";
import { validateTrip, blankTrip, newStop } from "../src/tripModel";
const day = {
  ...blankTrip(),
  title: " Coast ",
  date: "2028-02-29",
  stops: [
    { ...newStop(), time: "13:00", place: "Lunch", cost: "2.25" },
    { ...newStop(), time: "09:00", place: "Walk" },
  ],
};
it("orders stops by local clock and trims text without mutating the draft", () => {
  const trip = validateTrip(day);
  expect(trip.stops.map((s) => s.place)).toEqual(["Walk", "Lunch"]);
  expect(trip.title).toBe("Coast");
  expect(day.stops[0].place).toBe("Lunch");
});
it("rejects invalid dates, times, amounts and duplicate stops", () => {
  for (const invalid of [
    { title: " " },
    { date: "2027-02-29" },
    { budget: "-1" },
    { budget: "Infinity" },
    { budget: "5.999" },
    { currency: "ZZZ" },
    { stops: [] },
    { stops: [day.stops[0], day.stops[0]] },
    { stops: [{ ...day.stops[0], time: "24:00" }] },
  ])
    expect(() => validateTrip({ ...day, ...invalid })).toThrow();
});
