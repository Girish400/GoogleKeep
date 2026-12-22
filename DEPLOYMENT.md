# Operations

GitHub Pages source is GitHub Actions. The [workflow](.github/workflows/pages.yml) checks pull requests and deploys non-documentation pushes to main. For a manual deployment use Actions → Verify and deploy Folio → Run workflow on main. Only the deployment job can write Pages and mint its deployment identity. No Google credentials go to CI.

Use Node 24 and run npm ci, npm run lint, npm run typecheck, npm run test, npm run build and npm run test:e2e. Install Chromium with npx playwright install --with-deps chromium on Linux. Windows tests use installed Chrome. Run node scripts/scan.mjs against tracked files. To verify the deployed site set LIVE_URL to https://girish400.github.io/GoogleKeep/ before running browser tests in an isolated context.

Firebase project camp-planner-875b4 uses the default Firestore database in nam5. The Google provider and girish400.github.io domain are configured. src/firebase-web.json contains the public web settings. No environment secret is required. Check live rules before any future change. Preserve new unrelated rules and deploy only the reviewed Firestore rules with firebase deploy --only firestore:rules --project camp-planner-875b4. Never deploy all shared resources.

For final acceptance use a unique disposable note. Confirm Saved, reload and check the restored account. Check the same title on a second device, then edit, archive, restore, trash and remove only this record. Do not publish screenshots of personal notes.

## Collaboration release gates
Use Java 21 and Firebase CLI 15.12.0. Run `firebase emulators:exec --project demo-folio --only firestore "node tests/rules.mjs && npm run test"` to exercise role restrictions and two local SDK clients. Ordinary Vitest runs skip the emulator-specific case. Confirm active rules match the previous release before applying reviewed additions. Deploy Firestore rules before frontend changes. No live user credentials are used in Actions.

For the session smoke test use firebase emulators:exec --project demo-folio --only firestore,auth "node scripts/check-session.mjs". The Vite test harness substitutes a synthetic Google identity only for localhost.
