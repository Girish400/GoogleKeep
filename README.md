# Folio — notes, shared tasks and day trips

[Open Folio](https://girish400.github.io/GoogleKeep/) · [Check your saved data](https://girish400.github.io/GoogleKeep/#verify) · [Test report](TEST_REPORT.md) · [GitHub Actions](https://github.com/Girish400/GoogleKeep/actions)

Folio is a web app for keeping personal notes, assigning work to a group and planning a day out together. A trip can hold the itinerary, meals, budget, packing tasks and the people responsible for them.

| To get started | What you need |
| --- | --- |
| Write a note, make a checklist or preview and download a day trip | Open Folio in a browser. Guest work stays in memory by default. |
| Sync across devices, save trips, invite people and assign tasks | Sign in with Google and wait for **Saved** before leaving. |
| Generate suggestions with **Ask Folio** | Run the local Python service on the same computer and configure an OpenAI API key. [Setup instructions](#ask-folio) |

## Feature guide

- [Personal notes and checklists](#personal-notes-and-checklists)
- [Search, organization and appearance](#search-organization-and-appearance)
- [Reminders and notifications](#reminders-and-notifications)
- [Shared notes, people and tasks](#shared-notes-people-and-tasks)
- [Day trips, food and budgets](#day-trips-food-and-budgets)
- [Ask Folio](#ask-folio)
- [Sign-in, sync and backups](#sign-in-sync-and-backups)
- [Verify a saved session and its data](#verify-a-saved-session-and-its-data)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Development and testing](#development-and-testing)

## Personal notes and checklists

- Create, edit and duplicate notes. The editor shows character count and creation and edit times.
- Convert a text note to a checklist or a checklist back to text.
- Add, edit, reorder and remove checklist items. Check off or reopen items directly on a note card or in the editor. Track completion counts and keep checked items together at the bottom. Each checklist supports up to 100 items.
- Pin important notes, archive and unarchive them, or move them to **Trash**. Use **Undo** after a move or restore a note from Trash later.
- Trash keeps notes until you confirm **Delete forever**. Permanent deletion has no undo.

## Search, organization and appearance

- Search titles, text, checklist items and labels. Search ignores case and highlights matches. Search from **Trash** to find deleted notes.
- Create, rename, assign and delete up to 100 labels of 60 characters each. Combine multiple labels and filter by any of eight note colors. See the result count and clear filters together.
- Browse **Notes**, **Recent**, **Reminders**, **Archived** and **Trash**. Recent shows the ten most recently edited active notes.
- Sort by last modification or creation date, switch between grid and list views, and collapse the sidebar or open the mobile menu.
- Choose system, light or dark appearance in **Settings**. Supporting browsers can install Folio as a standalone web app.

## Reminders and notifications

Set a local date and time on a personal note, reschedule it or dismiss it. **Reminders** orders notes by reminder time. Enable browser notifications in **Settings** for due reminders and assignment alerts. Keep Folio open. Background tabs may delay alerts, and assignments are also visible under **My tasks**.

## Shared notes, people and tasks

1. Sign in and choose **Shared notes → New shared note**, or choose **Share a copy** on a personal note. A copy includes the title, text and checklist. Personal labels, reminders and subsequent edits stay separate.
2. Under **People**, invite a Google account by email and choose **Editor** or **Viewer**. Folio delivers the invitation inside the app. No invitation email is sent.
3. The recipient signs in with the invited account and chooses **Accept** or **Decline**. Members can see each other's display names, email addresses and available profile pictures.
4. Select **Save changes** after editing shared text. Shared work requires a connection.

| Role | Permissions |
| --- | --- |
| Owner | Edit content and tasks, invite people, cancel pending invitations, remove members and delete the shared note or trip. |
| Editor | Edit shared content, create and assign tasks, reassign them, mark them complete or reopen them, and delete tasks. |
| Viewer | Read the plan and its tasks. A viewer can be assigned a task but needs editor access to mark it complete. |

**Task management**

- Find a collaborator by name or email. Give each task one assignee or leave it **Unassigned**. Add an optional due date and use the pencil to make changes.
- Browse **Shared with me**, **My tasks**, **Assigned by me** and **Collaborators**. Search within shared views to find work and people.
- Track completion progress, who assigned or completed work, and the latest 100 activity entries for each shared note or trip.

Deleting a shared note or trip clears its title, text and itinerary and removes access through the note. Firestore retains membership, task and activity records.

## Day trips, food and budgets

Open **Day trips**. Guests can plan, preview and download a plain-text itinerary. To keep a guest trip, sign in before closing the tab, review the transferred draft and choose **Save trip**. Signed-in users can also start with **New trip**.

| Feature | What you can do |
| --- | --- |
| Itinerary | Set a title, date and starting point. Add 1–30 timed stops with places, details and costs. Include travel or packing notes. |
| Food plan | Add up to 15 meals for breakfast, lunch, dinner, snacks, drinks or other needs. Record the time, menu, location, dietary notes and cost. |
| Budget | Choose USD, EUR, GBP, INR, CAD or AUD. Set an optional budget and see the combined stop and meal total, remaining funds or overspending. Count each expense once. |
| Preview and download | Review stops and meals in time order and download the itinerary with costs and budget details. |
| Group planning | Saved trips start with the owner. Invite people, assign preparation tasks, edit the plan and follow activity. All members can see dietary notes. |

## Ask Folio

Open **Ask Folio** in the sidebar. Type a question or use **Dictate** in a compatible browser. Expand **Include notes or a shared plan** to choose up to 14 personal notes and one shared plan. No notes are selected by default. Ask follow-up questions about the previous draft or choose **Start over**.

| Assistant feature | What you can ask for |
| --- | --- |
| Notes and search | Summaries, answers across selected notes, possible duplicates, labels, reminders and action checklists. |
| Trip planning | Timed itineraries, attractions, packing lists, responsibilities and revised plans when dates or headcounts change. Optional web search can return source links. |
| Food and shopping | Menus, portions for adults and children, dietary preferences, allergy considerations, preparation schedules and grocery quantities. |
| Expenses | Cost estimates, equal shares per person, spending summaries and ways to stay within budget. |
| Collaboration | Meeting actions, proposed assignments, overdue and unassigned work, workload suggestions and on-demand daily or weekly summaries. |
| Voice | Dictate a question or choose **Read aloud** for a response in a supported browser. |

Review the draft before choosing **Save as note**, **Save checklist**, **Create trip**, **Update selected trip** or **Add task**. Available actions depend on the response and your access. Updating a shared trip replaces its itinerary, meals, budget and notes after confirmation. Check travel details, prices, portions and allergy information with the relevant providers.

### Run the AI service

GitHub Pages hosts the web client. The Python service uses the [OpenAI Agents SDK](https://github.com/openai/openai-agents-python) and listens on `127.0.0.1:8787`. Each computer using generation needs its own running service. Notes, login, sharing and manual planning work independently.

1. Install Python 3.14 and clone the repository. Configure `OPENAI_API_KEY` in the service environment or use the ignored `.local/openai-key.txt` file with access limited to your OS account. Keep keys out of frontend settings and commits.
2. From the repository root, run `./service/start.ps1` in PowerShell. The script creates a local virtual environment on first use. Restart it after rebooting the computer.
3. Open Folio on that computer and allow local network access if prompted. Without a key, the service reports that generation is unavailable.

The default model is `gpt-4.1-mini`. Set `FOLIO_MODEL` or `FOLIO_DAILY_LIMIT` before starting the service to change the defaults. The default limit is 15 requests per local day. Failed generation attempts count. One request can involve multiple model calls or web searches, so the limit does not cap spending.

**Data flow.** The local service forwards your question, selected content, relevant member names and tasks, local date and previous draft to OpenAI. Browser dictation may use a separate speech provider. The service stores daily usage counts in SQLite and has no Firebase credentials. Keep the service on a trusted computer. See [deployment and local service details](DEPLOYMENT.md#local-folio-ai).

## Sign-in, sync and backups

- **Google sign-in.** If the account chooser stalls, close it, choose **Use email**, enter your Google account address and select **Continue with Google**. Google handles authentication.
- **Remembered sessions.** Firebase Authentication remembers the account in the same browser profile by default. On a shared computer, turn off **Settings → Stay signed in on this device** and use **Disconnect** when finished. Clearing browser data, privacy restrictions or an expired session can require another login. Folio does not copy login credentials into Firestore.
- **Cloud sync.** Personal notes and labels sync through Firestore. Watch the status, wait for **Saved** and use **Retry** if needed. If changes conflict, back up JSON first, then choose **Keep local** or **Keep remote**.
- **Offline use.** The service worker caches the app shell. **Keep drafts on this device** stores an unencrypted copy of the personal notebook in that browser. Disable it to clear the current copy. Avoid this option on shared devices. When signing in, you can transfer guest notes after confirmation.
- **Backup and import.** In **Settings → Backup & transfer**, export JSON for backup or CSV for analysis. Import a Folio JSON file to add new copies and merge labels after confirmation. Shared notes and trips are excluded from personal exports and device drafts.

## Verify a saved session and its data

Use the [database check](https://girish400.github.io/GoogleKeep/#verify) with a signed-in account. This check creates one temporary note in that account.

1. Wait for **Saved**, then choose **Settings → Start database check**. Folio creates and edits the test note and reads each version directly from Firestore.
2. Leave the test note unchanged. Close all Folio tabs and reopen Folio in the same browser profile.
3. Choose **Settings → Verify and remove test note**. Folio compares the reopened note with the expected fields and server record, checks trash and permanent deletion, and reports whether the session was restored or a new login was required.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `N` / `C` | Create a note or checklist in the personal notebook |
| `/` or `Ctrl/Command + K` | Focus search |
| `Ctrl/Command + S` | Request a save in the note editor |
| `Enter` in a checklist item | Add an item |
| `Esc` | Close a dialog, menu or filter panel |

## Development and testing

The web client uses React, TypeScript, Vite, Firebase Authentication and Cloud Firestore. The local AI service uses Python, FastAPI and the OpenAI Agents SDK.

Use Node.js 24. Run the following from the repository root.

```sh
npm ci
npm run dev
```

For local Google sign-in, verify that Firebase Authentication authorizes `localhost`. The development server defaults to port 5173.

| Check | Command |
| --- | --- |
| Lint and type checking | `npm run lint` and `npm run typecheck` |
| Unit tests | `npm run test` |
| Production build and browser tests | `npm run build` and `npm run test:e2e` |
| Firestore rules and collaboration | `firebase emulators:exec --project demo-folio --only firestore "node tests/rules.mjs && npm run test"` |
| Popup login, full browser restarts and database reads | `firebase emulators:exec --project demo-folio --only firestore,auth "node scripts/check-session.mjs"` |
| Python service with simulated model replies | Install `service/requirements.txt`, `pytest` and `httpx` in the virtual environment, then run `python -m pytest -q service` |

The automated session tests use Firebase emulators. They cannot establish that a particular Google account or browser will restore a live session. Use the in-app check above for that. The SDK tests simulate OpenAI responses and do not require a paid request.

[Architecture](ARCHITECTURE.md) · [Deployment and prerequisites](DEPLOYMENT.md) · [Security](SECURITY.md) · [Recovery](RECOVERY.md) · [Test report](TEST_REPORT.md) · [Release workflow](.github/workflows/pages.yml)
