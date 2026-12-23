import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { createServer } from "vite";
if (
  process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080" ||
  process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099"
)
  throw Error("Local only");
// Only use local emulators in this isolated, loopback-only Vite instance.
const server = await createServer({
  plugins: [
    {
      name: "local-identity",
      enforce: "pre",
      transformIndexHtml(html) {
        return html
          .replace("frame-src https:", "frame-src http://127.0.0.1:9099 https:")
          .replace(
            "connect-src 'self'",
            "connect-src 'self' http://127.0.0.1:8080 http://127.0.0.1:9099",
          );
      },
      transform(source, id) {
        if (!id.endsWith("/src/main.tsx")) return;
        if (
          !source.includes('import config from "./firebase-web.json";') ||
          !source.includes("signInWithPopup(")
        )
          throw Error("Unexpected auth entry point");
        return source
          .replace(
            'import config from "./firebase-web.json";',
            `import {connectAuthEmulator} from "firebase/auth";import {getFirestore as localDB,connectFirestoreEmulator} from 'firebase/firestore';const config={projectId:'demo-folio',authDomain:'127.0.0.1',apiKey:'demo',appId:'demo'};`,
          )
          .replace(
            "function Root()",
            `connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(localDB(app),'127.0.0.1',8080);function Root()`,
          );
      },
    },
  ],
  server: { host: "127.0.0.1", port: 5187, strictPort: true },
});
await server.listen();
const profile = await mkdtemp(join(tmpdir(), "folio-test-"));
const start = () =>
  chromium.launchPersistentContext(profile, {
    channel: process.platform === "win32" ? "chrome" : undefined,
    headless: true,
  });
