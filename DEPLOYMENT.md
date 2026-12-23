# Operations

GitHub Pages source is GitHub Actions. The [workflow](.github/workflows/pages.yml) checks pull requests and deploys non-documentation pushes to main. For a manual deployment use Actions → Verify and deploy Folio → Run workflow on main. Only the deployment job can write Pages and mint its deployment identity. No Google credentials go to CI.

Use Node 24 and run npm ci, npm run lint, npm run typecheck, npm run test, npm run build and npm run test:e2e. Install Chromium with npx playwright install --with-deps chromium on Linux. Windows tests use installed Chrome. Run node scripts/scan.mjs against tracked files. To verify the deployed site set LIVE_URL to https://girish400.github.io/GoogleKeep/ before running browser tests in an isolated context.

Firebase project camp-planner-875b4 uses the default Firestore database in nam5. The Google provider and girish400.github.io domain are configured. src/firebase-web.json contains the public web settings. No environment secret is required. Check live rules before any future change. Preserve new unrelated rules and deploy only the reviewed Firestore rules with firebase deploy --only firestore:rules --project camp-planner-875b4. Never deploy all shared resources.

For final acceptance use a unique disposable note. Confirm Saved, reload and check the restored account. Check the same title on a second device, then edit, archive, restore, trash and remove only this record. Do not publish screenshots of personal notes.

## Collaboration release gates
Use Java 21 and Firebase CLI 15.12.0. Run `firebase emulators:exec --project demo-folio --only firestore "node tests/rules.mjs && npm run test"` to exercise role restrictions and two local SDK clients. Ordinary Vitest runs skip the emulator-specific case. Confirm active rules match the previous release before applying reviewed additions. Deploy Firestore rules before frontend changes. No live user credentials are used in Actions.

For the session smoke test use firebase emulators:exec --project demo-folio --only firestore,auth "node scripts/check-session.mjs". The Vite test harness substitutes a synthetic Google identity only for localhost.

## Local Folio AI
Run `./service/start.ps1` in PowerShell from the repository. Tested with Python 3.14. If an environment already exists, update it with `.local/ai/Scripts/python.exe -m pip install -r service/requirements.txt`. The server listens only on 127.0.0.1 port 8787. It does not start automatically at boot. Stop the foreground process with Ctrl+C. Pages hosts only the web client.

Set OPENAI_API_KEY in the local service environment or use the ignored .local/openai-key.txt file with access restricted to the current OS user. Never put the key in Vite settings. Without a key, generation is unavailable. Configure FOLIO_MODEL and FOLIO_DAILY_LIMIT before launch if desired. The default is gpt-4.1-mini and 15 requests per local day. Multiple model turns and web searches can incur charges within a request. Failed attempts count. SQLite records the daily counter only.

Open Ask Folio in the main menu on that PC. Permit local network access for Folio if prompted. The browser sends the question, selected notes and board context, local date and previous draft through the local service to OpenAI. Browser speech recognition may use a separate speech provider. The service has no Firebase credentials. Local access assumes a trusted computer and trusted sites on the allowed origins, including other paths on the same GitHub Pages host. Do not expose the port to other machines.

For local tests install pytest and httpx in the same virtual environment and run python -m pytest -q service. SDK tests simulate the Responses API transport. Use npm run test:e2e for website tests. Firebase emulators exercise full browser restarts, draft transfer and database reads. The sign-in browser test uses the local emulator popup.

For an authorized live account, open Settings, choose Start database check and wait for creation and edit verification. Close all Folio tabs and reopen in the same browser profile. In Settings choose Verify and remove test note. The check compares server and app fields, moves only the expected test note to trash and confirms deletion. Interrupted checks retain a local marker for cleanup. Modified test notes are left untouched. No passwords or tokens are written to Firestore.
