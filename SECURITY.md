# Security and reporting

[Google sign-in](https://firebase.google.com/docs/auth/web/google-signin) uses the Firebase popup flow. Firebase retains the session in memory and manages renewal. No frontend client secret, service account key or manually stored token. The [Firebase web configuration](https://firebase.google.com/docs/projects/api-keys) identifies the app. Firestore [rules](https://firebase.google.com/docs/firestore/security/rules-conditions) check the authenticated UID on every path. Project admins retain privileged access. Other authenticated users may create notebooks under their own IDs. Monitor quotas for abuse.

Folio shares a Firebase project with Camp Planner. Authentication users and quotas are shared. Review provider and domain changes with both apps in mind. The github.io origin also hosts other repositories. Scripts on that origin can access local drafts and affect browser trust. Use a dedicated trusted origin and update Firebase authorized domains if other sites are untrusted. Leave drafts disabled on shared devices. Exports are plaintext.

React renders text without raw HTML. Zod validates records and imports. CSV escapes formula prefixes. Rules enforce top-level shape, ownership and list limits. Nested list values are validated client-side. Meta CSP restricts scripts, frames and connections. Pages cannot set all response headers such as CSP frame-ancestors. Use a host with custom headers if strict anti-framing is required.

Report issues privately to the repository owner. Do not include note text or tokens. Revoke affected sessions and review deployed rules and workflow history after suspected exposure. The signature scanner is a limited check, not a comprehensive audit.
