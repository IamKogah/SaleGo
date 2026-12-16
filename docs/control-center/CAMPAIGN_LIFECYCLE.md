# Smart Campaign Lifecycle 6.9.6

> Histórico del PR #54. Para decisiones de salida consultar RC696.md.

Design proposal; no production changes.

## Rules
- Use America/Santiago civil dates; start and end inclusive. Recompute on launch, resume and local midnight. Never extend dates automatically.
- Separate commercial verification, technical approval, freshness and lifecycle. Unknown or contradictory essential terms quarantine the offer. Missing dates do not imply permanence.
- Lifecycle: future before start; active within verified purchase window; expiring within seven calendar days of end (still active); expired after end. Pending renewal is a separate administrative flag, never permission to display an expired offer.
- Separate enrollment, purchase, redemption, travel/event and cashback windows. A later redemption or cashback date does not extend purchase eligibility. Future campaigns may appear only in a clearly labeled upcoming section, not active results.
- Apply weekday, exact-date, exclusions, card, channel and plan restrictions separately. Preserve existing review freshness controls; stale data must not bypass eligibility checks.
- All active surfaces (search, map, comparator, recommendations, favorites, alerts and push) use one eligibility policy. Expired favorites may retain historical context with explicit label, not active CTA. Admin retains evidence and history; renewals create reviewed revisions with source and timestamp.
- Bank First Verification: specific official bank terms first; merchant evidence when needed. Conflicts remain pending. Never infer dates from banners.

## Acceptance tests
- Santiago Dec 31 2026 23:59:59 vs Jan 1 2027 00:00:00; UTC boundary and DST.
- Future start, inclusive end, invalid dates, missing dates, stale verification, contradictory terms, seven-day warning, weekday and exclusions.
- December purchase with January cashback/travel; enrollment in December with January purchase; no premature active display.
- Cached catalog, offline resume, favorites, push and comparator agree with shared policy.
- No Firebase changes, deployment, or automatic commercial approval. Budget $0 additional. Review existing date logic before implementation; coordinate with Codex.
