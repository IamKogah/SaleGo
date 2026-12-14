# Smart Refresh 6.9

Revisión diaria de fichas de Banco de Chile, a las 12:25 UTC (09:25 en Santiago durante horario de verano). El informe calcula el menor plazo entre vencimiento comercial, fecha de revisión + 7 días y última fecha explícita autorizada. Registra por separado las fichas inválidas, futuras o vencidas.

Cada ejecución consulta un máximo de 24 fichas, con rotación por fecha y opción manual de offset (0 es válido). Se respetan robots.txt, dominio oficial, ritmo y límites del recolector existente. Las fichas no consultadas permanecen en el informe. Con una cola estable de hasta 72 fichas, tres ejecuciones diarias completas cubren la cola; las variaciones y errores requieren seguimiento manual.

El JSON y el resumen de GitHub Actions no son una aprobación comercial. Incluyen señales textuales, huellas y extractos limitados, no certifican condiciones. Revisar manualmente y actualizar checked/dates únicamente mediante cambios explícitos y nueva validación. No modificar producción, Firebase, Smart Push ni los catálogos desde este flujo.

El trabajo de revisión manual continúa siendo necesario. Si vence la ventana y no existe revisión nueva, se conserva la política de retiro seguro del publicador.
