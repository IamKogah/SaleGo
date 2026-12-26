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

## MX-28 · Smart Follow & Avisos

Actualizar con Metro detenido y sin revertir manifiestos/adaptador SecureStore locales, desde mobile: `git pull --ff-only origin feat/salego-mobile`, `npm.cmd run test:native`, `node scripts/check-syntax.cjs`; si pasan, `npx.cmd expo start --go --lan --clear`. Ingeniería: 194/194 pruebas de lógica (13 nuevas), JS comprobada; sintaxis TSX/typecheck/lint/smoke y prueba física pendientes.

Recorrido de prueba en iPhone:
1. Menú → Comercios y avisos → Explorar (o Buscar → Seguir comercios). Busca Copec o Cruz Verde. Sigue, abre Ver beneficios, confirma que conserva variantes bancarias con sus fuentes, guarda una ficha y vuelve a Favoritos → Comercios que sigo. Quitar seguimiento no elimina el corazón ni otros datos. También se puede seguir desde el detalle bancario. Si no hay fichas revisadas hoy, el comercio ya seguido queda disponible para quitarlo, sin mostrar una vigencia falsa.
2. Campana → Configurar avisos. Activa rubros y prueba Farmacias/Combustible (intereses compartidos con Para ti); alterna solo mi billetera y avisos de comercio, hoy, vencimientos, nuevos y recordatorios previos. No afirma compatibilidad individual, cupos o stock. Si no hay fichas con revisión reciente, la campana puede quedar vacía.
3. Campana → Para ti. Abre un aviso y valida el filtro de fichas y razones; marca todo leído, vuelve a abrir y revisa que no se duplique el mismo conjunto del día. Las fichas nuevas solo se detectan tras una carga posterior con nuevos IDs, no en la primera instalación MX-28. No son alertas de actualización remota. Comprueba también Guardados y planes.
4. Pausa todos los avisos y confirma que desaparecen de la campana; reactiva. Cierra y abre Expo Go para comprobar seguimiento, intereses y preferencias. El catálogo, temas, precio, autenticación y permisos no cambian; no se necesitan dependencias nuevas ni push, ni se requiere iniciar sesión.

## MX-27 · Smart Search & Quick Actions

Actualizar con Metro detenido sin revertir manifiestos/adaptador SecureStore locales. Desde mobile: `git pull --ff-only origin feat/salego-mobile`, `npm.cmd run test:native`, `node scripts/check-syntax.cjs`, y si pasan, `npx.cmd expo start --go --lan --clear`. Ingeniería: 181/181 pruebas de lógica (10 nuevas), JS comprobada; sintaxis TSX/typecheck/lint/smoke y prueba física pendientes.

Recorrido iPhone:
1. Inicio → Buscar en todo SaleGo. Prueba «Súper», «Farmacias», «Movistar», «Ñuñoa», «Santiago» y palabras en distinto orden, revisando los resultados separados. Prueba Bancos/Vecinales/Telefonía/Todos y Solo mi billetera. Consulta un programa y vuelve con ‹ Buscar; conserva consulta y filtros. Desde Inicio filtrado puedes seguir buscando en bancos o llevar la consulta a todo SaleGo.
2. Guarda un resultado en el corazón y comprueba Favoritos. En resultados bancarios, Seleccionar para comparar; añade dos y abre Comparador, regresa a la búsqueda con ‹ Buscar. No suma ofertas vecinales o telefonía al comparador de bancos ni confirma elegibilidad.
3. Historial local inicia apagado. Actívalo al borrar la consulta; confirma una búsqueda con resultados, abre una ficha bancaria y reabre Expo Go. Vuelve a Buscar sin texto: máximo seis consultas y ocho fichas vistas recientes, solo revisadas. Borrar historial no toca favoritos, cuenta, compras o billetera. Desactivar y borrar requiere confirmación; comprueba que no registra nuevos elementos.
4. Abre una ficha bancaria → Compartir beneficio; revisa hoja nativa, enlace oficial, fechas y requisitos; cancela sin enviar. Para campaña/convenio, pulsa Ver condiciones → Compartir beneficio. Tiene etiqueta de anuncio, fecha desconocida o suscripción adicional cuando corresponda. No transmite perfil, membresías guardadas ni datos financieros.
5. Prueba las cinco apariencias, búsqueda sin resultados, filtros, vuelta al Inicio, favoritos, billetera, comparador y auth existente. No se agregaron dependencias ni se cambió el catálogo; Expo Go conserva los requisitos anteriores.

