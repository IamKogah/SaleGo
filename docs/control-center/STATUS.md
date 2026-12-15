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
