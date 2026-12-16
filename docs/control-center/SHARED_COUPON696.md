# Preflight 6.9.6 — cupones compartidos y continuidad comercial

Corte 15/12/2026. Fuente: [PR #44 f20ecb0](https://github.com/IamKogah/SaleGo/blob/f20ecb05a15502670a5a934d68c322e75dbc59a2/docs/control-center/RESEARCH.json). Revisión documental de las transcripciones de Dot, no verificación nueva del banco ni prueba de canje. Base: staging Sprint 09 (434 fichas). Se inspeccionó site/ofertas.json: 360 fichas base, ninguna variante Chile/Justo identificada por nombre, URL o términos. Local Burger Chile presencial y Local Burger/Sushi Ryge Scotia son otras variantes; cotejar todos los suplementos antes de incorporar.

## Prioridad 1: ocho variantes Justo

| Comercio | Descuento documentado | Fin documentado | Fuente |
|---|---|---|---|
| Local Burger — Justo Chile/Edwards | 30% | 2027-06-30 | [Ficha](https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/local-burger-justo) |
| La Fuente Carrera — Justo Chile/Edwards | 30% | 2027-06-30 | [Ficha](https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/la-fuente-carrera-justo) |
| Tamashi — Justo Chile/Edwards | 30% | 2027-06-30 | [Ficha](https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/tamashi-justo) |
| Kento Sushi — Justo Chile/Edwards | 30% | 2027-06-30 | [Ficha](https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/kento-sushi-justo) |
| Sushi Ryge — Justo Chile/Edwards | 25% | 2027-06-30 | [Ficha](https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/sushi-ryge-justo) |
| Inagi — Justo Chile/Edwards | 30% | 2027-06-30 | [Ficha](https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/inagi-justo) |
| Okei Sushi — Justo Chile/Edwards | 30% | 2027-06-30 | [Ficha](https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/okei-sushi-justo) |
| Natura Sushi — Justo Chile/Edwards | 30% | 2027-06-30 | [Ficha](https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/natura-sushi-justo) |

Controles comunes: importe de tope informado $8.000, dos usos mensuales por cliente, cupón compartido, sin despacho ni acumulación. No presumir ámbito del tope por compra ni dos usos independientes por comercio. Mantener inicio comercial nulo, comprobar código y vigencia dentro de D−7. Inagi tiene canal propio documentado. Incluir también las evidencias anteriores de Don Sushito y Tataki al determinar el grupo, sin asumir que sus reglas son idénticas. No recopilar credenciales, códigos personales ni información de tarjeta.

## Pruebas propuestas (datos sintéticos)

- Dos fichas de comercios diferentes con mismo grupo de cupón: no sumar límites independientes ni garantizar usos disponibles.
- Local Burger presencial Chile y variante Justo online: conservar identidad, canal, descuento y reglas por separado. Sushi Ryge de otro emisor no comparte identidad.
- Un ámbito de tope desconocido bloquea cálculo y push; no convertir $8.000 en ahorro garantizado. El consumo declarado por usuario no certifica saldo bancario.
- Fin 30/06/2027 no habilita enero por sí solo. Un inicio desconocido y verificación antigua no generan ocurrencias.
- Variantes de diciembre de Falabella, MACHBANK e Itaú: no habilitar enero. Dar prioridad a vida útil y condiciones verificables antes de objetivos numéricos. No ampliar cuarentenas de Dunkin/Buin Zoo a otros emisores por nombre, ni levantarlas por evidencia ajena.
- Mantener canjes, bonos, seguros, ofertas dirigidas y nuevos emisores fuera de altas automáticas.

## Alcance

Propuesta de criterios de aceptación para Codex. No altera esquema, catálogo, aplicación, Firebase, producción ni RESEARCH.json. No se han ejecutado pruebas ni consultas en vivo. Presupuesto adicional $0.
