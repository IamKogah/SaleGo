# SaleGo Partners 2.5 · Diseño de integración en Spark

Propuesta del Sprint 14, sin despliegue ni alta de servicios. Presupuesto adicional de $0 CLP. Antes de implementar, confirmar con el responsable de Partners el esquema, la titularidad de los datos y el proceso de baja. La versión 2.5 se trata como un contrato propuesto, aún sin validar con el sistema externo.

## Decisión

Comenzar con un intercambio de archivos JSON versionados, acotados y revisados manualmente en un entorno privado. La aplicación principal sigue leyendo únicamente su catálogo aprobado. Una caída de Partners no interrumpe la búsqueda, la caché, el comparador ni la cuenta de SaleGo. No introducir en el navegador tokens de terceros, claves de servicio, fórmulas privadas de proveedores ni credenciales de envío.

1. Un operador autorizado recibe el lote por un canal privado y comprueba su procedencia contra una identidad previamente acordada. No aceptar identificadores de organización declarados por el archivo como prueba de propiedad. Rechazar lotes sin procedencia comprobable.
2. Un validador local sin secretos ni red aplica una lista cerrada de campos, versión de contrato, tamaños y tipos. Tratar textos como datos. Rechazar HTML, binarios, esquemas desconocidos y enlaces ajenos a dominios aprobados. Ningún enlace se consulta automáticamente.
3. Registrar por organización, ID externo y revisión una huella SHA-256 del contenido normalizado. Igual versión y huella se procesa una vez. Igual versión con otro contenido queda en conflicto. Una revisión anterior no puede restaurar un beneficio retirado. La huella detecta cambios y la procedencia requiere verificación independiente.
4. Revisión comercial separada de la recepción. Contrastar con fuente bancaria, deduplicar por comercio, emisor, campaña, tarjeta, canal y variante, y enlazar grupos de límites. Exigir días, exclusiones, zona America/Santiago y fechas separadas de compra, canje, estadía y abono. Conservar inicio y topes desconocidos como nulos. No habilitar estimación, avisos o enero por inferencia.
5. Un revisor diferente del remitente autoriza una versión inmutable. Generar solo campos públicos, ejecutar control de frescura, cuarentenas y regresión en staging. Registrar versión, origen, hash, revisión y decisión. Un retiro conserva el historial y los favoritos sin reactivar promociones. Ningún lote tiene acceso directo a producción o al emisor de Push.

## Opción posterior con cuenta de socio

Solo si se aprueba el piloto, usar Firebase Authentication y la base Firestore existente con rutas nuevas y aisladas. Probar en emuladores antes de considerar cambios de reglas. El siguiente esquema no existe en producción.

| Ruta propuesta | Permisos mínimos |
|---|---|
| partners/{org}/members/{uid} | Alta y revocación por operador autorizado. Lectura propia limitada. Nunca autoasignación. |
| partners/{org}/submissions/{id} | Solo crear borrador propio con identidad verificada y membresía activa. Lectura limitada a su organización y ámbito. Revisiones inmutables. |
| partnerReviews/{id} | Solo revisor autorizado. El remitente no aprueba sus propuestas. Sin acceso desde el cliente de consumo. |
| Catálogo de SaleGo | Solo importación revisada por el proceso existente. Ningún permiso de escritura para socios. |

Denegar por defecto. Validar dueño, organización, estado de cuenta y campos permitidos al escribir. Comprobar el estado posterior con getAfter en operaciones atómicas. Exigir consultas acotadas y filtros de organización compatibles con reglas. La pertenencia a Partners no concede Smart Admin, Plus, acceso a salegoSync ni acceso a suscripciones, métricas individuales o identidad del emisor. No exportar tarjetas, favoritos, ubicaciones, correos ni datos de clientes. Definir retención y borrado antes de recibir datos reales. Los SDK de servidor omiten las reglas de Firestore, por lo que esta propuesta no entrega credenciales administrativas a Partners.

## Coste y alternativas

| Alternativa | Evaluación |
|---|---|
| JSON local revisado | Recomendada para el piloto. Cero lecturas adicionales en Firestore. Requiere control humano y custodia de evidencias. |
| Firestore y Auth en Spark | Posible segunda etapa. El cupo gratuito de una base incluye 1 GiB, 50.000 lecturas, 20.000 escrituras y 20.000 eliminaciones diarias. Es compartido con la aplicación. Contar accesos de reglas, reintentos y lecturas de pertenencia. No asumir capacidad libre. |
| Cloudflare Workers Free | Posible adaptador futuro sujeto a límites de CPU y 100.000 solicitudes diarias en el plan gratuito. Añade otro perímetro de identidad y gestión de secretos. Sin alta. |
| Supabase Free | Permite SQL y políticas por fila. Incluye 500 MB por base y pausa por inactividad de una semana. Exige otro proveedor, aislamiento y recuperación. Sin alta. |

No vincular facturación ni depender de Cloud Functions, Storage, extensiones o infraestructura que requiera Blaze. Antes de abrir un piloto conectado, medir consumo real y reservar capacidad para usuarios. Si no se conoce el margen, no abrir escrituras. Evitar listeners permanentes, usar paginación y limitar lotes. Las reglas no garantizan por sí solas una cuota diaria global. Si hay saturación o fallo de permisos, detener importaciones y mantener la última versión comercialmente válida. No reintentar indefinidamente.

## Criterios de aceptación y recuperación

Probar con organizaciones A y B en emulación. Denegar lecturas cruzadas, roles revocados, cuentas cerradas, lotes repetidos o alterados, autoaprobación, campos inesperados y operaciones que combinen baja con escritura. Comprobar que un socio no pueda obtener Plus, activar Push ni ver datos de sincronización. Simular corte de red, cuota agotada y campaña vencida. Comparar el catálogo resultante contra el anterior y revisar el listado de diferencias.

Para recuperar, suspender la importación, revocar la membresía afectada, aislar el lote y restaurar el manifiesto firmado o aprobado anterior tras comprobar frescura, revocaciones y cuarentenas. Cambiar versión de caché y ejecutar la regresión antes de reabrir. Sin cambios en cuentas de consumidores.

Fuentes consultadas el 16/12/2026. Revisar límites al iniciar el piloto.

- [Planes Firebase](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) y [cuotas de Firestore](https://firebase.google.com/docs/firestore/quotas)
- [Reglas y operaciones atómicas](https://firebase.google.com/docs/firestore/security/rules-conditions)
- [Límites de Workers](https://developers.cloudflare.com/workers/platform/limits/) y [Supabase Free](https://supabase.com/pricing)

## Sprint 15 · Ensayo de canje

[Resultados y reproducción](SPRINT15.md). El emulador dedicado modela derechos de prueba preemitidos y recibos inmutables separados por organización. Cada transacción lee el recibo y solo lo crea si todavía no existe. La regla de creación exige operador verificado activo, concesión habilitada, intervalo válido según hora de servidor e identidad del autor. No se permite a operadores emitir derechos ni modificar recibos. Ante respuesta perdida, consultar el mismo identificador y no entregar dos veces. Un ID de canje no resuelve por sí solo la emisión duplicada de derechos distintos para una persona. Las reglas de ensayo no deben desplegarse ni mezclarse con las bancarias.

El piloto no prueba garantías de facturación, fraude o disponibilidad. Con presupuesto de $0 CLP se mantiene exclusivamente en el emulador. La alternativa para recopilar propuestas comerciales sigue siendo el intercambio privado de lotes revisados sin pagos ni canjes.
