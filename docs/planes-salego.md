# SaleGo · Membresías de la beta privada

Candidata sobre #77, sin cobros por defecto. Mi cuenta → Planes y suscripciones. Free conserva todas las funciones actuales. Personas Plus agrega la agenda semanal de favoritos por $1.990 CLP al mes. El precio anual aprobado es $19.104 CLP, todavía no disponible para contratación: esta candidata solo admite la periodicidad mensual. Negocios Plus permite 3 descuentos simultáneos por $9.990 y Premium 10 por $19.990. Los cupos son de prueba e incluyen solicitudes pendientes y publicaciones sin vencer. El piloto Firebase permanece independiente.

## Demo desde CMD en Windows

Con Git y Node.js 24 o superior, ejecutar `probar-planes.cmd` desde la raíz de esta rama. También se puede usar `node beta-access/demo-planes.mjs` en Windows, macOS o Linux y abrir la dirección que imprime. No requiere npm, Wrangler, cuenta externa ni claves. Usa solo datos ficticios.

1. En **Empresas → Suscripción**, elegir Negocios Plus o Premium y simular la suscripción. Probar primero **Dejar pendiente**, luego **Continuar simulación** y **Aprobar pago simulado**.
2. Abrir **Promociones → Crear descuento**, completar un beneficio vigente hoy y enviarlo a revisión. Comprobar que ocupa un cupo.
3. Cambiar a **Cliente** y confirmar que todavía no aparece. En **Revisión**, publicar o rechazar la solicitud. Volver a **Cliente** para ver el resultado.
4. En **Cliente**, abrir un cupón, guardarlo y pulsar **Obtener código**. En **Empresas → Promociones → Validar canje**, introducir los 10 caracteres y confirmar. Revisar **Estadísticas** y retirar la promoción desde **Promociones**. Comprobar que el contador baja. Cancelar la renovación para verificar que el acceso cubre el período pagado.
5. Detener con Ctrl+C. Por defecto, la demo es temporal. Para conservar suscripciones, cupos y promociones entre sesiones, usar `probar-planes.cmd guardar` desde el inicio de cada sesión o `node beta-access/demo-planes.mjs --guardar`. En Windows usa `%LOCALAPPDATA%\SaleGo-Demo\planes.sqlite` y el puerto local 48731. En macOS y Linux usa `~/SaleGo-Demo/planes.sqlite`. Los datos son ficticios y locales. La demo temporal no modifica la base persistente. Los borradores pueden quedar guardados en el navegador. El servidor solo escucha en 127.0.0.1 y no debe exponerse mediante túneles.

La demo utiliza el código de membresías con SQLite local y respuestas simuladas del proveedor. Los perfiles de demostración no prueban el inicio de sesión de GitHub. La siguiente etapa sí requiere un entorno independiente.

## Portal de empresas

El portal se abre en `/?empresas` dentro de la beta y mantiene el perfil existente. Los recuentos de las últimas 50 promociones del contrato se calculan en el servidor. Una apertura se cuenta por perfil y promoción. Guardar o solicitar código también implica abrir el cupón. Guardados refleja los actuales dentro de los cupones de negocios. El código dura diez minutos y reemplaza al anterior. Se permite un canje por perfil y promoción, solo para el comercio propietario y con descuento y plan vigentes.

La demo añade la tabla `promo_activity` al iniciar sin borrar el historial previo. Antes de desplegar en D1 aplicar de nuevo `beta-access/memberships.sql` para crearla. Para una beta con terceros falta definir conservación de datos y límites de intentos. Las estadísticas comienzan con el uso de esta versión.

## Preparación en un entorno aislado

1. Crear D1 de pruebas y aplicar `beta-access/memberships.sql`. En una copia de la configuración de integración, conservar el acceso privado y añadir los siguientes campos con el ID real de pruebas.

```json
{
  "d1_databases": [{"binding":"SALEGO_DB","database_name":"salego-planes-test","database_id":"REEMPLAZAR"}],
  "triggers": {"crons":["*/5 * * * *"]}
}
```

