import { itinerary, type TripData } from "./tripModel";
import { z } from "zod";
import type { Note } from "./model";
const uid = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[^/]+$/);
const name = z.string().max(500);
const identity = {
  uid,
  email: z.string().max(320),
  name,
  photo: z.string().max(2048),
};
export const seat = z.object({
  ...identity,
  role: z.enum(["owner", "editor", "viewer"]),
  board: z.uuid(),
});
export type Person = Omit<z.infer<typeof seat>, "board">;
export const invitation = z.object({
  id: z.string(),
  board: z.uuid(),
  email: z.string().max(320),
  senderEmail: z.string().max(320),
  role: z.enum(["editor", "viewer"]),
});
export type Invite = z.infer<typeof invitation>;
const stamp = { actor: uid, at: z.iso.datetime() };
export const boardSchema = z.object({
  id: z.uuid(),
  owner: uid,
  title: name,
  content: z.string().max(45000),
  deleted: z.boolean(),
  trip: itinerary.optional(),
  ...stamp,
});
export const taskSchema = z.object({
  id: z.string(),
  text: z.string().max(2000),
  assignee: z.union([uid, z.literal("")]),
  assignedBy: z.string(),
  completedBy: z.string(),
  done: z.boolean(),
  due: z.union([z.iso.date(), z.literal("")]),
  ...stamp,
});
export type Task = z.infer<typeof taskSchema>;
export const eventSchema = z.object({
  id: z.string(),
  name,
  action: z.string().max(500),
  ...stamp,
});
export type Board = z.infer<typeof boardSchema> & {
  people: Person[];
  tasks: Task[];
  history: z.infer<typeof eventSchema>[];
  invites: Invite[];
};
export const teamPages = [
  "Shared notes",
  "Shared with me",
  "My tasks",
  "Assigned by me",
  "Collaborators",
  "Day trips",
] as const;
export type TeamPage = (typeof teamPages)[number];
export type Changes = Pick<Task, "text" | "assignee" | "due" | "done">;
export type TeamState = {
  me: Person;
  boards: Board[];
  invites: Invite[];
  selected: string;
  error: string;
  create: (note?: Note, trip?: TripData) => Promise<string>;
  edit: (
    board: Board,
    changes: { title: string; content: string; trip?: TripData },
  ) => Promise<void>;
  task: (board: Board, old: Task | null, changes: Changes) => Promise<void>;
  removeTask: (board: Board, t: Task) => Promise<void>;
  invite: (
    board: Board,
    email: string,
    role: "editor" | "viewer",
  ) => Promise<void>;
  respond: (invite: Invite, accept: boolean) => Promise<void>;
  cancel: (invite: Invite) => Promise<void>;
  remove: (board: Board, p: Person) => Promise<void>;
  destroy: (board: Board) => Promise<void>;
};
export function avatar(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" &&
      u.hostname.endsWith(".googleusercontent.com")
      ? u.href
      : "";
  } catch {
    return "";
  }
}
