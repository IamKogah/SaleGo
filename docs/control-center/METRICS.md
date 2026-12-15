# Métricas — SaleGo
Inicio: 2026-12-15. Sin mediciones confirmadas.
| Indicador | Real | Meta 30 días |
|---|---|---:|
| Usuarios reales | Sin medir | 100 |
| Activos semanales | Sin medir | 40 |
| Recurrentes | Sin medir | 25 |
| Opiniones | Sin medir | 20 |
| Interesados Plus | Sin medir | 10 |
| Seguidores Instagram | Sin medir | 200 |
| Gasto marketing CLP | Sin medir | 0 |
Codex documenta método y periodo de medición; Matías aporta métricas sociales y feedback agregado. Excluir bots y pruebas cuando sea posible. No guardar datos personales. ChatGPT revisa resultados y prioridades.

## Método propuesto para la beta

Periodo del 2026-12-15 al 2027-01-13 inclusive, hora de Santiago. Cortes al cierre del 2026-12-21, 2026-12-28, 2027-01-04 y 2027-01-13. Cada corte debe indicar fecha, ventana, fuente agregada y limitaciones. Conservar el historial.

- **Usuarios reales**. Contar participantes distintos que confirmen haber consultado una ficha en SaleGo durante el periodo. Una invitación o visita a Pages no prueba ese uso.
- **Activos semanales**. Contar participantes distintos con esa actividad en los últimos siete días, incluido el corte. No sumar ventanas semanales.
- **Recurrentes**. Contar una vez a quien confirme uso en dos días distintos del periodo.
- **Opiniones e interés Plus**. Separar participantes que dieron feedback de quienes expresaron interés explícito. Una persona puede figurar en ambos indicadores.
- **Instagram y gasto**. Registrar seguidores al cierre y gasto acumulado en CLP según las cifras agregadas del fundador.

Usar recuentos agregados del grupo beta, excluyendo pruebas internas y bots. Si la fuente no distingue personas únicas, mantener «Sin medir» para ese indicador. Anotar cobertura de respuestas y posibles sesgos. No subir listas, identificadores, mensajes ni capturas. Este método no instala telemetría.

## Analítica de producto · Piloto voluntario 2026-12-15

**Estado de datos reales**. Sin lote de participantes recibido. La tabla inicial sigue sin medir. Los ensayos automatizados no se incorporan a sus cifras. Este método complementa la confirmación humana de la beta. Sus recuentos de perfiles no equivalen a personas confirmadas.

### Participación y consulta privada

