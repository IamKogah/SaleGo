# SaleGo Mobile — bitácora de cambios

Registro de ingeniería de la rama `feat/salego-mobile`. Cada entrada distingue cambios de código, evidencia de pruebas, publicación en GitHub y despliegue real. El registro de Notion se mantiene como destino solicitado por el fundador; el 25/12/2026 no pudo crearse por el límite de bloques de ese workspace. Se conserva esta bitácora como respaldo hasta que Notion permita escribir. No registrar secretos.

## 02/01/2027 — MX-89 · Promociones de enero

- Nueve beneficios con fechas de enero publicadas por la fuente oficial (`offers-2027-01-02.json`, páginas en su versión del 01/01/2027): Rutpay (Cinépolis entradas y combo, Copec martes, Farmacias Ahumada, Gasco), Scotiabank (Shell jueves, Copec miércoles) y Tenpo (Despegar martes, Extra Life).
- La devolución de Rutpay en ferias libres sigue publicada hasta el 31/01/2027.
- No cargado: otras cinco de Tenpo (combustible, Samsung, Colo-Colo, Comunidad Feliz, Neat) porque sus bases no se pudieron abrir; Ruta Gourmet de Scotiabank, sin lista de restaurantes ni días; PedidosYa, Cruz Verde y Cabify de Scotiabank, sin fecha; MACHBANK y Mercado Pago, sin fuente oficial de enero. No se extendió ninguna fecha.
- Scotiabank publica dos tablas distintas de monto por litro para Copec: la ficha pide confirmarlo en la app.
- Una ficha terminada ya no impide cargar la del mes siguiente del mismo comercio.
- 337 pruebas de la app y 77 del servidor.

## 28/12/2026 — MX-88 · Portal de empresas y panel del administrador con apariencias

- Portal de empresas: fondo, adornos y letras de la apariencia elegida, la misma de la app en ese navegador, con botón «Apariencia» propio.
- Panel `/admin`: selector con las mismas apariencias. Usa sus colores y una franja de temporada, sin los dibujos. La elección queda en ese navegador. Colores generados con `mobile/scripts/temas-panel.cjs`; una prueba avisa si quedan desactualizados.
- 335 pruebas de la app y 77 del servidor.

## 28/12/2026 — MX-87 · Portal de empresas y estadísticas del administrador

- Empresas: dirección propia `salego-beta.pages.dev/empresas`, que no aparece en la app de las personas. Con su cuenta ven solo sus totales de 30 días: vistas, códigos, canjes, vistas por día y detalle por promoción. El servidor filtra por la identidad verificada. También en la cuenta de empresa de la app.
- Administrador: pestaña «Estadísticas» en `/admin`, limitado a la cuenta de GitHub autorizada. Visitas por día, primera visita, teléfono o computador, secciones, bancos y tabla de empresas.
- Conteo anónimo (`usage_daily`: día, qué se contó y cuántas veces). Sin cuenta, IP, identificador ni recorrido. Vocabulario fijo, tope diario y respeto a la señal «no rastrear». Explicado en los textos de privacidad. Es aproximado.
- El servidor acepta llamadas de navegador solo desde la beta gratis. Eliminar la cuenta desde la beta gratis ahora también borra los datos de empresa (se resuelve la limitación de MX-85).
- Orden de publicación: primero `panel-empresas.cmd actualizar` (agrega la tabla sin borrar datos) y después `beta-gratis.cmd publicar`.
- 334 pruebas de la app y 77 del servidor. Esquema y paquete comprobados en local con Wrangler; portal y panel revisados con datos simulados. Falta comprobar en Cloudflare.

## 28/12/2026 — MX-86 · Los avisos siguen la apariencia

- Los avisos de confirmación de la web usan los colores de la apariencia activa. «Cancelar» se lee en apariencias claras.

## 28/12/2026 — MX-85 · Cuentas opcionales con correo y Google en la beta gratis

- Apagadas por defecto. `cuentas-beta.cmd activar` comprueba en Firebase que el correo esté habilitado, detecta el cliente de Google y pide el nombre y domicilio de quien responde por los datos. La configuración queda en `.cuentas-beta.json`, fuera de GitHub. `beta-gratis.cmd` la usa al compilar; sin ella, la web sigue sin cuentas ni conexión a Firebase.
- Google en la web entra por redirección de página completa, sin código de terceros. La respuesta se acepta solo si coinciden intento, cliente, emisor y plazo, y se borra de la dirección. La dirección de vuelta autorizada debe ser `https://salego-beta.pages.dev/`.
- «Eliminar mi cuenta» también para Google: pide elegir la misma cuenta y no crea otra si se elige una distinta.
- «Recordar sesión» en la web guarda solo la credencial de renovación, en ese navegador. La cuenta no sincroniza datos y la pantalla lo dice. «Privacidad y condiciones» propia de esta beta.
- Limitación: al eliminar una cuenta desde la beta gratis no se borran datos de empresa de la beta privada (hoy solo hay empresas de prueba).
- Recorrido completo en navegador con las reglas de seguridad reales y Firebase y Google simulados. Falta probar con el proyecto real. Revisión legal pendiente.

## 28/12/2026 — MX-84 · Guardar y recuperar copia

- Mi cuenta: «Guardar copia» entrega un archivo con bancos, favoritos, gastos, metas y preferencias. «Recuperar copia» muestra qué trae, pide confirmar y se puede deshacer. No pasa por ningún servidor; no incluye la sesión ni datos de empresa.
- Al recuperar, todo pasa por la misma limpieza que al abrir la app. Un archivo ajeno o dañado no cambia nada.
- Billetera en computador: «Subir» y «Bajar» quedan dentro del panel del banco.
- 330 pruebas de la app y 6 de la beta. Compilan web e iPhone; falta probar guardar y recuperar en un teléfono real.

## 28/12/2026 — MX-83 · Billetera sin «Mañana se suman»

- A pedido de Matías se quita ese bloque de la billetera de computador. Los descuentos de mañana siguen en Agenda.

## 28/12/2026 — MX-82 · Cada grupo de tarjetas con sus descuentos al lado y logos de telefonía

- Billetera en computador: bancos, tarjetas vecinales y telefonía tienen cada uno su panel al lado. Al tocar una comuna o compañía cambia solo su panel; «Ver los N» abre la ficha completa. La muestra varía rubros (`programSample`). «Mañana se suman» pasa a todo el ancho.
- Logos en vector de Entel, WOM, Claro, Mundo, Virgin Mobile, VTR, Gtd, Telsur y Movistar (`telecom-logos.json`), tomados de sus sitios oficiales el 28/12/2026, en la tarjeta, el panel y cada beneficio. También en el teléfono. Uso sujeto a autorización de cada marca antes de App Store.
- El foco del teclado se marca en la tarjeta: el contorno del navegador dibujaba un marco blanco alrededor de las demás.
- Teléfono: al abrir una tarjeta desde más abajo, la pantalla empieza arriba.
- Verificado con 319 pruebas; 1920 y 1100 de ancho, claro, oscuro y Año Nuevo; teléfono en web. Sin revisar en un iPhone real.

## 27/12/2026 — MX-81 · «No me funcionó» y lectura automática de Cencosud

- Cada ficha tiene «No me funcionó»: eliges el motivo y se abre tu correo con el aviso para salego.contacto@gmail.com, solo con datos públicos del descuento. También se puede compartir de otra forma.
- `traer-cencosud.cjs` lee dos páginas públicas de Tarjeta Cencosud (robots.txt lo permite) dentro de `beta-gratis.cmd`, `panel-empresas.cmd` y la tarea diaria. `probar` muestra el resultado sin guardar.
- Conserva la redacción revisada a mano solo si porcentaje, tope y días siguen iguales. Si algo cambió, usa lo nuevo cuando está claro o deja la ficha fuera. Agrega beneficios y restaurantes nuevos con fecha escrita. Ignora las promociones antiguas que la página guarda ocultas.
- Fuera: Rappi y PedidosYa (códigos semanales), y las que no escriben fecha, día o porcentaje en sus condiciones, como Paris.cl, Natura y Sky Costanera. Se guardan solo lecturas con al menos 20 fichas y 60 % de las que seguían vigentes.
- Verificado con 317 pruebas y con los textos leídos del sitio el 27/12/2026. Falta la primera lectura desde el computador de Matías.

## 27/12/2026 — MX-80 · Actualización diaria automática en el computador

- `automatico.cmd activar [HH:MM]` crea una tarea de Windows que cada día revisa los descuentos y publica la beta gratis; `estado`, `correr` y `desactivar` la controlan. Se enciende solo si el dueño lo ejecuta.
- Corre con el usuario normal, sin administrador ni claves. Si el computador estaba apagado, corre al encenderlo. Reintenta una vez y, si falla, deja la ventana abierta con el motivo.
- No ejecuta `git pull` ni toca la beta privada.
- Alcance: lista completa de Banco de Chile y renovación de las fichas que siguen iguales en los demás bancos con lectura permitida. No busca promociones nuevas de otros bancos ni Cencosud.
- Verificado con pruebas y XML válido. Sin probar en un Windows real.

## 27/12/2026 — MX-79 · Listas largas en un orden útil

- Visto en la beta publicada con 1.149 fichas: los primeros lugares eran casi todos dentales, porque se mostraba el orden del catálogo.
- `discovery.showcase` ordena Inicio, la billetera y Mis beneficios: primero lo que sirve hoy, un rubro distinto cada vez con su mejor porcentaje, y salud al final. No quita ni repite fichas. Los intereses elegidos siguen teniendo prioridad; al buscar o ver Ranking no cambia.
- La ficha destacada ya no se repite en la lista de abajo.
- Aplica a teléfono y computador. 306 pruebas.

## 27/12/2026 — MX-78 · «Lo mejor de hoy» sin salud y Mis beneficios en grilla

- Los descuentos de salud y dentales ya no se destacan en «Lo mejor de hoy» ni en las ideas de Favoritos y del Simulador: suelen aplicarse sobre un arancel. Siguen en todas las listas. Farmacias sí puede destacarse. Aplica a teléfono y computador.
- Mis beneficios en computador: vecinales y telefonía en grilla. Agenda y Cerca de ti ya usaban todo el ancho.
- Los filtros por rubro bajan de línea en computador (`Strip`), porque con mouse no se podía llegar a los del final. En el teléfono se siguen deslizando.

## 27/12/2026 — MX-77 · Las cinco pantallas principales en computador

- Favoritos: los guardados junto a «Tus favoritos esta semana»; vacío, muestra lo mejor de tus bancos hoy para guardar. Vecinales y Telefonía proponen beneficios de las tarjetas guardadas. Mis planes abre el formulario al lado.
- Mi ahorro: «Tu ahorro mes a mes» (seis meses) en la columna más corta. Simulador con el resultado al lado y descuentos de hoy para probar.
- Mi cuenta: «Tu mes en SaleGo» y los intereses a la vista. Inicio: nueve descuentos y accesos en fila.
- Teléfono y computador: los montos largos como «$10.000» ya no se cortan en la ficha.
- Todo lo anterior, salvo ese arreglo, solo aparece en la web desde 1.000 píxeles (`useWide`).

## 27/12/2026 — MX-76 · Pantallas de computador a dos columnas

- Mi billetera (solo web ancha): tarjetas a la izquierda y, a la derecha, los descuentos de hoy de la elegida y los que se suman mañana. Al entrar abre la favorita o, sin favorita, la que tiene más para hoy.
- Tarjetas vecinales y telefonía en grilla; al agregar banco, seis por fila y vista previa de la tarjeta.
- Mi cuenta, Buscar, Lista de compras, Subir cartola, Para ti, Resumen semanal, Asistente y Avisos usan dos columnas o grillas. Comparador muestra las fichas lado a lado. La cuenta de empresas sigue en una columna.
- El diseño ancho solo se activa en la web desde 1.000 píxeles (`useWide`). Comparación con la versión anterior a 393 de ancho: 17 de 20 pantallas idénticas píxel a píxel; las otras 3, sin diferencias de contenido ni posición a la vista.
- Verificado: pruebas, tipos, compilación web e iPhone; 1920, 1366 y 1040 de ancho; claro, oscuro y Halloween.

## 27/12/2026 — MX-75 · Web de computador mejor alineada

- El color del encabezado nace desde el borde superior en computador; antes heredaba la separación pensada para la hora del iPhone y se veía como una franja corrida. En teléfonos no cambia.
- Inicio usa mejor el ancho (hasta 1.400), las categorías llevan el nombre dentro del botón y «Lo mejor de hoy» llega a la misma altura que la columna de al lado.
- Verificado: pruebas, tipos y compilación web; 1920 y 1366 de ancho; claro, oscuro, Navidad y Halloween; teléfono sin cambios.

## 27/12/2026 — MX-74 · Tarjeta Cencosud Scotiabank

- Nuevo emisor «Cencosud»: logo trazado desde el sitio oficial, tarjeta en la billetera y en la bienvenida.
- 75 descuentos leídos el 27/12/2026 en tarjetacencosud.cl (`offers-2026-12-27.json`), con días, topes y códigos de las condiciones legales. 74 vencen el 31/12/2026; Smart Fit, el 30/07/2027. En enero hay que volver a leerlos.
- Fuera de carga: lo que ya no tiene un día útil antes de vencer (viernes y sábados, incluido PedidosYa), Paris.cl (sin fecha de término escrita), cuotas, seguros y donaciones.
- «Sobre arancel» y «en copago» no compiten en «Lo mejor de hoy» ni en el ranking. Los exclusivos de la tarjeta Black lo dicen en el nombre.
- Verificado: 303 pruebas, tipos, compilación web e iPhone, claro y oscuro. Sin revisar en un teléfono real. Uso del logo sujeto a autorización de la marca antes de App Store.

## 27/12/2026 — MX-73 · Confianza básica (Fase 1 de la auditoría)

- Atrás del navegador y de Android recorre las pantallas y cierra las ventanas antes de salir (`back-core.js`, `back.ts`). Las vistas internas de Billetera y Mi ahorro aún no cuentan como pasos.
- Inicio reserva su espacio mientras carga: el salto medido baja de 0,37 a 0,009.
- Casillas, opciones, pestañas e interruptores informan su estado a los lectores de pantalla en la web.
- Anotar compra e ingreso marcan cada campo con su mensaje. Los cuadros de aviso respetan el tema claro.
- Guardar o quitar un favorito muestra un aviso con «Deshacer».
- Sin elección previa, la apariencia sigue la del teléfono. Quien ya tenía una la conserva.
- Gogo se asoma por el borde tras 8 segundos sin uso (antes 30).
- La ficha y el destacado dicen «Tope no informado» cuando el banco no lo escribe.
- Textos: «Misiones de la semana», «Ropero de Gogo», «Comercios seguidos» y «Avisos y comercios seguidos».

## 27/12/2026 — MX-72 · Lista oficial de Banco de Chile y aviso de catálogo incompleto

- `beta-gratis.cmd` y `panel-empresas.cmd` leen la lista pública de beneficios de Banco de Chile antes de publicar (`scripts/traer-banco-chile.cjs`). Respeta robots.txt y espera 2 segundos entre páginas.
- Solo entran porcentajes con fecha de término escrita por el banco. Se descartan cuotas, abonos, beneficios de un plan y fechas contradictorias. Sin día claro, la ficha pide confirmarlo; sin tope escrito, lo dice.
- Lo revisado a mano y vigente tiene prioridad. Si la lista llega incompleta, cambia de formato o trae muchos menos descuentos, se conserva la lectura anterior.
- Inicio avisa «Faltan descuentos de Bci» si la descarga diaria falló y lo guardado tiene más de un día.
- La ficha vuelve a decir «Todos los días» o el día de la semana cuando las fechas revisadas solo repiten ese calendario.
- `bank-chile.json` queda vacío en el repositorio: cada equipo guarda su propia lectura.

## 27/12/2026 — MX-71 · Logos de todos los bancos

- Los 17 bancos y tarjetas del catálogo tienen logo. Faltaban Banco Consorcio, Coopeuch, Dale Coopeuch y Héroes Prepago.
- Íconos en vector, centrados por su contorno y con el color del banco a sangre, sin bordes blancos.
- En la billetera, todas las tarjetas llevan el nombre original del banco en blanco, como Banco de Chile.
- `bank-logos.json` reemplaza a `wallet-wordmarks.json`. BICE, Consorcio, Internacional, Scotiabank, Dale y Héroes se tomaron de sus sitios oficiales el 27/12/2026; el resto, de copias públicas en vector. Son marcas de cada banco.

## 27/12/2026 — MX-70 · Ficha, Mi cuenta y Favoritos más livianos

- La ficha de cada descuento dice en palabras qué días sirve («Domingo», «Lunes a viernes»). Si el dato no es claro, pide confirmarlo en la fuente.
- Condiciones largas y listas de locales quedan resumidas, con «Leer todo» y «Ver los N locales». Simular y comparar pasan a «Más opciones».
- Mi cuenta: una sola lista de ajustes, sin repetir accesos que ya están en la barra o el menú.
- Favoritos: los filtros por fecha aparecen con más de 5 guardados o si hay alguno por verificar.

## 27/12/2026 — MX-69 · Mi ahorro, Mis beneficios e Inicio más livianos

- Mi ahorro: resumen, gastos y movimientos primero; los accesos van al final en líneas simples. La meta es una línea hasta que la defines. Sin compras o ingresos no se muestran bloques vacíos. «Quitar» un ingreso aparece al abrirlo.
- Mis beneficios: «Todos» resume cada grupo (4 de bancos y 3 de cada comuna o compañía) con «Ver los N».
- Inicio: un solo bloque final con Lista de compras, Para ti y Resumen semanal. Avisos sigue en la campana; Gogo y Comparador, en el menú.

