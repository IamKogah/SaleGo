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