## MX-26 · Smart Savings Assistant

Actualizar con Metro detenido y sin revertir manifiestos/adaptador SecureStore locales. Desde mobile: `git pull --ff-only origin feat/salego-mobile`, `npm.cmd run test:native`, `node scripts/check-syntax.cjs`, y si pasan, `npx.cmd expo start --go --lan --clear`. Ingeniería: 171/171 pruebas de lógica (10 nuevas), JS verificada, iconos revisados de forma independiente; sintaxis TSX/typecheck/lint/smoke y prueba en iPhone pendientes.

Recorrido de prueba:
1. Inicio → Tu día → Asistente de ahorro (también en Mi ahorro y Menú). Plan semanal: crea artículos desde Editar lista, vuelve al asistente, escoge día, artículo y programa. Reprograma al siguiente día, marca listo y desmarca, quita fecha y comprueba que no se elimina el artículo ni se crea un registro de compra. Reabre Expo Go y valida persistencia; fechas anteriores pendientes permiten reprogramar/quitar fecha.
2. Selecciona fechas del calendario personal, abre fichas y comprueba Planificar con la fecha consultada. Mis planes muestra registros previos del día y permite abrir el gestor. No se cuentan membresías como fichas bancarias con calendario.
3. Oportunidades: registra compras de prueba del mismo rubro en dos fechas distintas de los últimos 28 días; comprueba razón de hábito, ahorro registrado y fechas coincidentes. Verifica beneficios con varias fechas y abre una fecha concreta; no presume compras o cupos. Elimina registros de prueba al terminar.
4. Estadísticas: alterna Mensual/Anual y períodos anterior/actual; registra/edita/elimina una compra de prueba y comprueba totales, tramos y rubros, junto con MX-25 Resumen semanal. No deben sumar simulaciones ni fechas futuras.
5. Billetera: comprueba el nuevo contenedor Mis bancos, apilado, apertura, agregar, marcar favorita, ordenar y eliminar selección de prueba. Revisa el icono de Mis beneficios en Inicio/Billetera/Mi cuenta/Menú y las cinco apariencias. No hubo cambios de marca, manifiestos, cuenta, permisos, catálogo ni precios.

## MX-25 · Smart Personalization

Actualiza con Metro detenido, sin revertir manifiestos ni adaptador SecureStore locales. Desde mobile: `git pull --ff-only origin feat/salego-mobile`, `npm.cmd run test:native`, `node scripts/check-syntax.cjs`, y si pasan, `npx.cmd expo start --go --lan --clear`. Ingeniería: 161/161 pruebas de lógica (11 nuevas), sintaxis JS comprobada; sintaxis TSX/typecheck/lint/smoke no disponibles aquí y prueba física pendiente.

Recorrido para verificar en iPhone:
1. Inicio → Para ti → Ver recomendaciones. Añade/quita intereses, guarda un favorito con calendario confirmado y crea/completa un artículo de lista. Comprueba las distintas razones y filtros de fecha. Con billetera sin tarjetas específicas, la coincidencia es del banco registrado; verifica siempre tarjeta y condiciones. Campañas vecinales y telco se consultan aparte en Mis beneficios.
2. Abre una ficha bancaria reciente → Añadir a comparación → Ver. Añade otra del mismo rubro o activa Todos; comprueba matriz, condiciones, tope/mínimo no precisados y enlaces oficiales. Agrega tres, intenta una cuarta (no reemplaza ninguna), quita una, cierra/reabre Expo Go y comprueba que persiste. No se indica un ganador ni ahorro garantizado. Si el catálogo cambia, fichas presentes sin revisión se marcan históricas.
3. Tu día o Mi ahorro → Resumen semanal. Consulta Esta semana, Anterior y Hace 2 sem.; registra y edita una compra real de prueba, confirma que el ahorro cambia una sola vez, revisa total pagado, día, rubro y comparación del mismo tramo. Elimina los registros de prueba si corresponde y verifica que simulaciones no sumen.
4. Comprueba persistencia, logo/contraste en las cinco apariencias, agenda, favoritos, cuenta Personas/Empresas y login. Se mantienen los precios y las dependencias existentes. Sin publicación en web o producción.

