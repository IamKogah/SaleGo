# Estado técnico — Codex
Actualización inicial: 2026-12-15. Estado pendiente de auditoría del HEAD real.
Última referencia histórica: 6.9.2; 85 beneficios Banco de Chile. No implica despliegue confirmado.
Por actualización: fecha, versión, commit/PR, tareas terminadas, pruebas y resultados, despliegue comprobado, bloqueos, próximos pasos. No registrar secretos. No sobrescribir trabajo ajeno.

## 2026-12-15 · SaleGo 6.9.3 · Preparación de la beta

- **Integración**. El [PR #42](https://github.com/IamKogah/SaleGo/pull/42) incorporó el centro de control a main sin conflictos en `e40b729`, desde `0021f9e`. Se añadieron ROADMAP.md, STATUS.md, RESEARCH.json, METRICS.md y README.md en docs/control-center.
- **Seguimiento**. El PR #43 documenta el método de medición en METRICS.md (`f733e2e`) y añade esta entrada a STATUS.md. La tabla conserva «Sin medir». La primera meta es llegar a 10 usuarios reales.
- **Pruebas**. Se comprobó que los cinco archivos en main coinciden con la rama revisada. RESEARCH.json es JSON válido, de esquema 1, con cero registros. No hubo promociones que validar ni importar. No se repitieron pruebas de aplicación para estos cambios documentales.
- **Despliegue**. Los PR de documentación no requieren publicar Pages. Para 6.9.3, PR #41 (`d554489`), se reconfirmó el éxito de recopilación y publicación en [Actions 49492719223](https://github.com/IamKogah/SaleGo/actions/runs/49492719223). La comprobación anterior de Pages coincidió con `d934dad` en los cinco archivos cotejados.
- **Pendientes**. El último recuento dio 338 fichas, 85 de Banco de Chile y ninguna con contraste comercial completo. Revisar la vigencia de Dunkin’ y las redirecciones bancarias antes de ampliar cobertura. No hay cifras de uso confirmadas.
- **Próximas tareas**. Probar el primer uso en móvil desde la selección del banco hasta la consulta de condiciones. Revisar estabilidad y recuperación sin conexión. Preparar el primer corte agregado del 2026-12-21. Validar fuentes, vigencia, condiciones y duplicados de las futuras propuestas de Dot antes de cualquier alta.
- **Fundador**. No hay decisiones bloqueantes para la integración. Para medir la beta se necesitan recuentos agregados de participación, opiniones e interés Plus, además de las cifras sociales y de gasto. No enviar datos individuales.

## 2026-12-15 · SaleGo 6.9.3 · Launch Readiness

- **Entrega**. [PR #45](https://github.com/IamKogah/SaleGo/pull/45), rama `launch-readiness-693`, commit `8cb46d8`, fusión `5756b6a`. Se priorizó el buscador, se conservan el foco y el formulario de cuenta al actualizar el catálogo, se permite reintentar la descarga y se muestran las limitaciones del comparador. La ficha de Dunkin’ advierte de la discrepancia en la vigencia.
- **Archivos**. Cambios en `site/index.html`, `security68/launch693.py` y `.github/workflows/chile69-validation.yml`. [Informe de auditoría](../launch-readiness-693.md) en `a8736f8` y seguimiento en `docs/control-center/STATUS.md`.
- **Pruebas**. [CI aprobada](https://github.com/IamKogah/SaleGo/actions/runs/49495698175). De 9009 px a 400 px hasta el buscador en Chromium con Pixel 5. Apertura automatizada de ficha en 0,95 s en ese perfil y 1,08 s en WebKit con iPhone 13. Mediciones locales con fecha fija. Objetivo de 30 s con usuarios reales aún sin medir.
- **Regresión**. 146 pruebas de scripts, 26 de Push sin envíos, 5 de integración, 13 suites Node y 87 pruebas Firebase con emuladores aprobadas. Service worker probado con recursos sintéticos. Cero infracciones detectadas por axe en seis vistas y cero vulnerabilidades informadas por npm audit.
- **Pendientes**. No se certifica exactitud comercial completa de las 338 fichas auditadas. Revisar Dunkin’, redirecciones del banco y las propuestas de Dot del PR #44, evitando duplicar FlixBus y Buin Zoo. Sin altas comerciales, nuevas dependencias de producción ni gasto.
- **Próximo paso**. Beta de 10 personas con tiempos agregados y comprobación de instalación, lectores de pantalla, acceso Google, correo y permisos Push en dispositivos reales. No confundir los tiempos de Playwright con métricas de usuarios.
- **Fundador**. Sin decisión técnica bloqueante. Para evaluar el objetivo hacen falta resultados agregados de la beta, sin datos individuales.
- **Despliegue comprobado**. [Pages 49495981816](https://github.com/IamKogah/SaleGo/actions/runs/49495981816) finalizó correctamente. El HTML y ofertas.json públicos coincidieron byte por byte con `873c31b`. En la URL pública, Chromium con perfil Pixel 5 en modo invitado cargó 338 fichas en 0,93 s y abrió las condiciones de La Fête en 1,16 s desde la navegación. Una ejecución automatizada, sin sesión Firebase, imágenes externas ni service worker. [PR de documentación #46](https://github.com/IamKogah/SaleGo/pull/46), registro inicial `c48ae5a`.

## 2026-12-15 · 6.9.3 · Launch Readiness, segunda revisión

- **Entrega**. [PR #47](https://github.com/IamKogah/SaleGo/pull/47), `f51bd24` sobre `278a50d`. El catálogo base se puede consultar mientras llegan los suplementos. La copia completa guardada se identifica como tal y permite reintento manual. Si no hay coincidencias hoy, se ofrecen fechas posteriores cuando existen, respetando banco, comercio y filtros.
- **Archivos**. `site/index.html`, `security68/launch693.py`, `security68/offline.test.cjs`, `security68/ui-performance.test.cjs`, `.github/workflows/chile69-validation.yml` y este registro en `docs/control-center/STATUS.md`.
- **Primera visita**. En localhost, Playwright, datos del 2026-12-15, consulta de La Fête en modo invitado. Chromium Pixel 5 abrió las condiciones en 0,82 s e iPhone 13 en 0,70 s. Con la descarga de Tenpo retenida, la ficha se pudo abrir en 0,54 y 0,52 s respectivamente. Una ejecución por escenario. La vista previa no activa avisos, no sobrescribe importaciones y no se guarda como catálogo completo.
- **Cobertura**. Registro con consentimiento, contraseña oculta, persistencia del formulario, cuenta sintética en emulador, banco y tarjetas, búsqueda, filtros, favoritos, comparador y alertas locales. Pasaron 146 pruebas de scripts, 26 de Push sin envío, 5 de integración, 13 suites de Node y 87 pruebas de Firebase con reglas de prueba. npm audit sin vulnerabilidades informadas. axe-core 4.10.3 no detectó violaciones en inicio, bancos, cuenta de invitado, comparador, favoritos ni alertas en el perfil Pixel 5.
- **PWA**. Chromium con perfil persistente temporal, datos locales y service worker activo. Page.getInstallabilityErrors devolvió una lista vacía. Tras recargar sin red se abrió un favorito con condiciones. No llegó el evento de reconexión en esa simulación. Actualizar recuperó las 338 fichas con conexión.
- **Exactitud y pendientes**. 338 registros sin errores estructurales. Persisten la vigencia discrepante de Dunkin’ y el aviso por URL común de las variantes de Temu. Cero contrastes comerciales completos en cross693. No se agregaron promociones ni se modificaron Firebase o el presupuesto.
- **Siguiente prueba**. Medir en la beta de 10 personas la proporción que abre una ficha aplicable en menos de 30 s. Confirmar instalación física, lectores de pantalla, inicio Google, correo y entrega de notificaciones en iOS y Android. Los tiempos automatizados no cuentan como resultados de usuarios. Sin decisiones técnicas pendientes del fundador.
- **CI**. [Validación 49497665801](https://github.com/IamKogah/SaleGo/actions/runs/49497665801) aprobada antes de la fusión `9e107fd`. WebKit en perfil iPhone 13 abrió la ficha en 1,28 s con carga normal y 1,13 s con Tenpo retenido. La consulta mantuvo el foco.
- **Despliegue**. [Pages 49497952637](https://github.com/IamKogah/SaleGo/actions/runs/49497952637) aprobado. HTML público idéntico a la entrega y ofertas.json idéntico a `3110dee`. En la URL pública, sesión invitada automatizada con Chromium Pixel 5, sin imágenes externas, Firebase ni service worker, 338 fichas en 0,71 s y condiciones de La Fête abiertas en 0,89 s desde la navegación. Registro `7887220` y confirmación de despliegue en [PR #48](https://github.com/IamKogah/SaleGo/pull/48).

## 2026-12-15 · 6.9.4 · Analítica voluntaria de producto

- **Entrega**. [PR #49](https://github.com/IamKogah/SaleGo/pull/49), `4f65bb1`, integrado en `502e169`. Resúmenes locales por perfil con aceptación previa y eliminación, compartidos nativos en navegadores compatibles e importación manual de lotes en Smart Admin. Gráficos agregados y muestras separadas.
- **Archivos**. `site/index.html`, `site/analytics694.js`, `security68/analytics694.test.cjs`, `security68/analytics694.py`, `.github/workflows/chile69-validation.yml`, [METRICS.md](METRICS.md) y STATUS.md.
- **Pruebas**. [CI 49499766892](https://github.com/IamKogah/SaleGo/actions/runs/49499766892) aprobada, incluida WebKit con datos sintéticos. Chromium local comprobó rechazo de acceso sin rol o correo verificado, consentimiento, borrado, exportación, ausencia del texto buscado y separación de muestras. Se simuló Web Share. Pasaron 14 suites Node, 146 pruebas de scripts, 26 de Push, 5 de integración y 87 del emulador Firebase. Sin cambios de reglas ni servicios de pago.
- **Límites**. No se han recibido informes reales. Los eventos se acumulan localmente. El panel necesita una importación por corte. Los archivos son seudónimos y no deben subirse al repositorio. La retención solo incluye ventanas de observación completas.
- **Próximo corte**. Recibir la muestra voluntaria por canal privado, excluir pruebas, informar cobertura y registrar únicamente cifras agregadas. Sin bloqueos para el piloto manual. Una recogida central automática requeriría decidir y autorizar el canal de recepción.
- **Despliegue verificado**. [Pages 49500097922](https://github.com/IamKogah/SaleGo/actions/runs/49500097922) aprobado, actualización `1f0d649`. HTML y JS públicos idénticos a la entrega. En Chromium aislado se comprobó el estado desactivado, la restricción a pruebas de WebDriver, el registro de interés simulado y el borrado. Sin sesión de administrador de producción. [PR #50](https://github.com/IamKogah/SaleGo/pull/50), documentación `1473448` y verificación.

## 2026-12-15 · SaleGo 6.9.6 · Integridad comercial en integration-696-staging

- Se aplicó c62743a del PR #55 sobre 1a13ff3 sin conflictos en c8532a9. Se adaptó la prueba para investigación vacía. El PR sigue abierto porque su historial incluye #44. Se excluyeron #44, #53 y #54.
- Temu conserva dos variantes separadas. Dunkin y Buin Zoo quedan fuera del catálogo y se filtran en copias locales hasta resolver las discrepancias de vigencia y canal.
- Pasaron las 5 pruebas de test_commercial695.py. commercial695.py contó 336 fichas, 0 duplicados, 0 vencidas y 0 con más de 7 días. Las 336 carecen de evidencia comercial independiente en el registro local. Queda pendiente su contraste.
- Se reutilizó la [regresión de GitHub Actions](https://github.com/IamKogah/SaleGo/actions/runs/49580188617) aprobada para 4bc7267 del PR, incluidos offline, fusión temporal y WebKit. El catálogo y la interfaz coinciden. La ejecución no cubre el commit selectivo exacto.
- Sin cambios en Firebase ni despliegue a producción.

## 2026-12-15 · SaleGo 6.9.6 · Integration Sprint 02

- En integration-696-staging, c6bade9 integra los cambios funcionales del PR #54 (77ae53f) sobre 1c10a9a. Se combinaron las tarjetas y el panel privado con las protecciones del #55. El comparador avanza al cambiar el día en Santiago si mostraba la fecha anterior.
- Se conservan las 336 fichas y las variantes nuevo y antiguo de Temu. Dunkin y Buin Zoo siguen fuera del catálogo. El planificador de alertas consulta la cuarentena por ID. Las fechas extraídas son indicios para revisión.
- Pasaron la suite local lifecycle696.test.cjs (vigencia, campañas futuras, favoritos, alertas, comparador y caché offline), 5 pruebas de roles de fecha, 9 de extracción y 14 del planificador sin envíos.
- Se excluyeron #53 y #44. Sin cambios en Firebase, altas de promociones ni despliegue. Siguen pendientes la verificación comercial independiente y las discrepancias de Dunkin y Buin Zoo.
- [Regresión conjunta de GitHub Actions](https://github.com/IamKogah/SaleGo/actions/runs/49583914609) aprobada sobre c6bade9, incluidos integridad comercial, caché, ahorro, Smart Push simulado y tres controles WebKit. Sin bloqueos técnicos en staging.
