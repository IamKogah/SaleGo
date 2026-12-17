# Ensayo de acceso privado de SaleGo

Control de acceso para el Worker aislado `salego-beta-sandbox` en el plan Workers Free. El proyecto contiene una página y un JSON neutros. GitHub OAuth identifica las cuentas de ensayo mediante su ID numérico. Esta elección requiere una cuenta de GitHub para cada persona admitida. Validar esa condición con el fundador antes de elegir el proveedor para los participantes.

## Ensayo local

Desde la raíz del repositorio, ejecutar `node --test beta-access/*.test.mjs` con Node 22 o posterior. Las pruebas simulan las respuestas de GitHub y el binding de archivos de Cloudflare.

## Configuración del sandbox

1. Registrar una aplicación OAuth de GitHub dedicada al ensayo. Usar como origen la URL HTTPS del sandbox y como URL de retorno exactamente ese origen seguido de `/_beta/callback`. Conservar los permisos de repositorios fuera de la aplicación.
2. En el Worker aislado guardar `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `BETA_SESSION_KEY` y `BETA_ALLOWED_GITHUB_IDS` como secretos. `BETA_SESSION_KEY` debe ser aleatoria de 32 bytes codificada en Base64 URL-safe sin relleno. En la lista indicar solo IDs numéricos de cuentas de ensayo, separados por comas. Agregar `BETA_ORIGIN` como variable con el origen HTTPS exacto sin barra final. No persistir valores privados en el repositorio ni en Notion.
3. Desplegar la carpeta de ensayo con Workers Free. `workers_dev` está deshabilitado en el archivo versionado. Para efectuar el ensayo, habilitar exclusivamente el hostname principal de ese Worker mediante una copia local de la configuración con `workers_dev: true`. Mantener `preview_urls: false` y `assets.run_worker_first: true`. Confirmar el nombre del Worker y la cuenta antes de desplegar.
4. Probar en un navegador independiente una visita anónima a `/`, `/index.html` y `/catalogo-prueba.json`. Usar una cuenta de ensayo admitida y otra excluida. Retirar el ID admitido, comprobar la activación de la configuración nueva y repetir con la sesión anterior y una nueva. La sesión dura una hora y el Worker consulta la lista autorizada en cada solicitud. Volver a deshabilitar el hostname al cerrar el ensayo.

## Control anónimo antes de abrir la beta

Con el código neutro desplegado y el hostname principal habilitado temporalmente, ejecutar:

```sh
node beta-access/verify-anonymous.mjs https://salego-beta-sandbox.<subdominio>.workers.dev
```

El comando se limita al hostname del sandbox y realiza diez solicitudes sin sesión, sin seguir redirecciones ni imprimir cookies, estados OAuth o tokens. Exige 401 en portada, HTML y JSON (incluidos HEAD y una petición con rango), en un nombre reservado para el catálogo real y en el callback inválido. También exige un inicio OAuth hacia GitHub con PKCE y sin scopes, además de encabezados no-store y noindex. La comprobación falla si el servidor no responde, falta configuración o entrega una página sin autenticación. No ejecutarla contra producción ni habilitar previews. Sustituir `<subdominio>` por el valor verificado en Cloudflare.

Resultado verde no implica una beta aprobada: aún se deben verificar con cuentas reales el acceso autorizado, la cuenta excluida, la revocación de sesión existente y los dispositivos móviles. Conservar RC16 e invitaciones fuera del sandbox hasta superar esos controles.

El Worker evita almacenar el token del proveedor y responde con `Cache-Control: private, no-store`. El ensayo bloquea service workers. Si se necesita funcionamiento offline para la beta, evaluar aparte qué recursos descargados quedarían disponibles después de revocar el acceso. Probar confidencialidad, compatibilidad móvil y límites en el despliegue real antes de preparar una candidata nueva. El ensayo no carga ni publica RC16, ni usa Firebase o cuentas de SaleGo.

## Alternativa de despliegue para el editor web del Worker aislado

Si Wrangler no está autenticado, generar el módulo neutro con `node beta-access/build-dashboard.mjs` y comprobar `node --test beta-access/*.test.mjs`. El archivo versionado `dashboard-worker.mjs` conserva el mismo control de acceso del Worker y sustituye exclusivamente el adaptador de los dos archivos de ensayo por respuestas embebidas. No contiene RC16 ni usa Firebase. Verificar que el archivo coincide con la salida reproducida antes de copiarlo al editor de `salego-beta-sandbox`.

No copiarlo a producción ni a otro Worker. Las variables y los secretos se conservan en el panel, no en el código. Mantener el hostname y previews desactivados mientras se comprueba el despliegue. Antes del OAuth real, revisar el tratamiento de registros de solicitudes y evitar registrar códigos de autorización. La prueba con esta variante **no** valida el binding ASSETS, el enrutamiento de archivos estáticos de Cloudflare ni el paquete RC16. Esas pruebas siguen pendientes en la arquitectura de despliegue definitiva.
