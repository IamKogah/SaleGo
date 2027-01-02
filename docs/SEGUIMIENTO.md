# Seguimiento de SaleGo

Última actualización: 26/12/2026. Detalle técnico en [mobile/CHANGELOG.md](../mobile/CHANGELOG.md).

## Dónde vamos

| Área | Estado |
|---|---|
| App móvil | En prueba en iPhone con Expo Go |
| Beta web | Candidata 7.0.0-planes.3, sin publicar |
| Pagos | Simulados en la app; Mercado Pago desactivado en la beta web |
| Publicación en tiendas | Pendiente |

## Hecho

- [x] MX-29: Inicio más claro, favoritos vacíos, billetera y portada de Empresas. Probado en iPhone.
- [x] SaleGo Plus a $1.990 en servidor, web y panel de la beta.
- [x] MX-30: eliminar cuenta. Falta probar en iPhone.
- [x] MX-31: barra de pestañas nativa de Apple con Liquid Glass. Probado en iPhone.
- [x] MX-32: código para publicar promociones de comercios con revisión. Servidor beta actualizado y recorrido completo probado por el fundador.
- [x] MX-33: reportar promociones, confirmación de edad y textos legales preliminares en la app. Probado.
- [x] MX-34: modo tienda, ícono de 1024 px y revisión automática (`npm run check:store` en `mobile`).
- [x] MX-35: códigos de canje. Prueba con dos cuentas pospuesta por el fundador.
- [x] MX-36: la app completa en la web beta, en `/app/`. Publicada.
- [x] MX-37: mapa «Cerca de ti» y subida de cartolas en la app. Falta probar en iPhone.
- [x] MX-38: diseño de la web para computador. Publicado y revisado por el fundador.
- [x] MX-39: revisión de diseño de Inicio, fichas, menú, Mi ahorro y formularios. Falta probar en iPhone y publicar la web.
- [x] MX-40: Gogo Experience 1.0, asistente temático y colección local de accesorios. Candidata validada: 227 pruebas aprobadas, 1 omitida; TypeScript y exportación iOS local correctas. Corregidos import y animación; lint global con incidencias anteriores. Pendiente prueba visual/funcional en iPhone; sin despliegue.

- [x] MX-41: Gogo flotante y movible, acceso a asistente con toque, opciones con pulsación larga, posición y visibilidad persistentes; ícono de Tu día unificado. 234 pruebas aprobadas y 1 omitida; TypeScript y exportación local iOS/Android/web correctos; gestos y ajustes probados en navegador móvil simulado. Fundador confirmó que funciona en iPhone físico; sin despliegue.

- [x] MX-41.1: Gogo Dock, anclaje al lateral seguro más cercano al soltarlo, altura persistente y migración de posiciones anteriores. 237 pruebas aprobadas, 1 omitida; TypeScript y exportación iOS/Android/web correctos. Pendiente probar el nuevo anclaje en iPhone; sin despliegue.

- [x] MX-42: Gogo Smart Tips y refinamiento visual aprobados: tamaño reducido, acople suave, parpadeo/respiración/saludo, modo discreto a 30 s y globo contextual máximo una vez al día. Consejos basados en datos locales y fichas vigentes verificadas; ajustes independientes. 246 pruebas aprobadas, 1 omitida; TypeScript y exportaciones iOS/Android/web correctas, prueba móvil simulada claro/oscuro y movimiento reducido correcta. Pendiente prueba física en iPhone; sin despliegue.

- [x] MX-42.1: accesorios Gogo refinados, gafas y sombreros ajustados, objetos sujetos por la mano y acompañando sus expresiones, clásica intacta. 249 pruebas aprobadas, 1 omitida; las ocho variantes renderizan en navegador móvil, TypeScript y exportaciones iOS/Android/web correctas. Confirmado por el fundador en iPhone; sin despliegue.

