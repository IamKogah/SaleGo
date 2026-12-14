# Smart Pharmacy 6.9

Simulador exclusivamente manual en Mi ahorro. No agrega promociones al catálogo ni recomienda medicamentos. No guarda datos de productos, recetas, salud o tarjeta.

- Total objetivo: nueva rebaja = máximo(0, precio original elegible × porcentaje objetivo − rebajas previas).
- Adicional: nueva rebaja = subtotal elegible ya rebajado × porcentaje adicional.
- En ambos casos se limita la nueva rebaja por el tope o saldo restante confirmado y el subtotal; redondeo conservador a pesos enteros. El usuario indica si el mínimo aplica al precio original o al subtotal. Los cargos excluidos se suman sin descuento. Si el tope impide alcanzar el objetivo, se indica.
- El formulario exige confirmación de condiciones y bloquea topes desconocidos. Un cambio invalida la confirmación. No certifica elegibilidad ni aplica cupones.

Ejemplo: $20.000 elegibles, $4.000 de rebaja previa, objetivo 25% = $1.000 de rebaja nueva, pago $15.000 sin cargos. Si fuera 25% adicional, serían $4.000 de rebaja nueva y $12.000 de pago.

El comunicado de diciembre de Cruz Verde (https://masfoco.cruzverde.cl/front/com/comunicados/ver/12055, consultado 14-12-2026) distingue el complemento hasta 25% total. Cruz Verde permanece en data/chile69_cotidiano_pending.json, no en catálogo activo, hasta confirmar alcance, límites y vigencia de la variante aplicable. El ejemplo no supone que exista una oferta activa ni que todos los productos sean elegibles.

Sin cambios a Firebase, Smart Push o persistencia de cuenta. Pruebas unitarias y regresión WebKit.
