# Decisions
The anonymous Sheets query returned an error and no authorized Sheets client was supplied. Public sharing was permitted but cannot replace authenticated API writes. Use the approved Firebase fallback. A new project hit Google's project quota. Owner selected camp-planner-875b4. Isolate data under folioUsers and preserve existing apps and configuration.

## 1.1 sharing
An explicit shared copy avoids exposing edits to an existing private note. Google account email addresses route in-app invitations without a mail provider or public user directory. Members must accept before assignment. UIDs identify people independently of display names. Viewers may receive assignments but an editor or owner must mark them complete. The owner can remove and reinvite with a different role.
