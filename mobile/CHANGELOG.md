# SaleGo Mobile — bitácora de cambios

Registro de ingeniería de la rama `feat/salego-mobile`. Cada entrada distingue cambios de código, evidencia de pruebas, publicación en GitHub y despliegue real. El registro de Notion se mantiene como destino solicitado por el fundador; el 25/12/2026 no pudo crearse por el límite de bloques de ese workspace. Se conserva esta bitácora como respaldo hasta que Notion permita escribir. No registrar secretos.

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
