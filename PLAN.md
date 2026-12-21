# Folio collaboration implementation plan
> **For agentic workers:** Use Superpowers scoped implementation, TDD, independent review and verification.

**Goal** Keep every existing personal record private and add invitation-only shared workspaces for Google users.
**Architecture** Per-note Firestore memberships, in-app email invitations, version-checked edits, one assignee per task and append-only activity.
**Tech stack** React, TypeScript, Firebase Auth and Firestore, emulator tests and Pages.

- [x] Confirm baseline 9aeb382 and existing private rules.
- [x] Implement and exercise board, invitation, activity, membership and task permissions in emulator.
- [x] Build realtime data layer, UI, navigation and private note sharing as explicit copy.
- [x] Test role matrix, conflicts, assignment, alerts and mobile layout. Review and scan.
- [ ] Compare active rules before additive release. Deploy rules and publish CI-verified build.
- [ ] Verify Pages, document evidence and limitations.

Rollback by reverting the UI deployment. Restrict access to the new paths if needed. Never remove data or change unrelated project services.