## 27/12/2026 — MX-68 · Tu comuna en Inicio y ventanas más livianas

- Inicio: la comuna o compañía guardada aparece en una línea dentro de «Tus bancos», con su cantidad de beneficios. Sin ninguna guardada, dice «Suma tu comuna». Sale el botón «Campañas con requisitos», que sigue en Billetera.
- Buscar: primero bancos, tu comuna y tu compañía, con 3 resultados por sección; lo de otras comunas queda detrás de una sola línea.
- Ficha de la comuna: rubros en una fila deslizable, 8 beneficios a la vez y, si está guardada, los datos de la tarjeta al final.
- Tarjeta de beneficio compacta: requisito, fuente oficial y compartir aparecen al abrir «Ver condiciones».

## 27/12/2026 — MX-67 · Doce comunas y tres compañías más

- 1.648 beneficios nuevos leídos en los portales oficiales: La Florida 288, Las Condes 266, Ñuñoa 183, Puente Alto 181, Lo Barnechea 172, Providencia 168, La Reina 132, Coquimbo 64, La Cisterna 61, Osorno 55, Huechuraba 53, Talagante 10, Gtd 7, Telsur 7 y Mundo 1.
- Cada campaña conserva la fecha de término de su portal. Los convenios municipales sin término publicado se muestran hasta 30 días desde la lectura, con el aviso de confirmar antes de ir; los de telefonía, 7 días.
- Fuera de la carga: alcohol, productos para adultos, cannabis, ofertas vencidas y convenios sin un beneficio claro. Vitacura exige iniciar sesión.
- Los datos se guardan en filas compactas (`programs-2026-12-27-b.json`).

## 27/12/2026 — MX-66 · Beneficios de comunas y telefonía

- 298 fichas nuevas leídas en los portales oficiales: Renca, San Bernardo, Peñalolén, San Pedro de la Paz, Puerto Montt, Claro Club, Club Entel y Club WOM.
- Claro Club pasa de «por confirmar» a confirmado.
- Los convenios de comunas y telefonía con término publicado a más de dos meses se revisan cada 30 días. Los demás, y todos los bancos, siguen con 7 días.
- Las listas largas muestran 12 beneficios y un botón para ver el resto.
- No se incluyeron ventas de alcohol, concursos ni beneficios con condiciones vencidas.
- 290 pruebas de la app aprobadas.

## 27/12/2026 — MX-65 · Sin franja blanca en iPhone

- En la versión web, el fondo de la página toma el color de la apariencia elegida. Safari lo usa para la franja de la hora, que antes quedaba blanca.
- Mientras carga, usa un color claro u oscuro según el teléfono.
- 289 pruebas de la app aprobadas. Falta confirmarlo en Safari de un iPhone.

## 27/12/2026 — MX-64 · Correo de contacto

- El correo público de SaleGo aparece en los textos legales y en la página de ayuda. Nombre, RUT y domicilio del responsable siguen pendientes, así que esas páginas aún no se pueden publicar como definitivas.
- En la beta, «Dar mi opinión» abre el correo con el mensaje listo. También se puede compartir de otra forma.
- 288 pruebas de la app aprobadas.

## 27/12/2026 — MX-63 · Cambio de mes, opiniones de la beta y ajustes de Apple

- Si quedan pocos descuentos vigentes, como al cambiar de mes, Inicio explica que se están renovando en vez de mostrar una lista vacía. No promete fechas ni extiende promociones.
- La beta gratis tiene «Dar mi opinión» en Mi cuenta: tres opciones y un comentario que se envía con el menú de compartir. No se guarda en ningún servidor.
- Configuración para la App Store: idioma español, declaración de cifrado, uso de datos técnicos del sistema y perfil de compilación `production` en `eas.json`.
- 287 pruebas de la app aprobadas. Pendiente para la versión de tienda: pantalla de inicio propia.

## 27/12/2026 — MX-62 · Gogo sigue donde iba

- Al cambiar de pestaña, abrir una ventana o salir de la app y volver, Gogo ya no se reinicia: sigue asomado o dormido. La cuenta para asomarse también continúa entre pestañas.
- En las pantallas donde no aparece solo se oculta y pausa su animación.
- 286 pruebas de la app aprobadas. Falta verlo en iPhone.

## 27/12/2026 — MX-61 · Gogo se asoma por el lateral

- Tras 30 segundos sin usarlo, Gogo se esconde y se asoma inclinado desde el lado donde está, izquierdo o derecho. Un minuto después se duerme ahí con sus «z z z». Reemplaza la siesta de pie de MX-60.
- Se corta en el borde real de la pantalla y no en su recuadro. En computador, por la izquierda, se asoma desde detrás del menú.
- Solo se mueve el dibujo: su posición guardada y la zona para tocarlo no cambian.
- En ajustes, la opción se llama «Descanso de Gogo».
- 285 pruebas de la app aprobadas. Falta verlo en iPhone.

## 27/12/2026 — MX-60 · Gogo se queda dormido

- Tras 30 segundos sin usarlo, Gogo se duerme en su lugar: ojos cerrados, brazo abajo, respiración lenta y «z z z» con el color de la apariencia. Se despierta al tocarlo o arrastrarlo.
- Ya no se corre hacia un lado al quedar inactivo ni al deslizar la pantalla; al deslizar solo se vuelve transparente un momento.
- Funciona con todos sus trajes. Con las animaciones apagadas se ve dormido, pero quieto. La animación para sola cerca de un minuto después para cuidar la batería.
- En ajustes, «Modo discreto» ahora se llama «Siesta de Gogo».
- 285 pruebas de la app aprobadas. Falta verlo en iPhone.

## 27/12/2026 — MX-59 · Liquid Glass en todas las apariencias

- El fundador notó que las apariencias de temporada perdían el vidrio. Vuelve la barra de Apple en iPhone con iOS 26 o superior, con el color de cada apariencia y el paisaje detrás.
- La letra de la barra es la de Apple. En la web, Android e iOS anterior sigue la barra dibujada.
- Pruebas 284/284 (1 nueva), tipos sin errores y compilación de iPhone correcta. El vidrio solo se puede comprobar en un iPhone real.

## 27/12/2026 — MX-58 · Un traje de Gogo para cada apariencia

- A pedido del fundador, Gogo toma los colores del logo de cada apariencia y usa un traje propio en las doce.
- Ocho trajes nuevos: San Valentín, Vuelta a clases, Pascua, Día de la Madre, Día del Padre, Invierno, Día del Niño y Videojuego retro. También quedan gratis en Gogo Closet → Temporadas.
- Con «Por apariencia» se cambia solo; si la persona eligió otro traje, se respeta. Los temas Claro y Oscuro no cambian.
- Pruebas 283/283 (1 nueva) y tipos sin errores; revisado en navegador en las doce apariencias. Falta verlo en un iPhone real.

## 27/12/2026 — MX-57 · Una apariencia para cada mes

- Nueve apariencias nuevas: San Valentín, Vuelta a clases, Pascua, Día de la Madre, Día del Padre, Invierno, Fiestas Patrias, Halloween y Videojuego retro. Año Nuevo suma fuegos artificiales y Navidad, luces y galletas.
- Cada una usa un material propio: papel, cuaderno, acuarela, bordado, plano, lana, papel picado, telarañas o píxeles. `craft-core.js` calcula los trazos, `seasonal-art.js` tiene los dibujos originales y `theme-season.js`, los colores.
- Apariencia ahora separa «Siempre» y «Para cada mes». Ninguna se activa sola.
- Se eligieron letras con números claros para los montos. Los logos y nombres de bancos no cambian. Gogo usa su traje en Fiestas Patrias, Halloween, Navidad y Año Nuevo.
- Trece letras de uso libre, con licencias en `assets/craft`; en la web se descargan solo al elegir cada apariencia. Sin dependencias nuevas.
- Pruebas 282/282, con contraste revisado en las diez apariencias dibujadas; tipos sin errores; web e iPhone compilan. Falta probarlas en un iPhone real.

## 27/12/2026 — MX-56 · Apariencia Día del Niño, con crayones

- Nueva apariencia manual: tarjetas, botones, líneas, íconos, logo, títulos y fondo se redibujan con trazo de crayón y letra infantil. Gogo conserva sus colores y accesorios, con contorno dibujado.
- `drawn.tsx` reemplaza las cajas normales solo en esta apariencia; `crayon-core.js` calcula los trazos. Los logos de bancos no se modifican.
- En esta apariencia, el iPhone usa la barra propia en vez de la de Apple, porque la de Apple no se puede dibujar.
- Tres letras de uso libre (190 KB, licencias en `assets/crayon`), que en la web se descargan solo al elegirla. Sin dependencias nuevas.
- Pruebas 279/279 (5 nuevas, con contraste de colores), tipos sin errores, web e iPhone compilan. Revisada en teléfono y computador; los otros temas se ven igual. Falta probarla en un iPhone real.

## 27/12/2026 — MX-55 · Beta web gratis para compartir

- `beta-gratis.cmd` prepara una web aparte, sin cuentas, comercios, pagos ni base de datos. Con `publicar` la sube a Cloudflare Pages y entrega el enlace.
- Lo que anota cada persona queda en su navegador. Mi cuenta explica que es gratis y permite compartir el enlace. «Sobre esta beta» cuenta qué se guarda y quién recibe datos técnicos.
- La compilación se detiene si encuentra una clave, un archivo privado o una pieza faltante. Pide no aparecer en buscadores y no incluye descuentos confirmados a mano.
- Recorrido completo en teléfono y computador con el simulador de Cloudflare: 19 pantallas, mapa y cartola PDF, sin errores. Falta publicarla.
- En computador, Compartir copia el texto si el navegador no tiene menú para compartir. El mapa de la web privada ahora informa el sitio, como pide OpenStreetMap.

## 27/12/2026 — MX-54 · Ofertas 2x1 de comercios

- El comercio puede elegir 2x1. Se muestra como «2x1» para las personas, el comercio y quien revisa, sin cambiar las tablas de la base.
- Recorrido de envío, aprobación, código y canje correcto en navegador. La web antigua no muestra las 2x1.
- Pruebas: 274 de la app y 72 de la beta aprobadas, 2 de la beta omitidas. Tipos sin errores. Sin publicar.

## 27/12/2026 — MX-53 · Páginas públicas de privacidad y ayuda

- `node scripts/build-legal.cjs` crea privacidad, términos, comercios y ayuda en `dist-legal/`, desde los mismos textos de la app. Así no quedan dos versiones distintas.
- Ayuda explica cómo escribir, reportar un problema, subir una cartola y eliminar la cuenta aunque ya no tengas la app.
- Mientras falten datos, las páginas dicen «Borrador» y piden no aparecer en buscadores. Con `--final` no se crean si queda algo pendiente.
- Pruebas 272/272 (2 nuevas) y tipos sin errores; revisadas en navegador en claro y oscuro. Sin publicar.

## 27/12/2026 — MX-52 · Preparación de la App Store

- La primera versión será solo para iPhone (`supportsTablet` en falso). Evita preparar y probar iPad por ahora.
- El fundador delegó la elección y la cuenta de Apple irá como persona. Textos de la tienda, respuestas de privacidad y cinco capturas de muestra listos fuera del repositorio.
- El modo tienda se compiló y se revisó en navegador: Mi cuenta y Empresas no muestran textos de beta, simulaciones ni prueba de conexión. Falta la compilación real de iPhone.
- Sin dependencias nuevas, cobros ni despliegue.

## 27/12/2026 — MX-51 · App más liviana

- El lector de cartolas PDF (1,5 MB) se carga solo al abrir un PDF, y se incluye una sola colección de íconos en vez de quince.
- En Expo Go, la descarga inicial baja de 11,0 a 8,9 MB. En la web, el código baja de 3,57 a 3,14 MB y los archivos de 42 a 24. En la app instalada el lector sigue incluido, así que solo baja lo de los íconos.
- Pruebas 270/270 (1 nueva), tipos sin errores, compilación web e iPhone correctas; recorridos de cartolas y del comercio correctos en navegador. Falta abrir una cartola PDF en un iPhone real.
- El fundador abrió la app en Expo Go el 27/12, tras un corte de conexión. Sin dependencias nuevas, cobros ni despliegue.

## 27/12/2026 — MX-50 · Lectura y uso para todas las edades

- Letra grande: todo el texto pasa por `text.tsx`, que sigue el tamaño del teléfono hasta 1,5 veces. El monto del cupón y las pestañas tienen un límite menor para no cortarse.
- Lectores de pantalla: títulos de pantalla y de sección, pestañas agrupadas, ventanas con nombre (web) y botones de cierre identificados.
- El botón de cerrar y «Todos» de Tus bancos miden al menos 44 puntos.
- Revisión con axe-core en 17 vistas y cuatro apariencias: sin fallas de contraste detectadas; axe no evalúa por completo el texto sobre degradados. Las fallas graves o críticas pasan de 4 tipos a 0. Queda un aviso moderado: la barra inferior no está marcada como navegación.
- Pruebas 269/269 (1 nueva), tipos sin errores, compilación web e iPhone correctas; recorridos del comercio y de cartolas correctos. La letra grande se simuló en navegador: falta comprobarla en iPhone, igual que VoiceOver. Sin dependencias nuevas, cobros ni despliegue.

## 26/12/2026 — MX-49 · Rutpay y búsqueda de enero

- Se revisaron fuentes oficiales de Scotiabank, BancoEstado, MACHBANK, Tenpo y Mercado Pago buscando enero de 2027. Al 26/12 no se encontró un calendario de enero publicado por ninguno. No se extendió ninguna fecha.
- Cinco beneficios de la página oficial de Rutpay (`offers-2026-12-26.json`): devolución de $5.000 en ferias libres hasta el 31/01/2027, y Cinépolis, Cineplanet, Librería Nacional y Unimarc hasta el 31/12/2026.
- La capa móvil admite devoluciones revisadas; se muestran como devolución y no entran a cálculos de descuento.
- Pruebas 268/268 (1 nueva; MX-09 pasa a comparar solo su propio lote), tipos sin errores y compilación web correcta. Sin dependencias nuevas, cobros ni despliegue.

## 26/12/2026 — MX-48 · Panel que avisa y resume

- `revisar-carpeta.cjs`: antes de las pruebas, el panel detecta una actualización de Git a medias, nombra los archivos y se detiene. También avisa si `git pull` trae otra rama. Solo lee.
- `renovar-descuentos.cjs resumen`: al terminar, el panel muestra por banco cuántos descuentos se ven hoy, cuántos seguirán en siete días, cuántos terminan y cuántos faltan por revisar.
- Probado aquí con la mezcla real de `feat/planes-negocios`, que dejaba 5 archivos de prueba fallando. Pruebas 267/267 (2 nuevas). `panel-empresas.cmd` no se ejecutó en Windows. Sin dependencias nuevas, cobros ni despliegue.

## 26/12/2026 — MX-47 · Topes visibles, Para ti, comparador, comercios y resumen semanal

- Error corregido: muchos descuentos nombran su tope en las condiciones, pero la app decía «revisa las condiciones» o «no precisado». `core.capText` lo lee solo si hay un único monto; con dos montos o textos contradictorios no muestra ninguno. No se usa para calcular ahorros. Con el catálogo del día, los descuentos con tope visible pasan de 43 a 238 de 285.
- Para ti: descuentos primero, con el mismo cupón del resto de la app; intereses, billetera y comparador en una lista al final.
- Comparador: buscador directo y filas cortas. Comercios y avisos: interruptores en vez de botones y textos corrientes.
- Resumen semanal: sin compras muestra una sola acción en lugar de barras en cero.
- App 265/265 (1 nueva; la prueba MX-25 cambia de texto), tipos sin errores, compilación web e iPhone correctas. Revisado en navegador en oscuro y claro; recorrido del comercio correcto. Falta verlo en un iPhone real. Sin dependencias nuevas, cobros ni despliegue.

## 26/12/2026 — Beta web actualizada con MX-46

- El fundador ejecutó `panel-empresas.cmd actualizar`: `salego-empresas-beta` quedó con MX-43 a MX-46. Sin cobros y sin borrar datos. Falta su revisión en el navegador y en iPhone.
- Antes hubo que reparar un `git pull` a medio unir en su copia local; el código del repositorio no tenía el error.
- Falta registrar cuántos descuentos renovó el verificador y si las 18 confirmaciones de Santander se compararon con la página oficial.

## 26/12/2026 — MX-46 · Favoritos, beneficios, agenda, lista, buscador y avisos

- Lista de compras: se anota en una línea. «2 kg de arroz» separa cantidad, nombre y rubro sugerido (`shopping-core.js`); hay sugerencias de un toque y el rubro se puede editar.
- Favoritos: el buscador y los filtros aparecen desde seis favoritos; los períodos sin resultados no se muestran. Agenda y comercios seguidos pasan a una lista al final.
- Mis beneficios: buscador y rubros a la vista, y primero lo que se puede usar hoy.
- Agenda, buscador y avisos: menos paneles, los filtros aparecen cuando hacen falta y hay un estado vacío común (`Empty`) con una sola acción.
- Textos: «fichas», «evidencia» y «proyección» pasan a palabras corrientes. Se conservan los avisos de requisitos, cupos y vigencia sin confirmar; se quitaron los repetidos en una misma pantalla.
- Dos pruebas existentes actualizadas por el cambio de texto (MX-28 y Gogo); la regla que comprueban es la misma.
- App 264/264 (1 nueva), tipos sin errores, compilación web e iPhone correctas. Revisado en navegador en oscuro, claro y computador; recorrido del comercio hasta el canje correcto. Falta verlo en un iPhone real. Sin dependencias nuevas, cobros ni despliegue.

## 26/12/2026 — MX-45 · Bienvenida, billetera y Empresas

