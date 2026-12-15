# Smart Collector Dynamic Bridge

Propuesta técnica, no implementación ni aprobación comercial.

## Reutilización
- collector47/smart.py: renderizado Chromium autorizado y limitado.
- collector47/deep.py: extracción profunda y fallback controlado.
- scripts/precision673.py: extracción estructurada, validación y deduplicación.

## Flujo
HTTP primero; si faltan porcentaje o días, evaluar fallback mediante las autorizaciones existentes. Respetar robots, límites, hosts permitidos y bloqueos; no eludir CAPTCHA ni ampliar permisos implícitamente. Si el contenido sigue incompleto, mantener pendiente. Extraer texto visible y atributos accesibles de banners, sin inferir cifras. Contrastar bases específicas, conservar URL, fecha y fragmento por campo. Separar variantes por canal, tarjeta y día. Emitir evidencia revisable, no escribir catálogo ni publicar.

## Piloto
Usar las 15 candidatas prioritarias del PR #44, comenzando por Fabrics presencial, Loston Burger, Taringuita Mall Sport, Don Sushito – Justo y Tataki – Justo. Las fechas y porcentajes del PR son datos de investigación, no resultados independientes de este piloto.

## Criterios de aceptación
- Pruebas locales con HTML sintético: banner dinámico, dato ausente, contradicción, redirección no permitida, bloqueo, variantes, duplicados.
- Prueba real autorizada y limitada; registrar éxito y fallo por campo, sin afirmar verificación si falta evidencia.
- Sin cambios Firebase, despliegue, catálogo ni envío de notificaciones. Presupuesto adicional $0.
- Coordinar con Codex antes de tocar scripts activos; evitar duplicar el navegador existente.

## HTTP pilot audit — 2026-12-15
Run 49510779101, artifact 16863493074. All five requests succeeded; zero browser attempts, zero structured records, zero published. All five excerpts contain unresolved ${valoresPlan}. The following are announced end dates from the captured bank terms, not verified complete campaigns.

| Merchant | Announced end | Channel explicitly mentioned | Missing |
|---|---|---|---|
| Fabrics | 2027-12-31 | In-store and online | Rate, days, start, cap |
| Loston Burger | 2027-01-31 | In-store | Rate, days, start, cap |
| Taringuita Mall Sport | 2027-03-31 | In-store | Rate, days, start, cap |
| Don Sushito – Justo | 2027-06-30 | Online with coupon | Rate, days, start, cap, coupon details |
| Tataki – Justo | 2027-06-30 | Online with coupon | Rate, days, start, cap, coupon details |

All mention Banco de Chile/Edwards-issued cards and non-stacking; exact eligible products remain unconfirmed. Do not infer no cap from missing cap. These are candidates, not approved offers. Bank First permits checking public official merchant sources for missing conditions; retain unresolved conflicts. No bypass of site controls or browser rendering without documented authorization. PR #53 currently reported non-mergeable; review against main before merging. Coordinate with PR #54 date context improvements, including Spanish 'del 2027'. Artifact: https://github.com/IamKogah/SaleGo/actions/runs/49510779101/artifacts/16863493074.

## Bank First follow-up — 2026-12-15
Direct official terms reopened for all five URLs; confirmed previously recorded end dates, channels and non-stacking. Direct page text still omits dynamic rates. Indexed snippets are leads, not equivalent to a fresh complete rendered page.
- Fabrics: bank indexed result describes 20% additional on Saturdays online for bedding/bath, with card BIN as coupon. Merchant https://fabrics.cl/collections/banco-de-chile independently displays 20% additional for bedding/bath. General merchant terms https://fabrics.cl/pages/terminos-y-condiciones exclude shipping from coupons. Do not merge Saturday benefit with Tuesday 40% candidate or assume same cap/start. Specific campaign scope and dates need review.
- Loston Burger: indexed bank result and https://sitiospublicos.bancoedwards.cl/personas/beneficios/detalle/loston-burger show 20% Wednesday in-store, crawled 2–3 months ago. Current direct bank terms confirm end 2027-01-31; rate/day freshness and cap remain pending.
- Don Sushito and Tataki: indexed bank results mention BCHJUSTO26 (different crawl ages); direct terms confirm online coupon mechanism and end 2027-06-30. Rate, days, cap and current coupon validity require review. No purchase or coupon redemption attempted.
- Taringuita: current terms confirm in-store and end 2027-03-31; secondary aggregators suggest daily 20% but are not official evidence. Keep pending.
- Merchant-specific searches did not establish remaining terms. No new approvals; unknowns remain unknown. PR integration conflict not resolved in this follow-up.
