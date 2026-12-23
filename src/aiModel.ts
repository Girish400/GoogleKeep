import { z } from "zod";
import { newNote, noteSchema, type Note } from "./model";
import type { Board } from "./teamModel";
import { validateTrip } from "./tripModel";

const s = z.string();
const draftSchema = z.object({
  title: s.max(500),
  body: s.max(45000),
  items: z.array(s.min(1).max(2000)).max(100),
  labels: z.array(s.trim().min(1).max(60)).max(100),
  reminder: s,
  tasks: z
    .array(
      z.object({
        text: s.min(1).max(2000),
        member: s,
        due: z.union([z.literal(""), z.iso.date()]),
      }),
    )
    .max(50),
  trip: z
    .object({
      date: s,
      origin: s,
      budget: s,
      currency: s,
      stops: z.array(z.object({ time: s, place: s, details: s, cost: s })),
      meals: z.array(
        z.object({ time: s, meal: s, menu: s, place: s, diet: s, cost: s }),
      ),
    })
    .nullable(),
});
export const reply = z.object({
  draft: draftSchema,
  remaining: z.number(),
  sources: z.record(s, s).optional(),
});
export type Draft = z.infer<typeof draftSchema>;
export function draftNote(d: Draft, list: boolean) {
  return noteSchema.parse({
    ...newNote(),
    title: d.title,
    content: list ? "" : d.body,
    reminder: d.reminder ? new Date(d.reminder).toISOString() : "",
    labels: [...new Set(d.labels)],
    checklist: list,
    items: list
      ? d.items.map((content) => ({
          content,
          id: crypto.randomUUID(),
          completed: false,
        }))
      : [],
  });
}
export function draftTrip(d: Draft) {
  if (!d.trip) throw Error("No itinerary");
  return validateTrip({
    ...d.trip,
    title: d.title,
    notes: d.body,
    stops: d.trip.stops.map((stop) => ({ ...stop, id: crypto.randomUUID() })),
    meals: d.trip.meals.map((m) => ({ ...m, id: crypto.randomUUID() })),
  });
}
export function contextFor(
  notes: Note[],
  ids: string[],
  board?: Board,
  me?: string,
) {
  const context = notes
    .filter((n) => ids.includes(n.id) && !n.trashed)
    .map((n) =>
      JSON.stringify({
        title: n.title,
        body: n.content,
        items: n.items.map((i) => [i.content, i.completed]),
        labels: n.labels,
        reminder: n.reminder,
        updated: n.updated,
      }),
    );
  if (board) {
    const member = (uid: string) =>
      board.people.find((p) => p.uid === uid)?.name || "";
    context.push(
      JSON.stringify({
        title: board.title,
        body: board.content,
        trip: board.trip,
        me: member(me || ""),
        members: board.people.map((p, i) => ({
          name: p.name,
          code: "M" + (i + 1),
        })),
        tasks: board.tasks.map((t) => ({
          text: t.text,
          due: t.due,
          done: t.done,
          assigned: member(t.assignee),
          updated: t.at,
        })),
      }),
    );
  }
  return context;
}
export const endpoint = "http://127.0.0.1:8787";