- Bienvenida: se abre sola una vez y solo si la app está vacía (`shouldWelcome`). Cuatro pasos: Gogo saluda, bancos por logo con el conteo de descuentos de hoy, intereses y tarjetas vecinales o telefonía. Al terminar muestra los descuentos de hoy de los bancos elegidos. Se puede omitir en cualquier paso; quien ya usa la app conserva la tarjeta de Inicio.
- Billetera: cada tarjeta muestra cuántos descuentos tiene hoy, en vez de la palabra «Banco». Los bancos se agregan desde una cuadrícula de logos (`BankGrid.tsx`). Sin tarjetas hay un estado inicial con un solo botón, y las secciones vacías pasan a una lista compacta.
- Empresas: guía de tres pasos (comercio, promoción, envío a revisión) hasta el primer envío. Porcentajes de un toque, fechas legibles y acciones secundarias de cada borrador bajo «Más opciones». Suscripción, rendimiento y portal quedan en una sola lista. Los ajustes personales van al final.
- Otros: nombres de banco sin cortes en Inicio e íconos propios para transporte, delivery, panoramas y teléfono.
- App 263/263 (1 nueva), tipos sin errores, compilación web e iPhone correctas. Recorridos en navegador: bienvenida, billetera, comercio completo hasta el canje, cartolas y mapa; oscuro, claro y computador sin desborde. Falta verlo en un iPhone real. Lint no se ejecutó por falta de red. Sin dependencias nuevas, sin cobros y sin despliegue.

## 26/12/2026 — MX-44 · Descuentos al día y ajustes de Gogo

- Problema: el catálogo de la app era una copia fija. Las fichas se ocultan 7 días después de su revisión, así que el 2/01/2027 no quedaba ninguna.
- Bci diario: al abrir, la app descarga de `main` el catálogo que ya se revisa solo cada mañana (`CatalogBoot.tsx`, `catalog-daily-core.js`). Valida cada ficha, acepta solo enlaces de www.bci.cl, guarda la última copia y espera como máximo 2,5 s. Sin conexión o con una respuesta inválida, sigue con lo que trae. Hoy pasa de 122 a 285 descuentos visibles.
- Otros bancos: `npm run renovar` lee las páginas oficiales y renueva solo si coinciden comercio, fecha de término, porcentaje y día. No cambia condiciones ni alarga vigencias. Respeta robots.txt, se identifica como SaleGoBot y pide una página cada 2 s por sitio. Se ejecuta también en `panel-empresas.cmd`.
- Banco de Chile no publica el porcentaje como texto: ahí se confirma comercio y fecha de término, y queda anotado como nivel «vigencia». Santander bloquea la lectura automática: se confirma a mano con `renovar-descuentos.cjs confirmar Santander`.
- Gogo: se aparta hacia el borde mientras se desplaza la pantalla y hay espacio al final para que no tape el último botón. Corregido el error de tipos en `GogoFloating.tsx`.
- Privacidad: se informa que la app descarga el catálogo público desde GitHub.
- App 262/262 (5 nuevas), beta del panel 42/42, tipos sin errores, compilación web e iPhone correctas. En navegador: descarga normal, sin conexión, respuesta falsa y respuesta lenta. El verificador se probó con páginas simuladas; falta ejecutarlo contra los sitios reales. No se renovó ninguna ficha de otros bancos en este cambio.

## 26/12/2026 — MX-43 · Gogo Missions y Gogo Closet

- El fundador confirmó MX-42.1 en su app y aprobó Missions y Closet. Misiones de lunes a domingo según el calendario de Chile: abrir la lista, consultar una ficha bancaria elegible y vigente (se registra al abrir el detalle), y abrir el resumen semanal. Cada acción cuenta una vez por semana, desde cualquier acceso de la app. Si no hay ficha vigente, esa misión queda pendiente. No requieren comprar, ahorrar un mínimo, introducir datos financieros ni activar avisos. Sin rachas obligatorias ni penalizaciones.
- Premios permanentes por 1, 2 y 3 semanas completadas (pueden ser no consecutivas): Constante (medalla y pulsera), Viajero (mochila y brújula) y Capitán (capa y escudo). El armario ofrece 13 conjuntos: dos básicos, cinco de temporada gratuitos todo el año (Verano, Fiestas Patrias, Halloween, Navidad y Año Nuevo), tres logros anteriores y tres premios semanales. Se equipan conjuntos completos, no accesorios individuales. El dibujo conserva la paleta de la apariencia de la app y la silueta; los nuevos accesorios se integran con el cuerpo y sus poses. No hay compras, caducidad ni Plus.
- Asistente con secciones desplegables Missions, Closet y Ajustes; progreso, próximas recompensas, vistas previas y bloqueos explícitos. Persistencia local en AsyncStorage y migración de MX-42.1 sin perder posición, apariencia, ajustes ni desbloqueos. El premio y la selección sobreviven al reinicio. Sin nuevos servicios, dependencias, precios, catálogo o cambios en producción.
- Validación: 256 pruebas aprobadas, 0 fallidas y 1 omitida (paridad de cartolas); 7 nuevas pruebas de semana, duplicados, premios, restauración, looks gratuitos y SVG. Las 160 combinaciones de arte anteriores (4 temas × 5 conjuntos × 4 poses × 2 estados de parpadeo) son idénticas. TypeScript sin errores; exportación local iOS/Android/web correcta. Navegador móvil simulado de 393 × 852: completar las tres misiones desde sus acciones, comprobar el desbloqueo, equipar Constante, confirmar Viajero bloqueado, equipar Verano y recargar con progreso y selección conservados. Lint conserva errores existentes en SaleGo.tsx y advertencias CommonJS; el smoke de iOS no pudo iniciar Metro. Pendiente prueba en iPhone físico.
- Notion sin espacio documentado; seguimiento en GitHub. Presupuesto cero; sin despliegue.

## 26/12/2026 — MX-42.1 · Gogo accesorios integrados

- El fundador aprobó los accesorios existentes, pero pidió integrarlos mejor en el personaje. Se refinó solamente la ilustración vectorial: gorra y sombreros ajustados a la inclinación de la cabeza, lentes transparentes centrados en los ojos que conservan parpadeos y expresiones, audífonos siguiendo el contorno, bolso curvado con correa y solapa, bufanda envolviendo el torso y corbatín bajo la cara. El café, regalo, lupa, libreta y varitas se agrupan en un punto de agarre de la mano que acompaña también el brazo levantado en celebración; la mano se dibuja por encima del objeto. Estrella integra una insignia cosida en la cinta inferior en vez de una estrella flotante.
- Se mantienen silueta y logo originales, colores exactos de temas, nombre de apariencias, expresiones, condiciones de desbloqueo, estado persistente, tamaños, acople, animaciones y Smart Tips de MX-42. El clásico sin accesorios produce exactamente los mismos SVG que antes en cinco temas, cuatro expresiones y dos estados de parpadeo (40 combinaciones comprobadas).
- Validación: 249 pruebas aprobadas, 0 fallidas, 1 omitida (paridad de cartolas); tres nuevas pruebas de puntos de agarre, lentes y geometría. Renderizadas las ocho apariencias a escala del arte y en celebración; navegador móvil simulado 393×852 confirmó el SVG de 54 pt de las ocho variantes sin excepciones JS, incluidos los grupos de transformación. TypeScript sin errores y exportaciones iOS/Android/web correctas; lint de archivos modificados sin errores, global mantiene incidencias anteriores. Smoke iOS automatizado no pudo arrancar el servidor Metro; pendiente prueba visual en iPhone físico.
- Sin nuevas dependencias, cambios de catálogo, precios, autenticación, permisos o despliegue. Notion sin espacio documentado; seguimiento en GitHub.

## 26/12/2026 — MX-42 · Gogo Smart Tips

- Aprobado por el fundador después de MX-41.1: conservar el personaje y accesorios, reducir el tamaño y suavizar acople, animaciones y modo discreto, con mensajes contextuales útiles.
- Mascota visual de 54 pt (−15,6% frente a 64 pt), objetivo táctil de 56 pt, sombra sutil. Al soltarla se desliza horizontalmente durante 230 ms al lateral seguro más cercano, sin sobrepasarlo. Efectos breves de respiración, parpadeo y saludo, no un bucle continuo. Tras 30 s sin interacción, se asoma 12 pt desde el borde de su área segura; conserva el objetivo táctil. Preferencias independientes de animaciones, consejos flotantes y modo discreto en Mi cuenta → Gogo, además de posición y visibilidad. Respeta movimiento reducido y conserva accesorios previos.
- Smart Tips locales: recordatorio de artículos pendientes programados para hoy o antes, celebración de meta mensual con ahorro registrado hasta hoy, favorito vigente próximo a vencer dentro de 3 días y ficha de la billetera relacionada con un artículo pendiente. Los últimos dos requieren revisión reciente, vigencia y día explícito confirmado; excluyen ofertas privadas/de pago, fechas u horarios no confirmados y fichas vencidas/desactualizadas. Se indican las condiciones a revisar, no se afirma elegibilidad ni ahorro estimado.
- Solo en Inicio sin filtros, tras 5 s, máximo un globo por día, se cierra al tocar la X, mover a Gogo, abrir su asistente o tras 16 s; muestra únicamente si hay espacio suficiente. La lectura se guarda localmente (24 claves recientes, sin cuentas o identificadores nuevos); limita repeticiones de fichas y celebración mensual. El asistente conserva los consejos relevantes de hoy para consulta manual. Pulsar lleva a la lista, Mi ahorro o la ficha vigente (revalidada al abrir). No hay push, IA externa, red nueva ni incentivo a comprar.
- Validación: 246 pruebas aprobadas, 0 fallidas y 1 omitida (paridad de cartolas con fuentes web no materializados); nueve pruebas nuevas, TypeScript sin errores y exportaciones locales iOS, Android y web correctas. Lint de los archivos de Gogo: cero errores y dos advertencias CommonJS previas; lint global conserva las mismas incidencias anteriores. Navegador móvil simulado 393×852 con datos ficticios, temas claro y oscuro: confirmados tamaño, arrastre y anclaje, persistencia al recargar, globo diario y cierre, consulta en asistente, modo discreto a 30 s, opciones, enlace a lista, movimiento reducido y pulsación larga; sin excepciones JS. Smoke automatizado iOS no arrancó Metro en este entorno; falta probar nuevo comportamiento en iPhone físico.
- Sin nuevas dependencias del proyecto, cambios de catálogo, precios, autenticación, permisos, servicios de pago, gasto ni despliegue. Notion continúa con límite de bloques documentado; registro de respaldo en GitHub.

## 26/12/2026 — MX-41.1 · Gogo Dock

- El fundador confirmó que MX-41 funciona en su iPhone y prefirió que Gogo quedara siempre acoplado a uno de los laterales en vez de quedar en cualquier punto.
- Durante el arrastre Gogo sigue el dedo; al soltarlo se acopla al borde seguro izquierdo o derecho más cercano, manteniendo su altura. En empate elige el derecho. Las posiciones antiguas se migran automáticamente al lateral más cercano, sin perder accesorios, visibilidad ni ajustes. Se conservan las protecciones de navegación, teclado, modales y formularios.
- Validación: 237 pruebas aprobadas, 0 fallidas y 1 omitida (paridad de cartolas); 3 nuevas pruebas de migración y anclaje, además de actualizar las de rotación y persistencia. Typecheck sin errores y exportaciones locales iOS, Android y web correctas. Lint de archivos modificados: 0 errores, 1 advertencia CommonJS previa; lint global mantiene incidencias previas. Smoke automatizado iOS no pudo arrancar Metro en este entorno; el nuevo acople requiere verificación en el iPhone del fundador.
- Próximas ideas (propuestas, no implementadas): Smart Tips contextuales y limitados a información verificada, Missions de ahorro y planificación sin incitación al gasto, Closet con apariencias estacionales, Emotions discretas, Coach para planificar y comparar. Priorizar Smart Tips; notificaciones de Gogo opcionales.
- Sin dependencias nuevas, despliegue, cambios de catálogo, autenticación ni costes. Notion sin capacidad de escritura documentada; seguimiento de respaldo en GitHub.

## 26/12/2026 — MX-41 · Gogo Floating Experience

- El fundador verificó que Gogo aparece en la app y propuso separarlo de los íconos de navegación para que sea una mascota flotante y movible. El acceso de Tu día usa ahora un ícono de conversación y destello de línea dorada, coherente con Ink & Butter.
- Gogo conserva el aspecto y accesorios seleccionados; flota inicialmente en la esquina inferior derecha, por encima de la navegación. Tocar abre el asistente, arrastrar cambia la posición y mantener pulsado abre los ajustes. Guarda la posición normalizada y la visibilidad localmente, también al cambiar tamaño o tema.
- El contenedor transparente deja pasar las pulsaciones fuera de la mascota; se respeta el área segura, se oculta en pantallas delicadas, modales y teclado nativo, y no invade la barra de navegación. La mascota puede cubrir parte del contenido mientras está visible; se puede arrastrar u ocultar. Animación breve opcional, compatible con movimiento reducido. Mi cuenta → Gogo permite ocultar/mostrar, desactivar animaciones, restablecer posición y acceder al asistente; las opciones y accesorios previos se conservan.
- Validación: 234 pruebas aprobadas, 0 fallidas, 1 omitida (paridad de cartolas con los fuentes web no materializados); TypeScript sin errores y exportaciones locales iOS, Android y web correctas. Prueba táctil simulada en navegador a 393×852: arrastre sin abrir el asistente, persistencia al recargar, toque, pulsación larga, ocultar, recuperar desde Mi cuenta y navegación correctos, sin excepciones JS. Lint del nuevo componente sin errores; lint global conserva incidencias preexistentes. La prueba automatizada iOS no pudo arrancar el servidor; pendiente confirmar gestos en un iPhone físico.
- Sin dependencias nuevas, cambios de catálogo, precios, autenticación, permisos ni servicios de pago. Sin despliegue. Notion sigue sin espacio para añadir bloques; bitácora y seguimiento en GitHub como respaldo.

## 26/12/2026 — MX-40 · Gogo Experience 1.0 (candidata)

- El fundador eligió Gogo 2.5 B como mascota y aprobó los cuatro estilos: Claro (gorra, bolso y café), Oscuro (audífonos y lentes), Navidad (gorrito, bufanda y regalo), Año Nuevo (sombrero de fiesta, corbatín y estrella). Identidad oficial SaleGo e isotipos intactos; Sistema toma Claro/Oscuro. Implementación vectorial original basada en las ilustraciones aprobadas, utilizando exactamente los roles cromáticos de los temas.
- Gogo aparece en Tu día y Mi ahorro, y acompaña el asistente local existente con mensajes según agenda, lista pendiente y meta de ahorro registrada; no usa IA externa, no estima ni garantiza ahorros, ni recomienda comprar más.
- Expresiones de saludo, descubrimiento, reflexión y celebración; animación breve, desactivable, respeta movimiento reducido. Colección local persistente: aspecto del tema y versión clásica gratuitos; Explorador (3 favoritos distintos), Organizador (1 artículo programado), Estrella (meta de ahorro definida). No hay compras, cobros ni recompensas monetarias. Desbloqueos no se pierden al editar listas; equipo y movimiento se guardan localmente.
- Pruebas: 9 nuevas aprobadas; suite local 227 aprobadas, 0 fallidas, 1 omitida (paridad web de cartolas requiere los fuentes web completos, no materializados aquí). Sintaxis JS y tipo TS puro comprobados, render SVG de cuatro temas comprobado. Validación TSX/typecheck/lint/Expo e iPhone pendiente por CLI y dependencias de Expo ausentes en este entorno. No desplegar sin pruebas en dispositivo.
- Sin nuevas dependencias, cambios de catálogo, precios (Plus $1.990/mes), autenticación, permisos, Firebase, Sync, producción ni gasto. Preparado sobre feat/publicar-promociones, base MX-39 cd43721. Notion no permite añadir bloques; bitácora de respaldo.
- Validación posterior: se instalaron las herramientas y dependencias localmente con Expo CLI. Corregida la importación de NavigationRow, la inicialización del valor animado y la reconciliación de accesorios antes de guardar. Typecheck sin errores; exportación iOS local correcta (1.507 módulos); 227 pruebas aprobadas, 1 omitida. Lint global no pasa por incidencias previas (incluido código de cartolas generado); archivos nuevos de Gogo sin errores de lint, dos advertencias CommonJS conforme al patrón existente. No se suben los cambios de dependencias/configuración de lint creados localmente. Falta probar en iPhone físico; no se publica ni despliega.

## 26/12/2026 — MX-39 · Revisión de diseño

- Inicio: destacado más simple, cuatro accesos rápidos y descuentos más arriba (seis a la vista y «Ver los N descuentos»). «Tu día» y «Para ti» quedan después.
- Ficha: datos en tabla, acciones con íconos, un solo botón principal y el resto en «Más opciones». Menú agrupado, sin repetir las pestañas de abajo.
- Mi ahorro: el mes primero, con ingresos, gastos y saldo alineados; gasto por rubro con barras; las opciones de cada compra aparecen al tocarla.
- Formularios: calendario propio (`DateField.tsx`), montos con puntos mientras se escriben y opciones en fichas. Sin dependencias nuevas.
- Corregidos: logo de Itaú en blanco (el SVG no traía `viewBox`), logo de Banco de Chile cortado, textos cortados en categorías y «Telefonía». Fechas legibles, botón volver único y respuesta visual al tocar.
- Mi cuenta: sin avisos técnicos de Expo Go ni de Google mientras no esté disponible.
- App 219/219 (1 nueva), tipos y compilación web e iPhone correctas. Revisado en temas oscuro, claro y Navidad, en teléfono y computador, y repetidos los recorridos de cartolas, mapa y comercios. Pendiente: probar en iPhone y publicar la web.

