# Decisions
The anonymous Sheets query returned an error and no authorized Sheets client was supplied. Public sharing was permitted but cannot replace authenticated API writes. Use the approved Firebase fallback. A new project hit Google's project quota. Owner selected camp-planner-875b4. Isolate data under folioUsers and preserve existing apps and configuration.

## 1.1 sharing
An explicit shared copy avoids exposing edits to an existing private note. Google account email addresses route in-app invitations without a mail provider or public user directory. Members must accept before assignment. UIDs identify people independently of display names. Viewers may receive assignments but an editor or owner must mark them complete. The owner can remove and reinvite with a different role.

## Day trips and food
Keep personal notes unchanged. Trips are owner-only Folio boards until explicitly shared. Guest planning is in memory, with a local text download. Each meal includes time, meal type, menu, place, dietary notes and cost. Trips combine stop and meal costs in one currency. No external mapping, location or food services.

## Remembered login
Firebase Authentication owns per-browser Google sessions through IndexedDB, with memory-only mode on shared devices or unavailable storage. The only localStorage sign-in preference is on or off. No reusable login credentials are copied into Firestore. Firestore stores itinerary data and membership under existing owner permissions.

## Google chooser recovery
Keep ordinary Google sign-in available. Offer an optional email hint to Google via Firebase when the chooser stalls. Folio does not persist the hint separately. Google determines the next prompt. Test both paths using a local Auth emulator popup.

## Local Folio AI
Run a loopback FastAPI service and use the website as its client. The service receives the request and explicitly chosen context. No Firebase credentials or admin access are needed by the agent. Preserve existing client-side Firestore permission checks and ordinary sessions. Use explicit generation and save actions.
