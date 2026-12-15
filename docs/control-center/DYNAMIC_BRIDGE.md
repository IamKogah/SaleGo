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
