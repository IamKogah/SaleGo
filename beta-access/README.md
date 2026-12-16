# Ensayo de acceso privado de SaleGo

Control de acceso para el Worker aislado `salego-beta-sandbox` en el plan Workers Free. El proyecto contiene una página y un JSON neutros. GitHub OAuth identifica las cuentas de ensayo mediante su ID numérico. Esta elección requiere una cuenta de GitHub para cada persona admitida. Validar esa condición con el fundador antes de elegir el proveedor para los participantes.

## Ensayo local

Desde la raíz del repositorio, ejecutar `node --test beta-access/worker.test.mjs` con Node 22 o posterior. Las pruebas simulan las respuestas de GitHub y el binding de archivos de Cloudflare.

## Configuración del sandbox

1. Registrar una aplicación OAuth de GitHub dedicada al ensayo. Usar como origen la URL HTTPS del sandbox y como URL de retorno exactamente ese origen seguido de `/_beta/callback`. Conservar los permisos de repositorios fuera de la aplicación.
2. En el Worker aislado guardar `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `BETA_SESSION_KEY` y `BETA_ALLOWED_GITHUB_IDS` como secretos. `BETA_SESSION_KEY` debe ser aleatoria de 32 bytes codificada en Base64 URL-safe sin relleno. En la lista indicar solo IDs numéricos de cuentas de ensayo, separados por comas. Agregar `BETA_ORIGIN` como variable con el origen HTTPS exacto sin barra final. No persistir valores privados en el repositorio ni en Notion.
3. Desplegar la carpeta de ensayo con Workers Free. `workers_dev` está deshabilitado en el archivo versionado. Para efectuar el ensayo, habilitar exclusivamente el hostname principal de ese Worker mediante una copia local de la configuración con `workers_dev: true`. Mantener `previews_enabled: false` y `assets.run_worker_first: true`. Confirmar el nombre del Worker y la cuenta antes de desplegar.
4. Probar en un navegador independiente una visita anónima a `/`, `/index.html` y `/catalogo-prueba.json`. Usar una cuenta de ensayo admitida y otra excluida. Retirar el ID admitido, comprobar la activación de la configuración nueva y repetir con la sesión anterior y una nueva. La sesión dura una hora y el Worker consulta la lista autorizada en cada solicitud. Volver a deshabilitar el hostname al cerrar el ensayo.

El Worker evita almacenar el token del proveedor y responde con `Cache-Control: private, no-store`. El ensayo bloquea service workers. Si se necesita funcionamiento offline para la beta, evaluar aparte qué recursos descargados quedarían disponibles después de revocar el acceso. Probar confidencialidad, compatibilidad móvil y límites en el despliegue real antes de preparar una candidata nueva. El ensayo no carga ni publica RC16, ni usa Firebase o cuentas de SaleGo.
