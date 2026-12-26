# SaleGo — beta nativa Ink & Butter

Referencia web: `feat/planes-negocios`, versión 7.0.0-planes.1. Esta beta usa Expo SDK 58, React Native y TypeScript. La rama `feat/salego-mobile` es independiente de la web; no publicar ni fusionar automáticamente a producción.

## Arranque en Windows (PowerShell)

En una copia actualizada del repositorio:

```powershell
Set-Location "$env:USERPROFILE\SaleGo-Planes"
git switch feat/salego-mobile
git pull --ff-only
Set-Location mobile
npm.cmd ci
npx.cmd @expo/agent-cli status
npm.cmd run test:native
node scripts/check-syntax.cjs
```

Para iniciar Expo Go, PC y teléfono deben estar en la misma red Wi-Fi; activa Red local para Expo Go en iOS. Si el iPhone muestra 5G y el proyecto se queda en Opening project, vuelve a conectarlo al Wi-Fi y escanea el QR actual:

```powershell
npx.cmd expo start --go --lan --clear
```

Si no funciona la red local, el túnel publica una URL accesible desde Internet (no compartir, detener cuando terminen las pruebas). El túnel oficial de SDK 58 requiere una cuenta Expo: ejecutar `npx.cmd expo login` y luego `npx.cmd expo start --tunnel --clear`. En caso de preferir ngrok, la alternativa es `npx.cmd expo start --tunnel ngrok --clear`. No compartir credenciales ni códigos de acceso por chat. Si Expo Go no es compatible con el SDK o la combinación de módulos, seguir el diagnóstico de `npx.cmd @expo/agent-cli status`.

## MX-19 · Dashboard y gestión de promociones

1. Mi cuenta → Empresas → Dashboard. Comprueba que sus contadores corresponden solo a borradores del dispositivo, que las fechas de vencimiento son correctas y que los accesos abren el filtro correspondiente.
2. Crea un perfil local si aún no tienes uno; crea promoción, completa campos, inspecciona la vista previa y guarda. Marca lista para revisión (solo etiqueta local), edita (vuelve a preparación), archiva, recupera, duplica (nuevo formulario), busca, comparte voluntariamente o elimina con confirmación. Comprueba la persistencia al reiniciar. No se publica ni se envía nada.
3. La sección Rendimiento comercial no inventa métricas. Los planes son los existentes, sin cambios de precio, cobro ni permisos. Abre únicamente el portal privado autorizado para consultar estadísticas reales.
4. Google requiere integración y una compilación de desarrollo, además de habilitación autorizada del proveedor en salego-beta. No funciona en Expo Go. Puedes usar una dirección Gmail en el flujo de correo con una contraseña propia de SaleGo.
5. Diagnóstico de acceso (Node moderno, solo lectura, dentro de mobile): `node scripts/check-beta-auth.cjs`. No muestra claves ni envía credenciales. Si indica NOT_CONFIGURED/MISSING_API_KEY/API_KEY_INVALID, ejecuta `node scripts/setup-beta-auth.cjs` según MX-17 y reinicia Metro con `npx.cmd expo start --go --lan --clear`. Si confirma proyecto, prueba Mi cuenta → Comprobar conexión beta → Crear cuenta con correo (verifica mensaje, incluido spam) → Iniciar sesión. No compartas contraseña ni clave por chat. Confirmar proyecto no acredita identidad, entrega de correo ni acceso real desde iPhone.
6. Ejecuta `npm.cmd run test:native` (107/107 en entorno de ingeniería), `node scripts/check-syntax.cjs`, además de typecheck/lint/smoke y prueba física cuando estén disponibles. No se verificó compilación TSX ni ejecución nativa aquí.

## MX-18 · Personalización inicial opcional

- Inicio → Personaliza SaleGo → Personas → bancos → tarjetas vecinales → telefonía → intereses → Guardar y ver mis beneficios. Probar Movistar y una comuna existente. Los pasos son opcionales y no reemplazan tarjetas ni membresías guardadas.
- Inicio → Ahora no: oculta solo la invitación; el catálogo sigue accesible. Mi cuenta → Personalizar mi espacio reabre el asistente. Cerrar no aplica el borrador. Omitir no borra selecciones.
- Mi cuenta → Personalizar mi espacio → Empresas → Ir a Empresas abre el panel comercial local. Cambiar a Personas desde el selector y reiniciar la app para comprobar que se conserva la preferencia de interfaz. No concede roles ni acceso comercial.
- Probar en tema claro y oscuro; reiniciar para confirmar que bancos y membresías, favoritos, ahorro, borradores y elección de espacio se conservan. Las preferencias pueden editarse en Billetera/Mi cuenta. Confirmar que Google se muestra como próximo y no inicia un flujo imposible en Expo Go.
- Pruebas de lógica: 94/94. Comprobar sintaxis antes de Expo y completar verificación visual, typecheck, lint y smoke en el entorno con dependencias. Ningún cambio en Firebase, sincronización, catálogo, planes ni cobros.