let browser = await start();
let page = browser.pages()[0];
page.setDefaultTimeout(15000);
function rejectLogin() {
  throw Error("Unexpected login popup on restart");
}
async function restart() {
  await browser.close();
  browser = await start();
  page = browser.pages()[0];
  page.setDefaultTimeout(15000);
  page.on("popup", rejectLogin);
  await page.goto("http://127.0.0.1:5187/GoogleKeep/");
}
const button = (name) => page.getByRole("button", { name, exact: true });
const fill = (label, v) => page.getByLabel(label, { exact: true }).fill(v);
try {
  await page.goto("http://127.0.0.1:5187/GoogleKeep/");
  await button("Day trips").click();
  await fill("Trip title", "Garden day");
  await fill("Time 1", "09:00");
  await fill("Place 1", "Garden");
  await button("Add meal").click();
  await fill("Meal time 1", "12:00");
  await fill("Menu 1", "Picnic lunch");
  async function signIn(start) {
    const waiting = page.waitForEvent("popup");
    await button(start).click();
    const popup = await waiting;
    await popup.waitForURL("http://127.0.0.1:9099/**");
    await button("Signing in…").waitFor();
    await popup.getByText("Add new account", { exact: false }).click();
    await popup.getByText("Auto-generate user information").click();
    await popup.getByText("Sign in with Google.com").click();
  }
  await button("Use email").click();
  await fill("Google account email", "tester@example.org");
  await signIn("Continue with Google");
  await button("Save trip").click();
  await button("Edit trip").waitFor();
  console.log("Guest itinerary transferred on sign-in and saved");
  await restart();
  await page.getByTitle("Saved", { exact: true }).waitFor();
  await button("Day trips").click();
  await button("Garden day").click();
  await page.getByText("Picnic lunch", { exact: true }).waitFor();
  console.log("Restored after browser restart, including meal");
  await button("Settings").click();
  await button("Start database check").click();
  await page.getByText(/Creation and edit verified/).waitFor();
  await restart();
  await page.getByTitle("Saved", { exact: true }).waitFor();
  await button("Settings").click();
  await button("Verify and remove test note").click();
  await page.getByText(/Restored session verified/).waitFor();
  await button("Close").click();
  await page.route("http://127.0.0.1:8787/**", (r) =>
    r.fulfill({
      json: r.request().url().endsWith("status")
        ? { configured: true, remaining: 3 }
        : {
            remaining: 2,
            draft: {
              title: "Lake walk",
              body: "Bring water",
              items: ["Bottle"],
              labels: [],
              reminder: "",
              trip: {
                origin: "Garden",
                currency: "USD",
                budget: "50",
                date: "2027-01-15",
                stops: [
                  { time: "10:00", place: "Lake", details: "Walk", cost: "3" },
                ],
                meals: [
                  {
                    time: "12:00",
                    meal: "Lunch",
                    menu: "Salad",
                    diet: "Vegetarian",
                    place: "Beach",
                    cost: "4",
                  },
                ],
              },
              tasks: [{ text: "Bring picnic blanket", member: "M1", due: "" }],
            },
          },
    }),
  );
  await button("Ask Folio").click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("summary").click();
  await dialog
    .getByLabel("Shared context")
    .selectOption({ label: "Garden day" });
  await dialog.getByRole("button", { name: "Day trip" }).click();
  await dialog.getByRole("button", { name: "Ask Folio" }).click();
  await button("Add task").click();
  await button("Added").waitFor();
  page.once("dialog", (d) => d.accept());
  await button("Update selected trip").click();
  await page.getByText("Salad", { exact: true }).waitFor();
  await restart();
  await page.getByTitle("Saved", { exact: true }).waitFor();
  await button("Day trips").click();
  await button("Lake walk").click();
  await page.getByText("Salad", { exact: true }).waitFor();
  await page.getByText("Bring picnic blanket", { exact: true }).waitFor();
  console.log("AI trip revision, meal and assigned task persisted");
  await button("Notes").click();
  await button("New note").click();
  await fill("Title", "Session QA");
  await fill("Note", "Original");
  await button("Done").click();
  await page.getByTitle("Saved", { exact: true }).waitFor();
  const root =
    "http://127.0.0.1:8080/v1/projects/demo-folio/databases/(default)/documents";
  async function read() {
    const res = await fetch(root + ":runQuery", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer owner",
      },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "notes", allDescendants: true }],
        },
      }),
    });
    if (!res.ok) throw Error("Emulator read failed");
    return (await res.json()).find(
      (x) => x.document?.fields.title.stringValue === "Session QA",
    )?.document;
  }
  const original = await read();
  if (original?.fields.content.stringValue !== "Original")
    throw Error("Creation missing");
  await button("Session QA").click();
  await fill("Note", "Edited ✅");
  await button("Done").click();
  await page.getByTitle("Saved", { exact: true }).waitFor();
  const edited = await read();
  if (
    edited.name !== original.name ||
    edited.fields.content.stringValue !== "Edited ✅"
  )
    throw Error("Edit failed");
  await restart();
  await page.getByTitle("Saved", { exact: true }).waitFor();
  await page.getByText("Edited ✅", { exact: true }).waitFor();
  const { deepStrictEqual } = await import("node:assert/strict");
  deepStrictEqual((await read()).fields, edited.fields);
  await button("Move to trash").click();
  await page.getByTitle("Saved", { exact: true }).waitFor();
  if (!(await read()).fields.trashed.booleanValue) throw Error("Trash failed");
  await button("Trash").click();
  page.once("dialog", (d) => d.accept());
  await button("Delete forever").click();
  await page.getByTitle("Saved", { exact: true }).waitFor();
  if (await read()) throw Error("Deletion failed");
  await restart();
  await page.getByTitle("Saved", { exact: true }).waitFor();
  await button("Trash").click();
  await page.getByText("Trash is empty").waitFor();
  if (await read()) throw Error("Deleted note returned");
  console.log(
    "Created, edited, restarted, trashed and deleted with independent database checks",
  );
  await button("Settings").click();
  await button("Disconnect").click();
  await button("Sign in with Google").waitFor();
  await restart();
  await button("Sign in with Google").waitFor();
  console.log("Disconnect survived reload");
  await button("Settings").click();
  await page.getByLabel("Stay signed in on this device").click();
  await page
    .getByLabel("Stay signed in on this device")
    .and(page.locator("input:not(:checked)"))
    .waitFor();
  await button("Close").click();
  page.off("popup", rejectLogin);
  await signIn("Sign in with Google");
  await page.getByTitle("Saved", { exact: true }).waitFor();
  await restart();
  await button("Sign in with Google").waitFor();
  console.log("Shared-device mode did not persist sign-in");
} catch (e) {
  throw e;
} finally {
  await browser.close();
  await server.close();
  await rm(profile, { recursive: true, force: true });
}
