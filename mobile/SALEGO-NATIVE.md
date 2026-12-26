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

## MX-16 · Pruebas de cuenta y billetera

Mi cuenta permite acceder como invitado sin cambiar datos del dispositivo. El código de correo (registro, recuperación, verificación y acceso temporal) queda **deshabilitado por defecto**. No se habilitó el proveedor y no se prueban cuentas reales todavía. Google se presenta como opción pendiente: requiere configurar un proveedor OAuth y una compilación de desarrollo; las bibliotecas nativas de Google no están incluidas en Expo Go.

Para una prueba posterior **autorizada** de correo, primero confirmar en Firebase Console el proyecto aislado `salego-beta`, plan Spark, acceso Firestore denegado y el propósito exclusivo de pruebas de identidad. Revisar admisión privada, límites de registro, política de privacidad y eliminación/retención de cuentas. No activar proveedores ni probar datos personales hasta aprobar ese alcance. Habilitar Email/Password solo en el proyecto autorizado, con verificación de correo. Usar la Web API key pública de esa aplicación (no una cuenta de servicio ni secretos) en `mobile/.env.local`:

```dotenv
EXPO_PUBLIC_SALEGO_AUTH_BETA_ENABLED=true
EXPO_PUBLIC_SALEGO_BETA_FIREBASE_API_KEY=REEMPLAZAR_CON_CLAVE_PUBLICA_DEL_PROYECTO_BETA
```

El archivo local está ignorado por Git. Las variables EXPO_PUBLIC son visibles en el bundle, nunca introducir secretos. Reiniciar Metro. El cliente exige el ID de proyecto devuelto por el endpoint público de Identity Toolkit antes de enviar credenciales. Si no confirma salego-beta, queda bloqueado. Probar con un correo de pruebas autorizado, verificar correo, iniciar sesión, recuperar contraseña y cerrar sesión. La identidad es temporal (máximo una hora o hasta reiniciar); el almacenamiento local no se asocia al usuario. No se otorga acceso a Firestore, perfiles privados o suscripciones. No se sustituye el control de admisión de la beta web.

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