## 26/12/2026 — MX-38.1 · Entrada directa a la web nueva

- Abrir `/app/` sin sesión mostraba «Sin acceso.». Ahora lleva a la pantalla de entrada y, al iniciar sesión, vuelve a `/app/`. El acceso sigue siendo privado y los permisos no cambian.
- Beta 66 aprobadas (1 nueva), 2 omitidas; el conjunto del panel pasa a 42. Pendiente: publicar.

## 26/12/2026 — MX-38 · Diseño de la web para computador

- Desde 1.000 px de ancho, la web usa menú lateral, descuentos en dos o tres columnas, mapa con la lista al lado, y compras e ingresos en columnas. Las fichas se abren en una ventana centrada.
- Solo cambia la web en pantallas grandes (`src/salego/layout.tsx`). En la app y en teléfonos se mantiene una columna, en el mismo orden.
- App 218/218, tipos y compilación web e iPhone correctas. Revisado en navegador a 393, 1.000, 1.366 y 1.920 px, sin errores ni desborde lateral, y repetidos los recorridos de cartolas, mapa y comercios. Pendiente: publicar.

## 26/12/2026 — MX-37 · Mapa y cartolas en la app

- «Cerca de ti»: mapa con los locales de beneficios vigentes, filtros por día, bancos, región, comuna y distancia, y lista con «Cómo llegar». Apple Maps en iPhone, Google Maps en Android y OpenStreetMap en la web. La ubicación es opcional, se pide al tocar el botón y no se guarda.
- «Subir cartola»: CSV, Excel (.xlsx) y PDF con texto, también con clave. Se lee en el dispositivo, se revisa antes de anotar y se puede deshacer por cartola. No se guardan el archivo, su clave ni el número de cuenta. PDF.js funciona en un WebView oculto y sin red.
- El lector es el mismo de la web: `npm run sync:cartola` lo copia desde `site/`. Una prueba avisa si se separan.
- Dependencias nuevas, todas incluidas en Expo Go: `react-native-maps`, `expo-location`, `expo-document-picker`, `expo-file-system`, `react-native-webview`. Se declaran también `expo-secure-store`, `react-dom` y `react-native-web`; esta última faltaba y podía impedir la compilación web de MX-36.
- Privacidad: se agregan cartolas y ubicación al texto preliminar. `VERSION` sigue en `borrador-2` porque las condiciones de comercios no cambiaron.
- `panel-empresas.cmd` instala solo las piezas nuevas de la app si faltan en el equipo.
- App 218/218 (6 nuevas), beta 65 aprobadas y 2 omitidas; tipos, instalación limpia y compilación web, iPhone y Android correctas. Recorrido en navegador con cartolas ficticias y el servidor real en local. Expo Go compatible según `agent-cli status`. Lint sin ejecutar por falta de red. Pendiente: probar en iPhone con cartolas reales.
- Antes de publicar en Google Play, el mapa de Android necesita una clave propia de Google Maps.

## 26/12/2026 — MX-36 · La app en la web beta

- La web beta ofrece la app completa en `/app/`, con el mismo código y servidor, detrás del mismo acceso privado. La web anterior se mantiene y muestra un aviso para abrir la nueva. La web pública (`main`) no cambia.
- `panel-empresas.cmd` compila la versión web en el equipo del fundador; el resultado no se guarda en el repositorio. Sin esa compilación, la web queda como antes.
- Los avisos de confirmación ahora funcionan en el navegador. Al marcar un borrador como listo, la lista muestra enseguida «Enviar a revisión». Barra inferior centrada en pantallas grandes.
- En la web la sesión de la app no se recuerda al recargar y los datos locales son de cada navegador.
- App 212/212 y beta 65 aprobadas (3 nuevas), 2 omitidas. Recorrido completo en navegador contra el código real del servidor, con base local y acceso de Firebase simulado: registro, envío, aprobación, código y canje. Pendiente: publicar y probar en Cloudflare.

## 26/12/2026 — MX-35 · Códigos de canje

- Cliente: «Obtener código» en una promoción de comercio, con sesión iniciada. Diez caracteres, 10 minutos y un uso por persona; la pantalla cambia sola cuando el comercio confirma.
- Comercio: «Validar un código» en Empresas → Promociones y total de canjes por promoción. No ve quién canjeó. No puede canjear sus propias promociones ni códigos de otro comercio.
- Servidor: `/mobile/v1/codes`, sobre la tabla `promo_activity` existente: sin migración ni cobros. Textos legales actualizados a `borrador-2` en la app y el servidor.
- App 212/212 (1 nueva) y beta 62 aprobadas (1 nueva), 2 omitidas; typecheck, exportación web/iOS y revisión en navegador con respuestas simuladas correctos. Pendiente: actualizar el servidor beta y probar con dos cuentas reales.

## 26/12/2026 — MX-32 y MX-33 probados

- El fundador actualizó `salego-empresas-beta` y confirmó que funciona todo el recorrido de prueba: registro de empresa, envío, aprobación en el panel, publicación en Inicio, reporte y retiro. Ensayo previo en su equipo: 37/37 pruebas y paquete verificado. Datos de prueba; cobros desactivados.

## 26/12/2026 — Identificador de la app

- `app.salego.mobile` en iPhone y Android, sin país, a pedido del fundador. Se evita `com.salego`, que ya usa otra app en Google Play. Se puede cambiar hasta la primera publicación. Sin registrar en Apple ni Google.

## 26/12/2026 — MX-34 · Preparación para las tiendas

- Modo tienda (`EXPO_PUBLIC_SALEGO_STORE=true` al compilar): sin planes ni compras simuladas, enlaces a la beta web o al portal, diagnósticos ni textos de prueba. Apagado por defecto: la versión de prueba conserva todo.
- `npm run check:store`: revisa ocho requisitos locales antes de publicar. No compila ni envía. Hoy cumple uno: el ícono.
- Ícono rehecho a 1024 px desde el logo vectorial, sin transparencia; mismo diseño.
- 211/211 pruebas (2 nuevas), typecheck y exportación web/iOS correctos; ambas versiones revisadas en navegador. Lint no ejecutado por falta de red. Sin compilación nativa, cuenta de Apple, despliegue ni gasto.
- Pendiente antes de publicar: recordar la sesión al cerrar la app, que requiere expo-secure-store y una compilación propia.

## 26/12/2026 — MX-33 · Reportes, edad y textos legales

- «Reportar promoción» en cada promoción de comercio, con seis motivos y sin cuenta. No guarda quién reporta; hay un solo reporte abierto por promoción y aparece en Reportes del panel actual.
- Crear cuenta pide indicar 14 años o más, o menor de 14 con autorización de un adulto. Es una declaración, no una verificación de identidad.
- Datos de empresa: exige declarar mayoría de edad y representación, y aceptar los textos. El servidor lo valida y guarda la versión aceptada.
- «Privacidad y términos» en Mi cuenta, en el registro y en Empresas. Marcados como versión preliminar hasta completar `RESPONSABLE` y `FECHA` en `mobile/src/salego/legal-core.js`. Al cambiar la versión, repetirla en `beta-access/mobile-api.mjs`; una prueba comprueba que coincidan.
- App 209/209 (2 nuevas) y beta 61 aprobadas (2 nuevas), 2 omitidas; typecheck, exportación iOS/Android/web y revisión en navegador con respuestas simuladas correctos. Sin merge, despliegue ni cobros.

## 26/12/2026 — MX-32 · Publicar promociones de comercios

- Fundador confirmó MX-31 en iPhone y pidió seguir. Empresas → Promociones suma «Publicación en SaleGo»: datos de la empresa, envío a revisión, estado, corrección pedida y retiro. Inicio muestra «Promociones de comercios» solo si hay aprobadas y vigentes.
- Servidor: entrada `/mobile/v1/` en `beta-access/mobile-api.mjs`. Valida la firma del token de Firebase de salego-beta, con correo verificado. Usa las tablas existentes: sin migración. El listado de aprobadas es público y no incluye RUT ni contacto; todo lo demás exige sesión.
- Revisión en el panel de administración actual. Oferta de lanzamiento: 10 comercios y 90 días contados desde la primera aprobación; hasta 3 promociones a la vez y 10 envíos por día. Sin cobros.
- Por ahora solo porcentajes exactos: 2x1 y «hasta 30%» quedan como borrador. Eliminar la cuenta borra antes los datos de empresa y se detiene si no lo confirma; se conserva una suspensión, sin datos de la empresa.
- App 207/207 (6 nuevas) y beta 59 aprobadas (6 nuevas), 2 omitidas; typecheck y exportación iOS/Android/web correctos; pantallas revisadas en navegador con respuestas simuladas. Pendiente: ensayo del paquete con Wrangler, actualizar el servidor beta y probar con cuentas reales. Sin merge ni despliegue.

## 26/12/2026 — MX-31 · Barra de pestañas nativa de Apple

- Con la referencia del fundador, el iPhone con iOS 26 o superior pasa de una barra propia con fondo de vidrio (MX-30) a la barra nativa de Apple: cápsula flotante y burbuja que se arrastra entre pestañas. Usa `Tabs` de react-native-screens, que ya es dependencia: sin instalaciones ni cambios en package.json.
- Mismas cinco secciones, con íconos SF Symbols que se rellenan al seleccionar. Las subpantallas mantienen activa su sección de origen. El color sigue la apariencia elegida.
- Android, web, iOS anterior y iPad conservan la barra propia sólida (en iPad Apple ubica las pestañas arriba).
- 201/201 pruebas de lógica, typecheck y exportación iOS/Android/web correctos; barra propia comprobada en navegador. Pendiente en iPhone: aspecto y gestos de la barra nativa. Sin despliegue, cobros ni gasto.

## 26/12/2026 — MX-30 · Eliminar cuenta y barra Liquid Glass

- Mi cuenta: «Eliminar mi cuenta» para acceso por correo. Pide la contraseña otra vez, comprueba el proyecto beta y que sea el mismo usuario, y confirma antes de borrar. Si se corta la red, no afirma que se eliminó. Los datos locales del teléfono se conservan y se avisa. Pendiente para Google cuando se habilite ese acceso.
- Barra inferior con Liquid Glass nativo en iOS 26 o superior. Conserva la barra sólida en Android, web, iOS anterior y con «Reducir transparencia». Usa expo-glass-effect, que expo-router ya incluye: sin instalaciones ni cambios en package.json.
- 201/201 pruebas de lógica (4 nuevas), sintaxis TSX, typecheck y exportación iOS/Android/web correctos. Pantalla de eliminación revisada en navegador con respuestas simuladas. Pendiente en iPhone: aspecto del vidrio y eliminación real con una cuenta de prueba. Sin despliegue, cobros ni gasto.

## 26/12/2026 — MX-29 · Inicio más claro, favoritos vacíos y portada de Empresas

- Inicio: el destacado muestra tope, compra mínima (si está informada) y fecha de término; si falta el tope, pide revisar las condiciones. Contadores en lenguaje simple. Ícono de filtros propio junto al buscador.
- Favoritos bancarios sin guardados: mensaje y acceso a explorar, sin filtros ni agenda hasta guardar el primero.
- Billetera: la tarjeta no repite su tipo y los contadores distinguen singular y plural.
- Empresas: sin promociones creadas, portada con «Publica tu primer descuento gratis por 90 días» y Crear promoción. Aclara el cupo de 10 comercios aprobados, el 30% posterior y que el borrador no se publica ni se cobra. El panel de contadores aparece desde el primer borrador. «Dashboard» pasa a «Resumen».
- 197/197 pruebas de lógica (3 nuevas), sintaxis TSX, typecheck y exportación iOS/web correctos; revisión visual en navegador a 393 px. Pendiente prueba en iPhone con Expo Go. Sin cambios de dependencias, catálogo, precios, cuenta, permisos ni pagos. Sin merge, despliegue ni gasto.

## 26/12/2026 — MX-28 · Smart Follow & Avisos

- Fundador confirmó MX-27 y pidió seguimiento de comercios y avisos personalizados. Nueva pantalla Comercios y avisos desde Menú, Buscar, Favoritos, Mi cuenta (Personas) y campana; seguir/dejar de seguir desde ficha bancaria o directorio, hasta 50 seguimientos locales, buscar y consultar variantes y conteos. Agrupación conservadora por nombre publicado normalizado y separador explícito « — » (p. ej. Copec), sin unir marcas por similitud. No se crean fichas ni se confirman identidades comerciales. Para iniciar seguimiento, al menos una ficha bancaria con revisión reciente; se conserva el comercio seguido si pierde las fichas, sin presentar descuentos viejos como activos. Favoritos de fichas y seguimiento son independientes; tarjetas vecinales/telecomunicaciones mantienen sus favoritos y avisos existentes.
- Campana: Todos, Para ti y Guardados y planes; agrupación de avisos personalizados por fichas nuevas de catálogo local, vencimiento publicado hasta tres días y calendario confirmado hoy, con acceso a fichas y razones (comercio/rubro). Precedencia nueva > vence > hoy dentro de avisos personales; excluye duplicaciones de calendario/vencimiento ya cubiertas por favoritos. IDs estables por día/conjunto de fichas, lectura individual o global existente; cambian si cambia el conjunto mostrado. Avisos nuevos comparan IDs del catálogo cargado con observación previa local, no avisan en migración inicial ni se confunden con lanzamiento/renovación; durante la fecha local de detección, únicamente si conservan revisión reciente.
- Preferencias persistentes, reversibles: pausar todos, comercios seguidos, rubros (opt-in; mismos intereses que Para ti), solo mi billetera (excluye incompatibilidad conocida, no acredita elegibilidad), tipos de aviso nuevo/vencimiento/hoy, favoritos/membresías y planes (estos últimos siguen activos por defecto). Sin push, geolocalización, sincronización, telemetría ni consultas externas; no alerta con la app cerrada, solo evalúa el catálogo cargado. Pausar o dejar de seguir no elimina favoritos ni planes.
- 194/194 pruebas de lógica (13 nuevas) y JS comprobada; sintaxis TSX, typecheck/lint/smoke y prueba física pendientes por falta de CLI/TypeScript. Se mantienen cinco apariencias, catálogo, precios Plus $1.990/mes, dependencias, cuenta, pagos desactivados, permisos, SecureStore local. Sin merge, producción, Sync, cobros, despliegue ni gasto.

## 26/12/2026 — MX-27 · Smart Search & Quick Actions

- Fundador confirmó MX-26 funcionando y pidió continuar puliendo UX y nuevas funciones. Busca en todo SaleGo desde Inicio (también Menú); los filtros bancarios existentes conservan su búsqueda específica y permiten pasar la consulta al buscador global.
- Búsqueda local multitérmino, sin distinguir acentos, por comercio, banco, rubro, variación, comuna, región, compañía y membresía de directorio. Resultados separados en bancos, vecinales, telefonía, directorio y campañas independientes con requisitos; conserva variantes. Filtros por tipo y solo mi billetera (coincidencia, no elegibilidad comprobada), paginación, sugerencias de rubros, estados vacíos, acceso directo a ficha de programa, favoritos y selección de hasta tres fichas bancarias en el comparador existente. Al volver de programa/comparador se conservan consulta, alcance y filtro de billetera. No se resucitan revisiones antiguas ni se convierten convenios sin vencimiento informado en descuentos vigentes.
- Historial local voluntario, apagado inicialmente: hasta seis consultas confirmadas/seleccionadas y ocho IDs de fichas bancarias vistas (incluye otras pantallas), deduplicación, exclusión de patrones de correo/URL/números largos, limpieza de referencias, ocultación de fichas sin revisión reciente, borrar o desactivar y borrar con confirmación. La escritura de historial se omite si falla el almacenamiento. No es telemetría ni sincronización; no se guardan pulsaciones ni consultas sin interacción afirmativa.
- Compartir mediante hoja nativa del teléfono desde ficha bancaria o condiciones de campaña/convenio. Solo información pública revisada: fuente oficial, fecha/revisión, tarjeta o requisito, mínimo/tope si informado y distinción de anuncio, servicios de pago o fecha de vigencia desconocida. No publica automáticamente ni contiene datos de cuenta/billetera.
- 181/181 pruebas de lógica (10 nuevas), JS comprobada. Sintaxis TSX, typecheck/lint/smoke y prueba física pendientes por falta de CLI/TypeScript. Se conservan cinco apariencias, dependencias, catálogo, cuenta, permisos, SecureStore local y Plus $1.990/mes. Sin merge, producción, cobros, Sync, despliegue ni gasto. Próximas ideas: seguimiento de comercios y rubros con avisos locales, guía de ahorro por comuna con ubicaciones verificadas, exportación voluntaria de registros y accesibilidad.

## 26/12/2026 — MX-26 · Smart Savings Assistant

