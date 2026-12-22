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
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "chrome" : undefined,
});
const page = await browser.newPage();
page.setDefaultTimeout(15000);
page.on("pageerror", (e) => console.log(e.message));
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
  await page.reload();
  await page.getByTitle("Saved").waitFor();
  await button("Day trips").click();
  await button("Garden day").click();
  await page.getByText("Picnic lunch", { exact: true }).waitFor();
  console.log("Restored without popup after reload, including meal");
  await button("Settings").click();
  await button("Disconnect").click();
  await button("Sign in with Google").waitFor();
  await page.reload();
  await button("Sign in with Google").waitFor();
  console.log("Disconnect survived reload");
  await button("Settings").click();
  await page.getByLabel("Stay signed in on this device").click();
  await page
    .getByLabel("Stay signed in on this device")
    .and(page.locator("input:not(:checked)"))
    .waitFor();
  await button("Close").click();
  await signIn("Sign in with Google");
  await page.getByTitle("Saved").waitFor();
  await page.reload();
  await button("Sign in with Google").waitFor();
  console.log("Shared-device mode did not persist sign-in");
} catch (e) {
  throw e;
} finally {
  await browser.close();
  await server.close();
}
