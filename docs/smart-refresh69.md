# Smart Refresh 6.9

Revisión diaria de fichas de Banco de Chile, a las 12:25 UTC (09:25 en Santiago durante horario de verano). El informe calcula el menor plazo entre vencimiento comercial, fecha de revisión + 7 días y última fecha explícita autorizada. Registra por separado las fichas inválidas, futuras o vencidas.

Cada ejecución consulta un máximo de 24 fichas, con rotación por fecha y opción manual de offset (0 es válido). Se respetan robots.txt, dominio oficial, ritmo y límites del recolector existente. Las fichas no consultadas permanecen en el informe. Con una cola estable de hasta 72 fichas, tres ejecuciones diarias completas cubren la cola; las variaciones y errores requieren seguimiento manual.

El JSON y el resumen de GitHub Actions no son una aprobación comercial. Incluyen señales textuales, huellas y extractos limitados, no certifican condiciones. Revisar manualmente y actualizar checked/dates únicamente mediante cambios explícitos y nueva validación. No modificar producción, Firebase, Smart Push ni los catálogos desde este flujo.

El trabajo de revisión manual continúa siendo necesario. Si vence la ventana y no existe revisión nueva, se conserva la política de retiro seguro del publicador.

## Smart Collector Dynamic

La consulta HTTP continúa como primera opción. Cuando devuelve plantillas incompletas, el navegador reutiliza el recolector existente, solo con autorización real documentada en SALEGO_BROWSER_AUTHORIZATION y rutas públicas concretas. Sin autorización no se activa; máximo cuatro renders por ejecución, sin cookies de sesión, acceso a terceros, POST, captcha ni evasión de bloqueos. Se respeta robots.txt y se detiene el host ante 401/403/429 o verificación humana. El resultado sigue siendo evidencia, no aprobación. No se modifica la variable de autorización ni se afirma que el banco haya autorizado esta modalidad.

## Priorización de renovación (14-12-2026)

Las ejecuciones automáticas seleccionan primero revisiones vencidas, luego urgentes (hasta dos días) y después programadas, rotando dentro de cada grupo. El offset manual permite examinar otros bloques. Una acumulación de fichas urgentes puede demorar las programadas; no se garantiza la cobertura total si la cola cambia o las fuentes fallan.

Se contrastaron cinco fichas sin ampliar la ventana de fechas: Domino’s, Cioccolata Centro, Marley Coffee, Haka Honu y Dr. Pet. El listado y las fichas son fuentes públicas indexadas, algunas con antigüedad de semanas o meses; no equivalen a una consulta dinámica en vivo. Se precisaron exclusiones de Domino’s y tope por mesa de Cioccolata. Las demás fichas requieren revisión individual.