## MX-24 · Smart Daily

Actualiza con Metro detenido; conserva manifiestos y adaptador SecureStore locales. Desde mobile: `git pull --ff-only origin feat/salego-mobile`, `npm.cmd run test:native`, `node scripts/check-syntax.cjs`, y si pasan, `npx.cmd expo start --go --lan --clear`. 150/150 pruebas de lógica (8 nuevas); sintaxis TSX/typecheck/lint/smoke no disponibles aquí, prueba física pendiente.

Recorrido de prueba en iPhone:
1. Inicio → Tu día → Lista de compras (también desde Menú). Añade artículos en dos rubros con cantidades, edita uno, marca listo, filtra pendientes/listos y reutiliza. Verifica que no se pierdan al volver a abrir Expo Go.
2. Ver descuentos en el encabezado de un rubro abre Inicio filtrado; consulta condiciones. Regresa con Volver a mi lista. No se afirma un descuento sobre un artículo concreto.
3. Campana/Tus avisos: guarda un beneficio con calendario confirmado hoy o próximo término y crea un plan hoy/mañana; comprueba avisos y acceso al destino. Marca todo leído, confirma que sigue la lista y desaparece el punto de la campana. Los avisos de campañas vecinales/telefonía no confirman elegibilidad. Solo dentro de la app.
4. Mi ahorro → Mi meta mensual: define un monto de prueba y registra una compra con ahorro real; verifica progreso, edita/quita meta y elimina registros de prueba. El progreso corresponde al mes actual aunque explores otro mes; simulaciones no suman.
5. Cierra/reabre, cambia apariencias y comprueba las funciones previas de cuenta, empresas, favoritos y billetera. No hay nuevos permisos, pagos, dependencias ni publicación.

## MX-23 · Smart Discovery & Purchase Journey

Actualiza con Metro detenido y mantén los manifiestos y adaptador SecureStore locales. Desde mobile: `git pull --ff-only origin feat/salego-mobile`, `npm.cmd run test:native`, `node scripts/check-syntax.cjs`, y si los controles pasan, `npx.cmd expo start --go --lan --clear`. Pruebas en ingeniería: 142/142, 11 nuevas. No se realizaron sintaxis TSX, typecheck/lint/smoke ni ejecución física en este entorno.

Recorrido a validar en iPhone:
1. Inicio muestra un destacado de hoy si existe una ficha con calendario confirmado, ordenada por banco/interés y porcentaje directo; no afirma ahorro garantizado. Comprueba accesos Agenda, Mis beneficios, Mi ahorro y Registrar compra, filtros y búsqueda de varias palabras, incluidas palabras en distinto orden.
2. Agenda: selecciona fecha y filtra Todos, Mis bancos o Favoritos. Guarda una ficha y verifica la vista Favoritos; entra también desde Mis beneficios y Favoritos. Las fechas posteriores son proyecciones de la evidencia local sometidas a la ventana de revisión, no promete stock ni cupos. Los convenios vecinales/telco se consultan en Mis beneficios, no se cuentan como fichas bancarias con día confirmado.
3. Abre una ficha de la agenda y pulsa Planificar DD/MM. Verifica que Mis planes abre con fecha y beneficio preseleccionados. Guarda, vuelve a abrir el plan, confirma la fuente y prueba un día sin calendario (no permite afirmar una disponibilidad desconocida). Revisa también que la ficha puede guardarse o abrir el simulador manual existente.
4. Desde Inicio → Registrar compra, guarda una compra de prueba con montos de prueba explícitos. En Mi ahorro → Historial → Editar, corrige sus montos, confirma que se reemplaza el mismo registro sin duplicar y que Cancelar no cambia valores; luego elimina tu registro de prueba si corresponde. El origen y estimación anterior se conservan en una corrección. No se vincula al saldo bancario.
5. Cambia Navidad, Año Nuevo, Claro, Oscuro y Sistema; revisa contraste, navegación, cuenta Personas y Empresas, catálogo y persistencia de datos. Sin cambios de dependencias, catálogo, reglas, autenticación ni pagos.

