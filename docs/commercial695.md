# SaleGo 6.9.5 · Smart Commercial Integrity

## Corte del 2026-12-15

Base `4b94fdb`, zona America/Santiago. El [inventario por ID](commercial695.json) registra las 338 fichas iniciales y las 39 propuestas del [PR #44](https://github.com/IamKogah/SaleGo/pull/44). La columna checked_before conserva el dato original. Las respuestas HTTP de investigación siguen el orden de sources en RESEARCH.json al integrar el PR. Un HTTP 200 mide disponibilidad de la ruta, no la vigencia, el contenido, la elegibilidad ni los cupos.

| Control | Resultado |
|---|---|
| Fechas iniciales de revisión | 188 del 15, 85 del 14, 21 del 13 y 44 del 11 de diciembre |
| Término anterior al corte | 0 de 338 |
| Antigüedad superior a siete días | 0 de 338 |
| Variantes válidas con URL compartida | 2 de Temu, 1 par |
| Duplicados pendientes según URL o firma comercial | 0 tras distinguir las variantes |
| Contradicciones con el comercio | 2 en cuarentena |
| Publicables tras el filtro | 336, entre ellas 83 de Banco de Chile |
| Contraste completo con el comercio según cross693 | 0 |

El campo checked refleja la revisión registrada por el recolector o la revisión manual. No se renovó por obtener HTTP 200. No se certifican los términos de las 336 fichas restantes. La fecha final puede ser posterior a las fechas efectivas. Conservar las restricciones de dates, días, canales, topes y tarjetas.

### Decisiones comerciales

- [Dunkin’](https://dunkin.cl/promociones-dunkin/descuento-banco-chile/). El 30 % para Banco de Chile y Edwards está fechado del 27 de enero al 31 de diciembre de 2025. La revisión bancaria almacenada indica diciembre de 2026. Tanto [la ficha](https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/dunkin-dto) como Big 5 redirigieron a sí mismas. Se excluye hasta acreditar la renovación. No trasladar topes de la campaña Bci.
- [Bioparque Buin Zoo](https://www.buinzoo.cl/planifica-tu-visita/horarios-y-valores/). El comercio indica «La venta de entradas es solo por web». La mención de boletería corresponde a gratuidades. La [ficha bancaria](https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/bioparque-buinzoo) almacenada anuncia también venta presencial. Se retira completa porque el parque no confirma la tasa y la URL bancaria devuelve una redirección circular.
- [Tenpo y Temu](https://www.tenpo.cl/beneficios/temu-diciembre-2026). Revisión del 15 de diciembre de 2026. Usuarios nuevos de la app Temu, 50 %, mínimo y tope de $18.000. Usuarios antiguos, 10 %, mínimo y tope de $9.000. Misma campaña hasta el 31 de diciembre de 2026, canje dentro de las 24 horas de la activación. Ambas fichas se conservan con etiquetas de público. Un cambio de importe, código o destinatario exige revisión.
- Dot. Se conservaron las 33 evidencias, con Buin Zoo reclasificado como contradictorio. Los otros conflictos pendientes incluyen Green Lab y la ruta de Puma. Visa Days Navidad y Visa Doce-doce están vencidas. FlixBus ya existe. Nike muestra 30 % en una selección, pero no acredita por sí sola la periodicidad del tope. Las dos variantes de Fabrics deben conservarse separadas. La ampliación dfa754d confirmó que Transvip ya existe y que la devolución Jumbo de Scotiabank corresponde a compras de enero de 2027, no a una rebaja inmediata. Cnit tiene una fuente bancaria sin corroboración comercial independiente. Las campañas futuras y las devoluciones de MACHBANK requieren respetar su ventana y mecánica. No hubo altas.

### Comprobación de rutas


- Catálogo original, 337 URL distintas. Se observaron 252 respuestas 200 (253 fichas, pues Temu comparte URL), dos redirecciones 302 a sí mismas y 83 rutas sin consulta. El robots.txt de sitiospublicos.bancochile.cl respondió con redirección. Se suspendió el rastreo automático de ese dominio. Los resultados de Dunkin’ y Buin Zoo corresponden a las verificaciones directas individuales de esta revisión.
- Investigación, 58 URL distintas. Se observaron 27 respuestas 200, dos 302 circulares, un 301 de Puma a una colección general, 27 rutas bancarias sin consulta y una sin robots.txt utilizable en appservtrx.scotiabank.cl. No se siguieron saltos automáticos ni se introdujeron datos en formularios. Hay enlaces comunes con el catálogo. No sumar ambos universos.
- En el inventario, 302 self indica redirección a la misma URL y 301 redirect indica destino distinto sin ratificar condiciones. La etiqueta sin consulta no equivale a enlace roto.

## Operación

1. Ejecutar `python scripts/links695.py > /tmp/enlaces.json` manualmente. Admite exclusivamente destinos HTTPS de dominios revisados, respeta robots.txt, limita la frecuencia por dominio y no sigue saltos. Sin tareas programadas nuevas. Si el sitio no responde, revisar manualmente antes de alterar la vigencia.
2. Ejecutar `python scripts/commercial695.py` para evaluar el catálogo de trabajo sin modificarlo. El proceso diario lo ejecuta con `--apply` después del merge y antes del control de integridad, el commit y la publicación. El artefacto de Actions `calidad-salego67` conserva `commercial695.json` durante siete días. Incluye los registros evaluados antes del filtro. Smart Admin muestra la antigüedad del catálogo que está cargado en el navegador.
3. Para poner una promoción en cuarentena registrar ID, fecha, motivo y fuente en `data/quarantine695.json` y sincronizar la lista `blocked695` de `site/index.html` en el mismo PR. El control impide publicar si ambas listas difieren o si aparece una contradicción estructurada sin resolver. La exclusión opera en los catálogos de salida y en las copias locales cuando se carga la nueva versión. Los historiales de usuario no se borran. Un dispositivo completamente desconectado con una versión antigua necesita actualizarse.
4. Para liberar una ficha, documentar bases coincidentes vigentes, corregir las fuentes y restricciones, revisar duplicación y retirar el ID de ambas listas mediante PR probado. No retirar simplemente la evidencia contradictoria. Mantener las evidencias de Dot en investigación. Su etiqueta verified por sí sola no autoriza una alta.
