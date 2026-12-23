import { getDocFromServer, doc, type Firestore } from "firebase/firestore";
import { newNote, type Data } from "./model";
import { equal } from "./merge";
import { save } from "./store";
import { z } from "zod";

const marker = z.strictObject({
  id: z.uuid(),
  created: z.iso.datetime(),
  launch: z.uuid(),
});
const launch = crypto.randomUUID();
export async function checkDatabase(
  db: Firestore,
  uid: string,
  data: Data,
  restored: boolean,
) {
  const key = "folio:check:" + uid;
  const raw = localStorage.getItem(key);
  const test = raw
    ? marker.parse(JSON.parse(raw))
    : { id: crypto.randomUUID(), created: new Date().toISOString(), launch };
  const original = {
    ...newNote(),
    id: test.id,
    created: test.created,
    updated: test.created,
    title: "Folio sync check " + test.id,
    content: "Temporary database test",
  };
  const edited = { ...original, version: 2, content: "Edited · 42" };
  const ref = doc(db, "folioUsers", uid, "notes", test.id);
  const get = async () => {
    const snapshot = await getDocFromServer(ref);
    if (snapshot.metadata.hasPendingWrites || snapshot.metadata.fromCache)
      throw Error();
    return snapshot.data();
  };
  const empty = { notes: [], labels: [] };
  const one = { ...empty, notes: [original] },
    two = { ...empty, notes: [edited] };
  if (!raw) {
    if (await get()) throw Error();
    localStorage.setItem(key, JSON.stringify(test));
    await save(db, uid, empty, one);
    if (!equal(await get(), original)) throw Error();
    await save(db, uid, one, two);
    if (!equal(await get(), edited)) throw Error();
    return "Creation and edit verified in Firestore. Close Folio, reopen it and return here to verify the saved note and remove it.";
  }
  const current = await get();
  if (!current) {
    localStorage.removeItem(key);
    return "Test note absent. Start a new check.";
  }
  if (equal(current, original)) {
    await save(db, uid, one, empty);
    if (await get()) throw Error();
    localStorage.removeItem(key);
    return "Interrupted check cleaned up. Run it again.";
  }
  const trashed = { ...edited, version: 3, trashed: true };
  const bin = { ...empty, notes: [trashed] };
  if (equal(current, trashed)) {
    await save(db, uid, bin, empty);
    if (await get()) throw Error();
    localStorage.removeItem(key);
    return "Interrupted trash operation cleaned up. Run the check again.";
  }
  if (
    !equal(current, edited) ||
    !equal(
      data.notes.find((n) => n.id === test.id),
      edited,
    )
  )
    throw Error();
  await save(db, uid, two, bin);
  if (!equal(await get(), trashed)) throw Error();
  await save(db, uid, bin, empty);
  if (await get()) throw Error();
  localStorage.removeItem(key);
  const result =
    test.launch === launch
      ? "Reopen not tested."
      : restored
        ? "Restored session verified."
        : "A new sign-in was required.";
  return (
    result +
    " Edited note matched. Trash and permanent deletion verified in Firestore."
  );
}
