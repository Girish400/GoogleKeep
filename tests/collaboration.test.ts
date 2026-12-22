// @vitest-environment node
import { it, expect, vi } from "vitest";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { readFileSync } from "node:fs";
import { connectTeam } from "../src/teamStore";
import type { TeamState, Person } from "../src/teamModel";
import { blankTrip, newMeal } from "../src/tripModel";
import type { Firestore } from "firebase/firestore";
it.skipIf(!process.env.FIRESTORE_EMULATOR_HOST)(
  "synchronizes invite, edit, assignment, alert, completion and revocation between two real SDK clients",
  async () => {
    if (
      !/^(127\.0\.0\.1|localhost):\d+$/.test(
        process.env.FIRESTORE_EMULATOR_HOST!,
      )
    )
      throw Error("Local emulator required");
    const env = await initializeTestEnvironment({
      projectId: "demo-folio",
      firestore: { rules: readFileSync("firestore.rules", "utf8") },
    });
    await env.clearFirestore();
    const stop: (() => void)[] = [];
    const start = (uid: string) => {
      const email = uid + "@example.org";
      const db = env
        .authenticatedContext(uid, {
          email,
          email_verified: true,
          firebase: { sign_in_provider: "google.com" },
        })
        .firestore();
      const me: Person = { uid, email, name: uid, photo: "", role: "owner" };
      const alert = vi.fn();
      let state: TeamState;
      stop.push(
        connectTeam(db as unknown as Firestore, me, (s) => (state = s), alert),
      );
      return { state: () => state, alert, board: () => state.boards[0] };
    };
    const a = start("first"),
      b = start("second");
    const wait = (fn: () => unknown) =>
      vi.waitFor(
        () =>
          expect(
            fn(),
            [
              String(fn),
              a.state().error,
              b.state().error,
              a.board()?.people.length,
              b.board()?.people.length,
            ].join(" / "),
          ).toBeTruthy(),
        { timeout: 5500 },
      );
    try {
      const day = blankTrip();
      day.title = "Shared";
      Object.assign(day.stops[0], { time: "09:00", place: "Lake" });
      day.meals = [
        { ...newMeal(), time: "12:00", menu: "Picnic", cost: "12.50" },
      ];
      const id = await a.state().create(undefined, day);
      await wait(() => a.board()?.people.length);
      expect(a.board().id).toBe(id);
      await a.state().invite(a.board(), "second@example.org", "editor");
      await wait(() => b.state().invites.length);
      await b.state().respond(b.state().invites[0], true);
      await wait(
        () => b.board()?.people.length === 2 && a.board()?.people.length === 2,
      );
      const old = a.board();
      expect(b.board().trip?.meals[0].menu).toBe("Picnic");
      const trip = {
        ...day,
        title: "Updated",
        notes: "Notes",
        meals: [{ ...day.meals[0], menu: "Sandwiches" }],
      };
      await b
        .state()
        .edit(b.board(), { title: trip.title, content: trip.notes, trip });
      await wait(() => a.board().title === "Updated");
      expect(a.board().trip?.meals[0].menu).toBe("Sandwiches");
      await expect(
        a.state().edit(old, { title: "Overwrite", content: "" }),
      ).rejects.toThrow(/changed/);
      const item = {
        text: "Pack",
        due: "2027-02-03",
        assignee: "second",
        done: false,
      };
      await a.state().task(a.board(), null, item);
      await wait(() => b.board()?.tasks.length);
      expect(b.alert).toHaveBeenCalledOnce();
      await b
        .state()
        .task(b.board(), b.board().tasks[0], { ...item, done: true });
      await wait(() => a.board().tasks[0]?.completedBy === "second");
      await a.state().remove(
        a.board(),
        a.board().people.find((p) => p.uid === "second")!,
      );
      await wait(() => !b.board());
      await a.state().destroy(a.board());
      await wait(() => !a.board());
    } finally {
      stop.forEach((fn) => fn());
      await env.cleanup();
    }
  },
  25000,
);
