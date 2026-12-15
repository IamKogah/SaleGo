# SaleGo Launch Readiness · 2026-12-15

## Primera visita

Base `b557fa9`, cambio `8cb46d8` del [PR #45](https://github.com/IamKogah/SaleGo/pull/45).
En localhost, Playwright abre una sesión nueva, espera al catálogo, escribe «la fete» sin acentos y abre el beneficio de Banco de Chile. La fecha se fija en el 15 de diciembre de 2026 para reproducir la disponibilidad. La respuesta de estado se retiene hasta que se empieza a escribir. Se interceptan conexiones externas y se desactiva el service worker para aislar el recorrido.

| Perfil Chromium | Buscador antes → después | Catálogo listo | Ficha abierta desde inicio | Separación buscador → botón |
|---|---:|---:|---:|---:|
| Pixel 5 | 9009 → 400 px | 0,76 s | 0,95 s | 623 px |
| iPhone 13 | 9009 → 399 px | 0,44 s | 0,58 s | 622 px |

La [validación WebKit de GitHub Actions](https://github.com/IamKogah/SaleGo/actions/runs/49495698175) con iPhone 13 registró catálogo listo en 0,63 s, ficha abierta en 1,08 s, buscador a 419 px y distancia hasta el botón de 635 px. El foco se mantuvo en los tres recorridos.

Una ejecución por perfil del cambio final. Son píxeles CSS y tiempos de automatización sin lectura humana. La mejora demostrada es la posición, la conservación del foco y el acceso a la ficha. Un muestreo previo de Pages dio HTTP 200 para HTML y ofertas, con tiempos totales de transferencia de 0,35 y 0,16 s desde el entorno de trabajo. No mide redes celulares ni el tiempo de carga percibido.

## Resultados y límites de la revisión

| Área | Hallazgo y comprobación |
|---|---|
| Inicio e invitado | Smart Match desplegaba un panel de 7881 px antes del buscador. Ahora calcula al enviar su formulario. El buscador está en la primera pantalla y el teclado permite saltar a los resultados. El usuario puede continuar sin cuenta. |
| Carga y recuperación | Se distingue la carga del catálogo vacío. Al bloquear ofertas.json en una sesión sin caché, Reintentar recuperó el catálogo. Una respuesta tardía de estado ya no reemplaza la pantalla de búsqueda. |
| Registro y acceso | Comprobados campo de contraseña oculto, consentimiento obligatorio y conservación del formulario durante la actualización del catálogo. Alta, salida, reingreso y eliminación con identidad sintética en emulador. Falta Google y entrega real de correo. |
| Bancos y tarjetas | Selección de banco, alta y baja de tarjeta declarada, Visa Infinite y coincidencias con Smart Match. El filtro sin bancos explica cómo continuar. |
| Buscador, filtros y favoritos | Consulta sin acentos, filtro Banco de Chile, apertura de condiciones y persistencia de favorito tras recarga. Los filtros desplazan las herramientas secundarias después de los resultados. |
| Exactitud | 338 registros, cero errores estructurales y una URL compartida por las dos variantes de Temu. La Fête muestra 20 % y el simulador dio $6.000 de ahorro sobre $30.000 en la prueba. Ninguna ficha tiene contraste comercial completo según cross693. La revisión de Dunkin’ del 14 de diciembre se excluye de destacados y avisa de la diferencia entre 2025 y 2026. |
| Comparador | Con una sola alternativa de precio incierto se muestra la explicación sin abrir manualmente el desplegable. No se calcula un precio sin confirmar condiciones. |
| Alertas, privacidad y seguridad | Alertas locales accesibles como invitado. Sin formulario de Push para invitado. Pruebas de Push sin envíos y reglas de aislamiento con emuladores. La contraseña sintética no apareció en localStorage. Sin cambios en reglas, telemetría ni servicios de pago. No se probó entrega en dispositivo. |
| Accesibilidad | axe-core 4.10.3, reglas WCAG 2 A/AA y 2.1 A/AA, perfil Pixel 5, tema claro. Cero infracciones detectadas en inicio, bancos, cuenta de invitado, comparador, favoritos y alertas. Se añadió nombre accesible a la ficha y contexto al botón. Pendiente probar VoiceOver, TalkBack y texto ampliado. |
| PWA | Manifest con alcance relativo, standalone e iconos de 192 y 512 px. Service worker en Chromium con recursos de prueba, instalación, control, caché, respuesta 503 y 404, exclusión de datos privados, navegación sin conexión y reconexión. Falta instalación manual en teléfonos reales. |

## Regresión reproducible

- `python security68/launch693.py` con Chromium en /usr/bin/chromium y `python security68/launch693.py --webkit` con Playwright WebKit. Para la referencia histórica, ejecutar el script con `--baseline` sobre la copia inicial del sitio.
- `python -m unittest discover -s scripts`, `python -m unittest discover -s push62` y `python -m unittest discover -s security68`. Pasaron 146, 26 y 5 pruebas respectivamente.
- `node --test security68/*.test.cjs` pasó 13 suites. En security68, `SALEGO_RULES=firestore.fixture.rules npm run test:firebase` pasó 87 pruebas y `npm audit --package-lock-only` informó cero vulnerabilidades.
- `python scripts/integrity68.py`, `python scripts/cross693.py` y `python security68/pwa_browser68.py`. En local se usó el ejecutable de Chromium instalado para la prueba de la PWA.

## Evidencias en espera

El [PR #44 de Dot](https://github.com/IamKogah/SaleGo/pull/44) estaba abierto y separado de main en la revisión. Incluía 33 registros, 25 marcados como verificados por Dot, cinco pendientes, uno contradictorio y dos vencidos. La comparación inicial por banco y nombre o URL encontró coincidencias de FlixBus y Buin Zoo con el catálogo. No se promovieron datos de investigación a producción. La fecha de inicio, los topes y la compatibilidad con el esquema de cada promoción deben comprobarse antes de incorporarlas.

## Criterio para los primeros diez participantes

Empezar a contar al abrir SaleGo por primera vez. Sin dar pistas de navegación, pedir que encuentren un descuento para su banco y confirmen comercio, día y requisito de tarjeta. Detener el reloj cuando abran una ficha aplicable y comprobar que interpretaron las condiciones. Contar por separado los aciertos en menos de 30 segundos, los intentos más lentos, los abandonos y los casos sin oferta aplicable. Registrar solo resultados agregados por plataforma, sin nombres, bancos, búsquedas ni identificadores. Completar con instalación, uso sin conexión y permisos de notificación en ambos sistemas.
