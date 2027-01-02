'use strict';
// Textos legales de la app. Fuente editorial: documento «SaleGo – Privacidad y términos».
// Al publicar: completar RESPONSABLE, cambiar VERSION y FECHA, y repetir la versión en beta-access/mobile-api.mjs.
const VERSION='borrador-2';
const RESPONSABLE=null; // {nombre,rut,domicilio,representante}
const FECHA='';
const pending='[pendiente]';
const field=key=>RESPONSABLE?.[key]||pending;
// Correo público de SaleGo. Los demás datos del responsable siguen pendientes hasta publicar.
const contact='salego.contacto@gmail.com';
const counting=['Sumamos cuántas visitas hay por día, si son desde teléfono o computador, qué secciones se abren, de qué banco son los descuentos que se miran y cuántas veces se abre la promoción de una empresa.','Son solo totales: no guardamos quién fue, tu dirección IP, tu recorrido ni un identificador de tu equipo. Si tu navegador pide no ser rastreado, no te contamos.','Cada empresa ve los totales de sus promociones. Solo la administración de SaleGo ve los totales generales.'];
const privacy=[
 ['','Puedes usar SaleGo sin crear una cuenta. Tus tarjetas, favoritos, compras y presupuesto se guardan solo en tu teléfono. No vendemos tus datos ni los usamos para publicidad.'],
 ['Quién responde por tus datos',`${field('nombre')}, RUT ${field('rut')}, domicilio en ${field('domicilio')}. Representante legal: ${field('representante')}. Escríbenos a ${contact}.`],
 ['Qué datos tratamos','- En tu teléfono: bancos y tipos de tarjeta que marcas, favoritos, compras, ahorro, presupuesto, listas, intereses y los movimientos de las cartolas que decidas anotar. Sirven para mostrarte beneficios y tus registros.','- Si subes una cartola: se lee en tu dispositivo. No la enviamos ni guardamos el archivo, su clave o tu número de cuenta.','- Tu ubicación: solo si la activas en «Cerca de ti», para ordenar locales por distancia. Se usa en tu dispositivo y no la guardamos. El mapa lo entregan Apple en iPhone, Google en Android y OpenStreetMap en la web, que reciben la zona que miras.','- Descuentos del día: la app descarga el catálogo público de SaleGo desde GitHub, que recibe tu dirección IP. No enviamos tus bancos, compras ni otros datos.','- Para tu cuenta: correo, contraseña e identificador, en Firebase Authentication, de Google.','- Al conectarte: dirección IP y tipo de dispositivo, en Google y Cloudflare, para seguridad y funcionamiento.','- De una empresa: nombre comercial, RUT, dirección, persona de contacto, correo y teléfono, en el servidor de SaleGo, para comprobar que existe y contactarla.','- De sus promociones: contenido, fechas, estado y correcciones, en el servidor de SaleGo, para revisarlas y publicarlas.','- Si canjeas una promoción: cuál fue y cuándo, vinculado a tu cuenta, para que se use una sola vez. El comercio ve el total de canjes, no quién eres.','- Si reportas una promoción: el motivo. No guardamos quién la reportó.','Tú nos entregas estos datos, salvo los técnicos. Nunca te pediremos números de tarjeta, claves bancarias ni códigos de seguridad.'],
 ['Cómo contamos las visitas',...counting],
 ['Por qué podemos usarlos','Usamos los datos de tu cuenta y de tu empresa con tu consentimiento y para prestarte el servicio que pides. Usamos los datos técnicos para proteger el servicio.'],
 ['Qué se hace público','De una promoción aprobada se muestran el nombre comercial, el descuento, la comuna, las condiciones y las fechas. El RUT, la dirección, la persona de contacto, el correo y el teléfono no se publican.'],
 ['Con quién los compartimos','- Google (Firebase Authentication): administra el acceso a tu cuenta. Procesa estos datos en Estados Unidos.','- Cloudflare: aloja el servidor y la base de datos de comercios. Puede procesar datos fuera de Chile.','- Autoridades: solo cuando la ley nos obligue.','Estos proveedores tratan los datos para prestarnos el servicio y deben protegerlos con un nivel igual o equivalente al de esta política.'],
 ['Cuánto tiempo los guardamos','- En tu teléfono: hasta que los borres o desinstales la app.','- Tu cuenta y tu empresa: hasta que elimines tu cuenta.','- Registros de seguridad de Google: las direcciones IP se guardan unas semanas, según su documentación.','- Empresas suspendidas: conservamos un identificador sin nombre ni RUT para evitar que vuelvan a publicar.'],
 ['Cómo eliminar tu cuenta','Entra a Mi cuenta → Eliminar mi cuenta. Se borran tu acceso, tus canjes y, si tienes una empresa, sus datos y promociones. Lo guardado en tu teléfono no se borra.'],
 ['Tus derechos',`Puedes pedir acceso a tus datos, corregirlos, eliminarlos o bloquearlos, y retirar tu consentimiento. Escribe a ${contact} desde el correo de tu cuenta. Es gratis y responderemos dentro de 2 días hábiles.`,'Si no respondemos o rechazamos tu solicitud, puedes reclamar ante el tribunal civil. Cuando entre en vigencia la Ley 21.719 también podrás oponerte, pedir la portabilidad de tus datos y reclamar ante la Agencia de Protección de Datos Personales.'],
 ['Seguridad','Usamos conexiones cifradas. Cada empresa ve solo sus propios datos y solo la administración de SaleGo accede a la información de revisión. Si ocurre un incidente que pueda afectarte, te avisaremos.'],
 ['Recomendaciones automáticas','«Para ti» ordena beneficios según los bancos, favoritos e intereses que guardas. Ese cálculo se hace en tu teléfono y no toma decisiones sobre ti.'],
 ['Menores de edad','SaleGo es para todas las edades y se puede usar sin cuenta. Si tienes menos de 14 años, tu madre, padre o representante legal debe autorizar la creación de tu cuenta. Esa persona también puede pedirnos ver, corregir o eliminar tus datos. Para publicar promociones de una empresa debes ser mayor de 18 años.','Si se creó una cuenta sin la autorización necesaria, escríbenos y la eliminaremos.'],
 ['Cambios','Publicaremos cada versión con su fecha. Si un cambio es importante, te avisaremos en la app antes de que se aplique.']
];
const terms=[
 ['','SaleGo te ayuda a encontrar descuentos y a registrar tus gastos. No vende los productos, no es un banco y no representa a los bancos ni a los comercios que aparecen.'],
 ['Descuentos','Reunimos la información desde fuentes públicas y desde los comercios. Las condiciones pueden cambiar, así que confirma vigencia, tope y requisitos en la fuente oficial antes de pagar. El banco o comercio que ofrece el descuento es quien debe cumplirlo.'],
 ['Códigos de canje','El código de una promoción dura 10 minutos y sirve una sola vez por persona. Pídelo cuando estés por pagar y muéstralo en el comercio.'],
 ['Finanzas personales','Tus registros, metas y cálculos dependen de lo que anotes. Son una ayuda para organizarte, no asesoría financiera.'],
 ['Tu cuenta','Usa datos verdaderos y cuida tu contraseña. Avísanos si crees que alguien entró a tu cuenta.'],
 ['Precio','La app es gratis. Los planes pagados todavía no están disponibles y las simulaciones de planes no cobran. Antes de activar un cobro te mostraremos el precio, la renovación y cómo cancelar, y pediremos tu aceptación.'],
 ['Lo que no está permitido','- Suplantar a otra persona o empresa','- Publicar información falsa, ofensiva o ilegal','- Intentar entrar a datos ajenos o interrumpir el servicio','- Copiar el catálogo de forma masiva o automática',`Podemos suspender una cuenta que no cumpla estas reglas. Te diremos el motivo y podrás pedir una revisión en ${contact}.`],
 ['Reportar un problema',`Si una promoción es falsa, ofensiva o no se respetó, ábrela y toca «Reportar promoción». También puedes escribir a ${contact} con el nombre del comercio.`],
 ['Disponibilidad y responsabilidad','SaleGo está en etapa beta: puede fallar o cambiar. Respondemos por nuestro servicio según la ley chilena. Nada en estos términos limita los derechos que te da la Ley 19.496 de Protección al Consumidor.'],
 ['Marcas','Los nombres de bancos y comercios pertenecen a sus dueños y se usan para identificar cada beneficio.'],
 ['Cambios y ley aplicable','Avisaremos los cambios importantes en la app antes de aplicarlos. Rige la ley chilena y puedes acudir a los tribunales que te correspondan como consumidor.']
];
const merchants=[
 ['','Estas condiciones se suman a los términos de uso cuando publicas en nombre de una empresa.'],
 ['Quién puede publicar','Debes ser mayor de 18 años, estar autorizado para representar a la empresa y entregar datos verdaderos. Podemos pedirte antecedentes para comprobarlo.'],
 ['Revisión','SaleGo revisa cada promoción antes de mostrarla. Podemos aprobarla, pedir una corrección o rechazarla. La aprobación no significa que SaleGo garantice la oferta.'],
 ['Tu compromiso con los clientes','- Respetar el descuento publicado durante todas sus fechas','- Aceptar los códigos de canje válidos y confirmarlos en la app','- Informar con claridad topes, horarios, stock y exclusiones','- Cumplir la Ley 19.496 de Protección al Consumidor','Puedes retirar una promoción cuando quieras. Eso no elimina tu obligación con los clientes que ya la usaron o a quienes la ley les permita exigirla.'],
 ['Oferta de lanzamiento','- Para quién: los primeros 10 comercios con una promoción aprobada','- Qué incluye: 90 días gratis desde la primera aprobación, con hasta 3 promociones activas a la vez','- Después: 30% de descuento permanente en el plan que contrates, mientras lo mantengas activo','- Sin cobro automático: al terminar los 90 días no pagas nada, salvo que contrates un plan','Cuando termina el período gratuito, tus promociones dejan de mostrarse hasta que contrates un plan.'],
 ['Contenido','La empresa conserva sus derechos sobre su nombre y sus textos. Nos autoriza a mostrarlos en SaleGo mientras la promoción esté publicada.'],
 ['Retiro y suspensión',`Podemos retirar una promoción falsa, ilegal o que no se respete, y suspender a la empresa si el problema es grave o se repite. Informaremos el motivo y la empresa podrá pedir una revisión en ${contact}.`],
 ['Término','Puedes dejar SaleGo cuando quieras con Mi cuenta → Eliminar mi cuenta. Se borran los datos y promociones de la empresa, como explica la política de privacidad.']
];
// Beta abierta: no hay cuentas, comercios ni servidor de SaleGo. Es una explicación, no el contrato final.
const open=[
 ['','Esta versión de prueba es gratis. No hay cuentas, planes ni pagos.'],
 ['Qué queda en tu navegador','Tus bancos, favoritos, compras, presupuesto y listas se guardan solo aquí. SaleGo no los recibe. Las cartolas se leen en tu equipo y el archivo no se envía.','Para borrar todo, elimina los datos de este sitio en tu navegador.'],
 ['Quién recibe datos técnicos','Al cargar la web, estos servicios reciben tu dirección IP y el tipo de navegador, como en cualquier página:','- Cloudflare: aloja esta web.','- GitHub: entrega el catálogo de descuentos de cada día.','- OpenStreetMap: entrega el mapa, solo si lo abres, y ve la zona que miras.'],
 ['Tu ubicación','Solo se usa si la activas en «Cerca de ti», para ordenar locales por distancia. No se envía ni se guarda.'],
 ['Los descuentos','SaleGo no es un banco ni representa a los bancos o comercios que aparecen. Las condiciones pueden cambiar: confirma vigencia, tope y requisitos en la fuente oficial antes de pagar.'],
 ['Es una prueba','Puede fallar, cambiar o cerrarse. Tus registros son una ayuda para organizarte, no asesoría financiera.'],
 ['Dudas y sugerencias','Escríbele a la persona que te compartió el enlace.']
];
// Con cuentas opcionales: los datos de quien responde se escriben al compilar y no están en el repositorio.
const openWith=({nombre,domicilio})=>{
 if(!nombre||!domicilio)throw Error('Falta indicar quién responde por los datos.');
 const [,browser,technical,...rest]=open;
 return [
  ['','Esta versión de prueba es gratis y sin pagos. Puedes usarla completa sin crear una cuenta.'],
  ['Quién responde por tus datos',`${nombre}, domicilio en ${domicilio}. Escribe a ${contact}.`],
  browser,
  ['Si creas una cuenta','Guardamos tu correo, un identificador, la fecha en que la creaste y la última vez que entraste. Con Google recibimos también el nombre y la foto pública de esa cuenta; no recibimos tu contraseña de Google. Sirven solo para reconocerte: tus bancos, compras y favoritos no se unen a tu cuenta.','Lo hacemos con tu consentimiento, que das al crearla y puedes retirar cuando quieras. No vendemos tus datos ni los usamos para publicidad.','Los administra Firebase Authentication, de Google, que los procesa en Estados Unidos. Se guardan hasta que elimines tu cuenta en Mi cuenta → Eliminar mi cuenta.'],
  ['Cómo contamos las visitas',...counting],
  ['Tus derechos',`Puedes pedir ver, corregir, eliminar, bloquear o llevarte tus datos, u oponerte a su uso. Escribe a ${contact} desde el correo de tu cuenta. Es gratis.`],
  ['Menores de edad','Si tienes menos de 14 años, tu madre, padre o representante legal debe autorizar tu cuenta. Esa persona también puede pedirnos verla o eliminarla.'],
  [technical[0],...technical.slice(1),'- Google: solo si creas una cuenta o entras con ella.'],
  ...rest.slice(0,-1),
  ['Tu cuenta','Usa datos verdaderos y cuida tu contraseña. No intentes entrar a cuentas ajenas ni interrumpir el servicio. Si cerramos la prueba, te avisaremos y borraremos las cuentas.'],
  ['Dudas y sugerencias',`Escríbenos a ${contact}.`]
 ];
};
const DOCS={privacy:{label:'Privacidad',title:'Política de privacidad',sections:privacy},terms:{label:'Términos',title:'Términos de uso',sections:terms},merchants:{label:'Comercios',title:'Condiciones para comercios',sections:merchants}};
module.exports={VERSION,FECHA,CONTACT:contact,ready:!!(RESPONSABLE&&FECHA),DOCS,OPEN:open,openWith};
