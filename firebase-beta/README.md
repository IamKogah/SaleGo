# Engineering 12 — Firebase Beta isolation preflight

The Firebase console confirmed the separate project `salego-beta` with Spark ($0/month). Gemini and Analytics were disabled during project creation. Production is not changed. Database creation requires founder confirmation of the permanent location: Santiago (southamerica-west1); initial rules must deny all client access. Do not deploy these candidate rules as part of the initial database creation.

Candidate Firestore rules permit only bounded, owner-specific Cloud Sync documents when a server-issued beta claim AND an active unexpired server-managed admission document are present. Client-side membership changes, admin, plan, campaign and Push access are denied. Closing a sync record cannot be reversed by the client. Production rules remain untouched.

**Required before activating Cloud Sync:**
1. Confirm live Firebase project ID, Spark, database region and deny-all default rules.
2. Design trusted server token exchange bound to the current verified GitHub OAuth session, without passing OAuth or signing secrets to the browser. Use isolated Firebase identity and separate IAM credentials; never reuse the production keys. Never store secrets in the repository or Notion.
3. Provision the admission registry server-side only. Synchronize revocation and expiry with the gate; a stale Firebase token must not authorize data reads after withdrawal.
4. Verify candidate rules in the local demo emulator (no live deployment). Stage a minimal client using a dedicated beta-only config, while refusing production config. Test real admitted, excluded, revoked and closed-account behavior, then get explicit authorization before opening a live data path.
5. Keep Service Worker, Push, Admin and Plus inactive until independent controls pass; no paid services or billing.

This is a review-only candidate, not an authentication integration, deployment or production configuration.