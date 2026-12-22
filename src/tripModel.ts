import { z } from "zod";
const amount = z
  .string()
  .regex(
    /^(?:\d{1,8}(?:\.\d{1,2})?)?$/,
    "Use a positive amount or zero with up to two decimal places.",
  );
const stop = z.strictObject({
  id: z.uuid(),
  time: z
    .string()
    .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Choose a time for each stop."),
  place: z.string().trim().min(1, "Enter a place for each stop.").max(240),
  details: z.string().max(500),
  cost: amount,
});
const meal = z.strictObject({
  id: z.uuid(),
  time: stop.shape.time,
  meal: z.string().trim().min(1).max(50),
  menu: z.string().trim().min(1, "Add food or drink for each meal.").max(500),
  place: z.string().max(240),
  diet: z.string().max(300),
  cost: amount,
});
export type Meal = z.infer<typeof meal>;
export function newMeal(): Meal {
  return {
    id: crypto.randomUUID(),
    time: "",
    meal: "Lunch",
    menu: "",
    place: "",
    diet: "",
    cost: "",
  };
}
export const itinerary = z.strictObject({
  meals: z
    .array(meal)
    .max(15)
    .refine(
      (rows) => new Set(rows.map((m) => m.id)).size === rows.length,
      "Duplicate meal.",
    ),
  date: z.iso.date("Choose a valid trip date."),
  origin: z.string().trim().max(240),
  budget: amount,
  currency: z.enum(["USD", "EUR", "GBP", "INR", "CAD", "AUD"]),
  stops: z
    .array(stop)
    .min(1, "Add at least one stop.")
    .max(30, "A trip can have up to 30 stops.")
    .refine(
      (rows) => new Set(rows.map((s) => s.id)).size === rows.length,
      "Duplicate stop ID.",
    ),
});
const schema = itinerary.extend({
  title: z.string().trim().min(1, "Name your trip.").max(160),
  notes: z.string().max(4000),
});
export type TripData = Omit<z.infer<typeof schema>, "currency"> & {
  currency: string;
};
export function newStop() {
  return {
    id: crypto.randomUUID(),
    time: "",
    place: "",
    details: "",
    cost: "",
  };
}
export function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function blankTrip(): TripData {
  return {
    title: "",
    date: today(),
    origin: "",
    notes: "",
    budget: "",
    currency: "USD",
    meals: [],
    stops: [newStop()],
  };
}
export function validateTrip(data: TripData) {
  const result = schema.safeParse(data);
  if (!result.success) throw Error(result.error.issues[0].message);
  result.data.stops.sort((a, b) => a.time.localeCompare(b.time));
  result.data.meals.sort((a, b) => a.time.localeCompare(b.time));
  return result.data;
}
export function tripFields(data: TripData) {
  const { title, notes, ...trip } = validateTrip(data);
  return { title, content: notes, trip };
}
