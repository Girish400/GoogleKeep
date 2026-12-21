# GoogleKeep

## Folio

[Open Folio](https://girish400.github.io/GoogleKeep/) · [Actions](https://github.com/Girish400/GoogleKeep/actions) · [Verification](TEST_REPORT.md)

Sign in with Google to sync notes across devices. Choose the same account after reloading. Wait for Saved before leaving. Signed-out notes live in memory unless you enable device drafts under Settings. These copies are unencrypted and include the notebook. Disable drafts to clear the current copy. Disconnect before leaving a shared device.

Press N for a note, C for a checklist, / for search and Ctrl or Command + S for manual save in the editor. Use Settings to export JSON for backup or CSV for analysis. JSON imports add new copies after confirmation. Trash keeps notes until you confirm permanent deletion. Choose a reminder time in your local time zone. Notifications need permission and an open app. Background tabs can be throttled.

For development use Node 24, npm ci and npm run dev. Use localhost on port 5173 and verify it is an authorized Firebase Auth domain before testing live accounts. Automated tests use local fixtures. See [operations](DEPLOYMENT.md), [design](ARCHITECTURE.md), [security](SECURITY.md) and [recovery](RECOVERY.md).