1. En la [web de SaleGo](https://iamkogah.github.io/SaleGo/) abrir Configuración → Analítica voluntaria. Aceptar la beta o activar solo para pruebas. La participación empieza desactivada. En localhost, automatizaciones WebDriver y otros orígenes solo se permite prueba. En la URL pública los evaluadores internos deben elegir pruebas.
2. Usar la aplicación. Para aportar datos, elegir Descargar mi resumen. Revisar el JSON antes de compartirlo voluntariamente por un canal privado acordado. No hay envíos automáticos. Nunca adjuntar archivos individuales a GitHub, a un PR o al Control Center.
3. El administrador entra por Mi cuenta → Smart Admin → Uso de SaleGo. Requiere correo verificado y el rol habilitado que ya valida SaleGo contra el servidor. Elegir Beta o Pruebas e importar el lote completo de la muestra. Se admiten hasta 200 archivos, 100 000 bytes por archivo y 5 MB en conjunto. Una mezcla de muestras o un archivo incompatible invalida el lote entero.
4. Cada importación reemplaza la vista anterior. Solo se muestran agregados. Al salir o vaciar el panel se descarta la vista. Los archivos descargados permanecen fuera de la aplicación. Guardarlos solo mientras se elabora el corte, en un dispositivo privado y protegido. Eliminarlos al cerrar el análisis. No publicar desgloses de grupos pequeños.
5. Al disponer de cifras reales, añadir un corte fechado mediante PR a este archivo. Indicar cobertura, informes actualizados, fuente, denominadores de retención, exclusiones y limitaciones. Mantener separadas las estimaciones de las respuestas verificadas por el fundador.

### Privacidad y alcance

Cada perfil local que acepta recibe una clave aleatoria de 128 bits, independiente de Firebase, y un resumen con tipo de muestra, fecha de aceptación, fecha de exportación, días de actividad y contadores acumulados. **Es seudónimo**. Los intereses o combinaciones de fichas pueden permitir reconocer a alguien. No incluye UID, correo, número o tipo de tarjeta, credenciales, ubicación, horas, IP, destinatario, texto de consulta ni URLs visitadas. El almacenamiento usa el aislamiento local de perfiles existente. No se añade a Cloud Sync ni a Smart Push.

El plazo máximo del piloto es de 90 días desde la aceptación. Al volver a leer el perfil tras el plazo, SaleGo descarta el registro y exige nueva aceptación. No hay borrado remoto de archivos entregados. Desactivar y borrar elimina el resumen local. Una nueva aceptación genera otra clave. El archivo carece de firma, por lo que su origen depende del proceso de recepción. No usarlo para pagos o decisiones individuales.

### Diccionario de métricas

Días civiles de America/Santiago. Ventanas inclusivas hasta hoy. El panel consolida un resumen por clave y conserva la versión acumulativa más reciente. Las copias idénticas no suman. Las versiones incompatibles se rechazan.

| Indicador | Cálculo |
|---|---|
| Únicos estimados | Claves con al menos un día de actividad en el lote vigente. Cambiar navegador, cuenta o reinstalar puede duplicar personas. Un perfil compartido puede subestimarlas. |
| Actividad | Interacción con un enlace o botón de la aplicación fuera de administración, cuenta y configuración, o un evento de producto instrumentado. Aceptar o descargar por sí solo no cuenta. |
| DAU, WAU, MAU | Claves distintas activas hoy, en 7 y en 30 días móviles. El gráfico diario cubre 14 días. |
| Nuevos hoy | Primer día de actividad registrado igual a hoy. No es fecha de registro de cuenta. |
| Retención D1, D7, D30 | Primera actividad + N días exactos. Numerador con actividad ese día, denominador de perfiles cuya exportación es posterior al día objetivo. Se agrupan las cohortes maduras. Sin denominador se muestra sin cohorte evaluable. |
| Bancos y categorías | Selecciones positivas en Mis bancos y filtro bancario. Categoría elegida mediante chip o filtro. Las repeticiones cuentan. |
| Descuentos visitados | Aperturas de detalle por identificador del catálogo publicado. Los gráficos muestran los diez primeros de cada dimensión. |
| Búsquedas sin resultados | Enter en el buscador de inicio, con texto y catálogo en directo, sin fichas visibles bajo los filtros actuales. No se conserva la consulta. |
| Salidas | Visitar comercio de una campaña y Fuente oficial de una ficha son indicadores separados. Un clic no implica compra. |
| Favoritos | Acciones de añadir y retirar por separado. No es el saldo histórico de favoritos. |
| Compartidos | Respuestas satisfactorias de Web Share desde una ficha pública en navegadores compatibles. No prueban recepción. Las cancelaciones no cuentan. |
| Interés Plus | Perfiles que eligen expresamente Me interesa SaleGo Plus. Una vez por clave. No supone contratación. |

Los eventos se acumulan desde el consentimiento de cada perfil. El panel no atribuye fechas individuales a esos contadores. Para un corte comparable pedir una exportación el mismo día a todo el grupo, incluidos quienes no regresaron a usar la aplicación. Si solo responden personas recurrentes, la retención tendrá sesgo al alza. Una ausencia de informes no demuestra ausencia de uso. No extrapolar a toda la audiencia.

### Infraestructura y validación

Consulta del 2026-12-15, antes de implementar. [Firebase Pricing](https://firebase.google.com/pricing) lista Analytics sin coste. [Cuotas de Firestore](https://firebase.google.com/docs/firestore/quotas) documenta una base gratuita por proyecto, 1 GiB almacenado, 50 000 lecturas, 20 000 escrituras y 20 000 eliminaciones por día, y 10 GiB de salida por mes. Son límites publicados, no una lectura de cuota restante del proyecto. No se vinculó Google Analytics ni se habilitaron servicios de pago. El módulo no añade operaciones Firestore. Se conserva la autorización existente de Smart Admin. La consolidación automática requeriría un canal de recepción autorizado.

Pruebas sintéticas con `node --test security68/analytics694.test.cjs` y `python security68/analytics694.py --webkit`. La versión local sin argumento usa Chromium. Nunca publicar los recuentos de estas sesiones como métricas de usuarios.
