# SaleGo 6.9.6 · Engineering 10

Comparación local de portada en Chromium a 390 × 844. A la izquierda está main 163e6d7 y a la derecha la integración de Ink & Butter 1.2 c02a38e sobre b68f383. Se usaron catálogos históricos de ensayo. Los recuentos no indican cobertura vigente.

![Portadas](iphone.png)

La publicación diaria de Pages toma main. Mantener esta rama separada. El ensayo neutro sigue usando wrangler.jsonc. La configuración alternativa wrangler.integration.jsonc selecciona site con el Worker delante de cada recurso. Ambas dejan cerradas las rutas. Validar primero los controles de SPRINT17.md, la lista autorizada y el catálogo vigente. El sandbox restringe las conexiones externas y los workers por CSP. Cloud Sync y Smart Push requieren validación separada. Para revertir en Cloudflare, cerrar la ruta y restaurar el deployment previo registrado. En Git revertir el commit de integración sobre esta rama.

En cada entrega cambiar conjuntamente currentBuild, version.json y la caché de sw.js, incluidos los retrocesos hacia otra compilación. Ejecutar python security68/beta10.py con WebKit. En móvil abrir el menú superior y elegir Ajustes. La aplicación consulta la versión al volver al primer plano y ofrece recargar sin borrar preferencias. El almacenamiento del navegador es independiente en cada dominio.

Free y Plus mantienen el piloto existente. Partners y Ads siguen desactivados. No hay facturación. Las preferencias del cliente no conceden privilegios.

## Perfiles locales de la beta
La versión e10.4 usa un identificador derivado por HMAC tras validar la sesión. BETA_LEGACY_OWNER identifica la cuenta GitHub del propietario del repositorio para conservar las claves locales anteriores a las invitaciones. Solo tiene efecto tras validar la firma y la lista de acceso. No concede acceso. Mantener esa variable en la configuración privada del sandbox. Si falta, las claves antiguas quedan intactas y el perfil se inicia separado. Cambiar la clave HMAC cambia los identificadores de almacenamiento. Planificar la recuperación antes de rotarla.
La separación evita mezclar perfiles en la interfaz. Los datos siguen en el almacenamiento del navegador, accesibles para quien controla el dispositivo. Usar perfiles de navegador distintos en equipos compartidos. Firebase y las altas de Push quedan deshabilitados en la beta.

## Cerca de Ti
Se incluyen Leaflet 1.9.4 y su licencia BSD en site/vendor/leaflet. Los hashes SRI de index.html corresponden a los bytes originales del paquete npm. Conservar los finales de línea. El mapa solicita imágenes de calles a tile.openstreetmap.org y envía únicamente el origen en el encabezado Referer. No almacenar ni precargar teselas. Al abrir Cerca de Ti se revela al proveedor la zona visible. El permiso de ubicación se solicita solo al pulsar el botón. La prueba local python security68/map10.py simula GPS y teselas en Chromium y WebKit.