- [x] MX-43: Gogo Missions y Closet. Tres misiones semanales sin compras, 13 conjuntos (5 temporadas gratuitas todo el año, 3 premios permanentes por 1/2/3 semanas completas). 256 pruebas aprobadas, 1 omitida; TypeScript, exportaciones iOS/Android/web y recorrido completo con persistencia en navegador móvil simulado correctos. Pendiente prueba física en iPhone; sin despliegue.

## Siguiente

- [x] MX-44: catálogo diario de Bci, verificador de descuentos y ajustes de Gogo. Falta ejecutar el verificador contra los sitios reales y probar en iPhone.
- [x] MX-45: bienvenida, billetera y Empresas rediseñadas. Falta probarlas en iPhone.
- [x] MX-46: favoritos, beneficios, agenda, lista, buscador y avisos rediseñados. Falta probarlos en iPhone.
- [x] Beta web actualizada el 26/12/2026 con MX-43 a MX-46. Falta el resumen de descuentos renovados.
- [x] MX-47: topes visibles, Para ti, comparador, comercios y resumen semanal. Falta publicarlo en la beta y probarlo en iPhone.
- [x] MX-48: el panel avisa si la carpeta quedó a medias y termina con un resumen de descuentos por banco. Falta ejecutarlo en Windows.
- [x] MX-49: cinco beneficios de Rutpay cargados.
- [x] MX-50: letra grande, lectores de pantalla y tamaño de botones. Falta probarlo en iPhone.
- [x] MX-51: app más liviana. Falta abrir una cartola PDF en iPhone.
- [x] MX-52: ficha de la App Store preparada y primera versión solo para iPhone. Falta repetir las capturas en un iPhone.
- [x] MX-53: páginas públicas de privacidad, términos, comercios y ayuda preparadas como borrador. Falta completar los datos y elegir la dirección web.
- [x] MX-54: ofertas 2x1 de comercios. Falta actualizar el servidor beta con `panel-empresas.cmd actualizar`.
- [x] MX-55: beta web gratis, sin cuentas. Falta publicarla con `beta-gratis.cmd publicar` y repetirlo cada semana.
- [x] MX-56: apariencia Día del Niño con crayones. Falta probarla en iPhone.
- [x] MX-57: una apariencia para cada mes. Falta probarlas en iPhone.
- [x] MX-58: un traje de Gogo para cada apariencia. Falta verlo en iPhone.
- [x] MX-59: Liquid Glass en todas las apariencias. Falta verlo en iPhone.
- [x] MX-60: Gogo se duerme en su lugar y ya no se corre. Falta verlo en iPhone.
- [x] MX-61: Gogo se asoma por su lateral y luego se duerme ahí. Falta verlo en iPhone.
- [x] MX-62: Gogo no se reinicia al cambiar de pestaña. Falta verlo en iPhone.
- [x] MX-63: aviso de cambio de mes, opiniones de la beta y ajustes de Apple.
- [x] MX-64: correo de contacto en textos legales y opiniones de la beta.
- [x] MX-65: sin franja blanca arriba en la web. Confirmado en iPhone.
- [x] MX-66: beneficios de comunas y telefonía ampliados.
- [x] MX-67: doce comunas más, Gtd, Telsur y Mundo.
- [x] MX-68: tu comuna en Inicio y ventanas más livianas.
- [x] MX-69: Mi ahorro, Mis beneficios e Inicio más livianos.
- [x] MX-70: Ficha, Mi cuenta y Favoritos más livianos.
- [x] MX-71: Logos de los 17 bancos y tarjetas con el mismo estilo.
- [x] MX-72: Lista oficial de Banco de Chile al publicar y aviso de catálogo incompleto. Pendiente: primera lectura real en el PC del fundador.
- [x] MX-73: Fase 1 de la auditoría: botón atrás, carga sin saltos, estados accesibles, errores por campo, deshacer, tema del teléfono y textos.
- [x] MX-74: Tarjeta Cencosud Scotiabank con logo y 75 descuentos oficiales; casi todos vencen el 31/12/2026.
- [x] MX-75: Web de computador: encabezado desde arriba, mejor uso del ancho y Inicio alineado.
- [x] MX-76: Web de computador: Mi billetera con tarjetas y descuentos a la vez, y las demás pantallas a dos columnas.
- [x] MX-77: Web de computador: Inicio, Favoritos, Mi ahorro y Mi cuenta aprovechan el ancho con contenido útil.
- [x] MX-78: «Lo mejor de hoy» no destaca salud ni dental; Mis beneficios en grilla en computador.
- [x] MX-79: Inicio, billetera y Mis beneficios muestran primero lo útil hoy, variando rubros.
- [x] MX-80: Actualización diaria automática en Windows con `automatico.cmd activar`. Falta encenderla y confirmar la primera pasada.
- [x] MX-81: «No me funcionó» en cada ficha y lectura automática de Cencosud. Falta confirmar la primera lectura en Windows.
- [x] MX-82: Billetera de computador con descuentos por banco, comuna y compañía al lado de sus tarjetas, y logos de telefonía.
- [x] MX-83: Billetera de computador sin «Mañana se suman»; sigue en Agenda.
- [x] MX-84: Guardar y recuperar copia; «Subir» y «Bajar» dentro del panel del banco.
- [x] MX-85: Cuentas opcionales con correo y Google en la beta gratis, encendidas el 28/12/2026. Falta confirmar la prueba con cuentas reales.
- [x] MX-86: Avisos de la web con los colores de la apariencia.
- [x] MX-87: Portal de empresas y pestaña «Estadísticas» del administrador. Falta publicar servidor y web.
- [x] MX-88: Portal de empresas y panel del administrador con las apariencias de SaleGo. Falta publicar.
- [x] MX-89: Nueve promociones de enero de Rutpay, Scotiabank y Tenpo. Falta publicar. Pendiente: bases de Tenpo que no se pudieron abrir, MACHBANK y Mercado Pago.
- [ ] Volver a leer los convenios municipales antes del 26 de enero de 2027. Vitacura exige iniciar sesión.
- [ ] Volver a leer Puerto Montt y Entel antes del 3 de enero: no publican fecha de término.
- [ ] Renovar los descuentos de enero desde el 1 de enero de 2027: casi todos terminan el 31 de diciembre.
- [ ] Cargar las promociones de enero de Scotiabank, BancoEstado, MACHBANK, Tenpo y Mercado Pago. Al 26/12 aún no estaban publicadas; revisar el 2 de enero.

