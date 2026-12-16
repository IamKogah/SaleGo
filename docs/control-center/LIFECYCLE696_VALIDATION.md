# Lifecycle 696 — validation checkpoint

> Histórico del PR #54. Para decisiones de salida consultar RC696.md.

2026-12-15. PR #54. Tested commit `22b420ab183ed31969badf631135d28a7d4e2a15`.

- Lifecycle tests: https://github.com/IamKogah/SaleGo/actions/runs/49519614759 — success.
- General regression: https://github.com/IamKogah/SaleGo/actions/runs/49519614539 — success.
- Implemented: date classification, applies integration, labels, internal alert and push filters, read-only admin counts, service worker caching.
- Targeted tests cover Santiago rollover, invalid dates, conflicts, future start, actual applies predicate, simulated admin access and simulated offline cache.

## Remaining release gates
- Verify real browser/iPhone offline and resume, including midnight while app remains open.
- Audit every active surface, especially favorites, map, comparator and recommendations; test commercial freshness and separate purchase/enrollment/redemption windows. Current prototype does not implement the full design.
- Review duplicated dispute predicate in JS and Python and ensure status precedence preserves warnings.
- Confirm pending-renewal workflow and evidence handling; dashboard counts alone do not implement renewals.
- Review branch against current main and rerun CI before any merge.

No production deployment, Firebase change, real push send or automatic commercial approval. Additional budget $0. Release not yet authorized.

## Follow-up validation
- Commit `f9bc2b29af6a8ab12a447cefa15b9b4f007b81c8`: Lifecycle run 49521741597 and general run 49521741455 succeeded.
- Map, comparator and assistant now exclude the documented dispute; visible app checks Santiago date every 30 seconds and on resume.
- Synthetic purchase-window tests confirm later redemption, travel and cashback dates do not extend start/end.
- Collector `deep.py` extracts date_ranges and specific_dates without reliably assigning commercial roles. Do not infer purchase windows from these outputs. Real-source role extraction remains a separate review gate; retain ambiguous candidates in staging.
- Real iPhone validation remains pending. No release or production changes.

## Bank-first date evidence, 2026-12-15
- Prior checkpoint `5eedb8a6c6b7afa92ac92ca08c20f02b483b2673`: runs 49523182594 and 49523182587 succeeded.
- Bci bip QR: https://www.bci.cl/personas/paga-con-qr — campaign Dec 4–31 2026, credit from Jan 11 2027; invitation and fund restrictions.
- Scotia: https://www.scotiabankchile.cl/planes-cuenta-corriente — fuel purchases Dec 1–Jan 15, plan contracted Dec 1–31; multiple roles in one sentence require review.
- Itaú: https://itaubeneficios.cl/viajes/refugia-chiloe/ — numeric dates Oct 28 2026–May 2 2027, exclusions Dec 18–Jan 11 and Feb 4–8. Missing years or shorthand days must not be inferred by the extractor.
- Itaú: https://itaubeneficios.cl/de-compras/sir-fausto/ — numeric end Feb 28 2027.
- Banco de Chile: https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/relativo-justo — advertised end Jun 30 2027. No complete offer verification or new catalog entry.
- Source excerpts reviewed, not an end-to-end collector run. Numeric hyphen and exclusion hints added; new tests pending. All hints remain review_required. No catalog or production changes.

## Live pilot results — 2026-12-15
- Tested head b0aa2cac061f4c534783277c2dbf7672e0eca879; push run 49527299185, live job 152482211173, PR regression 49527313030: success.
- Official HTTP only, zero browser attempts, no reported fetch errors. Discovered / checked / structured: Itaú 102/1/1; Tenpo 20/1/0; BancoEstado 7/1/0; Banco de Chile 5/1/0; Banco Falabella 3/1/0. Total 137/5/1.
- Five candidates retained for review; zero published; protected hashes unchanged. Artifact 16871573884: https://github.com/IamKogah/SaleGo/actions/runs/49527299185/artifacts/16871573884 (expires 2026-12-18).
- This is a successful technical pilot, not a successful commercial verification of five offers. Only one structured record, not approval. Summary logs do not reveal per-candidate date hints or reasons; inspect candidates.json before further extraction changes. No claim about field-level accuracy yet.
- Next gates: per-candidate evidence audit, separate source limitations from parser issues, real iPhone offline/resume check. Keep PR unmerged and no publication.

## Second live pilot — 2026-12-15
- Head cb038138dc7025150681b4227db6e58908ae40a8; push run 49551640732 / job 152567372004 and general regression 49551655162 succeeded.
- Same five URLs sampled; 137 discovered, 5 checked, 1 structured, 0 published. Protected catalog unchanged according to report.
- Itaú Dominga Bistró: 3 date hints, 1 exclusion hint, 1 monthly cap hint. Tenpo Chile Lentes: 1 date hint. BancoEstado Casaideas: 0 date hints. Banco de Chile DBS: 2 date hints. Banco Falabella club de restaurantes: 2 date hints. All five review_required. Total 8 date hints.
- Counts demonstrate detection, not verified commercial accuracy or completeness. Structured yield remains 20%; do not treat hints as approval. Individual evidence text still needs inspection for this second run.
- Do not keep repeating the same pilot without a new hypothesis. Coordinate dynamic templates with PR #53; prioritize source conflicts and missing terms for human review. Real iPhone validation, branch integration review and release authorization remain pending.

## Integration checkpoint — 2026-12-15
- PR #53, #54, #44 remain open. Also PR #51 (commercial-integrity-695, head 4bc726707ef2c12e7f0a76f9c51339fc4c64e6f9) is open and changes site/index.html, security/offline tests, commercial validation and publication files. Do not integrate #54 in isolation or overwrite #51 safeguards; review combined diff and run full CI.
- Dot #44 evidence head 2c793a2ed7ac4b3bc2cc425fdfa2e5c9139090ae: 61 rows (50 verified, 6 pending, 3 contradictory, 2 expired), according to PR report. Main data/chile69_reviewed.json still contains 85 entries.
- Priority 2027 review: Fabrics (Tuesday in-store and Saturday online separate), Loston Burger, Taringuita Mall Sport, Don Sushito and Tataki (shared Justo coupon usage uncertainty; do not multiply limits), Gama Mobility (credit, base fare only). All these evidence rows have start:null; never invent commercial start or represent unknown cap as unlimited. Preserve source evidence and require technical representation review. Existing La Calesa and Tomali’s need explicit-date review, not duplicate entries.
- Reconcile #44 against #51 before import (22 added and 22 updated rows per Dot report). Exclude conflicting/expired campaigns from active surfaces; preserve quarantine for Dunkin’ and Buin Zoo and separate Temu variants. Do not publish on strength of evidence status alone.
- Founder chose to defer finance module and LATAM expansion; current scope is Chile launch readiness. No production changes or additional budget.
