# SaleGo 6.9.3 · Contraste de fuentes

Ejecutar `python scripts/cross693.py > /tmp/cross693.json` desde la raíz.
El informe reúne cada ficha bancaria, la evidencia comercial disponible,
las fechas y las diferencias por campo. Usa el día de Santiago.
Las coincidencias son de transcripciones revisadas manualmente. El proceso
no descarga páginas, certifica elegibilidad ni cambia la vigencia.

## Incorporar evidencia

1. Abrir las bases del banco y del comercio para la misma campaña y tarjeta.
   Registrar el dominio exacto del comercio en DOMAINS tras comprobar su titularidad.
2. En data/comercios693.json usar el ID de oferta, URL directa HTTPS, fecha checked,
   nota y conditions con los campos comerciales comprobados en la segunda fuente.
   Mantener la representación del catálogo, incluido el orden de las listas.
   Omitir datos desconocidos. Nunca copiar las condiciones del banco para llenar vacíos.
3. Revisar cada diferencia. Una URL común puede representar variantes válidas.
   Los avisos del catálogo general no eliminan fichas ni renuevan checked.
4. Para Plan Océano usar exclusivamente site/campanas693.json. Exigir revisión
   de ambas fuentes el mismo día, contrato validate_restricted_campaign,
   contraste completo y sin duplicados. Retirar las campañas antes de que caduque
   la revisión de siete días. La validación detiene la publicación ante errores.
   Mis bancos filtra localmente por banco, plan, tarjeta y día. Nunca guardar códigos.

## Revisión del 15 de diciembre de 2026

Base 587780f. El archivo de 294 ofertas coincidió con GitHub Pages.
Los suplementos agregan 44. Las dos fichas de Tenpo para Temu comparten
URL y distinguen usuarios nuevos y antiguos. No se fusionan.

La página de Dunkin’ indica 2025 para Banco de Chile. La ficha del banco
y Big 5 redirigieron en bucle, al igual que La Sociedad. Se mantiene la
discrepancia sin atribuir a Chile el tope de Bci. El enlace del comercio
a https://www.bci.cl/beneficios/beneficios/descuentos-dunkin-donuts
respondió 404. No se incorporó ese descuento.
