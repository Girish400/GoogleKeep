# Recovery

If synchronization fails, keep the tab open and export JSON to a trusted device. Check connectivity, sign in with the original account and use Retry. If a conflict appears, choose which edit to keep. Before a large import make a backup. Import assigns fresh IDs, so importing twice creates duplicates. To recover a deleted note use Trash and Restore. Permanent deletion requires an existing backup to recover.

For deployment rollback, identify the last green workflow and its commit. Revert the faulty change with git revert on a reviewed branch and merge through normal protections. Watch Pages and verify the published assets. Before the first good release, disable Pages if necessary. Do not force-push or delete Firestore data. Close old tabs to let an updated service worker activate.

Rules have a separate deployment cycle. Compare the active Firestore rules with the last safe revision and preserve unrelated paths. Deploy reviewed rules to the selected project only. If privacy is compromised deny access to folioUsers until ownership tests pass. Never reset the shared project.

## Collaboration rollback
Revert the 1.1 application changes via Git and redeploy Pages if needed. If team access must be suspended, preserve current unrelated rules and deny only the new sharing paths. The pre-sharing baseline is 9aeb382. Never delete shared records to roll back. Retain in-memory edits before refreshing.

## Folio AI
For 07198ea, stop the local Python server if generation needs to be disabled. Revert the scoped release via a reviewed commit to restore the prior website. No rules migration is required. Keep the original browser profile for interrupted database checks and return to Settings to clean up the test note. Never remove unrelated notes. Start the service again with service/start.ps1 when needed.