- Fundador confirmó MX-25 y pidió asistente de ahorro completo, icono de Mis beneficios renovado y tarjetas bancarias dentro de un cuadro como las membresías. Nuevo Asistente de ahorro accesible desde Tu día, Mi ahorro y Menú, con Plan semanal, Oportunidades y Estadísticas.
- Plan semanal: siete fechas desde hoy, artículos pendientes de la lista programables/reprogramables por ID único, cantidad/rubro, completar o desmarcar, quitar solamente fecha, acceso a lista y planes de beneficios existentes. Se muestran pendientes atrasados para reprogramar, sin duplicar artículos ni registrar pagos/ahorros por completar. Fechas locales persistentes; referencias a artículos eliminados se depuran. La agenda personal usa las puertas de calendario y revisión MX-23, con razones de billetera, favorito, interés, lista y rubro habitual. Las fechas futuras son proyecciones conservadoras, no disponibilidad garantizada. Membresías permanecen fuera del calendario bancario.
- Oportunidades: identifica rubros con compras reales anotadas en al menos dos días distintos de los últimos 28 días, muestra recuentos y ahorro ya registrado, enlaces a fechas de fichas coincidentes. Beneficios en varios días: solo dos o más fechas respaldadas de los próximos siete días, no extrapola recurrencia. No calcula ahorro no realizado ni pide gastar para alcanzar objetivos.
- Estadísticas mensuales/anuales: períodos actual (hasta hoy) y anteriores navegables, ahorro real, compras, pagos registrados, pagos faltantes, gráfico de tramos de días/meses y desglose por rubro. No incluye simulaciones, futuras fechas ni saldo bancario; los cambios en compras recalculan las vistas sin crear otro registro. Se conserva Resumen semanal MX-25.
- UI: nuevo icono de cupón lineal con destello, adaptado a la paleta, en accesos a Mis beneficios (Inicio, Billetera, Mi cuenta, Menú y asistentes); no altera el logo SaleGo ni marcas de terceros. Mis bancos usa Panel con borde, icono, cantidad, botón Agregar banco y apilado de tarjetas dentro, coherente con Vecinales y Telecomunicaciones. Se mantienen acciones y estado de las tarjetas; no se agregan datos sensibles.
- 171/171 pruebas de lógica (10 nuevas), JS comprobada. Iconos de asistente y beneficios renderizados en SVG con Inkscape e inspeccionados en claro/oscuro, no screenshot nativo. Pendientes sintaxis TSX, typecheck/lint/smoke y prueba física por falta de CLI/TypeScript. Cinco apariencias, catálogo, dependencias, precios (Plus $1.990/mes), identidad, cuenta, permisos y SecureStore intactos. Sin merge, despliegue, cobros, Sync ni gasto.

## 26/12/2026 — MX-25 · Smart Personalization

- El fundador confirmó MX-24 funcionando y pidió recomendaciones, comparaciones y resumen semanal. Inicio incorpora Para ti; pantalla de recomendaciones de hoy o próximos siete días, filtros por coincidencia y edición reversible de intereses. Se usan exclusivamente los días validados por MX-23, coincidencias de billetera, favoritos, intereses y rubros pendientes de la lista local. Cada ficha explica su selección; prioriza fecha y señales coincidentes, sin inferir elegibilidad, compras ni precio final. Membresías vecinales y telecomunicaciones permanecen separadas y enlazadas a Mis beneficios.
- Comparador desde Inicio, Menú, Para ti y ficha bancaria: hasta tres IDs distintos, selección local persistente, búsqueda por comercio/banco/rubro, mismo rubro por defecto después de seleccionar, opción de comparar otros rubros, quitar individualmente o limpiar. Matriz alineada de beneficio publicado, calendario, tarjeta, vigencia, mínimo y tope; condiciones y acceso a fuente por ficha. Sin ranking ganador ni equiparación de tasas, puntos, cashback o precios fijos. Fichas guardadas que siguen presentes pero pierden revisión aparecen como históricas; las que ya no existen se descartan al restaurar.
- Resumen semanal desde Tu día y Mi ahorro (también Menú): semana lunes–domingo, actual hasta hoy y dos anteriores completas, ahorro real local, compras, total pagado registrado, gráfico diario y desglose por rubro. Compara el mismo tramo de la semana anterior solo si ambos tienen registros; no usa estimaciones, fechas futuras, saldo bancario ni descuentos potenciales. Los pagos faltantes se distinguen y no se imputan. Cálculo derivado del registro, no duplica datos ni añade gasto.
- 161/161 pruebas de lógica (11 nuevas): señales de recomendación, calendario conservador, selección/límite/variantes, ausencia de condiciones, historial vencido, corte semanal cruzando año, montos y correcciones. Tipo/sintaxis TSX, lint, smoke y prueba física pendientes (CLI y TypeScript no disponibles). Se conservan cinco apariencias, contenido, cinco destinos principales, precios (Plus $1.990/mes), dependencias, SecureStore, cuenta y permisos. Sin merge, despliegue, pagos, Sync, cobros ni gasto.

## 26/12/2026 — MX-24 · Smart Daily

- El fundador confirmó MX-23 funcionando y solicitó mayor recurrencia diaria. Inicio incorpora Tu día con lista de compras, avisos locales y progreso de meta si está configurada; se conservan los cinco destinos principales y el descubrimiento de MX-23.
- Lista de compras también accesible desde Menú: hasta 100 artículos, nombre, cantidad opcional y rubro, edición en el mismo ID, completar, filtrar, eliminar con confirmación y reutilizar sin perder artículos. Explorar ofertas del rubro regresa directamente a Inicio con ese filtro y acceso de vuelta a la lista; no confirma descuentos para productos anotados.
- Campana: favoritos bancarios con calendario explícito de hoy, avisos de término de vigencia en tres días, planes de hoy y mañana (incluye recuento confirmado) y campañas vecinales/telco guardadas que cumplen revisión y fechas, separadas de las fichas bancarias. Marcar leído, conservar avisos accesibles y restablecer lecturas al cambio de día. No hay push, stock/cupos ni elegibilidad garantizados.
- Meta mensual opcional en Mi ahorro: objetivo CLP, progreso del mes actual basado exclusivamente en ahorro manual registrado (no estimaciones), edición y eliminación, se mantiene para el siguiente mes. Lista, meta y lecturas se guardan en el almacenamiento local existente, no requieren registro, no sincronizan.
- 150/150 pruebas de lógica (8 nuevas): migración, operaciones y capacidad de lista, evidencia de avisos, planes, membresías, lecturas y cálculo de meta. Sintaxis TSX, typecheck, lint, smoke y prueba en iPhone pendientes por falta de TypeScript y Expo CLI. Sin dependencias, catálogo, precios (Plus $1.990/mes), permisos, cambios de autenticación, SecureStore, pagos, merge, despliegue ni gasto. Conservar manifiestos locales.

## 26/12/2026 — MX-23 · Smart Discovery & Purchase Journey

- El fundador confirmó MX-22 funcionando y priorizó una actualización más significativa de funciones. Inicio renovado: un destacado real entre fichas con calendario confirmado hoy, orden por banco compatible declarado, interés seleccionado y porcentaje directo publicado (no compara ahorros monetarios ni garantiza elegibilidad). Cabecera compacta de búsqueda/categorías, acceso a todos los descuentos de hoy, cuatro accesos a Agenda, Mis beneficios, Mi ahorro y Registrar compra, bancos sin filtros activos y resultados sin duplicar el destacado. Búsqueda de varias palabras por comercio, banco, rubro, descuento o tarjeta, independiente de orden/acentos; se puede continuar el texto en Mis beneficios para buscar entre selecciones bancarias, vecinales y de telefonía.
- Nueva Agenda de beneficios bancarios de siete días desde la fecha chilena actual: conteos, selección del día, todos/mis bancos/favoritos, acceso desde Inicio, Mis beneficios, Favoritos y Menú. Reutiliza la elegibilidad y calendario estrictos existentes tanto hoy como en la fecha proyectada; no adelanta revisiones, no supone horarios, días, stock ni cupos, ignora registros inválidos o vencidos y conserva variantes distintas. Membresías/campañas siguen separadas como convenios condicionales sin inferir días bancarios.
- Desde una ficha con calendario confirmado se abre Mis planes con la fecha consultada (o primer día confirmado en la semana si procede) y beneficio preseleccionado, nombre editable. El registro de compras conserva el enlace original, la estimación histórica y su ID al corregir montos, nombre, rubro o fecha. No duplica entradas ni cambia ahorros hasta guardar. Se puede registrar directamente desde Inicio; los registros antiguos sin monto pagado requieren completar datos reales. Todo sigue siendo local, no saldo bancario.
- 142/142 pruebas de lógica (11 nuevas: calendario cruzando año, restricciones de vigencia y fecha, ranking y filtros, variantes, fecha de plan, catálogo real, búsqueda y corrección de compras). Simulación del snapshot al 26/12/2026: 36 fichas con calendario de ese día; 32 al 27/12, 41 al 28/12, 43 al 29/12, 50 al 30/12, 43 al 31/12 y 9 al 01/01/2027, estrictamente con evidencia ya registrada; no son nuevas verificaciones ni confirmación comercial. Pendientes sintaxis TSX, typecheck/lint/smoke y prueba física por falta de TypeScript/Expo CLI en ingeniería.
- Identidad Ink & Butter y cinco apariencias MX-22 conservadas. Sin dependencias nuevas, cambios de catálogo, precios (Plus $1.990/mes), permisos, pagos, autenticación, SecureStore, Cloud Sync, beta web, merge, despliegue ni gasto. Mantener manifiestos locales sin revertir.

## 26/12/2026 — MX-22 · Seasonal Brand & New Year

- El fundador reportó MX-21 funcionando y pidió Año Nuevo y colores del logo adaptados a cada apariencia. Opción manual persistente Año Nuevo: azul medianoche, champaña y plata, saludo y destellos estáticos únicamente en Inicio sin filtros. Claro, Oscuro, Sistema y Navidad se conservan.
- Logo oficial SaleGo: los temas clásicos mantienen los SVG originales exactos; Navidad usa verde pino/borgoña; Año Nuevo champaña/plata. La cabecera de todas las pantallas y cada vista previa de Apariencia usan el mismo selector de dos roles cromáticos sobre el vector propio. No cambia geometría ni se escriben los archivos de marca generados, icono de instalación o logos de bancos/membresías. Sistema continúa siguiendo el teléfono. Ante un formato de logo no reconocido se conserva su variante base.
- 131/131 pruebas de lógica (5 nuevas), incluidas compatibilidad, roles de relleno, geometría, no mutación y contraste estacional de logo. Renderización independiente del SVG con Inkscape e inspección visual de los cuatro logos; no es un screenshot de Expo Go. Sintaxis TSX, typecheck, lint, smoke y prueba real MX-22 pendientes por falta de dependencias/Expo CLI en ingeniería.
- Sin cambios de dependencias, SecureStore, identidad, catálogo, planes, precios, reglas, permisos, Sync ni producción. SaleGo Plus $1.990/mes. Sin merge, despliegue o gasto. Conservar manifiestos locales de SecureStore al actualizar.

## 26/12/2026 — MX-21 · Smart Profile & Seasonal Appearance

- Fundador confirmó que MX-20.1 funciona y solicitó un tema Navidad opcional junto con Claro, Oscuro y Sistema, como base de futuras festividades. Selección manual persistida en la preferencia local existente, sin cambiar fechas del catálogo ni preferencias automáticamente. Selector único con vistas previas en Mi cuenta (Personas y Empresas) y Menú. Navidad aplica verde pino, marfil, borgoña y dorado a la interfaz; saludo con adornos estáticos en Inicio; conserva logos, tarjetas y marcas de terceros.
- Paletas y tokens de acciones, cupones, selección, encabezado y contraste centralizados; los temas previos se conservan y los valores no reconocidos vuelven al oscuro anterior. Perfil local: acceso visible a Apariencia, edición de nombre con Guardar/Cancelar sin alterar identidad autenticada. No se modificó el flujo Firebase, adaptador de SecureStore, manifiestos, catálogo, suscripciones, permisos, reglas, Sync, pagos ni portal web. SaleGo Plus mantiene $1.990/mes.
- 126/126 pruebas de lógica (5 nuevas: opciones, migración de preferencia, Sistema, exclusividad estacional y contraste). No se pudo ejecutar sintaxis TSX, typecheck, lint ni smoke aquí porque no hay TypeScript/Expo CLI instalado ni disponible en caché; prueba física y confirmación separada de restauración y logout pendientes. Mantener Expo Go y los cambios locales de SecureStore en los manifiestos antes de actualizar; no usar reset. Sin merge, despliegue o gasto.

## 26/12/2026 — MX-20 · Identity Foundation

- El fundador confirmó MX-19 en iPhone y que solo dispone de Windows + iPhone, presupuesto $0, manteniendo Expo Go. Las bibliotecas Google nativas y redirecciones OAuth requieren compilación de desarrollo; EAS para iPhone físico necesita cuenta Apple Developer pagada, o alternativa local con Mac. No habilitar Google ni crear clientes/proveedores, despliegues o costos sin un entorno de prueba viable.
- Implementado núcleo de intercambio de ID token Google con Firebase Identity Toolkit (signInWithIdp). Antes de aceptar credenciales valida el proyecto exacto salego-beta; exige respuesta google.com, UID, correo verificado y proveedor Google confirmado por lookup. Bloquea colisiones, no vincula cuentas automáticamente y no transmite un token a proyectos distintos. Adaptador nativo opcional en plantilla para una futura compilación firmada, con banderas explícitas y sin secretos. Botón no operativo en Expo Go, sin autenticación simulada. No se está ofreciendo Google funcional aún.
- Sesión por correo: renovación con Secure Token API en memoria al expirar, verificación del proyecto, UID, proveedor e identidad. Cierre de sesión cancela restauraciones pendientes; no se guardan contraseña, token Google, ID token o refresh en AsyncStorage, logs o Notion. Opcionalmente adaptar expo-secure-store en el PC, disponible en Expo Go, elegir Recordar sesión y conservar solo registro de renovación en Keychain/Keystore. El arranque revalida antes de presentar identidad; errores de red no muestran perfil cacheado. Se elimina el registro al cerrar/invalidar sesión; error de borrado se indica. Sin dependencia nueva requerida en la rama, porque la instalación de Expo Agent CLI/npm no está disponible aquí. La configuración local opcional modifica manifiestos al instalar el paquete; no se ha probado en iPhone.
- 121/121 pruebas de lógica (14 nuevas), con respuestas y bóveda simuladas; sintaxis TSX, typecheck, lint, smoke, instalación de SecureStore y pruebas reales de identidad pendientes. No se crearon cuentas, se activaron proveedores, se alteraron reglas, sync, catálogo, planes, empresa, beta web, producción, merge, despliegue o gasto. SaleGo Plus $1.990/mes.

## 26/12/2026 — MX-19 · Business Experience

- Mi cuenta → Empresas: dashboard con recuentos navegables de borradores en preparación, listos localmente para revisión y archivados, calendario de próximas/en fecha/vencidas y alertas de término en siete días (derivadas exclusivamente de fechas de borradores no archivados). Suscripción separada, sin plan vinculado ni cifras de ingresos, canjes o impresiones inventadas. El portal privado sigue siendo el único recorrido para revisión y estadísticas reales con permisos.
- Gestión de promociones: alta, edición, búsqueda sin acentos, filtros, duplicación como un formulario nuevo con fechas de hoy, archivado reversible, eliminación confirmada, vista previa en vivo de la ficha, compartir texto con confirmación y marcar listo localmente. Editar devuelve el borrador a preparación; los vencidos requieren nueva fecha. Se conservan los borradores anteriores y el límite de 30 locales, independiente de los cupos definidos por planes. No se concede rol comercial, no se envían a revisión ni alimentan el catálogo.
- El fundador confirmó que MX-18 funciona y precisó que falla Google. La interfaz mantiene Google no disponible con explicación y ofrece registro/inicio por dirección Gmail u otro correo con contraseña propia de SaleGo. Expo Go no permite el redirect OAuth personalizado requerido; Google nativo queda pendiente de una compilación de desarrollo y habilitación/configuración autorizada. Nuevo diagnóstico de configuración y conexión beta sin credenciales (en Mi cuenta y `node scripts/check-beta-auth.cjs`), errores seguros, timeout y localización de correos. No se habilitaron proveedores, se modificaron reglas ni se crearon identidades reales; el acceso real por correo sigue pendiente de prueba en el PC/iPhone.
- 107/107 pruebas de lógica (13 nuevas). TypeScript/Expo CLI ausentes aquí: sintaxis TSX, typecheck, lint, smoke y prueba física quedan pendientes. Sin dependencias nuevas, modificaciones web, precios, cobros, catálogo, merge, despliegue o gasto. SaleGo Plus se mantiene a $1.990 mensuales.

## 25/12/2026 — MX-18 · Smart Onboarding

- Inicio conserva el descubrimiento sin registro. Una invitación discreta y opcional abre un asistente de personalización; Ahora no u Omitir ocultan la invitación, Cerrar descarta únicamente el borrador. Puede reabrirse desde Mi cuenta. El modo Personas permite escoger bancos, tarjetas vecinales, compañías de telefonía (incluido Movistar) e intereses en pasos independientes. Agregar no elimina selecciones, tarjetas ni datos previos; las bajas se gestionan en la billetera o preferencias. Al completar, se abre Mis beneficios; el tipo de tarjeta y la elegibilidad siguen sin comprobarse automáticamente.
- Empresas abre el espacio comercial existente para crear o editar el perfil y preparar promociones; no asigna un rol ni activa una suscripción. La elección de espacio de Mi cuenta se conserva localmente. No se exige registro, no se crean identidades, no se vinculan datos con Firebase ni se habilita Cloud Sync. Google aparece como próximo, sin botón de acceso que pueda confundirse con una función disponible. El acceso beta por correo de MX-17 no cambia.
- 94/94 pruebas de lógica (9 nuevas) aprobaron migración local, preferencias de interfaz, preservación de selecciones, saneamiento de IDs y búsqueda. TypeScript y Expo Agent CLI ausentes (caché sin paquetes): faltan sintaxis TSX, typecheck, lint, smoke y prueba física; validar en Windows antes de arrancar. Sin dependencias nuevas, cambios de catálogo, precios, pagos, admisión beta, merge o despliegue. SaleGo Plus $1.990/mes.

## 25/12/2026 — MX-17 · SaleGo Empresas y acceso beta por correo