## MX-22 · Seasonal Brand & New Year

Mi cuenta → Apariencia (o Menú … → Apariencia) incluye ahora cinco opciones. Año Nuevo usa azul medianoche, champaña y plata y añade un saludo con destellos estáticos en Inicio. Sigue siendo manual y persistente; no depende del día ni se activa sin escogerlo.

En cada tema el logo de cabecera usa la paleta correspondiente y el selector muestra su miniatura real. Claro: tinta y dorado original. Oscuro: crema y dorado original. Navidad: verde pino y borgoña. Año Nuevo: champaña y plata. Sistema alterna las variantes oficiales según el modo del teléfono. `theme-core.js` recolorea únicamente los dos rellenos del SVG oficial, conservando su geometría; no modifica archivos compartidos de marca, icono de instalación, logos de proveedores ni tarjetas.

Validación local MX-22: 131/131 pruebas de lógica (5 nuevas), más renderización independiente e inspección visual de los cuatro vectores. Pendientes sintaxis TSX, typecheck/lint/smoke y confirmación en Expo Go. En Windows, detener Metro, actualizar la rama con `git pull --ff-only origin feat/salego-mobile`, mantener los manifiestos/adaptador SecureStore locales, ejecutar `npm.cmd run test:native` y `node scripts/check-syntax.cjs`; arrancar con el comando Expo Go LAN habitual. Cambiar entre los cinco temas, verificar la cabecera y sus miniaturas, revisar las pantallas incluyendo Empresas, cerrar/reabrir y comprobar que conserva apariencia e información. Sin instalación adicional ni modificación de Firebase, catálogo, suscripciones o cobros.

## MX-21 · Smart Profile & Seasonal Appearance

- Mi cuenta (Personas y Empresas) → Apariencia, o Menú (…) → Apariencia. Las cuatro opciones comparten el mismo selector con vistas previas: Sistema, Claro, Oscuro y Navidad. La elección manual se conserva al reiniciar; Sistema sigue el modo del teléfono. Navidad usa marfil, verde pino, borgoña, dorado y un saludo festivo discreto en Inicio. El sistema de temas se centraliza en `src/salego/theme-core.js` y `theme-types.ts`; añadir próximas festividades al registro y sus tipos/pruebas, sin cambiar automáticamente la elección del usuario.
- Mi cuenta: acceso directo a personalización y apariencia, edición/cancelación explícita del nombre visible local. Empresas mantiene su panel independiente. No cambia el correo o la identidad autenticada ni vincula la información local por cambiar de apariencia.
- Conserva logotipos y colores de bancos/membresías. Sin cambios de catálogo, precios, autenticación, SecureStore, dependencias ni cobros. Se reportó que MX-20.1 funciona, sin evidencia separada del ciclo de restauración/logout.
- Actualiza con Metro detenido: desde mobile, `git pull --ff-only origin feat/salego-mobile`; conserva los manifiestos locales y el adaptador ignorado instalado en MX-20.1 (no reinstales ni reviertas). Ejecuta `npm.cmd run test:native`, `node scripts/check-syntax.cjs` y valida en Expo Go antes de continuar. Si Git informa un conflicto, detente; no uses reset ni checkout de los manifiestos.
- Comprobación física: selecciona Navidad y revisa Inicio, Billetera, Mis beneficios, Favoritos, Mi ahorro, Mi cuenta y Empresas; cambia Claro/Oscuro/Sistema; cierra y reabre para comprobar persistencia; comprueba que siguen disponibles el acceso y las selecciones de la cuenta. Verifica tamaño de texto, legibilidad y navegación. 126/126 pruebas de lógica en ingeniería (5 nuevas de registro, persistencia lógica y contraste). No se ejecutaron sintaxis TSX, typecheck, lint o smoke por faltar dependencias/Expo CLI en el entorno de ingeniería.

## MX-20 · Identidad segura y Google (fase de preparación)

