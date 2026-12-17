# Engineering 11 — 6.9.6-e11.1 (review candidate)

Base: engineering-10-private-beta @ eb97446a3208e252798035b4da79440a5bd69ab8 (e10.5). This is an isolated review branch, not a production or Cloudflare deployment.

## Implemented
- Active mobile navigation uses explicit Ink-on-Butter contrast; preserves the accessible Mi cuenta destination.
- Smart Health Monitor distinguishes intentional sandbox limits, pending signals and errors. A timestamp identifies the local diagnostic. No Firebase calls.
- On explicit refresh in beta, query the existing authenticated same-origin version endpoint with no-store and a five-second timeout, confirm that the returned profile matches the page; redirect to the gate on rejection or profile change. No token, profile identifier, or response body is printed in the monitor.
- Explicit refresh makes a temporary random localStorage write/read/delete probe; refuses to overwrite existing keys. Does not assert durability or verify every personal record.
- Version, application and cache identifiers advance together. Current beta Worker must continue denying Service Worker registration.

## Validation
Node suites (security68/*.test.cjs and beta-access/*.test.mjs): 207 total, 205 passed, 0 failed, 2 skipped (RC16 exact historical asset snapshot not present locally). JS syntax checks passed. Tests use fetched repository files from the pinned base and modified files; no production or Firebase writes. Physical iOS/Android and rendered browser verification remain pending because the local browser binary was unavailable.

## Gates / next steps
1. Review PR and re-run CI including WebKit, light/dark, selected Mi cuenta, narrow viewport, real session admitted, excluded and revoked. Preserve existing sandbox release for rollback.
2. Verify isolated Firebase provisioning and budget before any connection. Do not reuse production configuration or grant roles client-side. Use isolated auth, separate Firestore project/rules and emulator regression first. Cloud Sync: user isolation/conflict/deletion; Push: permission, delivery, revocation, service worker scope; Admin: server-enforced privileges; Plus: approved pricing only, no real billing; personal changes: test local profiles before sync.
3. Keep private Service Worker disabled unless a reviewed design ensures protected assets and cached private data cannot be exposed after logout or revocation. No automatic invitations.
4. Catalog freshness and receipt are distinct from bank verification. Revalidate independently.
5. Review mobile navigation visually before deployment. UI expectations and automated source/logic checks are not proof of rendered appearance.

No deployment, secrets, billing, catalog changes, production changes or added budget.