2. Configurar `SALEGO_REVIEWER_ID` como texto con el ID numérico de GitHub de un revisor autorizado en la lista beta. Mantener estables el origen y la clave de sesión, que determinan el identificador del propietario. Antes de rotarlos o cambiar de autenticación se necesita migrar la identidad para conservar acceso y cancelación.
3. Seguir la [guía de suscripciones de Mercado Pago Chile](https://www.mercadopago.cl/developers/es/docs/subscriptions/integration-test/payment-approval). Usar la credencial de producción de la cuenta vendedora de prueba como secreto `MP_ACCESS_TOKEN` del Worker aislado. Nunca usar la cuenta vendedora real para ensayos. Usar `MP_SUBSCRIPTIONS=enabled` solo en el ensayo controlado. Sin D1, token o bandera se ve la vista previa y se guardan borradores locales. Desactivar la bandera no cancela contratos ya abiertos y detiene la conciliación. No usar el publicador anterior para habilitar este servicio.
4. Comprobar el dominio del checkout chileno, el retorno a la beta y las respuestas reales con cuentas de prueba independientes. Ensayar pendiente, rechazo, aprobación, renovación, reembolso, cancelación y sesión vencida. Validar la tarea programada y el acceso a la cancelación antes de aceptar clientes.

## Datos y operación

- `memberships` mantiene un contrato actual por perfil y público. El servidor fija importe y frecuencia, envía el correo al proveedor y guarda referencia, ID de contrato, estado y cobertura. El cliente nunca recibe el token. La URL de retorno solo solicita comprobar el estado. Ante un alta incierta se conserva `creating`. Buscar la referencia externa en Mercado Pago y conciliarla manualmente antes de permitir otro intento.
- El Worker consulta el contrato y sus cuotas al volver, al actualizar y por cron en lotes de 15. Solo una cuota procesada con pago aprobado, moneda, importe y contrato coincidentes da acceso durante un mes calendario desde el débito, ajustado al último día en UTC. La cancelación conserva el período pagado. Sin webhooks, puede haber demora. Antes de escalar, incorporar notificaciones verificadas, historial de cobros, control de frecuencia y manejo operativo de errores y contracargos.
- `promotions` registra negocio, lugar, porcentaje, condiciones, fechas de Chile, propietario, contrato y estado. `merchant-draft` permanece en el navegador. En Mi cuenta otro revisor comprueba identidad comercial, autorización y condiciones antes de publicar. El formulario no verifica representación legal. Comercios muestra solo publicaciones vigentes con cobertura pagada. Retirar las quita de inmediato. Un nuevo contrato requiere volver a enviarlas.
- Pruebas locales con Node 24 y SQLite mediante `node --test beta-access/*.test.mjs security68/*.test.cjs`. Los pagos de las pruebas están simulados.

## Prueba opcional con D1 local

En un directorio temporal con las copias de `memberships.mjs`, `memberships.sql` y `memberships.test.mjs`, instalar `npm install --no-save miniflare@4.20260730.0`. En CMD ejecutar `set "SALEGO_TEST_D1=1" && node --test memberships.test.mjs`. Cerrar esa terminal o limpiar la variable con `set "SALEGO_TEST_D1="`. Se ejecutan las mismas comprobaciones de pagos simulados, permisos y cupos con el emulador de D1, sin recursos remotos.

## Preparación de D1 desde CMD

Desde la raíz de la rama de planes, con Node 24, Git y npm. Se descarga Wrangler 4.176.0 si falta. Estos comandos no inician la demo ni publican Workers.

- `preparar-beta.cmd local` prueba el esquema en D1 local y valida el empaquetado del Worker con los archivos verificados. Usa un directorio temporal que se elimina al finalizar.
- `preparar-beta.cmd revisar` también comprueba la cuenta de Cloudflare que utiliza el publicador de la beta. Solo consulta el listado y la estructura de la base de pruebas. Es la opción predeterminada. Para renovar la sesión local, ejecutar `npx --yes wrangler@4.176.0 login` en otra línea y volver a revisar. No compartir credenciales.
- `preparar-beta.cmd crear` crea el recurso remoto `salego-empresas-pruebas` si no existe y carga el esquema solo si está vacío. Requiere permisos de escritura D1. Comparar primero el resultado de revisar. Si hay tablas distintas, el proceso se detiene y requiere revisión manual. En caso de fallo de red, volver a revisar antes de reintentar.

Se comparan nombres y definiciones de las tres tablas y dos índices. No se migran descuentos ni datos personales del PC. La vinculación remota del Worker, el acceso privado y los pagos son pasos separados. La configuración temporal de la prueba desactiva las suscripciones.

### Prueba temporal de conexión

Una vez verificada la base, ejecutar `preparar-beta.cmd conectar` desde el mismo PC con sesión en Wrangler. Primero se prueba el Worker local con D1 emulado. Después se confirma la estructura remota y se abre una conexión temporal de Wrangler a la base de pruebas. Puede requerir permisos de Workers y D1. La comprobación remota utiliza un entorno local nuevo sin tablas, de manera que un fallo de conexión no puede resolverse leyendo la demo.

El Worker usa una identidad de prueba efímera. Se comprueba el rechazo de peticiones anónimas, el acceso a cuenta y catálogo, las cabeceras de caché y la desactivación de pagos. Solo se permiten consultas SELECT y no se imprimen registros. La conexión se cierra al terminar. No se prueba el inicio de sesión real de GitHub ni se configura el Worker publicado. El comando no abre la demo ni migra datos.

## Primera publicación de SaleGo Empresas

La publicación es independiente de `salego-beta-sandbox`. Por defecto `publicar-empresas.cmd` solo prepara y valida el paquete local. El modo de publicación explícito usa la sesión de Wrangler de la cuenta de pruebas y vuelve a comprobar la conexión D1.

1. Crear **otra** [OAuth App de GitHub](https://github.com/settings/applications/new) en la cuenta IamKogah. Nombre sugerido **SaleGo Empresas Beta**. Usar como Homepage URL `https://salego-empresas-beta.matiasmonza-m21.workers.dev` y como Authorization callback URL `https://salego-empresas-beta.matiasmonza-m21.workers.dev/_beta/callback`. Dejar desactivado Device Flow. Conservar la aplicación anterior.
2. Ejecutar `publicar-empresas.cmd publicar` en CMD desde la raíz del proyecto. En Windows se abre una ventana separada. Para publicar directamente en la terminal, usar `publicar-empresas.cmd consola` en su lugar. Nunca ejecutar ambas opciones al mismo tiempo. Introducir únicamente el Client ID y opcionalmente el ID numérico del revisor. Después del primer despliegue, pegar el secreto solo cuando Wrangler muestre `Enter a secret value`. No pegarlo en los campos visibles, en comandos ni en chats. Sin la clave, el Worker bloquea el acceso.
3. El comando exige una base de pruebas verificada y se detiene si ya hay un Worker del mismo nombre. No volver a publicarlo para cambiar permisos. Si no se confirma el resultado, ejecutar `publicar-empresas.cmd verificar` para comprobar el bloqueo anónimo. También comprueba la redirección a GitHub sin seguirla. Para validar la clave actualizada hay que iniciar sesión de nuevo, por ejemplo en una pestaña privada.
4. Tras la publicación, abrir `https://salego-empresas-beta.matiasmonza-m21.workers.dev/?empresas` e ingresar con GitHub. La prueba Premium es opcional, dura 30 días por perfil y no se renueva. El Worker no admite pagos ni gestiona contratos de Mercado Pago. No migra datos de la demo.
5. Solo IamKogah puede entrar inicialmente salvo que se autorice al segundo usuario. Sin segundo usuario se puede probar el envío y retiro, pero las solicitudes propias no se pueden aprobar. El revisor puede ver solicitudes ajenas en Mi cuenta → Planes y suscripciones. El propietario no debe compartir su sesión ni invitar a terceros hasta validar la privacidad y el acceso desde otro dispositivo.

## Administración de Empresas

En la rama feat/planes-negocios, ejecutar `panel-empresas.cmd` para pruebas y compilación local. Para actualizar el Worker existente ejecutar `panel-empresas.cmd actualizar` con la sesión de Wrangler de la cuenta beta. Guarda el identificador de versión anterior que imprime el comando. Si el despliegue queda sin confirmar, revisa la versión activa antes de repetirlo. La actualización conserva variables y secretos, comprueba el acceso anónimo y la redirección OAuth. No sustituye la prueba de inicio de sesión. No usar el lanzador de primera publicación para actualizar.

La única migración añade company_records a salego-empresas-pruebas. Es idempotente y no cambia las tres tablas originales. La versión anterior puede ignorarla. Cada fila registra el último estado por tipo y destino con actor seudónimo, nota y fecha. No es un historial completo. Se agrupa un reporte abierto por cupón y se puede volver a reportar tras su resolución.

Entrar por /?empresas y elegir Administración. Solo IamKogah puede ver /admin y /members/admin. No se exponen identificadores de GitHub ni secretos en las respuestas. Los perfiles cuentan actividad en membresías, canjes o registros de administración. Las empresas corresponden a cuentas comerciales y se identifican por la promoción más reciente. La verificación es manual. Suspender oculta sus ofertas e impide nuevas publicaciones y canjes. La empresa conserva acceso para ver el estado y retirar promociones.

Las solicitudes de corrección liberan el cupo y dejan una nota para enviar una nueva versión. Solo otro revisor autorizado puede aprobar una promoción propia. La beta no habilita cobros. Los cambios de plan, extensión y término se aplican únicamente a pruebas de terceros sin proveedor de pagos. El paso a Plus exige tres cupos o menos. Los ingresos son cero mientras los pagos están deshabilitados. Los reportes corresponden exclusivamente a cupones directos de negocios.

## Registro, acceso de Google y pruebas de suscripción

Desde la carpeta SaleGo-Planes en Windows, ejecutar `panel-empresas.cmd` para validar localmente. Con `panel-empresas.cmd actualizar` se aplica la migración aditiva a salego-empresas-pruebas y se actualiza exclusivamente salego-empresas-beta. Requiere Node 24 y sesión de Wrangler. El panel conserva los perfiles de GitHub. El botón Registrar empresa abre /registro con el nombre comercial, RUT chileno, dirección, teléfono, correo, persona de contacto y logo opcional. El dígito verificador no acredita titularidad. El RUT queda fijo y las modificaciones vuelven a revisión. La ficha privada y su logo no se distribuyen en el feed. El registro puede realizarse sin contratar un plan. La beta conserva la prueba de 30 días.

La migración agrega business_profiles (una ficha por perfil y RUT) y test_subscriptions (una fila por perfil y tipo de plan). Las tablas anteriores se conservan. Administración muestra promociones enviadas durante siete días de Santiago y distribución de planes de negocios activos con pruebas incluidas. Los datos de contacto no deben compartirse en capturas.

### Google

1. En [Google Auth Platform](https://console.cloud.google.com/auth/clients) elegir o crear el proyecto de SaleGo. Configurar marca y audiencia externa. Crear un cliente OAuth de aplicación web. Solicitar solo openid y email.
2. Registrar exactamente `https://salego-empresas-beta.matiasmonza-m21.workers.dev/_beta/google/callback` como URI de redireccionamiento autorizada.
3. Ejecutar `configurar-empresas.cmd google`. Introducir primero el Client ID y después el Client Secret en los campos de Wrangler. Nunca ponerlos como argumentos ni guardarlos en git. Cada comando de secretos actualiza el Worker. Probar el acceso en una ventana privada en la raíz del sitio.
4. El acceso por Google queda habilitado al configurar ambas claves. Cualquier usuario con correo verificado por Google podrá acceder según la audiencia de la aplicación. Las cuentas se distinguen por proveedor y sub, sin unir cuentas por correo. La administración sigue reservada a IamKogah mediante GitHub. Retirar GOOGLE_CLIENT_SECRET del Worker desactiva el acceso por Google.

### Mercado Pago Chile

En Administración → Suscripciones se puede ensayar una renovación en memoria sin configurar Mercado Pago. No se crean pagos ni contratos con el simulador. Para probar el proveedor seguir la [guía oficial de pruebas](https://www.mercadopago.cl/developers/es/docs/subscriptions/integration-test/payment-approval). Usar cuentas chilenas de prueba separadas para vendedor y comprador. Nunca introducir datos personales de pago ni el token de una tienda real.

Ejecutar `configurar-empresas.cmd pruebas` e ingresar el correo del comprador de prueba y luego el Access Token de la aplicación del vendedor de prueba. Si la API no acredita site_id MLC, etiqueta test_user y correo de prueba del vendedor, se rechaza la operación. Solo el administrador inicia las pruebas externas. Los contratos se crean en estado pendiente, en CLP, con frecuencia mensual. Tras autorizar con el comprador de prueba y tarjeta de prueba, volver al panel y pulsar Consultar pago. Para detener futuras renovaciones de prueba pulsar Cancelar renovación. La vuelta del checkout por sí sola no confirma un pago. Los estados se consultan a demanda o mediante notificaciones firmadas. Nunca se usan para conceder acceso comercial, contabilizar ingresos reales ni modificar las pruebas de 30 días. Si una creación queda en proceso tras un fallo de red, comprobar la referencia con el vendedor de prueba antes de reintentar.

### Acceso y checkout en sesiones distintas

Abrir /admin/entrar en el navegador habitual para entrar directamente con GitHub. Una cuenta sin permisos conserva su rol. Las pantallas de recuperación de /admin mantienen los estados 401 y 403. No cambian la autorización de las API.

En Suscripciones, si ya existe una solicitud pendiente, pulsar Continuar y luego Copiar enlace de prueba. Mantener abierta la administración. Usar otro perfil del navegador con el comprador de prueba para abrir el enlace privado. No iniciar una segunda suscripción ni usar tarjetas reales. Tras volver desde Mercado Pago, comprobar el estado con Consultar pago en la sesión administrativa original.

### Avisos y acceso privado de prueba

1. Actualizar desde la rama feat/planes-negocios con panel-empresas.cmd actualizar.
2. Abrir Webhooks en la aplicación de Suscripciones del vendedor de prueba. Usar https://salego-empresas-beta.matiasmonza-m21.workers.dev/webhooks/mp-test para los eventos subscription_preapproval y subscription_authorized_payment. Esta ruta solo está en Empresas.
3. Ejecutar configurar-empresas.cmd webhook. Pegar la firma secreta de Webhooks cuando Wrangler la solicite. Mantenerla fuera de chats, comandos y archivos.
4. En una operación posterior del vendedor de prueba, revisar la entrega HTTP 200 en Mercado Pago y recargar Mi cuenta → Planes y suscripciones en el perfil administrador de GitHub. Consultar pago sigue disponible si el aviso se demora. Un simulacro con un ID desconocido no acredita vigencia.

El servidor comprueba la firma y admite cinco minutos de diferencia de reloj. Lee el estado desde Mercado Pago y recalcula la fecha con facturas aprobadas. No acumula meses por avisos repetidos. Un rechazo no extiende el período. Cancelar la renovación conserva el período aprobado hasta su vencimiento. Las consultas son independientes de la sesión web del comprador.

Solo el administrador prueba la agenda semanal de Personas Plus y los borradores privados de Empresas (3 en Plus o 10 en Premium, un plan empresarial a la vez). En Empresas → Promociones → Crear descuento usar Guardar en prueba privada. Los borradores se excluyen de revisión, catálogo y métricas. La acción Enviar a revisión del plan de 30 días es independiente. Los demás perfiles no comparten las credenciales ni las compras del administrador.

### Comparación y gestión en la beta

- Mi cuenta → Planes y suscripciones compara Free y Plus para personas, y Plus y Premium para negocios. El período ya cubierto y el estado de renovación se muestran por separado. El administrador puede consultar o cancelar la renovación de prueba. Las cuentas sin contrato ven los precios sin un botón de cobro real.
- Empresas → Promociones permite guardar un borrador local, previsualizar el cupón mientras se escribe y reutilizar una promoción con nueva vigencia. Enviar a revisión requiere confirmación. Los borradores privados de Mercado Pago son independientes de los cupos de publicación de la prueba gratuita.
- Estadísticas ordena las promociones por canjes y después por aperturas. Las barras comparten escala. El resumen cubre hasta 50 promociones y cada perfil cuenta una vez por cupón.
- Administración separa pruebas gratuitas, ingresos reales deshabilitados y valor mensual simulado de los contratos del administrador. Este valor suma los precios de los períodos de prueba con cobertura vigente, incluso después de detener una renovación. Excluye pendientes y vencidos. El simulador local tampoco se agrega al total.

### Bienvenida y soporte en la beta de Empresas

- Al entrar por primera vez se puede elegir Persona o Negocio, o continuar sin completar el perfil. La elección orienta la navegación y no concede permisos. Mi cuenta permite editar el alias y las preferencias. La foto y las preferencias de avisos quedan en el navegador.
- Alertas → Empresas y planes muestra descuentos vigentes, cambios de estado de las promociones propias y próximos vencimientos. Los avisos se leen dentro de SaleGo.
- Solo Administración puede verificar una ficha registrada de otra cuenta. Al editarla se retira el sello. Para mostrarlo en el catálogo debe coincidir el nombre del comercio.
- Administración compara perfiles creados en los últimos siete días con los siete anteriores y cuenta perfiles activos. Cambiar el alias conserva la fecha de alta.
- Mi cuenta → Ayuda y sugerencias admite errores e ideas. El equipo puede revisar y cerrar solicitudes. Cada cuenta ve el estado de sus últimos cinco envíos. Se permiten cinco en 24 horas y se bloquean duplicados durante un minuto. Evita incluir datos sensibles.
- Para comprobar el flujo usa dos cuentas distintas. Registra un negocio, verifícalo desde Administración y revisa el sello en una promoción aprobada y vigente. Envía una sugerencia, ciérrala desde Administración y comprueba su estado al recargar la cuenta de origen. Los cobros reales siguen deshabilitados.

### Actualización unificada de la beta de Empresas · 22 de diciembre de 2026

Desde CMD en Windows, con Node 24 o superior, Git y la sesión de Wrangler de Empresas activa, ejecutar una sola línea.

```cmd
cd /d "%USERPROFILE%\SaleGo-Planes" && git switch feat/planes-negocios && git pull --ff-only && actualizar-salego.cmd
```

El comando valida el cliente, ejecuta las pruebas del panel y llama al actualizador existente de salego-empresas-beta. Conserva la configuración remota y verifica que Administración, el perfil y el directorio rechacen el acceso anónimo. Si Cloudflare recibió una actualización pero no se pudo confirmar, revisar primero la versión activa. No volver a crear el Worker.

- **Inicio → Para ti.** Filtrar beneficios destacados de hoy por categoría y comuna. El filtro geográfico usa las sucursales del directorio, sin deducir direcciones ni requerir GPS. Se pueden borrar los filtros.
- **Inicio → Negocios.** Directorio privado de hasta 100 negocios con seguimiento prioritario. En Empresas → Mi ficha se publican voluntariamente nombre, logo de registro, portada, horarios y sucursales. Verificar con una segunda cuenta. Suspender u ocultar la ficha debe retirarla del directorio.
- **Canje.** El QR contiene solo el código temporal de 10 caracteres, válido durante 10 minutos. Leerlo con un lector externo o escribir el código en Validar canje. Renovar invalida el anterior. Verificar un segundo intento rechazado y un único canje en Estadísticas.
- **Administración → Actividad, conversión e historial.** Los activos se miden en ventanas móviles de 24 horas, 7 y 30 días. La retención compara las altas de los siete días anteriores con los regresos en los siete siguientes. El embudo cuenta registros, perfiles que abrieron Planes y el subconjunto con Plus pagado vigente. Las consultas empiezan a medirse en esta versión. El ranking utiliza aperturas únicas de cupones publicados. El historial conserva las acciones de moderación, verificación, suspensión, gestión de pruebas y resolución de soporte o reportes, con las últimas 50 visibles.
- **Inicio → Beta** o `/?beta` dentro de la sesión. Presentación, guía de tres pasos, preguntas frecuentes, borradores de términos y privacidad e inscripción voluntaria con opción de retiro. La inscripción mide participación de perfiles existentes. No envía invitaciones.

#### Plan para los primeros 100 participantes

1. Empezar con 10 personas del equipo y comercios piloto tras verificar accesos y revisar los textos. Probar desde iPhone y Android el ingreso, la búsqueda, el seguimiento y un canje completo con dos cuentas distintas.
2. Sumar 30 personas de comunas con beneficios disponibles. Pedir a cada participante encontrar una oferta aplicable y registrar dudas en Ayuda y sugerencias. Revisar búsquedas sin coincidencias con comentarios voluntarios.
3. Incorporar 60 participantes adicionales si se resolvieron los fallos de acceso y canje. Comparar semanalmente retención, aperturas, canjes y consultas de planes. Detener la ampliación ante filtración de datos, canjes repetidos o indicios de cobros reales.

La meta de 100 es orientativa. No se abre acceso anónimo, no se activa facturación y no se modifica Mi billetera.

### Críticas y mejoras

- Dentro de la sesión de beta, abrir `/?opinion` o entrar desde Inicio, Mi cuenta, la presentación de la beta o Empresas.
- Seleccionar Crítica, Propuesta de mejora o Error. El mensaje privado admite de 8 a 800 caracteres, hasta cinco envíos en 24 horas y un minuto entre textos idénticos.
- Mis últimos 5 mensajes muestra el texto y estado de la cuenta actual. Administración → Soporte permite filtrar los últimos 100 mensajes priorizando pendientes y marcar cada uno como revisado. La revisión indica que el equipo vio la opinión y no implica que ya implementó una propuesta.
- Comprobar con dos perfiles que solo el remitente vea su historial. Las consultas cerradas antes de esta versión pueden figurar como Mensaje al carecer de categoría histórica.

### Navegación consolidada · beta de Empresas

Esta distribución sustituye los accesos repetidos de las secciones anteriores. Se mantienen los enlaces directos y la navegación principal.

- Inicio reúne Para ti y Ver ranking. Calendario, Cerca de ti, Comparador y Asistente siguen disponibles en el menú de navegación.
- Comercios reúne el directorio de negocios verificados y los descuentos directos.
- La campana abre Alertas. Personalizar alertas controla los descuentos nuevos, vencimientos y promociones de empresas. Guardar el perfil no modifica estas opciones.
- Mi cuenta reúne perfil, intereses, planes personales, Críticas y mejoras, Conocer la beta y cierre de sesión. Los enlaces `/?opinion` y `/?beta` abren la sección correspondiente sobre Mi cuenta.
- Empresas → Suscripción reúne la prueba y los planes comerciales. Se puede acceder directamente mediante `/?empresas&plan`.
- Ajustes reúne el tema y el diagnóstico técnico. Los filtros que se aplican a listas distintas permanecen en su propio contexto.

## Corrección comercial · 7.0.0-planes.2

El precio mensual de Personas Plus queda en $1.990 CLP. No habilitar pagos reales. Las simulaciones anteriores de $2.990 no deben reactivarse ni migrarse automáticamente: revisar y cerrar el contrato de prueba previo por el procedimiento de conciliación correspondiente antes de crear otro. La tarifa de negocios, la prueba de 30 días y el piloto Founding Partners son independientes y no cambian en este parche.

Validación local de la candidata: 36 pruebas de membresías, administración, empresas, integración y demo local aprobadas; 39 activos con SHA-256 comprobado y árbol fijado. La regresión comercial general sigue condicionada a la revalidación de fichas; la prueba visual solo se intenta cuando la instalación de WebKit y Playwright se completó correctamente, sin ocultar el fallo de instalación o de catálogo. Sin publicación, cambios al catálogo ni acceso a servicios remotos.
