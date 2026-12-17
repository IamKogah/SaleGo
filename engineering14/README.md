# Engineering 14 · Smart Experience

Ensayo local sobre Pure.2 de Work, PR #63, 60b8a69ce0024b347a104c8875fbe02a9cfb1579, CI 50136470567 aprobado para esa base. Referencias consultadas en Notion: Product & Technology, Product Quality 01, Operation First 100 y seguimiento de Pure.2. No se localizaron las entregas íntegras Product Experience 08–13. Las decisiones siguientes son propuestas reversibles pendientes de cotejo. No se certifica aprobación ni despliegue.

## Qué probar

- First Visit ofrece una guía opcional sin registro. Entendido devuelve el foco al buscador y recuerda la decisión en el perfil local.
- Discovery aplica el filtro nativo desde intereses presentes en el catálogo. Mantiene los demás filtros y enfoca resultados. El interés nunca demuestra elegibilidad.
- Wallet reutiliza Mis tarjetas, Calendario y Favoritos con recuentos locales. Sin números de tarjeta, saldo financiero ni canjes.
- Personalization abre el formulario existente con foco en consentimiento. Elegir intereses no activa aprendizaje ni Push.
- Savings muestra mes y acumulado de registros manuales hasta hoy en Mi ahorro. Omite importes inválidos, fechas futuras e identificadores repetidos. Registrar lleva al formulario sin guardar automáticamente. Se corrigió el contraste del simulador oscuro en la composición.

## Reproducción

Desde la raíz con Node 24, Python 3, Playwright y Chromium instalado, ejecutar `python -B engineering14/preview.py` en un escritorio. Se abre un perfil desechable, con fecha de ensayo 17/12/2026 y sesión ficticia de prueba. No introducir datos reales. El host de prueba solo funciona dentro de la ventana interceptada. Cerrar descarta los datos. La vista se compone en memoria tras validar 27 huellas y aplicar el filtro privado del Worker. Sin servidor, cambios en site, acceso remoto ni modificación de los archivos de Work.

Para repetir en Linux con Chromium en /usr/bin/chromium, WebKit de Playwright y axe-core 4.10.3 local, ejecutar `AXE_PATH=/ruta/axe.min.js python -B engineering14/mobile.py`. La ejecución de referencia usó WebKit 2336 en PLAYWRIGHT_BROWSERS_PATH=/tmp/ms13. Todas las solicitudes pasan por el interceptor local. WebKit necesita el transporte habilitado para atender solicitudes interceptadas.

## Resultado

- Chromium y WebKit a 320 y 390 px, 4/4. Sin desborde horizontal en Inicio y Ahorro. Guía por teclado, navegación, retorno, intereses, foco, acumulado y cambio de perfil. Sin solicitudes a Firebase, Push o SW.
- axe-core, etiquetas WCAG 2 A/AA y 2.1 A/AA, sin infracciones detectadas en los nuevos bloques y formulario Smart Discounts en claro y oscuro. Controles nuevos de al menos 44 px de alto. Pendiente lectores de pantalla y dispositivos físicos.
- `node --test --test-isolation=none beta-access/integration.test.mjs security68/engineering11.test.cjs` pasó 11/11 sobre la base sin cambios. Sin CI nuevo ni prueba real de autenticación.
- Antes de integrar, cotejar PE08–13, coordinar los puntos de inserción con Work, revisar etiquetas de versión, regenerar las huellas y repetir controles de beta. Para revertir el ensayo, cerrar la ventana y usar Pure.2 sin la composición.
