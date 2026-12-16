# SaleGo 6.9.6 · Sprint 15 · Validación de integración

16/12/2026 · integration-696-staging · Base f87c6cf · Pruebas y herramientas db4d79d

**GO para la prueba bancaria privada. NO-GO para producción y canjes reales.** Se conserva el código de la aplicación bancaria del Sprint 14. No se desplegaron reglas, no se habilitaron emisores ni se activó facturación.

## Acceso desde iPhone

1. En Windows, cerrar el servidor anterior con Ctrl+C y extraer SaleGo-Windows.zip en otra carpeta. Conectar PC y teléfono a la misma Wi-Fi privada. Usar Python 3.10 o posterior.
2. Ejecutar Iniciar.cmd. Seleccionar la IPv4 de Wi-Fi que muestra ipconfig o pulsar Enter si es la primera. Permitir acceso de Python solo en redes privadas.
3. Escanear con la cámara del iPhone el QR que aparece en el PC. Si el navegador no abre, hacer doble clic en Abrir-iPhone.html, generado al iniciar. También sirve la dirección HTTP impresa por el servidor. No hace falta instalar una app de QR.
4. Confirmar S15 · HF2-iOS. En Mi ahorro, elegir una fecha en Smart Delivery, girar el equipo y comprobar que el valor queda dentro del panel. Probar una selección de banco y favorito ficticios. Mantener el PC despierto. Al terminar pulsar Ctrl+C.
5. Si la dirección abre en el PC pero no en Safari, revisar red de invitados, aislamiento Wi-Fi, VPN y permisos de red local. No abrir puertos del router ni desactivar el cortafuegos.

El QR se genera en el PC con Segno 1.6.6. Quien tenga acceso a esa red y puerto puede ver la interfaz de prueba. La vista excluye configuración Firebase, cuentas, envíos reales y archivos privados. HTTP por IP permite validar la interfaz. Para validar PWA se necesita HTTPS de confianza. HTTPS.cmd requiere una cadena cert.pem y una clave local key.pem fuera de site, con la IPv4 como SAN. No compartir claves ni ignorar avisos TLS. El portal de Cloud exige la sesión del titular y está sujeto a la vida del entorno. No se verificó el inicio de sesión del titular ni una instalación física del nuevo ZIP.

## Evidencia de ejecución

| Control | Resultado |
|---|---|
| Paquete | Extraído en Linux. QR decodificado con ZXing, URL abierta en WebKit con perfil iPhone 13, 460 fichas, siete rutas privadas rechazadas. No se ejecutó Windows físico en esta ronda. |
| Portal | Servidor 200. Comprobados los 15 recursos y descarga idéntica. Seis rutas excluidas. Petición HTTPS sin credenciales 401. |
| Integración de cuenta | WebKit y Chromium, dos contextos independientes por motor, identidad sintética, activación voluntaria de sincronización, recarga, recuperación en otro contexto, copia y restauración, denegación de Admin y salida a invitado sin favoritos de la cuenta. |
| Persistencia | La sesión sobrevive a la recarga de la misma pestaña. Un segundo contexto empieza sin sesión. Se conserva browserSessionPersistence. No se probó recuperación de contraseñas ni OAuth externo. |
| Permisos | Se usaron las reglas candidatas de ensayo. Se conserva el resultado de 87/87 por conjunto de reglas del Sprint 14. Las reglas base permiten cerrar la cuenta y crear una suscripción en el mismo lote. La candidata lo rechaza. Falta confirmar las reglas reales. |
| Partners | Cuatro casos automáticos aprobados. Ocho transacciones para el mismo derecho emitido por la organización A, una aceptada y siete sin nuevo recibo. Se rechazaron sobrescritura y borrado. Se verificaron revocación durante sesión, separación de organizaciones, identidad, vigencia y campos permitidos. |
| Recuperación | Reconstrucción desde git archive de db4d79d en directorio separado. Los 27 archivos del paquete coinciden byte a byte con los entregados. |

En Chromium el origen de página simulado provocó un rechazo de red local. Servir el HTML en 127.0.0.1 y conectar el SDK local a los emuladores resolvió el problema sin deshabilitar protecciones del navegador. La configuración de demostración se inyecta solo durante la prueba. Ningún teléfono recibe el SDK de ensayo ni credenciales.

### Reproducción aislada

