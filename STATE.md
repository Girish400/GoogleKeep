# Folio 1.2 — published

- VERIFIED release 15487b9bb240976cdd105f78aa94dcf5d54f5bde deployed via [Actions](https://github.com/Girish400/GoogleKeep/actions/runs/51091278253).
- Completed day trips, food plans, downloadable itineraries, budget totals, invitation-based sharing and remembered sign-in with shared-device opt-out.
- Build, types, lint, audit and 43 Vitest checks passed. Firestore rules verified. Six live browser tests, Google chooser cancellation and offline draft smoke tests passed.
- VERIFIED account, trip and meal restored after restart in Firebase emulators. No Google or Firebase credentials stored in Firestore. UNKNOWN account restoration on the real owner's device.
- No release blockers. Next optional verification is a real account browser restart on a trusted device. Preserve current records and rules during rollback. See PLAN.md, TEST_REPORT.md and RECOVERY.md.

## Sign-in diagnosis
User reports repeated clicks and a stalled account chooser. Baseline c4a07b3, live application 7963ca6. VERIFIED Use email deployed. Live Chrome reached Google on first click and passed a test email hint on retry after cancellation. UNKNOWN whether Google's chooser responds on the original device.

## Folio AI and data integrity
In progress from 899fa46. Scope covers sections 1–6. One authorized real account, disposable records only.

Local checks passed. Local Python service on 127.0.0.1 port 8787 without a key by request. Live real-account check still pending because Google blocked the automated Chrome profile.
