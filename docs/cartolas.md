# Importar cartolas en SaleGo

En Mi cuenta → Resumen financiero → Importar cartola puedes descargar un CSV de ejemplo. Usa una cuenta en pesos chilenos por archivo y fechas con año. Los datos del ejemplo son ficticios. Puedes cancelar la revisión sin registrarlos.

| Formato | Lectura |
|---|---|
| CSV, TXT o TSV | UTF-8 o Windows-1252, separador punto y coma, coma, tabulación o barra vertical |
| Excel XLSX | Primera hoja sin contraseña, con encabezados y montos en celdas separadas |
| PDF | Tabla de texto con encabezados por página y una línea por movimiento. No incluye OCR. La clave de apertura se usa solo en memoria |

Se buscan columnas de fecha, descripción y monto con signo, o columnas separadas de cargos y abonos. También se reconocen variantes como Glosa, Detalle, Débito, Crédito, RELEASE_DATE y NET_CREDIT_AMOUNT. Un máximo de 5 MB, 30 páginas y 500 movimientos por carga ayuda a acotar el trabajo en móviles. Los diseños bancarios varían. No se garantiza compatibilidad por entidad.

## Revisión y almacenamiento

- Los importes se expresan en pesos enteros. Se omiten fechas inválidas o futuras, montos ambiguos y filas que no se pueden identificar. Revisa la cantidad omitida y los totales contra la cartola antes de confirmar.
- Una coincidencia de fecha, tipo y monto es un posible duplicado, incluso entre comercios distintos. Se excluye por defecto. Las transferencias propias son una sugerencia que debes revisar. En PDF todos los movimientos requieren selección manual.
- La confirmación guarda una sola actualización de ahorro-v1 por perfil. Cada ingreso o compra lleva un batchId para deshacer el lote completo. Se guarda la descripción del movimiento, que puede contener información personal. No se guarda el archivo ni su contraseña. Evita dispositivos compartidos.
- Los pagos importados no acreditan descuentos reales. El cálculo potencial compara texto y fecha con el catálogo disponible, sin historial completo de promociones. El saldo mensual usa ingresos menos pagos netos.
- Para cambiar el tipo o rubro después de importar, deshaz el lote y vuelve a cargarlo. Comprueba las coincidencias con compras ya ingresadas manualmente.

## Dependencias locales

Los módulos de site/vendor/cartola se cargan bajo demanda desde el mismo origen. PDF.js usa su procesador en el hilo principal para conservar la política de la beta. Los módulos pdf.min.mjs y pdf.worker.min.mjs provienen de pdfjs-dist 5.4.624/build. El módulo excel.mjs usa read-excel-file 9.3.30 con fflate. Consulta LICENSE.txt para licencias y versiones. Para regenerar el paquete de Excel en un directorio temporal usa esbuild 0.28.2 con el punto de entrada siguiente y las opciones --bundle --minify --format=esm.

```js
export {readSheet} from "read-excel-file/universal-single-thread"
```

Las pruebas en security68/cartola696.test.cjs y security68/smart_browser69.py utilizan datos sintéticos. No añadas cartolas reales al repositorio.

## Mercado Pago Chile

Se reconocen los PDF con fecha de acreditación, tipo de movimiento, tipo de transacción, ID, moneda, monto de transacción, otros conceptos y nombre del comercio. Si falta el comercio se usa la descripción. Las referencias bancarias se utilizan en memoria para distinguir pagos iguales y no se guardan.

Se comparan los cargos y abonos con los débitos, depósitos y balances de la cartola. Si no cuadran, la importación se detiene. Sin resumen verificable hay que seleccionar cada fila. Si los totales cuadran, se sugieren movimientos y se dejan aparte traspasos, recargas, devoluciones y posibles duplicados. «Incluir todos salvo duplicados» suma también las recargas y devoluciones como abonos. Revisa esa selección antes de confirmar.