Usar un directorio temporal de confianza con Node 24, Java 21, Python y Playwright con WebKit y Chromium. Copiar site y security68 conservando la estructura. Usar un perfil local vacío, sin credenciales de nube. Dentro de security68 ejecutar los siguientes comandos por separado. No usar firebase deploy. La prueba Partners vacía únicamente su base efímera al inicio.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node_modules/.bin/firebase emulators:exec --project demo-salego-s15 --config demo15.json --only auth,firestore "python -B integration15.py"
node_modules/.bin/firebase emulators:exec --project demo-salego-partners15 --config partners15.json --only firestore "node --test partners15.test.mjs"
```

Auth escucha en 19099 y Firestore en 18080. El navegador usa 18115. Partners usa Firestore en 18081. Todas las direcciones son de loopback. No conservar registros de depuración con identificadores de prueba. El ensayo bancario se ejecutó con emulators:start y las variables de conexión locales correspondientes. La CLI fijada es 15.39.0. Revisar la compatibilidad con Java antes de actualizarla.

## Revisión comercial

[PR #44, corte cd06f31](https://github.com/IamKogah/SaleGo/commit/cd06f313240da354227fcc2b70e1d15a88a2655b) sin cambios desde el Sprint 14. 359 evidencias de Dot, incluidas 27 pendientes y 23 contradictorias. Se mantuvo el historial reconciliado y el archivo de investigación separado. Control documental, sin verificar pagos reales. No hay evidencia nueva para levantar bloqueos.

- Santander y AMEX. Cnit, La Mesa, Ronda, Sicily, Jeró Bistro de Mar, Winecaina y La Dicha requieren aclarar cuenta frente a tarjeta.
- VIK Chile Hotel, Vira Vira, Avis/Budget y Hertz necesitan una ventana de compra aplicable. Examedi tiene tasas contradictorias. Salcobrand y Cruz Verde requieren elegibilidad por póliza.
- Puma, Terralomas, La Sureña, Puerto Colono, Cambalache y Canasta Raíces Sanas carecen de algún requisito de canje, día o tasa. Ocarrol requiere separar el arriendo elegible del resto y verificar días.
- Mall Sport requiere condiciones de la edición de enero. No trasladar el stock ni la vigencia de financiación a Thermomix. Coya Business continúa en revisión. Viña VIK, Parkup Ripley, Consorcio y Gasco siguen pendientes de evidencia específica.
- McDonald's MACHBANK. Las bases mencionan compra mínima de $12.000 y los pasos exigen superar ese monto. Las dos fichas ya advierten comprar por encima. No garantizar el punto exacto. Exigir aclaración o corrección de la afirmación ambigua antes de salir. Conservar las restricciones de Justo, Tololo Beach, Dunkin’ y Buin Zoo.

El 16/12, commercial695 informó 460 fichas, cero duplicados, cero vencidas y cero fuera de frescura. No ampliar calendarios. Antes de publicar repetir el control con la fecha de salida, empezando por las 42 fichas con cinco días desde la revisión al corte.

## Respaldo y recuperación

**Paquete de prueba.** Registrar SHA, versión, fecha y hash del ZIP en almacenamiento privado. Verificar el archivo entregado con Get-FileHash .\SaleGo-Windows.zip -Algorithm SHA256 en PowerShell. El SHA-256 de esta entrega es `a3f336885a252c5fbca4d5ee7df9abbb3a8b012d205105518b04876d799cbf86`. Conservar el ZIP anterior por separado. Si se pierde el paquete, reconstruir en una carpeta privada vacía desde la raíz del repositorio con el wheel oficial de Segno. El script verifica su huella. El empaquetado puede variar por las marcas de tiempo. Comparar el contenido extraído.

```sh
mkdir recuperacion
git archive db4d79d security68/preview15 site | tar -x -C recuperacion
python recuperacion/security68/preview15/build.py segno-1.6.6-py3-none-any.whl SaleGo-Windows.zip
```

No servir la carpeta de recuperación. Usar solo el ZIP con lista explícita de archivos. Ante regresión, detener el servidor, conservar evidencias y abrir la copia anterior ya verificada en una carpeta distinta. Confirmar versión, catálogo, cuarentenas y fechas. No restablecer datos desactualizados como ofertas vigentes. No cambiar Firebase.

**Cuenta en un entorno autorizado.** El ZIP de invitado no incluye cuentas. En la aplicación con cuenta, esperar la sincronización, comprobar el titular, descargar la copia local y proteger el JSON como dato personal en almacenamiento cifrado. Guardar una segunda copia privada separada. No adjuntarla a GitHub. Para recuperar, respaldar primero el estado actual, pausar la sincronización y seleccionar la importación de copia de la misma cuenta. El formato SaleGo-local-6.1 combina datos y conserva el estado local ante conflictos. Revisar favoritos, bancos, ahorros y alertas antes de reactivar la sincronización. Si hay divergencias, mantener la pausa y conservar ambas copias. No borrar almacenamiento ni cerrar la cuenta para probar la recuperación.

Esta copia no restaura credenciales, sesiones, permisos, Plus, suscripciones, contadores locales de Justo ni el proyecto Firebase. No se ejecutó un respaldo de producción. Una recuperación administrativa completa sigue requiriendo un procedimiento independiente autorizado.

## Decisión Partners

Mantener [Partners 2.5](PARTNERS25.md) en ensayo. El documento de canje se identifica por organización y derecho preemitido, con una única alta permitida. La transacción no realiza pagos ni efectos externos. No se ha demostrado emisión única por persona y campaña, entrega segura de códigos, control de fraude, conciliación financiera, capacidad bajo carga o disponibilidad con cupos gratuitos. No aceptar canjes offline ni prometer operación comercial a coste cero. No dar credenciales administrativas a operadores. Priorizar la aplicación bancaria.
