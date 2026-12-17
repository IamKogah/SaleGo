# Engineering 13 · Beta privada e11.1

**NO-GO para abrir la tanda.** Base 8f66f45 con los PR #61 y #62 abiertos y sus CI aprobados. Cambios de ejecución hasta acd35c0. Sin cambios en site, reglas desplegadas, lista de invitados o producción.

## Evidencias y recuperación

- El sandbox respondió 401 y private, no-store en /, /version.json y /sw.js sin sesión. Wrangler sin autenticar. Versión remota desconocida.
- Worker 5/5 en local. Tras añadir la exclusión de Jumbo Prime pasó también el caso afectado. Los 27 SHA-256 se cotejaron contra los archivos de site con un binding simulado y se detectó una alteración de health68.js. El manifiesto pertenece al árbol de #61. La prueba identifica los originales antes de inyectar el perfil y filtrar el catálogo. No acredita por sí sola el código del Worker ni la pantalla final.
- Auth y Firestore locales 8/8. La transacción de e11.1 combina favoritos de dos clientes, bloquea preferencias incompatibles sin escrituras parciales y aborta al cambiar sesión. Se deniega la lectura después de salir. No demuestra revocación de tokens reales.
- Firebase CLI sin sesión. Verificar salego-beta en Spark, existencia y región antes de crear la base predeterminada Standard en Santiago (southamerica-west1, autorizada). Denegar toda lectura y escritura inicial. No desplegar reglas candidatas ni conectar el emisor demo. Faltan autoridad de identidad real, revocación de refresco y limpieza local comprobada.
- Smart Health conserva la comprobación explícita de sesión y almacenamiento. Las preferencias son locales. Cloud Sync, Push, Admin, SW y cobros permanecen desactivados. No inferir entregas ni derechos Plus.

## Operación privada pendiente

1. En copia limpia ejecutar `node beta-access/stage-e11.mjs`. En beta-access ejecutar `wrangler deploy --dry-run --config wrangler.integration.jsonc`. Comprobar cuenta, coste cero, ruta privada existente, secretos, callback y versión anterior para reversión. La configuración tiene workers_dev desactivado. Detenerse si borraría la única ruta o expondría una nueva. No usar el proyecto de producción.
2. Solo con acceso autenticado y controles aprobados, desplegar el Worker de integración en salego-beta-sandbox. Comprobar identificador de despliegue y origen. Abrir /release-check.json con participante ya admitido. Exigir 200, ok=true, 27 recursos y build 6.9.6-e11.1. Comparar Mi cuenta y /version.json sin capturar el perfil. Si falla, restaurar la versión anterior y cerrar el acceso hasta aclararlo.
3. Repetir sin sesión y con cuenta de prueba excluida. Exigir denegación de recursos. Con cuenta de prueba revocable autorizada, retirar acceso y verificar con sesión aún abierta. Separar prueba de logout por POST y comprobación tras volver atrás, recargar y desconectar. Borrar la cookie en logout no prueba invalidación de una copia anterior. No usar al propietario para simular una revocación.
4. En Safari iPhone y Chrome Android registrar modelo, SO, navegador, fecha Santiago, build y resultado por paso. Verificar navegación clara/oscura, Mi cuenta, fecha de compra, filtros, mapa sin permiso, favoritos y personalización aislada. Actualizar Smart Health en línea y sin red. Confirmar que no se instala SW y que no reaparecen datos privados tras salir o cambiar cuenta. Sin capturas de identidad, cookies ni valores personales.

## MI10 · Criterios de rechazo

[Fuente de Notion](https://app.notion.com/p/438e925c71d2810490d1d0e7d5ad2d9d). Mantener 460 fichas fuente. El filtro del Worker solo reduce exposición. No equivale a validar una compra. Las 69 listas de diciembre con fin en 2027 no habilitan enero. Probar además exclusión del 31 y última ocurrencia anterior al fin.

- Marathon en revisión por alcances contradictorios. Sin 23 ni 30. Marley sin 22 ni 29. Papa Johns Itaú sin 27, sin extrapolar la variante Tenpo. Para el 20 exigir Mastercard elegible, cupón, app/web y mínimo de $15.000 sin despacho ni propina. Sin estimar tope desconocido.
- Mantener fuera Burger King BancoEstado hasta comprobar producto individual desde $3.000, tarjeta física, mesón/AutoKing y cupos. Dos productos de $1.500 no cumplen. Sin web, NFC, BE Pay, apps ni tótem. Maske requiere compra y entrega lunes a jueves, variante y canjes aplicables.
- Jumbo Prime Tenpo es una membresía. Scotia Jumbo es un abono separado, exige inscripción previa, canal y tramo, fondo disponible y ventana de enero comprobada. Sin rebaja en caja ni renovación automática.
- Antes de autorizar, exigir coincidencia entre inicio, ficha y estimador con tarjeta, canal, comuna, cupón, inscripción, período y tope correctos. Con datos insuficientes no confirmar aplicabilidad. Falta comprobar estos cruces en dispositivos y cerrar MI09 20/20.