## MX-17 · Identificación beta y Empresas

La consola Firebase del proyecto aislado `salego-beta` confirmó el 25/12/2026 (Chile) el método correo/contraseña habilitado, Spark USD 0/mes, Firestore vacío en Santiago y reglas activas que deniegan lecturas/escrituras. No se habilitó Google ni se creó ningún usuario. El servicio de identidad puede aceptar registros con su cliente público, pero esto **no concede ningún permiso de lectura/escritura, admisión a la beta web, promoción o suscripción**. No distribuir aún el bundle configurado a terceros.

Para activar esta prueba exclusivamente en tu PC:

1. En [Configuración general de SaleGo Beta](https://console.firebase.google.com/project/salego-beta/settings/general), sección Tus apps → SaleGo Beta Web → Configuración SDK, copiar solo el valor público de `apiKey` (no contraseña, service account ni client secret). Si el proyecto no es salego-beta, detenerse.
2. Desde mobile ejecutar `node scripts/setup-beta-auth.cjs`, pegar ese valor y Enter. El script hace una solicitud GET al endpoint público de Identity Toolkit, valida el ID de proyecto (slug o número exacto confirmado) y guarda las dos variables públicas en `.env.local`, respetando otras líneas. En fallo no modifica el archivo.
3. Reiniciar Metro con `npx.cmd expo start --go --lan --clear`. En Mi cuenta usar un correo de pruebas controlado, registrarse, abrir el enlace de verificación y después iniciar sesión. Comprobar que la identidad caduca, cierra sesión y no habilita Plus, datos ajenos ni portal web. La sesión es una identidad temporal de vista sin tokens persistidos. No probar usuarios reales de terceros y no compartir el bundle. Borrar cuentas de prueba en consola solo previa autorización; para detener registros basta deshabilitar el proveedor en el proyecto beta y retirar las dos variables locales.
4. En Mi cuenta → Empresas, crear perfil público local, guardar/editar/eliminar un borrador con fechas válidas y comprobar que persiste al reabrir. Ver planes solo de negocios; volver a Personas y verificar suscripciones personales y billetera intactas. El portal privado es independiente y requiere sus propios permisos. No hay aprobación, estadísticas de canjes o publicación desde borradores locales.
5. Google: mantener la opción como pendiente hasta configurar un identificador de app iOS/Android, cliente OAuth dedicado a salego-beta, proveedor Firebase, callback nativo y compilación de desarrollo conforme a la documentación de Expo. Usar SDK recomendado compatible con SDK 58, validar la identidad del proyecto y verificar el resultado del proveedor; no reutilizar credenciales web ni usar Expo Go como sustituto de la compilación. No habilitar facturación ni ejecutar una compilación de pago sin autorización.

## MX-16 · Nota histórica


Mi cuenta permite acceder como invitado sin cambiar datos del dispositivo. En MX-16 se dejó el código de correo (registro, recuperación, verificación y acceso temporal) **deshabilitado por defecto**. Desde MX-17 el proveedor de correo está habilitado en consola beta; el dispositivo aún requiere configuración local y cuenta de prueba autorizada. Google se presenta como opción pendiente: requiere configurar un proveedor OAuth y una compilación de desarrollo; las bibliotecas nativas de Google no están incluidas en Expo Go.

Para una prueba posterior **autorizada** de correo, primero confirmar en Firebase Console el proyecto aislado `salego-beta`, plan Spark, acceso Firestore denegado y el propósito exclusivo de pruebas de identidad. Revisar admisión privada, límites de registro, política de privacidad y eliminación/retención de cuentas. No activar proveedores ni probar datos personales hasta aprobar ese alcance. MX-17 habilitó Email/Password solo en el proyecto autorizado; la app exige verificación de correo. Usar la Web API key pública de esa aplicación (no una cuenta de servicio ni secretos) en `mobile/.env.local`:

```dotenv
EXPO_PUBLIC_SALEGO_AUTH_BETA_ENABLED=true
EXPO_PUBLIC_SALEGO_BETA_FIREBASE_API_KEY=REEMPLAZAR_CON_CLAVE_PUBLICA_DEL_PROYECTO_BETA
```

El archivo local está ignorado por Git. Las variables EXPO_PUBLIC son visibles en el bundle, nunca introducir secretos. Reiniciar Metro. El cliente exige el ID de proyecto devuelto por el endpoint público de Identity Toolkit antes de enviar credenciales. Si no confirma el slug o el número exacto de salego-beta, queda bloqueado. Probar con un correo de pruebas autorizado, verificar correo, iniciar sesión, recuperar contraseña y cerrar sesión. La identidad es temporal (máximo una hora o hasta reiniciar); el almacenamiento local no se asocia al usuario. No se otorga acceso a Firestore, perfiles privados o suscripciones. No se sustituye el control de admisión de la beta web.

En Expo Go sin configuración, probar la pantalla de Mi cuenta, las opciones de registro deshabilitado, el mensaje Google y seguir como invitado. En Billetera: agregar una comuna, luego una compañía; verificar buscadores independientes, guardados existentes, vuelta desde detalle y los filtros de Inicio, Mis beneficios y Favoritos.

Referencias: [Firebase Auth REST](https://firebase.google.com/docs/reference/rest/auth/), [configuración pública de Identity Toolkit](https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/TopLevel/getProjects), [Google authentication en Expo](https://docs.expo.dev/guides/google-authentication/).

## Validación antes de la beta

- `npm run sync:native`: importa catálogo, suplementos, locales, SVG, iconos bancarios y reglas lifecycle696 de la web local; no modifica la web.
- `npm run test:native`: pruebas de catálogo, membresías, billetera, planes y ahorro.
- `node scripts/check-syntax.cjs`: comprobación de sintaxis de TypeScript/TSX con la dependencia de desarrollo ya instalada. No sustituye typecheck/lint ni la prueba real en Expo Go.
- `npx @expo/agent-cli typecheck` y `npx @expo/agent-cli lint`: validaciones de código.
- Probar las cinco pantallas en un dispositivo iOS y Android, con modo claro y oscuro, teclado, zona segura, listas largas y persistencia al cerrar y reabrir.
- Confirmar el icono de la app en los dispositivos. El icono oficial existente se usa para iOS, Android y favicon; queda pendiente preparar un icono adaptativo Android y revisar el arranque en una compilación nativa.
- No ejecutar `npm audit fix --force`, publicar la app, configurar cobros reales ni cambiar producción como parte de esta revisión.

## Funciones implementadas

- **Inicio:** identidad Ink & Butter, resumen del ahorro registrado, entrada a Mis beneficios, buscador, categorías, filtros Todos/Hoy/Mis bancos/Ranking y prioridades por intereses; cupones y ficha de condiciones oficiales.
- **Billetera / Mis beneficios:** bancos, tarjetas, municipalidades y telefonía; selección, orden y favorita de tarjetas; catálogo personal con filtros por tipo y estado, condiciones, fuente oficial y guardado de fichas. No se almacenan números de tarjeta ni se afirma elegibilidad individual.
- **Favoritos:** listas separadas de bancos y membresías, períodos de calendario confirmados, archivo de fichas por verificar, planes de beneficios bancarios.
- **Mi ahorro:** registro real centralizado de compras e ingresos, presupuestos y saldo de registros, simulador manual. Desde la ficha bancaria se transfiere contexto y, cuando es un porcentaje directo verificable, una tasa de referencia. No se infieren tope, mínimo ni condiciones; los montos reales se rellenan por separado y solo se registran explícitamente.
- **Mi cuenta:** perfil local, preferencias, apariencia, privacidad, acceso a billetera y ahorro, suscripciones y Empresas; borrador de sugerencias compartible. Compras de planes simuladas y no otorgan acceso de pago.
## Límites actuales

Las preferencias, planes, compras, ingresos y favoritos se guardan exclusivamente en AsyncStorage en el dispositivo. Los avisos son locales, no push. No hay autenticación nativa, sincronización entre dispositivos, cobros, mapas ni importación automática de cartolas. Los enlaces al piloto web requieren acceso independiente.

El catálogo es un snapshot local, no se actualiza por red. Las promociones con revisión de más de siete días, vencidas o contradictorias se ocultan. «Hoy» se refiere al calendario, no confirma stock, cupos, elegibilidad ni medio de pago. Antes de invitar usuarios externos, actualizar el catálogo desde fuentes oficiales y verificar las fechas reales; nunca extender la vigencia o la fecha de revisión artificialmente.

## Siguiente etapa

Validar la experiencia real en iOS y Android, resolver apariencia/arranque y catálogo fresco, después diseñar autenticación y sincronización con controles de acceso. Mantener la rama móvil aislada hasta aprobar el piloto.
