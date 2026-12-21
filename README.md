# GoogleKeep

## Folio

[Open Folio](https://girish400.github.io/GoogleKeep/) · [Actions](https://github.com/Girish400/GoogleKeep/actions) · [Verification](TEST_REPORT.md)

Sign in with Google to sync notes across devices. Choose the same account after reloading. Wait for Saved before leaving. Signed-out notes live in memory unless you enable device drafts under Settings. These copies are unencrypted and include the notebook. Disable drafts to clear the current copy. Disconnect before leaving a shared device.

Press N for a note, C for a checklist, / for search and Ctrl or Command + S for manual save in the editor. Use Settings to export JSON for backup or CSV for analysis. JSON imports add new copies after confirmation. Trash keeps notes until you confirm permanent deletion. Choose a reminder time in your local time zone. Notifications need permission and an open app. Background tabs can be throttled.

For development use Node 24, npm ci and npm run dev. Use localhost on port 5173 and verify it is an authorized Firebase Auth domain before testing live accounts. Automated tests use local fixtures. See [operations](DEPLOYMENT.md), [design](ARCHITECTURE.md), [security](SECURITY.md) and [recovery](RECOVERY.md).

## Sharing and assigning tasks

1. Sign in with Google. Open **Shared notes** → **New shared note** or use **Share a copy** on a personal note. A copy includes title, text and checklist. Personal labels, reminders and future edits remain separate.
2. Enter the Google account address under **People** and choose Editor or Viewer. The invite appears inside Folio under **Shared notes**. Send the site link yourself if needed. No email is sent.
3. Each invitee signs in with the invited Google account and chooses **Accept**. Members see each other's display names, emails and profile pictures. Only an owner can invite or remove people and delete a shared note.
4. Owners and editors can enter a task, filter people by name or email, choose one person or Unassigned, set an optional due date, and click **Add task**. Use the pencil to reassign. Viewers can be assigned but cannot change the checklist. Choose Editor for people who need to check off their work.
5. Use **My tasks**, **Assigned by me**, **Shared with me** and **Collaborators** to find work. Open the note for completion progress and the latest 100 activity entries.

Shared notes require a connection. Save title and text with **Save changes**. Assignment notifications are best effort while Folio is open. Shared data is excluded from personal exports and persistent drafts. Deleting a shared note clears its title and body and disables access to its tasks. Membership, history and task records are retained in Firestore.