Google Sign-In nativo no funciona en Expo Go. El fundador dispone solo de Windows/iPhone y solicitó conservar presupuesto $0. Para iPhone físico, un development build desde EAS requiere firma de cuenta Apple Developer pagada; la alternativa gratuita de firma local requiere Mac/Xcode. No se ha habilitado Google en Firebase ni construido/desplegado una app. Referencias oficiales: [Google en Expo](https://docs.expo.dev/guides/google-authentication/), [OAuth](https://docs.expo.dev/guides/authentication/), [development builds](https://docs.expo.dev/develop/development-builds/introduction/).

### Acceso por correo en Expo Go, sin cambiar dependencias

Después de actualizar y comprobar sintaxis, ejecutar `node scripts/check-beta-auth.cjs` para validar el proyecto. Si falta la configuración, ejecutar `node scripts/setup-beta-auth.cjs` con la API key pública del proyecto autorizado salego-beta, nunca una contraseña o client secret. Reiniciar Expo, crear cuenta por correo (puede ser Gmail), verificar mensaje e iniciar sesión con una contraseña propia de SaleGo. Una vez autenticado, la identidad se valida y puede renovarse durante la sesión en memoria. No se prueba ni acredita acceso real hasta ejecutar la prueba física.

### Recordar sesión en el dispositivo (opcional, Expo Go)

Desde mobile y con Metro detenido:

```powershell
npx.cmd @expo/agent-cli install expo-secure-store
node scripts/enable-secure-session.cjs
npx.cmd @expo/agent-cli status
node scripts/check-syntax.cjs
npx.cmd expo start --go --lan --clear
```

El script comprueba que el paquete exista e instala únicamente el adaptador de código local ignorado. No cambia Firebase. La instalación del paquete modifica package.json/package-lock.json en el PC: conservarlos para validar y consolidar con el fundador antes de la siguiente actualización (no enviar .env.local, archivos de configuración Firebase ni secretos). Si no se instala el adaptador, la app continúa con la sesión solo en memoria. El SDK 58 de expo-secure-store está incluido en Expo Go; comprobar el dispositivo.

En Mi cuenta, seleccionar Recordar sesión antes de entrar; confirmar perfil, cerrar totalmente Expo Go, reabrir y esperar el lookup de Firebase, probar expiración/renovación, cierre de sesión, reinicio y recuperación de cuenta. Si la sesión no puede comprobarse, no muestra una identidad antigua. Si el almacenado/borrado falla, muestra error y permite reintentar. Las cuentas locales siguen sin vincular datos ni permisos. La bóveda usa Keychain/Keystore, disponibilidad y acceso cuando desbloqueado, no AsyncStorage. No exportar, inspeccionar ni copiar tokens.

### Futuro Google nativo (NO ejecutar en Expo Go)

Solo tras tener un dispositivo/build compatible y autorización: verificar proyecto salego-beta y asociar exclusivamente apps beta con identificadores de bundle/package propios y clientes OAuth correspondientes. Habilitar Google únicamente en el proyecto beta; no modificar proveedor/proyecto de producción. Seguir [guía Expo del paquete Google](https://react-native-google-signin.github.io/docs/setting-up/expo); instalar con Expo Agent CLI en una copia de desarrollo independiente, configurar el plugin y archivos públicos locales (no commitear esos archivos ni ningún secreto), ID de cliente web/iOS públicos y bandera EXPO_PUBLIC_SALEGO_GOOGLE_BETA_ENABLED=true únicamente en build de pruebas. Después copiar native-auth/google-native.native.ts.template a src/salego/google-native.native.ts (ignorado), construir un development build firmado y validar. El adaptador hace el selector Google nativo y usa únicamente su ID token con el flujo Firebase signInWithIdp, sin scopes adicionales, sin cuenta vinculada automáticamente, sin almacenar credencial Google ni dar permisos. Cancelación no autentica. Probar identidad real, conflicto de métodos, revocación, restauración y cierre antes de distribución. No sustituir por soluciones de redirect no soportadas en Expo Go.

Pruebas de lógica en MX-20: 121/121; respuestas y almacenamiento simulados. No hay prueba real de Google, Keychain, compilación TSX ni smoke desde este entorno. La rama normal no exige instalar SecureStore o Google.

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
