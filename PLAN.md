# Folio Implementation Plan
> **For agentic workers:** Use Superpowers scoped implementation, independent review and verification.

**Goal** A private personal notebook on GitHub Pages.
**Architecture** React, Firebase Google sign-in, per-user Firestore transactions and three-way merge.
**Tech stack** TypeScript, Vite, Tailwind, Vitest, Playwright and Pages.

- [x] Check origin, baseline and permissions. Preserve README.
- [x] Lock dependencies and run red tests.
- [x] Apply approved Firebase fallback. Validate schema, rules, authorization flags, retries and CRUD.
- [x] Build editor, search, checklists, layouts, reminders and exchange tools.
- [x] Verify draft privacy, recovery, conflict handling, build, browser, audit and review.
- [x] Push main, enable Actions Pages, verify deployment, measure Lighthouse and capture screenshots.
- [ ] Complete owner Google consent. Create a disposable note, verify reload, edit, archive, trash, restore and cleanup under the actual user.

Rollback via reviewed revert and redeploy. Never clear shared data.