- Mi cuenta ahora separa Personas (perfil, beneficios, billetera, ahorro y planes personales) de Empresas (resumen comercial, perfil local, promociones y suscripciones de negocio). Los borradores admiten edición, fechas, condiciones, conservación local, eliminación individual y compartir texto voluntariamente. Contadores solo de borradores reales del dispositivo; publicación, revisión, canjes y estadísticas se consultan en el portal privado existente. No se inventan métricas, no se publica en catálogo, no se vinculan roles ni propiedad del comercio a datos locales o correo. Negocios Plus $9.990 (3 descuentos simultáneos) y Premium $19.990 (10), ambos simulables; personas Plus sigue $1.990 mensual / $19.104 anual.
- Con autorización del fundador se habilitó solamente correo electrónico/contraseña en Firebase Authentication del proyecto salego-beta. Consola confirmó Spark USD 0/mes, Firestore vacío en Santiago, reglas activas denegando toda lectura/escritura y proveedor habilitado. El endpoint público de Identity Toolkit devolvió el número del proyecto confirmado en consola (no el slug): el cliente acepta exclusivamente ambos identificadores exactos de salego-beta antes de enviar credenciales. No se crearon cuentas de prueba ni se tocaron producción, pagos, Cloud Sync o admisión web. Google sigue pendiente de configuración y compilación nativa.
- Nuevo asistente local `node scripts/setup-beta-auth.cjs`: pide solo la Web API key pública, confirma proyecto mediante GET y guarda únicamente las dos variables de acceso en .env.local (ignorado por Git), preserva otras configuraciones. No almacena contraseñas, tokens de usuario, claves privadas ni credenciales de servicio. La activación por dispositivo queda pendiente hasta ejecutarlo. No distribuir el bundle de pruebas a terceros; habilitar correo permite crear identidades en Firebase pero no concede acceso a la beta ni a datos.
- 85/85 pruebas de lógica (incluido número de proyecto real con respuesta simulada, restauración, borradores y planes separados). Consultada configuración pública real del proyecto y consola. TypeScript/Expo CLI no disponibles aquí; pendientes comprobación de sintaxis en PC, typecheck/lint/smoke, prueba física y una cuenta de prueba autorizada con verificación de correo. Sin dependencias nuevas, merge, despliegue, cobros ni gastos.

## 25/12/2026 — MX-16 · Cuenta beta y billetera por tipo

- Billetera muestra bancos, tarjetas vecinales y telecomunicaciones como secciones independientes, con sus propios recuentos, buscador, guardados y recorrido de agregar. Los filtros de Inicio abren el directorio elegido. Favoritos separa las fichas vecinales y de telefonía, incluidos los archivados. Mis beneficios conserva sus filtros por tipo. Se preservan todos los IDs, precios y catálogo.
- Mi cuenta incorpora crear cuenta, iniciar sesión y recuperar acceso por correo, con verificación obligatoria y reenvío. El cliente REST de Firebase se deshabilita por defecto; antes de enviar credenciales comprueba el ID de proyecto contra salego-beta. Solo conserva temporalmente identidad confirmada, no ID token, refresh token ni contraseña; sin autorización a recursos, admisión beta, sincronización, planes o cobros. La opción Google explica que requiere integrar el proveedor y una compilación de desarrollo (no se simula). No se configuró ni habilitó Authentication ni se crearon cuentas reales. No hay dependencias nuevas.
- 78/78 pruebas de lógica (incluidos casos de error, proyecto erróneo y verificación de correo) con respuestas simuladas y sin llamadas reales al proveedor. TypeScript/Expo CLI no disponibles en este entorno: quedan pendientes sintaxis, typecheck/lint, prueba visual Expo Go y prueba del proveedor en el proyecto autorizado antes de habilitar cuentas. Sin merge, despliegue, cobros, cambios web ni gastos.

## 25/12/2026 — MX-15.1 · Corrección de sintaxis de Favoritos

- El fundador reportó una pantalla roja de Expo Go: Metro indicó SyntaxError de JSX en ReferenceScreens.tsx (69:2). Se corrigió el carácter de cierre `}` faltante en la condición del botón Mostrar más de favoritos bancarios. Se conservan funcionalidades, datos, precios, catálogo, dependencias y almacenamiento.
- 68/68 pruebas de lógica siguen aprobadas. Se añade una comprobación de sintaxis para todos los archivos TypeScript/TSX de la app mediante TypeScript ya declarado como dependencia de desarrollo; desde Windows: `node scripts/check-syntax.cjs`. Este entorno no dispone de TypeScript instalado ni de acceso al registro npm; la verificación de sintaxis completa y el arranque real deben ejecutarse en el equipo del fundador. No se declara validación nativa aprobada. Sin cambios web, despliegue, cobros ni gastos.

## 25/12/2026 — MX-15 · Pure Experience móvil: navegación y recorridos unificados

- El fundador confirmó MX-14 funcionando en Expo Go tras volver a conectar el iPhone a Wi-Fi. Se mantienen las cinco secciones y la identidad Ink & Butter. Inicio más compacto: resumen de ahorro manual del mes, acceso a Mis beneficios con contador de fichas declaradas, buscador compacto, categorías, filtros segmentados Todos/Hoy/Mis bancos/Ranking, limpieza y estados vacíos. Los intereses de Mi cuenta ahora priorizan resultados dentro del mismo estado de calendario, sin ocultar descuentos ni modificar el ranking de porcentajes. Se conservan filtros de banco, categoría y tarjetas, avisos y campañas con requisitos.
- Billetera separa bancos de membresías con accesos para agregar y consultar; navegación desde el detalle a la selección de banco, con compatibilidad conocida. Mis beneficios y el detalle de cada membresía comparten una ficha visual con requisitos, fecha/estado, condiciones desplegables, fuente oficial y corazón. Favoritos bancarios, de membresías y planes tienen secciones dedicadas: se guardan IDs de membresías validados en una lista distinta; las fichas no recientes permanecen por verificar sin presentar sus antiguos valores como vigentes. Hoy/7 días/Este mes filtran exclusivamente calendario confirmado dentro de la frescura documentada y Todos conserva los archivados. No se incorporan convenios ni ventajas de servicio al simulador, ahorro o ranking bancario. Paginación en listados.
- Desde el detalle bancario se puede guardar, crear plan, simular el porcentaje directo verificable (sin inferir mínimo, tope o elegibilidad), abrir fuente oficial o registrar la compra real. El simulador requiere confirmación de condiciones y la invalida al cambiar parámetros. Transfiere solo la estimación, comercio y categoría; pago y ahorro real empiezan vacíos y se exigen explícitamente. El historial mantiene vínculo opcional al beneficio de origen; los registros anteriores conservan su esquema. Mi ahorro centraliza ingresos, compras, presupuestos, saldo de registros (no saldo bancario) y simulador en dos vistas, con formularios visibles arriba.
- Mi cuenta queda como perfil y centro de preferencias, acceso a billetera/beneficios/ahorro, suscripción compacta desplegable, apariencia, privacidad, beta web, Empresas y sugerencias. SaleGo Plus sigue a $1.990 CLP/mes y $19.104 anual, Negocios Plus/Premium $9.990/$19.990; todas las pruebas de contratación siguen simuladas, sin sesión de pago real ni permisos. No se cambia la clave de AsyncStorage; los nuevos campos de favoritos de membresías y origen de compra son opcionales/validados. No se solicitan datos sensibles.
- 68/68 pruebas de lógica y diagnóstico estricto 25/12 aprobados, catálogo bancario sin cambios (643 brutos/641 normalizados, 268 visibles/105 calendario hoy; proyección 01/01 40/9), 27 programas, sin nuevos registros comerciales. Revalidar antes del 02/01. Expo CLI docs/typecheck/lint/smoke no disponible por caché; documentación del SDK 58 y RN 0.88 consultada, no se agregan módulos. Pendiente verificar presentación, navegación y persistencia visual en iPhone/Android con el nuevo commit. Sin merge, web, despliegue, gastos ni aprobación beta.

## 25/12/2026 — MX-14 · Mis beneficios, suscripciones y Movistar

