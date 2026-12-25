# SaleGo Mobile — bitácora de cambios

Registro de ingeniería de la rama `feat/salego-mobile`. Cada entrada distingue cambios de código, evidencia de pruebas, publicación en GitHub y despliegue real. El registro de Notion se mantiene como destino solicitado por el fundador; el 25/12/2026 no pudo crearse por el límite de bloques de ese workspace. Se conserva esta bitácora como respaldo hasta que Notion permita escribir. No registrar secretos.

## 25/12/2026 — MX-04 · Revalidación oficial parcial de Bci y Banco de Chile

- [478a544](https://github.com/IamKogah/SaleGo/commit/478a544bbc45ef753fc0e07ec4b5cc35cdea844d): evidencia móvil de 31 fichas existentes, 25 Bci y 6 Banco de Chile, con fecha de revisión real, ID y registro original exacto, referencias oficiales y correcciones puntuales. No son comercios ni promociones nuevos. [Tabla oficial Bci](https://www.bci.cl/beneficios/beneficios-del-mes): coincidencia de comercio, descuento, días, condiciones de tarjeta/canal/tope y vencimiento; las fichas individuales Bci consultadas requieren JavaScript, por lo que la evidencia utilizada es la tabla pública, no una auditoría exhaustiva de cada detalle. [Big 5](https://sitiospublicos.bancochile.cl/personas/beneficios/campanas/big5-dto) y fichas individuales de La Fête, Wendy’s, Domino’s, Doggis, Juan Maestro y Tommy Beans.
- La Fête: fin corregido al 30/12 y solo lunes 28/12, por diferencia entre el encabezado de campaña y sus condiciones. Juan Maestro y Tommy Beans: únicamente tótem presencial por discrepancia de la app indicada. Los demás mantienen las condiciones existentes y solo incorporan el próximo día verificado de diciembre. No asumir tope cuando no consta ni extender ofertas a enero.
- [24a1438](https://github.com/IamKogah/SaleGo/commit/24a14381bd38b911fd3a04cda57a1b25784ea4c2): la capa de revisión se aplica al combinar el catálogo, no cambia `site/` ni el snapshot original. No modifica registros si divergen de la ficha esperada o si la revisión es posterior al corte. No extiende vigencia ni cambia descuentos, tarjetas, canales o términos. Al sincronizar datos nuevos, revisar/retirar la capa obsoleta y sus pruebas de referencia si las fichas originales cambian.
- [c179f05](https://github.com/IamKogah/SaleGo/commit/c179f05724d264acebc7e43df7bdd60bbc635435): cuatro regresiones nuevas; 28/28 pruebas de lógica aprobadas en la copia de referencia. Diagnóstico estricto al 25/12 aprobado: 193 visibles (+31), 86 con calendario de ese día (+17), 429 ocultos de 622 normalizados; 26/12: 46 visibles; 27/12: 31 visibles. Proyección 01/01/2027: 0 sin verificaciones nuevas. Visibilidad no equivale a disponibilidad comercial ni elegibilidad personal.
- Pendiente: resto de Bci, Banco de Chile, Itaú, Santander, Scotiabank, BancoEstado y renovación de enero; verificar fuentes antes de incorporar datos. Estado de beta externa: NO-GO, falta frescura sostenida y prueba nativa real.
- Documentación: bitácora en GitHub por el bloqueo de escritura de Notion informado anteriormente; pendiente trasladar cuando el workspace permita escribir. Alcance exclusivo de rama móvil; sin despliegue, merge, gastos ni cambios de la versión web.

## 25/12/2026 — MX-03 · Diagnóstico de frescura del catálogo

- [f9d9c58](https://github.com/IamKogah/SaleGo/commit/f9d9c58da5de8adeeaa42dc05172693953072796): `mobile/scripts/check-catalog.cjs` calcula cobertura visible, disponibilidad de calendario, última revisión, registros ocultos, desglose por banco y proyección a 1, 2 y 7 días sin asumir verificaciones futuras. No consulta fuentes ni cambia fechas, datos, elegibilidad, dependencias o interfaz.
- [9931969](https://github.com/IamKogah/SaleGo/commit/9931969047e7f2fc87ee7cc64420a3b850da3202): cuatro pruebas adicionales de diagnóstico (revisiones futuras, pérdida de frescura, estado bloqueado, validación de entradas). 24/24 pruebas de lógica aprobadas en copia de referencia con los archivos de fuente y datos base/suplementos contrastados por hash con GitHub. No se ejecutó una compilación nativa.
- Resultado de simulación a fecha chilena 25/12: 624 registros de origen, 622 normalizados, 162 visibles, 69 con calendario de ese día, 460 ocultos. Última revisión 19/12. Sin nuevas verificaciones, 26/12: 15 visibles y 0 de calendario; 27/12: 0 visibles. No equivale a stock ni elegibilidad individual. No se revalidaron beneficios con fuentes oficiales en esta entrega.
- Diagnóstico: `node scripts/check-catalog.cjs` desde mobile. `--strict` falla si ya no hay beneficios visibles o si el snapshot proyecta cero en uno de los próximos dos días; no es un gate integral de lanzamiento. `--date=AAAA-MM-DD` simula un corte y `--json` produce datos estructurados.
- Estado beta: NO-GO para una invitación externa sin catálogo fresco y pruebas reales de dispositivo.
- Alcance: exclusivamente rama móvil. Sin despliegue, merge, cambios de web, accesos, pagos o contratación de servicios.
- Siguiente acción: revalidar fuente oficial por cada ficha y banco prioritario, sincronizar el snapshot actualizado desde el catálogo autorizado, ejecutar diagnóstico y regresiones. No ampliar ventana de revisión de manera artificial.

## 25/12/2026 — MX-02 · Identidad nativa y documentación

- [f79538d](https://github.com/IamKogah/SaleGo/commit/f79538d0d90da65580696f7e8e8877bd24ffdc70): `mobile/app.json` usa el icono oficial SaleGo existente para Android, iOS y favicon; retira referencias adaptativas genéricas. Pendientes icono adaptativo Android y validación de arranque de build nativa.
- [e7fcac5](https://github.com/IamKogah/SaleGo/commit/e7fcac564af3578976f7655e06436a6ee807a638): `mobile/SALEGO-NATIVE.md` documenta funciones efectivas, límites de beta, túnel Expo SDK 58 y PowerShell.
- Comparación de GitHub: únicamente esos dos archivos; 20/20 pruebas de lógica en copia de referencia. Sin cambios de catálogo, dependencias, versión web o producción.
- Autorización del fundador para configurar herramientas Expo; pendiente confirmación de que ejecutó `npx.cmd @expo/agent-cli agents:setup` y `npx.cmd @expo/agent-cli status` en su PC.

## 22–25/12/2026 — MX-01 · Migración visual, recuperación y respaldo

- Referencia web: `feat/planes-negocios`, 7.0.0-planes.1. Migración nativa Expo / TypeScript con identidad Ink & Butter, logo vectorial oficial, iluminación ambiental, modos claro/oscuro, cupones perforados, búsqueda, filtros, navegación flotante de cinco destinos.
- Inicio: catálogo normalizado con calendario y condiciones; Billetera: tarjetas declaradas y programas municipales/telefonía como directorios; Favoritos: planes locales, filtros y fichas; Mi ahorro: simulador con condiciones y topes confirmados, registro real, presupuesto mensual e historial; Mi cuenta: perfil local, ingresos, resumen, intereses, borrador de sugerencias y enlaces al piloto web.
- TypeScript: corrector de StatusBar y ScrollView aplicado al instalador. Commit local de Mac b60f91e no se respaldó en GitHub, por lo que no se recuperó ese árbol exacto.
- 25/12: recuperación en Windows desde los instaladores guardados con plantilla Expo SDK 58. 551 base + 59 Itaú + 14 Tenpo antes de normalización; 13 logos. Fundador confirmó 20/20 pruebas en PowerShell. No se recuperó el bundle de Mac.
- [b643703](https://github.com/IamKogah/SaleGo/commit/b643703e94cf565d5bd54f66e9a3b13e5806eddc): push legítimo de Windows a [feat/salego-mobile](https://github.com/IamKogah/SaleGo/tree/feat/salego-mobile), verificado en GitHub; nueva base compartida. No se subió `node_modules` o `.wrangler`.
- Incidencias: red Expo Go sin confirmar; SDK 58 exige login para túnel oficial y ngrok global no reconocido. No se ha confirmado visualmente la compilación en iPhone/Android. Usar PowerShell con ejecutables .cmd; ver [guía móvil](SALEGO-NATIVE.md).
- Límites: AsyncStorage de un dispositivo, catálogo local, no autenticación nativa, Cloud Sync, notificaciones push, cobros, mapas ni importación de cartolas. No se desplegó ni fusionó la rama móvil; sin gastos adicionales contratados.

## Próximas prioridades

1. Catalogación y verificación oficial vigentes, actualización segura del snapshot.
2. Validación iOS y Android de las cinco pantallas, ambos temas, persistencia y recursos nativos.
3. Arquitectura de actualización y autenticación/sincronización con aislamiento y pruebas, sin cobros ni datos sensibles.
4. Beta externa solo tras autorización explícita y criterios de aceptación.
