import { z } from "zod";
const unique = (a: string[]) => new Set(a).size === a.length;
export const labelsSchema = z
  .array(z.string().trim().min(1).max(60))
  .max(100)
  .refine(unique);
const item = z.strictObject({
  id: z.uuid(),
  content: z.string().max(2000),
  completed: z.boolean(),
});
export const noteSchema = z.strictObject({
  id: z.uuid(),
  title: z.string().max(500),
  content: z.string().max(45000),
  items: z
    .array(item)
    .max(100)
    .refine((a) => unique(a.map((i) => i.id))),
  checklist: z.boolean(),
  color: z.enum([
    "paper",
    "honey",
    "peach",
    "rose",
    "lilac",
    "sky",
    "mint",
    "sage",
  ]),
  pinned: z.boolean(),
  archived: z.boolean(),
  trashed: z.boolean(),
  created: z.iso.datetime(),
  updated: z.iso.datetime(),
  reminder: z.union([z.literal(""), z.iso.datetime()]),
  labels: labelsSchema,
  version: z.int().positive(),
});
export const dataSchema = z
  .strictObject({ notes: z.array(noteSchema), labels: labelsSchema })
  .refine(
    (d) =>
      unique(d.notes.map((n) => n.id)) &&
      d.notes.every((n) => n.labels.every((l) => d.labels.includes(l))),
  );
export type Note = z.infer<typeof noteSchema>;
export type Data = z.infer<typeof dataSchema>;
export type Props = {
  guestTrip?: import("./tripModel").TripData;
  onTripDraft?: (data: import("./tripModel").TripData | null) => void;
  team?: import("./teamModel").TeamState;
  data: Data;
  change: (data: Data) => void;
  status: string;
  connected: boolean;
  remember?: boolean;
  checkDatabase?: () => Promise<string>;
  toggleRemember?: () => void;
  connect: (email?: string) => void;
  connecting?: boolean;
  disconnect: () => void;
  retry: () => void;
  persistent: boolean;
  toggleDrafts: () => void;
  conflict: boolean;
  resolve: (local: boolean) => void;
  notifications: () => void;
};
export function newNote(): Note {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: "",
    content: "",
    items: [],
    checklist: false,
    color: "paper",
    pinned: false,
    archived: false,
    trashed: false,
    created: now,
    updated: now,
    reminder: "",
    labels: [],
    version: 1,
  };
}
export function stamp(old: Data, next: Data): Data {
  const map = new Map(old.notes.map((n) => [n.id, n]));
  return dataSchema.parse({
    ...next,
    notes: next.notes.map((n) => {
      const before = map.get(n.id);
      return before &&
        before !== n &&
        JSON.stringify(before) !== JSON.stringify(n)
        ? {
            ...n,
            version: before.version + 1,
            updated: new Date().toISOString(),
          }
        : n;
    }),
  });
}
export function search(n: Note, q: string) {
  return [
    n.title,
    n.content,
    ...n.items.map((i) => i.content),
    ...n.labels,
  ].some((s) => s.toLowerCase().includes(q.trim().toLowerCase()));
}
export function parseImport(raw: string): Data {
  if (raw.length > 8e6) throw Error("File too large");
  const data = dataSchema.parse(JSON.parse(raw));
  return {
    ...data,
    notes: data.notes.map((n) => ({
      ...n,
      id: crypto.randomUUID(),
      version: 1,
      items: n.items.map((i) => ({ ...i, id: crypto.randomUUID() })),
    })),
  };
}
export function csv(data: Data) {
  const fields = Object.keys(newNote()) as (keyof Note)[];
  const quote = (value: unknown) => {
    const s = typeof value === "object" ? JSON.stringify(value) : String(value);
    return (
      '"' +
      (/^[\s\p{Cc}]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(s) ? "'" : "") +
      s.replaceAll('"', '""') +
      '"'
    );
  };
  return [
    fields.join(","),
    ...data.notes.map((n) => fields.map((k) => quote(n[k])).join(",")),
  ].join("\r\n");
}
export function download(data: Data, format: "csv" | "json") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([format === "csv" ? csv(data) : JSON.stringify(data, null, 2)], {
      type: format === "csv" ? "text/csv" : "application/json",
    }),
  );
  a.download = "folio." + format;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
