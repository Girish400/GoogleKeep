# Release verification

[Initial production workflow](https://github.com/Girish400/GoogleKeep/actions/runs/50870333029) succeeded for e47d0af. Live URL returned HTTP 200. Clean npm ci succeeded with warnings about unapproved optional dependency install scripts. Lint, typecheck, build, limited credential scan and npm audit passed. No known npm vulnerabilities reported. The initial JS measured 134.51 kB compressed. The deferred Firebase chunk exceeded Vite's 500 kB warning threshold.

Local Vitest ran 23 passing checks including mock auth denial, login and session loss, model import and CSV checks, draft clearing, sync conflicts, mocked Firestore transactions and UI. Logic coverage measured 89.14% lines, 80% branches. Playwright passed 3 widths locally and on Pages (360, 820 and 1440). Tests verified note and checklist editing, colors, pinning, search, escaped markup, service worker readiness, guest refresh and document width. [Mobile](docs/mobile.png) and [desktop](docs/desktop.png) show synthetic guest data.

Lighthouse 13.9.1 measured 100 performance and 100 accessibility on one signed-out production run. Scores vary. No physical phone or assistive technology certification.

The Google popup reached accounts.google.com and cancellation returned to Folio. Firebase CLI authentication separately verified the temporary document lifecycle and absence after cleanup. Unauthenticated read returned 403. Administrator checks bypass client rules. The owner confirmed Google login. Live signed-in client persistence and cross-device verification remain pending.

[Latest deployed release](https://github.com/Girish400/GoogleKeep/actions/runs/50871217851) passed CI and publication. Production guest draft opt-in, offline reload and clearing passed independently. Lighthouse measured first and largest contentful paint at 0.9 seconds, zero blocking time and zero layout shift.

## 1.1 release candidate
Clean install, lint, type checks, build and npm audit passed with zero known vulnerabilities. The deferred Firebase bundle still triggers the 500 kB size warning. Java 21 and Firebase CLI 15.12.0 ran the isolated demo-folio emulator. The dedicated authorization suite and all 35 Vitest tests passed, including two Firebase SDK clients accepting, editing, assigning, receiving alerts, completing, revoking access and deleting. The three local Playwright regressions passed. Separately inspected synthetic signed-in UI at widths 360, 820 and 1440. No real collaborator was contacted.

## 1.1 production verification

[Workflow 50874504463](https://github.com/Girish400/GoogleKeep/actions/runs/50874504463) published application 53874a6. Confirmed the deployed worker referenced a retrievable collaboration bundle with the membership and invitation collections. Signed-out Playwright passed on Pages at 360, 820 and 1440 px. The Google account chooser opened and cancellation was handled. Live rules matched the local release and anonymous reads of private notes, boards, invites and seats returned HTTP 403.

Two isolated Chrome sessions at desktop and phone widths used the local Firestore emulator and simulated verified Google profiles. Verified an owner could invite an editor and assign a dated task. Completion propagated back to the owner. My tasks retained completion on a fresh page load. Revoking access removed the task from the editor's screen.

To repeat with two consenting Google accounts on production, create a disposable shared note, invite an editor via their exact Google email and accept under Shared notes. Assign a task, complete it as editor, reload and check the restored account. Confirm completion on both devices, remove the editor and verify revocation. Remove only that disposable note. This live two-account scenario remains unverified.

## 1.2 day trips and remembered sessions

Local checks passed for 43 Vitest tests with the emulator running, the separate rules suite, six Playwright cases, ESLint, type checking, build and the dependency audit. Selected logic line coverage was 90.37%. The deferred Firestore chunk still triggers a Vite size warning. Two synthetic clients shared and edited a meal, checked concurrent edit rejection and verified revocation.

The local Google identity simulation used the Firebase Auth and Firestore emulators. A guest plan survived sign-in, explicit save, page reload and a full Chrome restart in the same temporary profile. Disconnect and opting out of persistence prevented automatic login. These are emulator results. Real-account restoration on the owner's device remains unverified.

[Folio 1.2 production run](https://github.com/Girish400/GoogleKeep/actions/runs/51088025625) passed. Six production cases passed at 360, 820 and 1440 px, including food, the combined budget and text download. Google chooser and cancellation passed. Offline reload and clearing passed for personal guest drafts.

## Sign-in recovery
[Deployment 15487b9](https://github.com/Girish400/GoogleKeep/actions/runs/51091278253) passed. The local Auth emulator now exercises both popup flows without substituting a credential. Verified trip and meal restoration, sign-out and shared-device opt-out. Production Chrome opened Google on one click, disabled duplicate attempts, recovered from cancellation and sent a synthetic login hint to Google from Use email in the same tab. All six live browser tests passed. No actual Google account was selected.

## Folio AI and session verification

[Deployment checks](https://github.com/Girish400/GoogleKeep/actions/runs/51418605072) passed at 07198ea. Python used a real OpenAI Agents SDK runner with mocked model transport. Three Python checks passed including daily limits and blocked origins. No paid model calls, live search or actual microphone transcription were tested. Browser voice input used a synthetic transcript. Verified the no-key response using the running service from the published site. Chrome required local network permission.

45 app tests and the rules suite passed with Firebase emulators. A temporary persistent Chrome profile closed fully and reopened for each persistence check. A second Firestore REST client confirmed creation, updates, trash and deletion in the emulator. The entire edited document matched across restart. Trip, meal and simulated AI task changes persisted. Disconnect and disabling remembered login prevented restoration. The live website passed eight Playwright cases and the Google chooser and retry checks. Automated real Google sign-in was blocked. The production Settings check uses direct Firestore server reads and a separate browser session after reopening.
