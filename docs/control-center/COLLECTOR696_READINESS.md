# SaleGo 6.9.6 — puertas de validación del Collector 5.0

Corte documental: 15/12/2026. Base: integration-696-staging, Sprint 08, CI 49682905381. Revisión estática de scripts/collector696.py, scripts/test_collector696.py y JANUARY696.md. No se ejecutó el recolector en vivo ni se aprobaron ofertas.

## Prioridad comercial

- 434 fichas: 348 vencen antes del 1/1/2027, 52 tienen fin posterior sin fechas de enero habilitadas, 34 tienen fechas aplicables (todas Itaú). Las últimas siguen sujetas a frescura y elegibilidad.
- Priorizar las 52 por próxima ocurrencia, categoría esencial y cobertura regional. Revalidar D−7; no usar proyección como evidencia.
- Las 50 altas manual696 requieren confirmar condiciones; mantener sin estimador ni Smart Push hasta superar sus controles.
- Separar las 280 evidencias de Dot, las 434 fichas y el inventario de 54 URLs. Ninguna de estas cifras prueba el canje.

## Puertas técnicas propuestas para Sprint 09

| Puerta | Criterio de aceptación |
|---|---|
| Inventario | Ejecutar modo listado sin red; verificar cuatro bancos y 54 URLs del corte. Medir fuentes por tipo, no contar cada URL como una oferta. |
| Cambios | Fixtures de HTML/PDF: mismo documento sin nueva alerta; cambio de tasa, fecha, cláusula o huella crea revisión. |
| Contexto | Probar páginas con varias campañas, encabezados antiguos, fechas de abono y exclusiones; evitar que fechas de una cláusula se atribuyan a otra. La extracción actual aplana el texto y sus resultados son solo indicios. |
| Persistencia | Probar dos instantáneas con cola previa, duplicación y resolución explícita; actualmente collect conserva la cola anterior y deduplica por URL/motivo, sin distinguir un pendiente ya resuelto. No eliminar evidencia ni aprobar automáticamente. |
| Fallos | Probar robots no interpretable, denegación, 429, PDF sin texto, tamaño máximo y redirección; registrar bloqueo y suspender origen. No relajar las guardas. |
| Piloto | Solo con autorización documentada del acceso, una fuente representativa por banco, sin credenciales, sin seguir enlaces automáticamente, con salida privada. Si no hay permiso o datos suficientes, usar fixtures y declarar piloto pendiente. |
| Medición | Registrar consultadas, bloqueadas, con texto, incompletas, cambios y posibles campañas; cero altas o publicaciones automáticas. No repetir en vivo sin hipótesis nueva. |
| Release | Regresión conjunta sobre el SHA exacto; prueba física iOS/Android pendiente; lista de cambios y plan de reversión; aprobación explícita antes de producción. |

## Responsabilidades

Dot: contrastar cláusulas y nuevas bases, especialmente los 52 casos de continuidad y futuras renovaciones, únicamente dentro de su ventana de frescura. Codex: fixtures, controles del recolector, integración técnica y pruebas. Coordinación: revisar los resultados y gates, sin modificar producción. Presupuesto adicional $0.

No se ejecutaron tests nuevos: este PR es exclusivamente documental. Los riesgos descritos son hipótesis de revisión estática, no fallos demostrados en vivo.
