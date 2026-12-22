# Design and data contract

The static Vite build runs under /GoogleKeep/. App.tsx renders notes, navigation, editor and filters. model.ts validates strict JSON, handles timestamps and protects CSV cells. main.tsx binds Google popup authentication and browser events to Session. Firebase loads Firestore when a user signs in. No Sheets connector or spreadsheet writes are needed under the approved fallback.

Firestore v1 uses one document per note at folioUsers/{uid}/notes/{uuid}. The schema in src/model.ts includes title, text, color, checklist flag, ordered items with UUIDs, status flags, UTC creation and update timestamps, reminder, version and assigned labels. The labels array at folioUsers/{uid}/settings/labels is shared within that account. Position in each items array determines order. Release changes must preserve older records or introduce an explicit migration with backup before tightening rules.

Two server-confirmed listeners feed a three-way merge against the last acknowledged data. Local changes update immediately. After 850 ms idle a transaction checks touched documents and saves only the changes. Concurrent edits prompt for local or remote preference. Retry is bounded with jitter. Reconnect reopens listeners. Each subscription reads the notebook, so large collections increase latency and Firestore read costs. A single change set is limited to 400 notes or 6 MB. Each notebook supports 100 labels. Each note supports 100 items. Monitor [Firestore usage](https://firebase.google.com/docs/firestore/quotas).

The service worker precaches only known app-shell assets under a content-derived cache name. Install from a supported browser menu. Reload online after updates. Folio listens to Firebase Auth at startup and restores the signed-in account when available. A lost or changed identity closes the previous subscriptions.

## Collaboration 1.1

The teamStore adapter watches folioSeats by uid and folioInvites by verified lowercased email. Each folioBoards/{uuid} has individual tasks and history subcollections. Membership lives in one folioSeats/{uuid}_{uid} document per person. There is no fixed collaborator count in the UI. Reads and subscriptions grow with the number of shared notes, members, tasks and events. Monitor Firestore quotas. Deleting a note also cancels loaded invitations in the same transaction, subject to Firestore batch limits.

Acceptance atomically consumes an invite, creates a seat and records the join. Only server-confirmed seats start board subscriptions. Permission loss clears local board state. Users retain their private notebook when sharing a separate snapshot. A task stores a single assignee UID or the empty string. Rules validate the assignment against current membership and enforce who assigned and completed the item. Transaction reads compare the displayed document timestamp to reject concurrent changes. Refresh and reapply edits after a conflict.

## Itineraries
Day trips are boards with an optional trip map. Title and content hold the trip name and notes. The map stores local date, origin, currency, budget, timed stops and meals. Firestore enforces the map shape and list bounds. Zod checks each row. A trip cannot be converted to a plain board by an editor. Deletion clears the trip map along with the title and text. No existing record migration is required.
