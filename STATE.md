# Folio 1.2 — published

- VERIFIED release 7963ca64b06753cee98bf25de94f73f8658a0c69 deployed via [Actions](https://github.com/Girish400/GoogleKeep/actions/runs/51088025625).
- Completed day trips, food plans, downloadable itineraries, budget totals, invitation-based sharing and remembered sign-in with shared-device opt-out.
- Build, types, lint, audit and 43 Vitest checks passed. Firestore rules verified. Six live browser tests, Google chooser cancellation and offline draft smoke tests passed.
- VERIFIED account, trip and meal restored after restart in Firebase emulators. No Google or Firebase credentials stored in Firestore. UNKNOWN account restoration on the real owner's device.
- No release blockers. Next optional verification is a real account browser restart on a trusted device. Preserve current records and rules during rollback. See PLAN.md, TEST_REPORT.md and RECOVERY.md.

## Sign-in diagnosis
User reports repeated clicks and a stalled account chooser. Baseline c4a07b3, live application 7963ca6. Local popup and login hint checks passed. Next publish the scoped fix, verify live and record the release.
