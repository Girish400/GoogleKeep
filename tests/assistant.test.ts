import { expect, it } from "vitest";
import { draftNote, draftTrip, contextFor } from "../src/aiModel";
import { newNote } from "../src/model";
const draft = {
  title: "Park",
  body: "Picnic",
  items: ["Water"],
  labels: ["Weekend"],
  reminder: "",
  tasks: [],
  trip: null,
};
it("keeps source notes private by default and produces a separate checklist", () => {
  const n = { ...newNote(), title: "Private" };
  expect(contextFor([n], [], undefined)).toEqual([]);
  expect(draftNote(draft, true).items[0].content).toBe("Water");
  expect(draftNote(draft, true).id).not.toBe(n.id);
});
it("rejects incomplete itinerary suggestions", () => {
  expect(() => draftTrip(draft)).toThrow();
});
