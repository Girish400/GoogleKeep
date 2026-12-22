# Security and reporting

[Google sign-in](https://firebase.google.com/docs/auth/web/google-signin) uses the Firebase popup flow. [Firebase Authentication](https://firebase.google.com/docs/auth/web/auth-state-persistence) manages renewal and stores the remembered session in this browser's IndexedDB by default. Disable Stay signed in on this device to keep authentication in memory. The localStorage preference contains only on or off. Firestore never receives a reusable token as document data. A remembered session is accessible to users of that browser profile. Disconnect to sign out. No frontend client secret, service account key or manually stored token. The [Firebase web configuration](https://firebase.google.com/docs/projects/api-keys) identifies the app. Firestore [rules](https://firebase.google.com/docs/firestore/security/rules-conditions) check the authenticated UID on every path. Project admins retain privileged access. Other authenticated users may create notebooks under their own IDs. Monitor quotas for abuse.

Folio shares a Firebase project with Camp Planner. Authentication users and quotas are shared. Review provider and domain changes with both apps in mind. The github.io origin also hosts other repositories. Scripts on that origin can access local drafts and affect browser trust. Use a dedicated trusted origin and update Firebase authorized domains if other sites are untrusted. Leave drafts disabled on shared devices. Exports are plaintext.

React renders text without raw HTML. Zod validates records and imports. CSV escapes formula prefixes. Rules enforce top-level shape, ownership and list limits. Nested list values are validated client-side. Meta CSP restricts scripts, frames and connections. Pages cannot set all response headers such as CSP frame-ancestors. Use a host with custom headers if strict anti-framing is required.

Report issues privately to the repository owner. Do not include note text or tokens. Revoke affected sessions and review deployed rules and workflow history after suspected exposure. The signature scanner is a limited check, not a comprehensive audit.

## Collaboration boundaries

The inviter address must equal the owner's verified Google token email. Acceptance requires a verified Google login matching the recipient address. Display names and photos are for presentation. Identify people by their verified email, especially if names collide. Owners control membership. Editors manage note content and tasks. Viewers have read-only access after joining. Rules restrict access at the document level. Existing private folioUsers rules are preserved.

Activity is a convenience log. Client-provided descriptions and times are not an authoritative audit trail. Rules bind actor IDs to the writer. Removing access cannot recall copies already seen. Shared deletion is logical and retains associated records. Avoid sharing sensitive content unless all collaborators are trusted.
