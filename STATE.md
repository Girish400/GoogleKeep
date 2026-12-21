# Production verification

- Completed Folio 1.0.0 on GitHub Pages. User confirmed Google login. Firebase admin lifecycle and anonymous read denial verified.
- Last verified working release 6a9a006aebf9cfb5c28fab06d67327f3b279c0dd on main.
- Build VERIFIED. Clean install, lint, types, limited credential scan and audit passed. Deferred Firestore bundle size warning remains.
- Tests VERIFIED. 23 Vitest tests, 3 Playwright layouts locally and on production, offline draft reload and clear. Single Lighthouse run scored 100 performance and 100 accessibility.
- Deployment VERIFIED. [Workflow](https://github.com/Girish400/GoogleKeep/actions/runs/50871217851) passed, HTTP 200.
- Pending browser-created record verification after login and across devices. The Windows controller failed to start with 0x8007000F. Next check only the designated synthetic note, then confirm cleanup. Never inspect unrelated notes.
- Recovery in RECOVERY.md. Keep commits and active rules intact.
