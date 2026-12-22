import { it, expect, afterEach } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import FoodPlan from "../src/FoodPlan";
import { type Meal, blankTrip, newMeal, validateTrip } from "../src/tripModel";
afterEach(cleanup);
function Form() {
  const [meals, change] = useState<Meal[]>([]);
  return <FoodPlan meals={meals} change={change} />;
}
it("adds and removes meals and retains food details", () => {
  render(<Form />);
  fireEvent.click(screen.getByRole("button", { name: "Add meal" }));
  fireEvent.change(screen.getByLabelText("Menu 1"), {
    target: { value: "Fruit" },
  });
  expect(screen.getByDisplayValue("Fruit")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Remove meal 1" }));
  expect(screen.queryByDisplayValue("Fruit")).toBeNull();
});
it("orders food by time and renders read-only dietary notes", () => {
  const day = blankTrip();
  day.title = "Park";
  Object.assign(day.stops[0], { time: "09:00", place: "Beach" });
  const meal = {
    ...newMeal(),
    menu: "Wraps",
    diet: "No nuts",
    time: "12:00",
    cost: "5",
  };
  const trip = validateTrip({
    ...day,
    meals: [meal, { ...newMeal(), menu: "Fruit", time: "08:00" }],
  });
  expect(trip.meals[0].menu).toBe("Fruit");
  render(<FoodPlan meals={trip.meals} />);
  expect(screen.getByText(/No nuts/)).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
  expect(() =>
    validateTrip({ ...day, meals: [{ ...meal, cost: "-2" }] }),
  ).toThrow();
});