**Propuesta Gogo (pendiente de aprobación):** ampliar Emotions y Coach tras validar MX-43. Mensajes discretos, datos verificados, sin incentivo a gastar.

**Urgente:** ejecutar `panel-empresas.cmd` ahora y otra vez el 2/01/2027 para renovar los descuentos de los bancos distintos de Bci. Bci se actualiza solo.

1. [ ] Probar MX-30 en iPhone: eliminación de una cuenta de prueba.
2. [ ] Antes del lanzamiento, borrar la empresa de prueba para no ocupar un cupo gratuito.
3. [ ] Definir los planes de comercios como compras de Apple y Google. El modo tienda ya oculta el portal externo y los planes simulados.
4. [ ] Decidir el nombre en las tiendas: ya existen otras apps llamadas «Salego». Revisar la marca antes de invertir en publicidad. Identificador elegido: `app.salego.mobile`.
5. [ ] Pagar la cuenta de Apple e inscribirse en su programa para pequeños negocios.
6. [ ] Integrar los pagos de Apple y Google para SaleGo Plus.
7. [ ] Completar los datos del responsable, revisar con un abogado y publicar la política de privacidad y los términos de uso. Necesario antes de recibir datos de comercios reales.
8. [ ] Eliminación de cuenta con Google: lista en la web (MX-85); falta en la app de iPhone y Android.
9. [ ] Crear una clave de Google Maps para Android antes de publicar en Google Play.

## Atención

- `fix/salego70-plus-1990` todavía muestra $2.990 en `site/analytics694.js`. Corregirlo antes de publicar desde esa rama.
- No registrar claves ni contraseñas en este repositorio: es público.

