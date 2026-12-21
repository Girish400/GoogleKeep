# Evidence
1. Cloned README-only main 7244465. GitHub admin verified. Windows sandbox failed 0x8007000F, used reviewed commands. RTK 1.4 log and Headroom 0.46 offline inventory succeeded. Superpowers and Ponytail used.
2. Sheets query returned an error. Project quota blocked a new Firebase project. Owner selected camp-planner-875b4. Verified no Firestore database or rules release before provisioning. Created Folio web app and default nam5 database. Google provider and Pages domain enabled. Deployed rules. Anonymous read 403.
3. Unique admin probe 54991a4c-26e7-48b7-bed8-736a2c1381aa passed Firestore readback, edit, archive/unarchive, trash/restore and cleanup (404).
4. Corrected UI tests, conflict guard, draft quota and multi-tab privacy, import limits and retained label race. All local gates passed. Vite warned on deferred Firestore chunk.
5. Production runs 50870333029, 50871063551 and 50871217851 green. Main matched release 6a9a006. Signed-out tests passed on live mobile, tablet and desktop layouts. Offline draft reload and clearing passed. Google chooser and cancellation verified independently. Owner reported login succeeded.
6. Browser controller unavailable due to Windows launcher error. Collection group query returned HTTP 400, so check only the synthetic title inside Folio user paths. Browser write confirmation pending.

## Collaboration 1.1
Baseline 9aeb382 verified against live rules before rollout. RTK summarized Git log. Offline Headroom processed public dependency inventory. Superpowers scoped tests and independent review identified inviter spoofing, viewer activity and revoked access risks. Emulator first reproduced early listener subscription and stale revoked UI, then verified server-confirmed membership and clearing denied views. Local synthetic responsive fixtures fit 360, 820 and 1440 px. Rechecking full gates before deployment.

### Release 53874a6 — VERIFIED
All 35 Vitest checks passed with emulator, plus the authorization suite and three local and production Playwright layouts. Synthetic two-browser test initially hit fixture CSP, mixed-case identity and premature checkbox assertions. Corrected the fixture to permit only localhost in the test page, normalize via the app profile helper and wait for acknowledgement. Owner and editor scenarios then passed through reload and revocation. Production CSP remained restricted. Active rules matched before and after deployment. Four anonymous reads denied. GitHub Actions 50874504463 completed successfully. Live teamStore asset verified. Two real Google accounts have not been tested together.
