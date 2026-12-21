# Design and data contract

The static Vite build runs under /GoogleKeep/. App.tsx renders notes, navigation, editor and filters. model.ts validates strict JSON, handles timestamps and protects CSV cells. main.tsx binds Google popup authentication and browser events to Session. Firebase loads Firestore when a user signs in. No Sheets connector or spreadsheet writes are needed under the approved fallback.

Firestore v1 uses one document per note at folioUsers/{uid}/notes/{uuid}. The schema in src/model.ts includes title, text, color, checklist flag, ordered items with UUIDs, status flags, UTC creation and update timestamps, reminder, version and assigned labels. The labels array at folioUsers/{uid}/settings/labels is shared within that account. Position in each items array determines order. Release changes must preserve older records or introduce an explicit migration with backup before tightening rules.

Two server-confirmed listeners feed a three-way merge against the last acknowledged data. Local changes update immediately. After 850 ms idle a transaction checks touched documents and saves only the changes. Concurrent edits prompt for local or remote preference. Retry is bounded with jitter. Reconnect reopens listeners. Each subscription reads the notebook, so large collections increase latency and Firestore read costs. A single change set is limited to 400 notes or 6 MB. Each notebook supports 100 labels. Each note supports 100 items. Monitor [Firestore usage](https://firebase.google.com/docs/firestore/quotas).

The service worker precaches only known app-shell assets under a content-derived cache name. Install from a supported browser menu. Reload online after updates. Signed-in data requires reauthentication after a full reload.
