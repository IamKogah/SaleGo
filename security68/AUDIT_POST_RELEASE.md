# SaleGo 6.8 — Auditoría pospublicación (2026-12-13)

## Evidencia y alcance
- Lanzamiento fusionado mediante [PR #1](https://github.com/IamKogah/SaleGo/pull/1); [despliegue](https://github.com/IamKogah/SaleGo/actions/runs/49170738782) exitoso.
- [305 pruebas automatizadas](https://github.com/IamKogah/SaleGo/actions/runs/49168826364): 8 monitor, 5 integración, 96 regresión de catálogo, 22 Smart Push, 87 emulador base y 87 candidato. [Validación visual](https://github.com/IamKogah/SaleGo/actions/runs/49168826281) en Chromium móvil y escritorio; no sustituye pruebas de entrega real, otros navegadores ni service worker offline.
- Reglas de producción publicadas según confirmación del propietario. Capturas privadas muestran cuenta de prueba ausente de Authentication, marcador cerrado sin values y ausencia visible del UID cerrado en dispositivos, planes y roles. El rol y plan existentes se conservaron. No se documentan identidades, credenciales ni endpoints. La ausencia de un plan/rol no demuestra que hubiese uno asignado antes del cierre.
- Plan Spark visible en consola. No se ha modificado el plan ni se han borrado documentos manualmente.

## Dependencias
Informe npm de la ejecución 49168826364 (artefacto auditoria-security68): 0 críticas, 0 altas, 14 moderadas; 718 dependencias de desarrollo y 1 entrada prod según metadata de npm. Las 14 entradas afectadas derivan de seis avisos:
- OpenTelemetry Core: GHSA-8988-4f7v-96qf.
- Glob: GHSA-3g3m-2fjr-6pw4 y GHSA-c6wh-w8c3-cv3g.
- Minimatch: GHSA-g3hv-75wg-m249 y GHSA-c859-jr93-m5j4.
- UUID: GHSA-w5hq-g745-h8pq.
La mayoría de las propuestas de npm implican cambiar firebase-tools 15.39.0 a 14.23.0 (cambio mayor). No usar npm audit fix --force. Probar cualquier actualización de lockfile en rama aislada, con npm ci --engine-strict, auditoría y suite completa antes de decidir. El informe solo cubre security68, no el SDK del navegador, Python de producción ni el resto de la cadena de suministro. No se declara ausencia general de vulnerabilidades.

## Smart Push
En las capturas del propietario: dos documentos de suscripción, dos documentos de estado d_ y un catalog. Ambos estados muestran events vacío, testDay del día de revisión y una clave vacía con fecha. El código publicado (blob 72914d3ceba1a3729966e8170f689b4a9b859cd5) usa day o testDay; no se ha identificado el origen de la clave vacía. No convertirla a day ni suprimirla automáticamente; podría afectar la deduplicación. No borrar catalog ni estados activos. La coincidencia en cantidades no prueba correspondencia. Comparar localmente SHA-256 del endpoint exacto con los IDs d_, registrar solo recuentos y revisar cualquier huérfano antes de una eliminación autorizada. No se ha accedido directamente a Firestore ni verificado esa correspondencia. Ver PRIVACY_RETENTION.md.

## Decisión y siguientes controles
Mantener 6.8 estable. No cambiar permisos, secretos, reglas ni código de producción durante esta revisión. Pendientes: conciliación de estado/suscripciones, origen de la clave vacía, mitigación de dependencias de pruebas, auditoría separada de dependencias de producción y comprobación de retención histórica a largo plazo. Evitar publicar identificadores o capturas sensibles. Este documento es evidencia de alcance limitado, no certificación de seguridad integral.

## Experimento de dependencias (2026-12-13)
[Run 49173663623](https://github.com/IamKogah/SaleGo/actions/runs/49173663623): 305/305 en cada variante, 14 moderadas, 0 altas/críticas en ambas. La actualización dentro de los mayores existentes conserva firebase 13.5.0, firebase-tools 15.39.0 y rules-unit-testing 6.0.0. No se acepta el cambio: no mejora el riesgo. Se mantiene el lockfile validado. No forzar downgrade ni suprimir avisos. El emulador advierte que la futura versión mayor 16 requerirá Java 25; evaluar por separado antes de migrar.

El propietario indicó que completó el verificador local de conciliación; se interpreta como coincidencia 2/2, no se ha recibido el resultado numérico visible ni comprobado directamente. No se autoriza borrar registros. El origen de la clave vacía sigue sin demostrarse; no cambiar deduplicación en producción por hipótesis.

## Auditoría Python de Smart Push (2026-12-13)
- [Inicial](https://github.com/IamKogah/SaleGo/actions/runs/49174108179): 20 paquetes, 2 hallazgos, 0 omitidos.
- [Identificación](https://github.com/IamKogah/SaleGo/actions/runs/49174419627): requests 2.32.5, el mismo PYSEC-2026-2275 / CVE-2026-25645 / GHSA-gc5v-m9x4-r6x2 aparece dos veces; corrección desde 2.33.0.
- [Candidato](https://github.com/IamKogah/SaleGo/actions/runs/49174429490), commit 133787c4649f1e56bad0b057eac97668525e27f1: requests 2.34.2, 20 paquetes auditados, 0 vulnerabilidades conocidas detectadas, 0 omitidos; 22 pruebas Smart Push y simulación dry aprobadas. [Regresión](https://github.com/IamKogah/SaleGo/actions/runs/49174429530): 305/305 en cada configuración. npm mantiene 14 moderadas. El resultado Python corresponde al conjunto resuelto en CI en esa fecha; no garantiza futuros cambios transitivos ni envío real. Se recomienda publicar únicamente el cambio de requests mediante PR específico, con aprobación del propietario. No se ha publicado aún.

## Producción y optimización npm (2026-12-13)
- [PR #2](https://github.com/IamKogah/SaleGo/pull/2) fusionado con autorización del propietario; commit ca167e9ff20b77d3fe574a163849fdd0c2d8848a, Requests 2.34.2 confirmado en main.
- [Dry de producción](https://github.com/IamKogah/SaleGo/actions/runs/49178382487): 22 pruebas, 259 registros, sin envíos. [Test](https://github.com/IamKogah/SaleGo/actions/runs/49178535906): 2 dispositivos con reserva diaria existente, 0 nuevos envíos; no confirma recepción. No borrar reservas para forzar la prueba.
- [Experimento npm](https://github.com/IamKogah/SaleGo/actions/runs/49178920197): 305/305 por variante, baseline 14 moderadas, audit fix no forzado 13, overrides selectivos 11, 0 altas/críticas en todas. Los overrides cruzan versiones mayores de dependencias transitivas y requieren evaluación adicional; no están publicados.
- [Experimento combinado](https://github.com/IamKogah/SaleGo/actions/runs/49179101224): en ejecución al registrar este informe. Se preserva main mientras no se verifique el resultado y el lockfile exacto.

- Resultado combinado final: 9 moderadas, 0 altas/críticas, 305/305. Se conserva como experimental por overrides que cruzan versiones mayores. Con autorización del propietario se publicó solamente el lockfile de la corrección no forzada (13 moderadas, 305/305); [PR #3](https://github.com/IamKogah/SaleGo/pull/3), commit 0896af0b49a5944b33ca674f24f4e91dd9706b67; blob exacto 955d32eddaaac41cd683a22ed94b553806a05382 coincide con el diff probado en CI. Sin cambios en runtime, reglas, secretos o interfaz. No se ha ejecutado una nueva auditoría sobre main después de la fusión; resultado basado en candidato idéntico.

- Revisión posterior del job 151287477621: npm ls emitió ELSPROBLEMS por glob@10.5.0 bajo exegesis, archiver-utils y rimraf, incompatible con los overrides 14.0.9 solicitados. Se rechaza el candidato combinado de 9 observaciones pese a las 305 pruebas exitosas. Nuevo experimento sobre el commit publicado 0896af0b49a5944b33ca674f24f4e91dd9706b67: baseline, refresh de transitivas y overrides limitados sin Glob. Se exige npm ls --all exitoso sin ignorar fallos. No fusionar hasta revisar resultados y reproducibilidad.

- [Validación estricta](https://github.com/IamKogah/SaleGo/actions/runs/49179484701): baseline 13, refresh 14 (rechazado), overrides limitados 9; 305/305 cada variante, npm ls --all exitoso, cero altas/críticas. Se excluye Glob. [PR #4](https://github.com/IamKogah/SaleGo/pull/4) fusionado con autorización del propietario; commit d9807acec023d2a3e9cdb6ffded45ed6ff2de8b1. Blobs exactos package.json 1f4493abd0453ba12cbb1ca93d20945a371b7c55 y lock d834e57ad5967e1692e9929d0da5416d24751c99 coinciden con diff de CI. Overrides OpenTelemetry 2.8.0 y UUID 11.1.1 cruzan mayores; validados para el entorno de emulador, no garantía universal de API. Quedan nueve observaciones moderadas asociadas a Glob/Minimatch y dependientes; no se ha repetido auditoría en main después de fusión. No cambia runtime de producción.
