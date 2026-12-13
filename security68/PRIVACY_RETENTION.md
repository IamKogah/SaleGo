# SaleGo 6.8 — Retención y cierre de cuentas

## Alcance
- El cierre completado elimina valores de Cloud Sync, dispositivos de Smart Push, plan y rol propios, datos locales accesibles y la identidad de acceso. Se conserva el marcador de cierre.
- El emisor mantiene deduplicación por hash del endpoint, con fechas y eventos que pueden incluir identificadores de ofertas. No se debe tratar ese hash como anonimización.
- En 6.8 se depuran eventos con fecha anterior a 30 días y entradas inválidas al procesar dispositivos elegibles en modo send; se conservan vencimientos futuros hasta 14 días para evitar avisos duplicados. No es una garantía de caducidad para documentos inactivos.
- No se habilitan listados ni borrados de estado interno para clientes ni se añaden permisos al emisor. No se activa TTL de Firestore ni un servicio de pago.
- Una revocación concurrente puede ocurrir después de la última comprobación de suscripción; la entrega real no está garantizada ni puede retirarse un aviso ya aceptado por el servicio push.

## Limpieza administrativa pendiente
Con acceso autorizado a Firebase Console, inventariar los documentos d_ de salegoPushState62 y las suscripciones salegoPush62. Comparar localmente el SHA-256 hexadecimal del endpoint exacto de cada suscripción con el sufijo del identificador de estado, sin exportar endpoints o hashes a GitHub, logs o terceros. Revisar los registros sin suscripción vigente y su antigüedad; no borrar por prefijo, no borrar el documento catalog y no borrar reservas actuales. Pausar envíos durante la revisión y confirmar de nuevo la ausencia de suscripción antes de cada eliminación administrativa autorizada. Registrar únicamente recuentos agregados. Revisar aparte los registros de revisiones administrativas y la necesidad del marcador de cierre. No eliminar marcadores mientras sean necesarios para prevenir reapertura. No se ha ejecutado esta limpieza contra producción.

## Despliegue
Validar la versión exacta de las reglas candidatas en emulador. La copia pública usa sender-fixture y no debe publicarse directamente en Firebase. Conservar el identificador de emisor real que ya existe en las reglas de producción, verificar el diff y guardar una copia privada de las reglas previas. Publicar reglas antes del cliente que depende de la limpieza de plan/rol, previa autorización. Probar con cuenta desechable y verificar los datos antes de usar una cuenta real. Mantener el proyecto Spark.
