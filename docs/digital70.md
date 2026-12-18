# SaleGo Chile 7.0 · Bancos digitales y retail

Revisión del 18 de diciembre de 2026 sobre `8c95395`. La rama integra **170 beneficios nuevos** de seis emisores. Los 170 terminan el **31 de diciembre de 2026**, sujetos a disponibilidad, fondos, horarios y condiciones de cada ficha. Revisar nuevamente al publicar. El control automático usa la fecha de corte para poder reproducir la auditoría.

[JSON revisado](../data/digital70_reviewed.json) · [Cola de investigación](../data/digital70_pending.json)

| Emisor y fuente oficial | Revisados | Pendientes | Alcance y decisión |
|---|---:|---:|---|
| [Banco Falabella y CMR](https://www.bancofalabella.cl/descuentos/todos) | 96 | 161 | Calendario activo, medios de pago, región, pasos y condiciones legales al pie de cada ficha. Nueve exclusivas Elite. Se reservan fichas con diferencias de canal, día, canjes y ofertas aún sin conciliar. |
| [Cencosud Scotiabank](https://www.tarjetacencosud.cl/publico/beneficios/landing/la-ruta-del-sabor) | 56 | 10 | Se agruparon 64 bloques legales por comercio, días y tarjeta. Seis ofertas Black. Revisar otras campañas del [portal](https://www.tarjetacencosud.cl/publico/beneficios/landing/inicio). |
| [MACHBANK](https://bases.somosmach.com/hc/es/sections/47181510606605-Campa%C3%B1as-Diciembre-2026) | 10 | 5 | Bases de tarjeta, PedidosYa y cashback de diciembre. Se excluyeron las dos variantes de McDonald’s ya presentes. Se verificó Starbucks en las bases y en el portal. |
| [Lider Bci](https://www.liderbci.cl/descuentos) | 5 | 0 | Términos individuales, topes, cupones, stock y condiciones de contratación. |
| [Prex Chile](https://www.prexcard.cl/promociones) | 2 | 41 | Transferencias y HolaSIM. Pax presenta dos porcentajes distintos. Se apartaron asistencia y locales en Brasil. |
| [Copec Pay](https://copecpay.cl/beneficios/) | 1 | 2 | Rappi solo para primera orden en esta ficha. Diferencias de mínimo en Papa Johns y de segmentación en Mercado Libre. |
| [Tenpo](https://www.tenpo.cl/beneficios) | 0 | 8 | Seis fichas ya publicadas. Otras mezclan meses o requieren confirmación en app. Dos PDF del [índice legal](https://www.tenpo.cl/bases) devolvieron 403. |
| [Banco Ripley](https://www.bancoripley.cl/beneficios-y-promociones) | 0 | 2 | Portal dinámico sin condiciones legibles. Pendientes transporte y [Ripley Puntos Go](https://ripleypuntosgo.cl/home). |
| [Mercado Pago](https://www.mercadopago.cl/beneficios) | 0 | 1 | HTTP 403 en beneficios y ayuda. Se necesita una fuente propia accesible. |
| **Total** | **170** | **230** | Los pendientes son pistas de investigación, incluidos portales y variantes. |

## Lectura de los datos

La extracción de fichas y cláusulas fue automatizada con revisión selectiva de diferencias. Cada registro remite en `url` al detalle o al documento colectivo, localizable por comercio. Las condiciones en `terms` conservan restricciones locales y de canal. No se comprobaron compras, stock real ni elegibilidad personal. El alcance no es exhaustivo.

- Se identificaron 167 descuentos directos, un cashback del 0,50% con abono diferido, un precio preferente y una exención de comisión. No se acreditaron nuevas acumulaciones de puntos. La misión Tenpesos de noviembre quedó fuera.
- El cupón es un mecanismo de acceso. Hay 20 registros con `coupon_required`. Cuando existe, `coupon_scope` lo limita al canal en línea o a la opción del 20% de HolaSIM. `first_purchase` marca primera orden y `required_plan` distingue Black y Elite. Las combinaciones de tarjeta y tasa figuran en `rate_conditions` y `terms`.
- `days` usa domingo 0. `valid_from` es el inicio contractual conocido. Cuando falta, `start` usa la fecha de revisión. Los valores nulos indican falta de dato estructurado. Solo `cap_status=sin_tope` confirma expresamente ausencia de tope monetario. Pueden existir límites de uso. `coverage` resume el ámbito y las direcciones o excepciones constan en las condiciones.
## Integración en la aplicación

La aplicación carga [digital70.json](../site/digital70.json) junto con los tres catálogos base. La actualización omite las fichas vencidas y mantiene la copia completa anterior si falla una descarga. El calendario usa las fechas y días de cada oferta. El suplemento se genera desde el lote revisado mediante `python3 scripts/digital70.py --write`. La prueba de integridad comprueba que ambas versiones coincidan. Los pendientes quedan fuera de la aplicación.

Las 15 restricciones Black y Elite son categorías de tarjeta. La versión para la app las indica en `card_tier` y en el texto visible de la tarjeta. No se presupone que el usuario tenga ese producto. Se mantiene el filtro de planes de cuenta existente. Las condiciones incorporan cobertura, cupones y primera compra. La calculadora, el comparador, el asistente y las recomendaciones no estiman automáticamente el ahorro de estas fichas.

## Validación reproducible

Desde la raíz, con Python 3 y sin red, ejecutar

```sh
python3 scripts/digital70.py
python3 -m unittest discover -s scripts -p 'test_digital70.py' -v
python3 -m unittest discover -s scripts -p 'test_integrity68.py' -v
```

La base contiene 338 registros entre ofertas, expansión Itaú y Tenpo. La combinación suma 508 sin errores estructurales. Se contrastan ID, URL normalizada y coincidencias de emisor y comercio con fechas, días y canales superpuestos. Los documentos colectivos admiten comercios distintos. El control no detecta todos los alias comerciales.

El validador general advierte tres URL compartidas (una preexistente y dos documentos colectivos) y una coincidencia comercial. Santa Brasa tiene tres aplicaciones distintas del 40% con tope de $40.000 por cuenta o tarjeta. Los jueves aplica en Cenco Costanera y Alto Las Condes, los martes en Viña del Mar y los sábados en Concón. Las tres pasan la comparación por día.