- Mi cuenta incorpora tarjetas de suscripción en Ink & Butter según la referencia del fundador: Personas Free, SaleGo Plus $1.990/mes o $19.104/año (20% menos; simulación de prueba de 7 días), Negocios Plus $9.990/mes (hasta 3 descuentos simultáneos) y Negocios Premium $19.990/mes (hasta 10), ambos publicación con revisión, estadísticas y canjes. Vista de plan local y simulación persistente por segmento con confirmación explícita, fecha calculada, sin renovación ni cobro; se puede quitar. La fecha de prueba de la captura es particular de su cuenta y no se copia. Sin sesión de pago móvil vinculada, verificación de suscripción remota, cobros o permisos habilitados a partir de almacenamiento local; los planes de negocio son propuestas de contratación simuladas, no acceso administrativo. Se mantiene acceso al sitio beta web.
- Mis beneficios desde Inicio, Billetera, Mi cuenta y menú: agrega exclusivamente bancos y membresías guardados; excluye incompatibilidades explícitas, vencidos y revisiones antiguas; conserva variantes documentadas y requisitos desconocidos. Filtros por origen, búsqueda, categoría, contador de fichas, edición de billetera, enlaces oficiales y estados vacíos. Las campañas municipales/telecom, convenios sin fecha y ventajas de servicio quedan separados del catálogo bancario y del ahorro. Ningún total confirma elegibilidad, cupos o la vigencia de convenios sin fecha.
- Movistar entra como proveedor (9 compañías, 18 comunas, 27 directorios), no como Club Movistar reactivado: [aviso oficial](https://ayuda.movistar.cl/hc/centro-de-ayuda/articles/4178664565711-que-paso-con-el-club-movistar) confirma su cierre. Se añaden 6 fichas informativas sin vencimiento publicado: [Movistar TV Free](https://ww2.movistar.cl/hogar/movistar-tv-app/), [Multipantalla, HBO Max en dos variantes, Paramount+ y Disney+ Premium](https://ww2.movistar.cl/hogar/television/) según plan contratado; y una ventaja fechada de [instalación Internet Hogar $0](https://ww2.movistar.cl/hogar/pack-duos-internet-television/pro-800-megas/) para contratación web hasta 31/01/2027, valor normal informado $24.990, factibilidad y condiciones. Sin continuidad inferida de ofertas de diciembre ni acceso universal. Consulta el plan y evita doble contratación (los adicionales pueden cobrar). Total catálogos de membresías: 43 campañas/avisos fechados y 40 convenios/servicios publicados sin final documentado; no todos están vigentes ni son descuentos.
- 63/63 pruebas de lógica aprobadas. Diagnóstico estricto al 25/12 OK: 643 brutos/641 normalizados, 268 visibles/105 con calendario hoy; 01/01: 40 visibles/9 calendario, alerta estricta por riesgo de 0 al 02/01 sin nuevas verificaciones; revalidar antes del 02/01. Sin cambios en el catálogo bancario. No disponible Expo CLI docs/typecheck/lint/smoke por caché; consultadas referencias SDK/RN, reutilizados módulos sin dependencias nuevas. Falta prueba visual/funcional en Expo Go. Sin publicación web, merge, despliegue, gastos adicionales ni declaración de beta aprobada.

## 25/12/2026 — MX-13 · Telecomunicaciones y billetera más fácil de usar

- Continúa MX-12 en la rama móvil. 5 nuevas compañías: Mundo, Virgin Mobile, VTR, Gtd y Telsur; 8 compañías junto a Entel, WOM y Claro (Club Claro sigue por confirmar), 18 comunas, 26 accesos totales. Se conserva el ID y estado de Claro; se agrega únicamente su [guía de streaming](https://www.clarochile.cl/personas/streaming/) indexada, sin reactivar Club Claro ni publicar precios de septiembre. [Movistar](https://ayuda.movistar.cl/hc/centro-de-ayuda/articles/4178664565711-que-paso-con-el-club-movistar) informa que su club terminó; no se reactiva. VTR es parte de Claro, pero no se infiere acceso a Club Claro. Gtd y Telsur tienen condiciones y activación por proveedor. Sin logotipos externos ni credenciales sensibles.
- 11 fichas nuevas, separadas entre 2 convenios comerciales, 8 beneficios de servicio sin fecha final documentada y 1 beneficio de servicio fechado, exclusivamente diciembre. Mundo: [Samsung](https://www.tumundo.cl/beneficio-samsung/) descuento no cuantificado, código exclusivo de clientes **no almacenado ni republicado**; [Open English](https://www.tumundo.cl/beneficio-open-english/) 75% anunciado, consultar precio base/final y contrato. Virgin: [Tinder Plus](https://www.virginmobile.cl/planes) 30 días según plan (fuentes difieren sobre precio mínimo: no se publica), [Invita y Gana](https://www.virginmobile.cl/invita-y-gana) 50 GB por portabilidad válida mediante enlace personal, 30 días desde activación, no empresas. No se guardan códigos ni enlaces personales. VTR: [streaming incluido](https://centrodeayudaonline.vtr.com/streaming/donde-puedo-ver-las-plataformas-de-streaming-que-incluye-mi-plan/) según contrato, hasta 30/12/2026 explícito, sin prórroga a enero ni fecha comercial inicial inferida. Gtd/Telsur: Mega Go [Gtd](https://www.gtd.cl/hogar/productos-hogar/television-digital/aplicaciones-gtd-tv/mega-go) y [Telsur](https://www.telsur.cl/hogar/productos-hogar/television-digital/aplicaciones-gtd-tv/mega-go), primer mes $0 y después $3.490/mes; HBO Max adicional [Gtd](https://www.gtd.cl/hogar/productos-hogar/app-max) y [Telsur](https://www.telsur.cl/hogar/productos-hogar/app-max), $7.590/mes seis meses y luego $9.590/mes; HBO Max incluido en planes TV elegibles excepto Nacional [Gtd](https://www.gtd.cl/hogar/productos-hogar/television/canales-premium/hbo-pack/max-app) y [Telsur](https://www.telsur.cl/hogar/productos-hogar/television/canales-premium/hbo-pack/max-app). Verificar si ya está incluido antes de contratar. Se omitió Universal+ con primer mes gratis por discrepancia entre índice antiguo y ficha directa actual, y no se prometen renovaciones en enero. Las fichas sin fecha son informativas y requieren confirmar vigencia; revalidar antes del 02/01/2027. Ninguna se integra a catálogo bancario, ahorro, ranking ni cupos.
- Buscador compartido por comuna, región y compañía; filtros Todas/Vecinales/Telecomunicaciones, solo guardadas, cantidad de resultados y acceso directo desde la billetera; búsqueda y categorías dentro del detalle y fecha de revisión visible. Se distinguen campañas comerciales, convenios sin fecha, servicios incluidos, suscripciones adicionales con precio posterior y referidos. Se corrige volver al origen (billetera o explorador, conservando filtros; campañas vuelven al origen). Restauración/guardado de IDs validados y deduplicados, sin migración de almacenamiento ni cambios de Plus. Se mantiene Ink & Butter.
- 60/60 pruebas de lógica y diagnóstico estricto OK. Catálogo bancario intacto: 643 bruto/641 normalizado, 268 visibles/105 calendario hoy; 01/01: 40/9. Expo CLI docs/typecheck/lint/smoke no disponible sin caché; consultadas referencias SDK 58, reutilizados componentes existentes. No se declara validación visual en dispositivo de MX-12 ni MX-13. Pendiente probar en Expo Go. Sin cambios web, dependencias nuevas, merge, despliegue, gastos adicionales ni modificación a SaleGo Plus ($1.990/mes).

## 25/12/2026 — MX-12 · Tarjetas vecinales Santiago y regiones

- MX-11 confirmado por el fundador en Expo Go. Se amplía de 7 a 18 programas vecinales, con 14 comunas de la Región Metropolitana (nuevas: Peñalolén, La Reina, La Cisterna, Talagante, Puente Alto, Renca y San Bernardo), Coquimbo, San Pedro de la Paz (Biobío), Puerto Montt y Osorno (Los Lagos). Se conservan IDs, guardado local, ilustraciones Ink & Butter y 3 clubes de telefonía. Buscador por comuna/región sin distinguir acentos, agrupación regional explícita, detalle con su región. Renca y San Bernardo se incorporan como directorios/programas publicados, no como ofertas individuales comprobadas; el enlace de San Bernardo es la noticia oficial indexada.
- 24 campañas municipales nuevas con fecha final de fuente oficial, 11 con fechas que incluyen enero de 2027 y 13 limitadas a diciembre de 2026. Ejemplos: [Farmaskin](https://soycoquimbo.municoquimbo.cl/beneficio/farmskin) 15%, [Pullman San Andrés](https://soycoquimbo.municoquimbo.cl/beneficio/pullman-san-andres) 10%, [Insumad](https://soycoquimbo.municoquimbo.cl/beneficio/insumad) 10% herrajes, [Integramédica](https://soycoquimbo.municoquimbo.cl/beneficio/integramedica) 15% laboratorio sobre saldo y uso de aseguradora, [Descubriendo Rutas](https://tarjetavecino.penalolen.cl/beneficios/descubriendo-rutas?beneficio=64) hasta 5%. [San Pedro de la Paz](https://tarjetadelvecinospp.cl/beneficios) tiene ocho campañas hasta 31/12: Copec (rotación/balanceo, lubricación y aire acondicionado; **servicios, no combustible**), Farmacia Sana en variantes, Grido, Orange Pet y Ferretería BioBio Luz. En Coquimbo y Peñalolén se usaron textos indexados de fuentes municipales cuando la página dinámica no devolvió texto directo. No se infiere fecha de lanzamiento cuando no consta: inicio técnico = fecha observada. Variantes de producto y elegibilidad separadas cuando corresponde.
- 13 convenios informativos adicionales: La Reina (3), Puerto Montt (5, incluyendo variantes Universal/Preferente), Osorno (3 consultados en navegador en el directorio municipal), La Cisterna (1) y Puente Alto (1). Sin fecha final publicada, quedan exclusivamente en convenios por confirmar. No se contabilizan como campañas activas ni como descuentos de enero. 37 fichas nuevas en total, separadas del catálogo bancario, ahorro, hoy y ranking. Se excluye toda prolongación supuesta de diciembre y los convenios sin respaldo suficiente. Antes del 02/01/2027 deben revalidarse las fichas para mantener visibilidad; el directorio seguirá disponible. No garantiza cupo, stock ni elegibilidad.
- 56/56 pruebas de lógica y diagnóstico estricto aprobados. Catálogo bancario sin cambios: 643 brutos/641 normalizados, 268 visibles/105 con calendario hoy; 01/01: 40/9. CLI Expo docs/typecheck/lint/smoke sin caché; pendiente prueba visual/funcional del nuevo commit en iPhone. Sin dependencias nuevas, cambios web, merge, despliegue, gastos adicionales, modificación de Plus ($1.990/mes) ni declaración de beta aprobada.

## 25/12/2026 — MX-11 · Expansión de tarjetas vecinales y telecomunicaciones

- El fundador confirmó que MX-10 funciona en Expo Go. Se añaden tres credenciales municipales al tarjetero original, manteniendo las anteriores y su almacenamiento: [Huechuraba](https://tarjeta.huechuraba.cl/), [Club Preferente Lo Barnechea](https://lobarnechea.cl/servicios_municipales/tarjeta-club-preferente/) y [Tarjeta Vive La Florida](https://fomentolf.cl/convenios?tipo=salud). Siete comunas y tres proveedores telefónicos en total; Claro sigue pendiente y Movistar no se reactiva. Colores originales Ink & Butter, sin nuevas dependencias ni credenciales sensibles.
- 13 campañas adicionales con fecha de término en el detalle de la membresía (10 WOM y 3 Entel): [entradas Cinépolis WOM](https://www.wom.cl/beneficios/marcas/cinepolis-entradas) 40%, [combo Cinépolis WOM](https://www.wom.cl/beneficios/marcas/cinepolis-combo) 20%, ambas hasta 31/03/2027 con los canales, límites y planes específicos de la fuente; ocho campañas WOM exclusivamente diciembre: miCoca-Cola, Marley Coffee, Domino's, FlixBus, KidZania, Burger King, Lipigas doméstico, Papa Johns; [Entel Ahumada](https://www.entel.cl/beneficios/descuentos/farmacia-ahumada) 20% general y 50% genéricos para clientes desde 70 años (variantes separadas, tope $5.000), [Entel miCoca-Cola](https://www.entel.cl/beneficios/descuentos/cocacola) 25%. Entel publica fin 31/12, no inicio; se registra el día observado como límite inferior de visibilidad, no como inicio comercial. Fechas, restricciones y URLs oficiales por registro en program-campaigns.json. No se confirma renovación de esas once campañas de diciembre ni disponibilidad/cupos. Fracción Entel excluida por vencimiento legal 31/03/2026; Wild Foods WOM excluida por vencimientos contradictorios.
- 11 fichas informativas nuevas, de las cuales 9 municipales: Ahumada en las 3 nuevas comunas ([convenio comercial](https://www.farmaciasahumada.cl/convenios.html), no cuantificar porcentaje ausente), Knop y Cruz Verde de Providencia, Knop y Cruz Verde y FarmaUno en Las Condes, farmacia municipal Ñuñoa. Knop CV por comuna conserva las variantes reales. Entel Cinemark entradas y confitería: se separan del concurso vencido en abril de 2026. Fuentes por ficha en program-convenios.json. Ninguna publica fecha final en las condiciones consultadas; se muestran en la sección independiente **Convenios publicados · vigencia sin confirmar**, no como promociones activas, sin calendario de hoy, ranking, cupones abiertos ni integración al ahorro. Las fichas y avisos desaparecen por caducidad o cuando su revisión deja de estar fresca, pero los directorios permanecen consultables. El día 01/01/2027 hay 2 campañas WOM fechadas más los 3 avisos independientes de MX-10; las fichas sin fecha no se cuentan en esa cifra. Revalidar antes del 02/01/2027.
- 53/53 pruebas de lógica y diagnóstico estricto aprobados en la copia de referencia contrastada por hash con GitHub. Catálogo bancario intacto: 643 brutos/641 normalizados, 268 visibles/105 con calendario del día; 01/01: 40/9. Expo CLI docs/typecheck/lint/smoke no disponible en caché del entorno; se consultó documentación SDK 58 y se reutilizan componentes existentes. Pendiente prueba visual/funcional de MX-11 en iPhone. No se declara beta aprobada. Sin cambios web, merge, despliegues, gasto adicional ni modificación a SaleGo Plus ($1.990/mes).

## 25/12/2026 — MX-10 · Tarjeteros de membresías y campañas condicionadas de enero

- El fundador confirmó que se puede continuar tras MX-09. Nuevo tarjetero de módulos municipales (Las Condes, Providencia, Ñuñoa y Vitacura) y telefonía (Entel, WOM y Claro), con estética Ink & Butter, colores originales por programa, icono según tipo y apilado visual. No imita credenciales oficiales ni agrega chips, logotipos de terceros, números o códigos a las membresías. Desde Billetera se muestran las membresías declaradas y se puede abrir el catálogo de tarjetas, tocar cualquiera, guardar/quitar localmente y abrir su portal. Se reutilizan los IDs y el estado local existentes; no hay migración ni solicitud de RUT, tarjeta o códigos. Claro continúa por confirmar; [Movistar confirma que su Club dejó de operar](https://ayuda.movistar.cl/hc/centro-de-ayuda/articles/4178664565711-que-paso-con-el-club-movistar), por lo que no se activa. Accesos adicionales a [farmacias de Las Condes](https://www.lascondes.cl/beneficios/tarjeta-vecino/convenios-salud/salud-farmacias/), [Knop](https://providencia.cl/provi/vive/tarjeta-vecino/salud/farmacias-knop) y [Cruz Verde](https://providencia.cl/provi/vive/tarjeta-vecino/salud/farmacias-cruz-verde) de Providencia, [ayuda Club Entel](https://ayuda.entel.cl/hc/es-419/articles/1500004751222--Qu%C3%A9-beneficios-recibo-por-ser-parte-del-Club-Entel) y [Club WOM](https://www.wom.cl/centro-de-ayuda/como-accedo-al-programa-de-beneficios-del-club-wom/). Los convenios sin fecha de término publicada son enlaces, no ofertas vigentes confirmadas de enero.
- Inicio y Billetera enlazan a una sección independiente de campañas con requisitos (no cuentan como beneficios bancarios, no se mezclan con ranking, cupones abiertos, cálculo ni registro de ahorro). Tres registros de enero: [Jumbo/Scotia](https://cdn.aglty.io/scotiabank-chile/pdf-beneficios/beneficios-dic.pdf#page=1) anuncia 20% de devolución en compras online de enero solo si el cliente se inscribió 14–20/12; la ficha individual devuelve 404 y sus topes/cupos no se reconfirman. Se muestra como anuncio condicionado, no inscripción disponible ni rebaja inmediata. [Ahumada/Beliv](https://beneficios.beliv.cl/beneficio-detalle/6733) 50%, máximo $20.000 por compra, cupón de un uso, Ahumada Contigo, excluye packs, presencial/web hasta 31/01 o stock de cupones (fuente oficial abierta en navegador); requiere acceso al club, no se atribuye a tarjeta de Banco BICE. [AVIS/Full Copec](https://www.avis.cl/alianzas/copec), $100/litro con cupón al retiro de auto arrendado, ingreso en App Copec hasta 31/12/2027, una transacción dentro de 15 días desde ingreso, tarjeta enrolada, gasolinas 93/95/97 o diésel, no acumulable. No es descuento general de combustible ni se confunde fecha de ingreso con última fecha de uso. En la tarjeta WOM aparece adicionalmente [Ahumada 20%](https://www.wom.cl/beneficios/marcas/farmacias-ahumada), máximo $5.000/cupón, solo canje presencial de esta edición hasta 31/12 (texto de canje más restrictivo que legal), no se prorroga enero. Los avisos tienen revisión real 25/12, se ocultan por caducidad o falta de frescura (a partir del 02/01), sin inferir disponibilidad. No se incorpora Beliv/AVIS como bancos ni se modifica la lista de tarjetas bancarias.
- Se contrastaron Cencosud Jumbo/Santa Isabel (sin fecha final), CMR/Shell (bases miércoles diciembre), Copec (campañas de diciembre), WOM/Ahumada (diciembre), Tottus (sin condiciones/renovación compatibles), y Beliv/Knop (31/12). No se halló una nueva promoción bancaria abierta de enero con información completa en este corte. Catálogo bancario sin cambios: 643 brutos, 641 normalizados, 268 visibles, 105 con calendario del día; 01/01: 40 visibles, 9 con calendario, más 3 avisos separados sujetos a condiciones. Revalidar antes del 02/01, no extender fechas ni declarar stock o elegibilidad.
- 50/50 pruebas de lógica, diagnóstico estricto OK en copia cuyos archivos relevantes se contrastaron por hash con GitHub. Las nuevas regresiones verifican agrupación, desconocidos/duplicados, URLs, temporabilidad y exclusión del catálogo bancario. CLI Expo typecheck/lint/smoke no disponible en caché; queda pendiente prueba visual y funcional del nuevo código real en Expo Go. Sin dependencias nuevas, cambios web, despliegue, gastos, modificaciones a Plus ($1.990/mes) ni publicación de beta.

## 25/12/2026 — MX-09 · Compras cotidianas y combustible

- El fundador confirmó que puede continuar con Expo Go desde su PC. Diez fichas existentes revalidadas (sin duplicarlas) y dos nuevas. Seis tienen vencimiento comercial de 2027: [La Botika](https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/farmacias-la-botika) 15% miércoles RM hasta 31/01; [Farmex](https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/farmex-dto) 10% web o 15% en vitaminas, minerales y suplementos hasta 28/02, cupones y alcance separados; [Cruz Verde](https://sitiospublicos.bancoedwards.cl/personas/beneficios/detalle/farmacias-cruz-verde) 25% estructural lunes (20% Club + 5% pago) hasta 15/02, sin extender extras de diciembre; [AquaChile](https://sitiospublicos.bancoedwards.cl/personas/beneficios/detalle/aquachile) 20% y [Fundo Sofruco](https://sitiospublicos.bancoedwards.cl/personas/beneficios/detalle/fundo-sofruco) 25% jueves hasta 31/03, conservando el canal presencial anterior; y ficha nueva [Tika](https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/tika-dto) 30% online diario con cupón BCHILETIKA hasta 30/04. Todas Banco de Chile/Edwards. Se consultaron las fichas completas en navegador, además de sus bases legales. Los alimentos son tiendas especializadas, no nuevas cadenas de supermercados. Se mantiene Piwén de MX-08.
- Puente exclusivamente diciembre: revalidados MACHBANK Copec (100 CLP/litro sábado, solo crédito virtual en app, [banco](https://bases.somosmach.com/hc/es/articles/51064002363277-Legales-Promociones-Tarjeta-de-Cr%C3%A9dito-MACHBANK-Diciembre-2026) y [Copec](https://ww2.copec.cl/personas/promociones/mach), gasolinas 93/95/97 o diésel), Salcobrand (primera unidad), PedidosYa Market MACHBANK (40%, tope $3.000, dos usos), PedidosYa Market Banco de Chile (30% adicional, tope $5.000, un uso), Corralosorno Itaú (30% martes, productos seleccionados y cupón, tope $30.000) y nueva [Copec Itaú Legend](https://itaubeneficios.cl/viajes/copec-martes-29/) $100/litro solo martes 29/12, cupón, tarjeta enrolada/favorita en App Copec, sin tope según banco, un uso. No se confirmó renovación de combustible para enero; no se amplían vencimientos. Pendiente conciliar las bases de Tottus y Coopeuch, revisar otras cadenas de supermercados y nuevas ediciones de combustible cuando se publiquen.
- Capa móvil de coincidencia exacta y deduplicación: 88 fichas existentes revisadas y 19 nuevas acumuladas; snapshot web intacto. 47/47 pruebas de lógica aprobadas en copia de referencia contrastada por hash con GitHub. Diagnóstico estricto 25/12: 643 brutos, 641 normalizados, 268 visibles (+12), 105 con calendario de hoy, 373 ocultos. Proyección sin revisiones futuras: 26/12 122 visibles; 27/12 107; 01/01/2027 40 (+6), 9 con calendario de ese día. Revalidar antes de 02/01: la ventana de frescura no equivale a vigencia comercial; no confirma stock, cupos, elegibilidad ni apertura en festivos.
- Sin despliegue ni gastos, cambios de web, dependencias o Plus ($1.990/mes). Expo typecheck/lint no ejecutados por CLI no disponible en caché y registro npm inaccesible. Pendiente prueba real en iPhone del nuevo commit; no implica aprobación de beta.

## 25/12/2026 — MX-08 · Continuidad de enero y compras cotidianas

- El fundador confirmó que la entrega anterior (MX-07) funciona en Expo Go; falta comprobar esta actualización en el iPhone.
- Cinco fichas nuevas, de las cuales cuatro tienen vencimientos oficiales en 2027: [Samsung](https://personas.bancosecurity.cl/beneficios/shopping-y-servicios/samsung) (Banco Security/BICE, precios especiales exclusivos, sin porcentaje cuantificado, hasta 31/03), [Tinta Club del Libro](https://personas.bancosecurity.cl/beneficios/shopping-y-servicios/tinta-club-del-libro) (hasta 30% exclusivamente primer mes de suscripción, hasta 20/01), [La Herrería](https://personas.bancosecurity.cl/beneficios/shopping-y-servicios/la-herreria) (20% miércoles/jueves/viernes, presencial, hasta 28/02), [LIQUO](https://itaubeneficios.cl/de-compras/liquo/) (20% sábados, crédito Itaú Legend/Black, tope $100.000 por compra y cupón, hasta 28/02) y [Natura](https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/natura-dto) (10% adicional martes/jueves con Banco de Chile/Edwards; solo hasta 31/12/2026 según condiciones legales, no se presume renovación). Fuentes oficiales consultadas el 25/12, conservando productos, canales, exclusiones, días y topes documentados. Samsung se etiqueta como precios especiales sin promocionar un porcentaje anterior que no figura en la consulta reciente. Tinta no implica descuento posterior ni suscripción gratuita.
- Una ficha existente revalidada para supermercado: Piwén, 25% miércoles hasta 31/05/2027, contraste de [banco](https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/piwen) y [comercio](https://www.piwen.cl/pages/promociones), incluyendo exclusión de peluche Many, no acumulación, tarjeta y cupón web; próxima ocurrencia verificada 30/12. No se modifica la vigencia comercial. Se permite únicamente añadir texto restrictivo al final de los términos originales en la capa de revisión con coincidencia exacta, no sustituir ni eliminar las condiciones previas.
- Pendientes: Tottus pollo/pavo y carnes (encabezados 2027 y bases 2026), 6% boleta Tottus (vigencia y día no conciliados, variante de diciembre ya existente), Coopeuch farmacias/Lipigas (fichas antiguas con fechas divergentes respecto del snapshot diciembre), Farmex/La Botika (porcentaje/día no accesibles en fuente oficial actual), El Volcán (vencimiento contradictorio), Casa Check (días de promoción sin confirmar). No se reactivan por presunción ni se presentan como descuentos confirmados de enero.
- `catalog-data.js` combina ambos lotes con deduplicación y prioridad del snapshot original; se conservan 17 nuevas fichas acumuladas y 78 fichas existentes revalidadas. Snapshot web intacto. 44/44 pruebas de lógica y diagnóstico estricto aprobados en copia de referencia contrastada por hash con el commit anterior. Simulación 25/12: 641 registros de catálogo, 639 normalizados, 256 visibles (+6), 100 con calendario del día, 383 ocultos. 26/12: 110 visibles; 27/12: 95; 01/01/2027: 34 (+5), 7 con calendario del día. Los lotes del 25/12 pierden frescura a partir del 02/01 si no se vuelven a comprobar. No certifica stock, cupos, elegibilidad ni apertura en festivos.
- Expo typecheck/lint no ejecutables por CLI no disponible en caché y sin acceso al registro npm en este entorno. Sin prueba del nuevo commit en dispositivo, sin despliegue, gastos, cambios web, dependencias ni modificación a Plus ($1.990/mes). Pendiente sincronizar y continuar verificaciones de farmacias, supermercados y combustible.

## 25/12/2026 — MX-07 · Santander, Scotiabank y Banco Falabella

- El fundador confirmó en conversación que la versión previa carga en Expo Go tras el ensayo de conexión. No sustituye una prueba del nuevo commit ni una validación de beta externa.
- 12 fichas nuevas con evidencia oficial consultada hoy: 11 Santander AMEX For Foodies (7 RM hasta 28/02/2027 y 4 Valparaíso hasta 31/05/2027, un comercio y día por registro), y Eliseo e-Karts de Banco Falabella (hasta 31/12/2027 o hasta agotar el stock total de 5.000 entradas). [Bases campaña AMEX](https://banco.santander.cl/personas/tarjetas-de-credito/promociones/amexforfoodies), [Eliseo e-Karts](https://www.bancofalabella.cl/descuentos/detalle/e-kart). Se conservan las restricciones de productos, canal, local, exclusiones y fechas. AMEX muestra discrepancia de granularidad de tope diario/tarjeta/cuenta/mes: se informa en términos, sin campo de tope calculable ni sumar límites. Elegibilidad y apertura en feriados requieren confirmación. E-Karts: inicio comercial sin confirmar, solo fecha de observación y ocurrencias de la ventana verificada.
- 19 fichas existentes revalidadas con vigencia solo hasta diciembre: 14 Scotiabank Ruta Rápida/Dulce ([bases](https://www.scotiabankchile.cl/planes-cuenta-corriente/plan-scotiazero-alumnos-fen) y [folleto](https://cdn.aglty.io/scotiabank-chile/pdf-beneficios/beneficios-dic.pdf#page=1)), 5 Banco Falabella (Ahumada, Sakura solo CMR, Dunkin, McCombo McNífica y Kento). No se presume un cupón independiente por comercio ni se confirma fondo de campaña. En Falabella se revalidan únicamente los productos y canales restrictivos anteriores; se mantienen separados los porcentajes por tarjeta (Kento), no se incorpora la variante débito de Sakura por discrepancia de porcentaje. Los registros con inicio comercial desconocido trasladan únicamente la fecha de observación a la fecha revisada al renovar el calendario explícito validado; nunca se anticipan fechas ni amplían vigencias.
- No se reactivan las nueve fichas Santander antiguas por falta de condiciones completas en la consulta directa; no se incorpora Tottus al 6% sin evidencia actual del porcentaje, Juan Valdez por alcance de tarjeta a reconciliar, Gasco sin bases accesibles ni ofertas de captación restringida de Scotiabank. Se excluyen avisos de Falabella que muestran 2027 en encabezado y 2026 en bases (ej. Udon, Holy Moly, Frida Kahlo); Avis tiene campos de reserva sin completar. Otros resultados de búsqueda Santander requieren ficha/legal accesible y contraste. 
- `src/salego/catalog-data.js` combina el snapshot generado (intacto, hash original) con `offers-2026-12-25.json`; app y diagnóstico usan el mismo catálogo efectivo. Verificación de datos, fecha, canales, fuentes HTTPS y prioridad del snapshot si coincide ID o nombre normalizado/banco; variantes con coincidencia requieren reconciliación después de sincronizar, no se sobrescriben. El lote de 19 revisiones conserva el registro exacto original en `reviews-2026-12-25-d.json`. 77 fichas existentes revisadas acumuladas; 12 fichas nuevas.
- 41/41 pruebas de lógica correctas en copia de referencia cuyos archivos originales se contrastaron por hash con el commit previo. Diagnóstico estricto 25/12: 636 registros de catálogo, 634 normalizados, 250 visibles (+31), 97 con calendario del día, 384 ocultos. Sin revisiones posteriores: 26/12 104 visibles; 27/12 89; 01/01/2027 29 (+12), 4 con calendario de ese día. El 02/01 se pierde frescura de los lotes del 25/12. No certifica stock/cupo, elegibilidad individual, apertura ni GO de beta.
- Expo typecheck/lint no ejecutables por CLI no disponible en caché del entorno con registro npm inaccesible. Falta prueba real de la actualización en Expo Go. Solo rama móvil: no cambios a sitio web, snapshot generado, dependencias ni precio Plus aprobado; sin publicación de beta ni gastos. Pendiente confirmar en iPhone y continuar renovaciones de enero.

## 25/12/2026 — MX-06 · Tercera revisión y continuidad de enero

- Se revalidaron 6 fichas existentes con páginas oficiales consultadas el 25/12 e indexadas ese día: Itaú ([Cantina Varas](https://itaubeneficios.cl/lunes-gourmet/cantina-varas/), [Rhenania](https://itaubeneficios.cl/restaurantes/rhenania/), [Puppies and Kittens](https://itaubeneficios.cl/de-compras/puppies-and-kittens/), [Wanting Chile](https://itaubeneficios.cl/hogar/wanting-chile/), [Animal Cocktail Lab](https://itaubeneficios.cl/restaurantes/animal-cocktail-lab/)) y Banco Security ([Tineco](https://personas.bancosecurity.cl/beneficios/shopping-y-servicios/tineco)). Se conservan condiciones restrictivas (incluido pago presencial, productos de tarjeta, topes, días y exclusiones), sin ampliar elegibilidad ni vencimientos. Tineco ya era visible el 25/12, conserva cuotas como cuotas, no como porcentaje de ahorro; sus impuestos/CAE siguen expresados. Evidencia por ID y copia exacta previa en `src/salego/reviews-2026-12-25-c.json`.
- Se dejan pendientes las otras fichas contrastadas: incoherencias o insuficiencia en productos de tarjeta, restricciones del menú, fechas y/o condiciones (por ejemplo Sushisan, ZULU, Mr. Wurster, Crepería, Ágape, Tololo Beef, chocolates Nougat, Cruz Verde); páginas de BICE inaccesibles por consulta pública. No se añaden ofertas nuevas ni prorrogan campañas. 
- Total de los tres lotes: 58 fichas existentes revisadas el 25/12. Todas las fichas del lote nuevo pierden frescura a partir del 02/01/2027 si no se revisan otra vez.
- 35/35 pruebas de lógica aprobadas en copia de referencia contrastada por hash con GitHub (32 anteriores y 3 regresiones nuevas). Diagnóstico estricto 25/12: 219 visibles (+5), 93 con calendario de hoy (+1), 403 ocultos. Proyección sin nuevas revisiones: 26/12 73 visibles, 27/12 58, 01/01/2027 17 (+6; 2 con calendario del día). No certifica stock, apertura en festivo, cupos, elegibilidad ni beta. No se pudo ejecutar Expo typecheck/lint: CLI no disponible en caché en este entorno sin acceso al registro npm. Falta prueba en dispositivo.
- Alcance exclusivo de rama móvil; no se tocó el snapshot, el sitio web, el precio Plus aprobado ni dependencias. Sin merge, despliegue, cobros, invitaciones o gastos. Pendiente continuar con Santander, Scotiabank, Banco Falabella, revisar condiciones ambiguas y contar con un catálogo fresco sostenido.

## 25/12/2026 — MX-05 · BancoEstado y beneficios Itaú que cruzan a 2027

- [3745605](https://github.com/IamKogah/SaleGo/commit/3745605b66f22c8d4cb6d4886041d679efe27fb4): segunda capa documental, 21 fichas ya existentes: 10 BancoEstado (Ansaldo, Simi, Cruz Verde, Knop, dos variantes Ahumada, Copec, dos variantes PedidosYa, Burger King) y 11 Itaú (UNNO, Entre Ríeles, Happy Point, Laika, Piso 28, Fuente Peruana, Otto Cocina & Café, Viña Santa Cruz, Viceverza, Nikkei 419 y Sir Fausto). Fuente oficial por ID y copia exacta del registro anterior en `src/salego/reviews-2026-12-25-b.json`. Consulta el 25/12; páginas indexadas entre hoy y tres días antes. No certifica stock, fondo de campaña, cupos ni apertura efectiva en festivos.
- BancoEstado: se contrastaron las bases legales, prevaleciendo Rutpay exclusivo para Cruz Verde y Knop; Ahumada conserva las variantes independientes y sus fechas reales; PedidosYa conserva códigos de diciembre y la exclusión de CuentaRUT en restaurantes; Burger King conserva pago físico y vigencia 27/12. [Fuente BancoEstado](https://nwm.bancoestado.cl/content/bancoestado-public/cl/es/home/home/todosuma---bancoestado-personas/todos-beneficios/pedidosya.html). Cuatro restaurantes regionales quedan sin reactivar: las fichas actuales exigen tarjeta Visa física, condición que no está expresada claramente en el registro base; requiere corrección más explícita y revisión de ventana.
- Itaú: las 11 fichas tienen vencimiento oficial posterior al 31/12/2026 (no se inventaron extensiones); se mantienen productos elegibles, topes y días restrictivos. Entre Ríeles y Piso 28 excluyen 31/12. [UNNO](https://itaubeneficios.cl/de-compras/unno-underwea/) y [Entre Ríeles](https://itaubeneficios.cl/jueves-gourmet/entre-rieles-2/) como ejemplos. Se descartaron otras fichas con condiciones inconsistentes, incompletas o fuentes menos recientes. Santander se consultó sin obtener condiciones completas por contenido dinámico: no se reactivó.
- [e398471](https://github.com/IamKogah/SaleGo/commit/e398471f86f15ae4b0b45048ac359e5159eb2e14): las dos capas se aplican por coincidencia exacta del registro también a suplementos, conservando las reglas de deduplicación. Solo se renueva la fecha de revisión de estas 21 fichas sin alterar sus condiciones, catálogos fuente ni vigencias. [4e3dee8](https://github.com/IamKogah/SaleGo/commit/4e3dee8e87c224d55a2d7de9b52336033568e7ba): cuatro pruebas nuevas; 32/32 de lógica aprobadas en copia de referencia. No se ha comprobado un build nativo.
- Diagnóstico estricto al 25/12: 214 visibles (+21), 92 con calendario del día (+6), 408 ocultos. 26/12: 67 visibles; 27/12: 52; 01/01/2027: 11 visibles, solo uno con calendario de ese día. A partir del 02/01 las revisiones de 25/12 pierden frescura si no hay nueva revisión. Resultado no equivale a disponibilidad comercial ni a beta aprobada.
- Pendiente: Santander, Scotiabank, Banco Falabella y fichas restantes; resolver restricciones regionales y renovación de enero. NOTION: sigue pendiente el traspaso por el límite de escritura reportado anteriormente. Solo se cambió la rama móvil, sin web, merge, despliegue ni gastos.

## 25/12/2026 — MX-04 · Revalidación oficial parcial de Bci y Banco de Chile

- [478a544](https://github.com/IamKogah/SaleGo/commit/478a544bbc45ef753fc0e07ec4b5cc35cdea844d): evidencia móvil de 31 fichas existentes, 25 Bci y 6 Banco de Chile, con fecha de revisión real, ID y registro original exacto, referencias oficiales y correcciones puntuales. No son comercios ni promociones nuevos. [Tabla oficial Bci](https://www.bci.cl/beneficios/beneficios-del-mes): coincidencia de comercio, descuento, días, condiciones de tarjeta/canal/tope y vencimiento; las fichas individuales Bci consultadas requieren JavaScript, por lo que la evidencia utilizada es la tabla pública, no una auditoría exhaustiva de cada detalle. [Big 5](https://sitiospublicos.bancochile.cl/personas/beneficios/campanas/big5-dto) y fichas individuales de La Fête, Wendy’s, Domino’s, Doggis, Juan Maestro y Tommy Beans.
- La Fête: fin corregido al 30/12 y solo lunes 28/12, por diferencia entre el encabezado de campaña y sus condiciones. Juan Maestro y Tommy Beans: únicamente tótem presencial por discrepancia de la app indicada. Los demás mantienen las condiciones existentes y solo incorporan el próximo día verificado de diciembre. No asumir tope cuando no consta ni extender ofertas a enero.
- [24a1438](https://github.com/IamKogah/SaleGo/commit/24a14381bd38b911fd3a04cda57a1b25784ea4c2): la capa de revisión se aplica al combinar el catálogo, no cambia `site/` ni el snapshot original. No modifica registros si divergen de la ficha esperada o si la revisión es posterior al corte. No extiende vigencia ni cambia descuentos, tarjetas, canales o términos. Al sincronizar datos nuevos, revisar/retirar la capa obsoleta y sus pruebas de referencia si las fichas originales cambian.
- [c179f05](https://github.com/IamKogah/SaleGo/commit/c179f05724d264acebc7e43df7bdd60bbc635435): cuatro regresiones nuevas; 28/28 pruebas de lógica aprobadas en la copia de referencia. Diagnóstico estricto al 25/12 aprobado: 193 visibles (+31), 86 con calendario de ese día (+17), 429 ocultos de 622 normalizados; 26/12: 46 visibles; 27/12: 31 visibles. Proyección 01/01/2027: 0 sin verificaciones nuevas. Visibilidad no equivale a disponibilidad comercial ni elegibilidad personal.
- Pendiente: resto de Bci, Banco de Chile, Itaú, Santander, Scotiabank, BancoEstado y renovación de enero; verificar fuentes antes de incorporar datos. Estado de beta externa: NO-GO, falta frescura sostenida y prueba nativa real.
- Documentación: bitácora en GitHub por el bloqueo de escritura de Notion informado anteriormente; pendiente trasladar cuando el workspace permita escribir. Alcance exclusivo de rama móvil; sin despliegue, merge, gastos ni cambios de la versión web.

## 25/12/2026 — MX-03 · Diagnóstico de frescura del catálogo

- [f9d9c58](https://github.com/IamKogah/SaleGo/commit/f9d9c58da5de8adeeaa42dc05172693953072796): `mobile/scripts/check-catalog.cjs` calcula cobertura visible, disponibilidad de calendario, última revisión, registros ocultos, desglose por banco y proyección a 1, 2 y 7 días sin asumir verificaciones futuras. No consulta fuentes ni cambia fechas, datos, elegibilidad, dependencias o interfaz.
- [9931969](https://github.com/IamKogah/SaleGo/commit/9931969047e7f2fc87ee7cc64420a3b850da3202): cuatro pruebas adicionales de diagnóstico (revisiones futuras, pérdida de frescura, estado bloqueado, validación de entradas). 24/24 pruebas de lógica aprobadas en copia de referencia con los archivos de fuente y datos base/suplementos contrastados por hash con GitHub. No se ejecutó una compilación nativa.
- Resultado de simulación a fecha chilena 25/12: 624 registros de origen, 622 normalizados, 162 visibles, 69 con calendario de ese día, 460 ocultos. Última revisión 19/12. Sin nuevas verificaciones, 26/12: 15 visibles y 0 de calendario; 27/12: 0 visibles. No equivale a stock ni elegibilidad individual. No se revalidaron beneficios con fuentes oficiales en esta entrega.
- Diagnóstico: `node scripts/check-catalog.cjs` desde mobile. `--strict` falla si ya no hay beneficios visibles o si el snapshot proyecta cero en uno de los próximos dos días; no es un gate integral de lanzamiento. `--date=AAAA-MM-DD` simula un corte y `--json` produce datos estructurados.
- Estado beta: NO-GO para una invitación externa sin catálogo fresco y pruebas reales de dispositivo.
- Alcance: exclusivamente rama móvil. Sin despliegue, merge, cambios de web, accesos, pagos o contratación de servicios.
- Siguiente acción: revalidar fuente oficial por cada ficha y banco prioritario, sincronizar el snapshot actualizado desde el catálogo autorizado, ejecutar diagnóstico y regresiones. No ampliar ventana de revisión de manera artificial.

## 25/12/2026 — MX-02 · Identidad nativa y documentación

- [f79538d](https://github.com/IamKogah/SaleGo/commit/f79538d0d90da65580696f7e8e8877bd24ffdc70): `mobile/app.json` usa el icono oficial SaleGo existente para Android, iOS y favicon; retira referencias adaptativas genéricas. Pendientes icono adaptativo Android y validación de arranque de build nativa.
- [e7fcac5](https://github.com/IamKogah/SaleGo/commit/e7fcac564af3578976f7655e06436a6ee807a638): `mobile/SALEGO-NATIVE.md` documenta funciones efectivas, límites de beta, túnel Expo SDK 58 y PowerShell.
- Comparación de GitHub: únicamente esos dos archivos; 20/20 pruebas de lógica en copia de referencia. Sin cambios de catálogo, dependencias, versión web o producción.
- Autorización del fundador para configurar herramientas Expo; pendiente confirmación de que ejecutó `npx.cmd @expo/agent-cli agents:setup` y `npx.cmd @expo/agent-cli status` en su PC.

## 22–25/12/2026 — MX-01 · Migración visual, recuperación y respaldo

- Referencia web: `feat/planes-negocios`, 7.0.0-planes.1. Migración nativa Expo / TypeScript con identidad Ink & Butter, logo vectorial oficial, iluminación ambiental, modos claro/oscuro, cupones perforados, búsqueda, filtros, navegación flotante de cinco destinos.
- Inicio: catálogo normalizado con calendario y condiciones; Billetera: tarjetas declaradas y programas municipales/telefonía como directorios; Favoritos: planes locales, filtros y fichas; Mi ahorro: simulador con condiciones y topes confirmados, registro real, presupuesto mensual e historial; Mi cuenta: perfil local, ingresos, resumen, intereses, borrador de sugerencias y enlaces al piloto web.
- TypeScript: corrector de StatusBar y ScrollView aplicado al instalador. Commit local de Mac b60f91e no se respaldó en GitHub, por lo que no se recuperó ese árbol exacto.
- 25/12: recuperación en Windows desde los instaladores guardados con plantilla Expo SDK 58. 551 base + 59 Itaú + 14 Tenpo antes de normalización; 13 logos. Fundador confirmó 20/20 pruebas en PowerShell. No se recuperó el bundle de Mac.
- [b643703](https://github.com/IamKogah/SaleGo/commit/b643703e94cf565d5bd54f66e9a3b13e5806eddc): push legítimo de Windows a [feat/salego-mobile](https://github.com/IamKogah/SaleGo/tree/feat/salego-mobile), verificado en GitHub; nueva base compartida. No se subió `node_modules` o `.wrangler`.
- Incidencias: red Expo Go sin confirmar; SDK 58 exige login para túnel oficial y ngrok global no reconocido. No se ha confirmado visualmente la compilación en iPhone/Android. Usar PowerShell con ejecutables .cmd; ver [guía móvil](SALEGO-NATIVE.md).
- Límites: AsyncStorage de un dispositivo, catálogo local, no autenticación nativa, Cloud Sync, notificaciones push, cobros, mapas ni importación de cartolas. No se desplegó ni fusionó la rama móvil; sin gastos adicionales contratados.

## Próximas prioridades

1. Catalogación y verificación oficial vigentes, actualización segura del snapshot.
2. Validación iOS y Android de las cinco pantallas, ambos temas, persistencia y recursos nativos.
3. Arquitectura de actualización y autenticación/sincronización con aislamiento y pruebas, sin cobros ni datos sensibles.
4. Beta externa solo tras autorización explícita y criterios de aceptación.
