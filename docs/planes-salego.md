# SaleGo · Membresías de la beta privada

Candidata sobre #77, sin cobros por defecto. Mi cuenta → Planes y suscripciones. Free conserva todas las funciones actuales. Personas Plus agrega la agenda semanal de favoritos por $2.990 CLP al mes. Negocios Plus permite 3 descuentos simultáneos por $9.990 y Premium 10 por $19.990. Los cupos son de prueba e incluyen solicitudes pendientes y publicaciones sin vencer. El piloto Firebase permanece independiente.

## Preparación en un entorno aislado

1. Crear D1 de pruebas y aplicar `beta-access/memberships.sql`. En una copia de la configuración de integración, conservar el acceso privado y añadir los siguientes campos con el ID real de pruebas.

```json
{
  "d1_databases": [{"binding":"SALEGO_DB","database_name":"salego-planes-test","database_id":"REEMPLAZAR"}],
  "triggers": {"crons":["*/5 * * * *"]}
}
```

2. Configurar `SALEGO_REVIEWER_ID` como texto con el ID numérico de GitHub de un revisor autorizado en la lista beta. Mantener estables el origen y la clave de sesión, que determinan el identificador del propietario. Antes de rotarlos o cambiar de autenticación se necesita migrar la identidad para conservar acceso y cancelación.
3. Cargar `MP_ACCESS_TOKEN` de prueba como secreto del Worker. Usar `MP_SUBSCRIPTIONS=enabled` solo en el ensayo controlado. Sin D1, token o bandera se ve la vista previa y se guardan borradores locales. Desactivar la bandera no cancela contratos ya abiertos y detiene la conciliación. No usar el publicador anterior para habilitar este servicio.
4. Comprobar el dominio del checkout chileno, el retorno a la beta y las respuestas reales con cuentas de prueba independientes. Ensayar pendiente, rechazo, aprobación, renovación, reembolso, cancelación y sesión vencida. Validar la tarea programada y el acceso a la cancelación antes de aceptar clientes.

## Datos y operación

- `memberships` mantiene un contrato actual por perfil y público. El servidor fija importe y frecuencia, envía el correo al proveedor y guarda referencia, ID de contrato, estado y cobertura. El cliente nunca recibe el token. La URL de retorno solo solicita comprobar el estado. Ante un alta incierta se conserva `creating`. Buscar la referencia externa en Mercado Pago y conciliarla manualmente antes de permitir otro intento.
- El Worker consulta el contrato y sus cuotas al volver, al actualizar y por cron en lotes de 15. Solo una cuota procesada con pago aprobado, moneda, importe y contrato coincidentes da acceso durante un mes calendario desde el débito, ajustado al último día en UTC. La cancelación conserva el período pagado. Sin webhooks, puede haber demora. Antes de escalar, incorporar notificaciones verificadas, historial de cobros, control de frecuencia y manejo operativo de errores y contracargos.
- `promotions` registra negocio, lugar, porcentaje, condiciones, fechas de Chile, propietario, contrato y estado. `merchant-draft` permanece en el navegador. En Mi cuenta otro revisor comprueba identidad comercial, autorización y condiciones antes de publicar. El formulario no verifica representación legal. Comercios muestra solo publicaciones vigentes con cobertura pagada. Retirar las quita de inmediato. Un nuevo contrato requiere volver a enviarlas.
- Pruebas locales con Node 24 y SQLite mediante `node --test beta-access/*.test.mjs security68/*.test.cjs`. Los pagos de las pruebas están simulados.
