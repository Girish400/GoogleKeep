# Release verification

[Initial production workflow](https://github.com/Girish400/GoogleKeep/actions/runs/50870333029) succeeded for e47d0af. Live URL returned HTTP 200. Clean npm ci succeeded with warnings about unapproved optional dependency install scripts. Lint, typecheck, build, limited credential scan and npm audit passed. No known npm vulnerabilities reported. The initial JS measured 134.51 kB compressed. The deferred Firebase chunk exceeded Vite's 500 kB warning threshold.

Local Vitest ran 23 passing checks including mock auth denial, login and session loss, model import and CSV checks, draft clearing, sync conflicts, mocked Firestore transactions and UI. Logic coverage measured 89.14% lines, 80% branches. Playwright passed 3 widths locally and on Pages (360, 820 and 1440). Tests verified note and checklist editing, colors, pinning, search, escaped markup, service worker readiness, guest refresh and document width. [Mobile](docs/mobile.png) and [desktop](docs/desktop.png) show synthetic guest data.

Lighthouse 13.9.1 measured 100 performance and 100 accessibility on one signed-out production run. Scores vary. No physical phone or assistive technology certification.

The Google popup reached accounts.google.com and cancellation returned to Folio. Firebase CLI authentication separately verified the temporary document lifecycle and absence after cleanup. Unauthenticated read returned 403. Administrator checks bypass client rules. The owner confirmed Google login. Live signed-in client persistence and cross-device verification remain pending.

[Latest deployed release](https://github.com/Girish400/GoogleKeep/actions/runs/50871217851) passed CI and publication. Production guest draft opt-in, offline reload and clearing passed independently. Lighthouse measured first and largest contentful paint at 0.9 seconds, zero blocking time and zero layout shift.

## 1.1 release candidate
Clean install, lint, type checks, build and npm audit passed with zero known vulnerabilities. The deferred Firebase bundle still triggers the 500 kB size warning. Java 21 and Firebase CLI 15.12.0 ran the isolated demo-folio emulator. The dedicated authorization suite and all 35 Vitest tests passed, including two Firebase SDK clients accepting, editing, assigning, receiving alerts, completing, revoking access and deleting. The three local Playwright regressions passed. Separately inspected synthetic signed-in UI at widths 360, 820 and 1440. No real collaborator was contacted.
