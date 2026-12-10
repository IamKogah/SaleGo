# SaleGo 4.0 — inicio desde cero

## Probar
Abre site/index.html en un navegador. Incluye el catálogo inicial de siete promociones heredadas de 2.0; sus condiciones no se verificaron todas nuevamente. No es una conexión a internet. Los favoritos y ahorros son locales.

## Publicar y activar la actualización diaria
1. Descomprime este ZIP. Crea una cuenta en https://github.com/signup y un repositorio público vacío llamado salego (rama main). No publiques datos privados.
2. Sube el contenido de esta carpeta (no la carpeta exterior). Deben aparecer `site`, `data`, `scripts` y `.github/workflows/radar.yml`. Si el cargador no incluye la carpeta oculta `.github`, crea un archivo nuevo con el nombre `.github/workflows/radar.yml` y pega exactamente su contenido.
3. En Settings > Pages > Build and deployment > Source elige GitHub Actions. En Settings > Actions > General permite los workflows y el permiso de escritura si está disponible y es necesario. El workflow declara sus permisos explícitamente.
4. En Actions selecciona SaleGo diario y publicación > Run workflow > main > Run workflow. Consulta los logs. Si falla, no asumas que hay ofertas nuevas. La publicación se hace en el entorno github-pages; puede requerir aprobación inicial.
5. Abre la URL indicada por Settings > Pages. En el móvil, Chrome o Safari permiten añadirla a la pantalla de inicio. No es una app de tienda nativa.
6. El flujo se programa diariamente a las 10:17 UTC (07:17 o 06:17 según horario chileno). GitHub puede retrasar o desactivar la programación en repositorios inactivos. Puedes ejecutarlo manualmente.

## Qué hace el robot y qué no hace
- Lee portales públicos de BancoEstado, Santander y Bci únicamente cuando robots.txt permite el acceso. No sigue redirecciones ni inicia sesiones. Respeta una pausa de dos segundos por dominio. Antes de usarlo comercialmente verifica términos de uso, límites y permisos; robots.txt no es una licencia de reutilización.
- Detecta enlaces compatibles en HTML y revisa hasta 12 candidatos por banco al día, además de los aprobados. No interpreta contenido que solo aparece por JavaScript, APIs privadas ni PDF. No garantiza descubrir todos los descuentos.
- Registra huellas de texto, resultados y errores en data/radar.sqlite3. El archivo site/ofertas.json es la copia pública. Los cambios y nuevos enlaces quedan en data/pendientes.json. No se inventan fechas, tasas o condiciones.
- Solo publica automáticamente ofertas aprobadas cuya página conserve la huella revisada y haya sido consultada con éxito ese día. Si cambia o falla una fuente, las ofertas aprobadas afectadas se ocultan hasta una nueva comprobación/revisión. Los siete registros iniciales sin huella tienen una tolerancia máxima de tres días desde su revisión manual y se retiran antes si se obtiene una huella pendiente. Los vencidos se excluyen. Puede quedar el catálogo vacío: es preferible a publicar descuentos incorrectos.
- La huella cubre texto visible completo, por lo que cambios irrelevantes del portal pueden exigir una nueva revisión. No garantiza stock ni cupos.

## Aprobar una promoción nueva (paso manual necesario)
1. En GitHub abre data/pendientes.json y copia la URL y el hash de un candidato.
2. Abre esa URL oficial y comprueba comercio, banco, descuento, fecha inicial y final, días, tarjetas, topes y condiciones. Si falta un dato esencial no publiques la oferta.
3. Edita data/aprobadas.json. Usa un registro existente como modelo; asigna id único, name, bank, category, discount, card, start, end, terms, url, checked (fecha ISO AAAA-MM-DD), y añade `"review_hash": "HASH_COPIADO"`. Los días opcionales usan 0=domingo ... 6=sábado; dates es lista opcional de fechas exactas. No inventes fechas. Para actualizaciones conserva el id; para excluir elimina el registro. Usa términos resumidos propios.
4. Guarda los cambios en main. El workflow se vuelve a ejecutar. Si la huella ya cambió no publicará el registro. Revisa Ajustes en la web y los logs del workflow.

## Desarrollo local opcional
Instala Python 3.11+ desde python.org. Desde la carpeta del proyecto ejecuta `python -m unittest discover -s scripts -v` y `python scripts/actualizar.py`. Luego `python -m http.server 8000 --directory site` y abre http://localhost:8000. El robot necesita internet y acceso permitido a los bancos.

## Estado de pruebas
Prueba automatizada con HTML simulado: descubrimiento, publicación de oferta aprobada, cambio de huella y vencimiento. La conexión directa a bancos no estaba disponible durante la creación; no se verificó la ejecución real ni el despliegue de GitHub. El catálogo inicial es el de 2.0. La base SQLite inicial contiene el esquema y los registros iniciales. No hay cuentas, notificaciones, servidor propio ni sincronización de favoritos. No requiere API de OpenAI.
