# Folio Implementation Plan
> **For agentic workers:** Use superpowers:subagent-driven-development with scoped file ownership and isolated tests.

**Goal** Deliver a private personal notebook at /GoogleKeep/ backed by the specified spreadsheet.
**Architecture** React state, typed domain, three-way reconciliation, GIS Picker and Sheets v4.
**Tech stack** Strict TypeScript, Vite, Tailwind, Vitest, Playwright, Pages.

- [x] Check origin, baseline and access. Preserve README.
- [ ] Lock dependencies and run red domain and browser tests.
- [ ] Build src/model.ts, src/sheets.ts and tests for schema, retries, conflicts and CRUD.
- [ ] Build src/App.tsx and CSS. Exercise keyboard, cards, workflows and narrow screens.
- [ ] Wire auth, sync, draft privacy and PWA. Review boundary and round trips.
- [ ] Run clean install, lint, types, tests, build, browser and audit. Review diff.
- [ ] Push main, enable Actions Pages and verify assets. Only test live persistence after restricted sharing and OAuth consent. Use a unique disposable note and verify reload, edit, archive, trash, restore and cleanup.

Rollback via revert of release commits and redeploy. Never roll back by clearing a sheet.
