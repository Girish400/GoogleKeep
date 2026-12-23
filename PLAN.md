# Folio day trip planner implementation plan
> **For agentic workers:** Superpowers scoped implementation, test first, review and verify.

**Goal** Organize a single day with timed stops, notes, a food plan, a combined budget and reusable team features.
**Architecture** A validated optional itinerary on a Folio board. Guest preview and text download work without login. Trips start owner-only. No location or routing services.
**Stack** React, Zod, Firestore, Vitest, Playwright, GitHub Pages.

- [x] Inspect baseline 22df861, active plan and current team interfaces.
- [x] Write tests for local dates, ordering, budget validation and permissions.
- [x] Integrate guest and signed-in planner, itinerary search, invitations, tasks and deletion.
- [x] Run regression, two-client and responsive checks and review.
- [x] Compare live rules, deploy reviewed changes, verify Pages and checkpoint evidence.

Rollback by reverting UI commits. Keep additive rule compatibility for saved trips. Never clear user data.

## Session request
Use Firebase Auth browser persistence with an explicit shared-device opt-out and Disconnect. Restore authenticated UID without automatically uploading guest notes. No credentials in Firestore or application-managed storage. Verify restoration, opt-out and sign-out.

VERIFIED with local Firebase emulators, a fresh browser profile, a full restart and a separate check of the production Google chooser. Release workflow succeeded.

## Sign-in repair
- [x] Check deployment, active flow and previous test coverage.
- [x] Reproduce the popup return path with local Auth, then test one-click start, cancellation, delayed results and retry.
- [x] Verify production asset loading, deployment and saved session behavior. Preserve guest drafts and the Firebase security boundary. Roll back via reviewed revert if necessary.

## Folio AI
- [ ] Check hosting, secret availability and real login access. Verify live Firestore reads for disposable records, including after restart. Repeat with local emulators for shared-device and negative cases.
- [x] Test and implement Python Agents SDK service with origin restrictions, structured suggestions, quotas, tools and sign-in isolation. Integrate notes, collaboration, trips, meals, expenses, shopping and voice into the existing React UI.
- [x] Review changes and run independent browser, rule and database checks. Deploy available services and verify live. Roll back by reverting scoped commits and disabling only the AI endpoint.
