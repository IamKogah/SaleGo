# Sprint 17 · Beta privada · PR #59

I01 e I02 siguen abiertos. Sin autorización de salida. Base cb2a3f5bd4c6290214475bc73968659a0b889246. Candidata inmovilizada 92dcb4b0208fa8fe316fc1a0a0fdc0ad6498888a.

## Evidencia local

Desde la raíz con Node 24 y el historial completo, ejecutar

```sh
node beta-access/build-dashboard.mjs
git diff --exit-code HEAD -- beta-access/dashboard-worker.mjs
sha256sum beta-access/dashboard-worker.mjs
SALEGO_RC16=1 node --test beta-access/*.test.mjs
(cd security68 && node --test *.test.cjs)
```

SHA-256 esperado del módulo neutro e4ba5301a622737e94ced6f1f6260bd18c838130c2b8489a9347bc2336657874. Pasaron 15 pruebas originales del Worker, una adicional y 174 de security68. La nueva prueba carga los 17 blobs de site desde Git en memoria. La portada y los 17 recursos dieron 401 en GET y HEAD anónimos y tras retirar el ID, sin consultar ASSETS. Los 18 GET autorizados devolvieron los bytes esperados con private, no-store y worker-src 'none'. El nuevo login excluido dio 403 sin sesión. Proveedor y binding simulados. No hay servidor local ni salida de datos de RC16.

En emuladores locales de Firebase pasaron 87 pruebas con firestore.fixture.rules y 87 con firestore.candidate.fixture.rules (SALEGO_EXPECT_ATOMIC_GUARD=1), ambas con sender-fixture. También pasaron las cuatro pruebas de partners15 con demo-salego-partners15. Estas ejecuciones no certifican las reglas activas de producción.

El análisis por patrones de beta-access y site de RC16 no detectó claves PEM, tokens GitHub ni IDs de acceso AWS habituales. La configuración web Firebase incluye una API key de cliente. Revisar restricciones y reglas por separado. No se verificaron secretos del panel ni registros remotos.

## Despliegue pendiente en Workers Free

1. Con acceso autenticado ir a Workers & Pages → salego-beta-sandbox. Confirmar cuenta, plan y versión anterior en Deployments. Detenerse ante discrepancias. En Settings → Domains & Routes mantener workers.dev y Preview URLs desactivados, sin dominio ni ruta adicional. Desactivar logs de solicitudes, trazas y exportaciones que capturen callback o cookies.
2. En Variables and Secrets verificar los cuatro secretos y BETA_ORIGIN según README. Confirmar retorno GitHub exacto en /_beta/callback, sin scopes. No transcribir valores. En Edit code reemplazar únicamente el módulo neutro por dashboard-worker.mjs reproducido arriba. Deploy. Anotar versión y UTC. No subir site.
3. Habilitar temporalmente solo el workers.dev principal del sandbox. Sustituir el marcador por el subdominio confirmado en Settings y ejecutar `node beta-access/verify-anonymous.mjs https://salego-beta-sandbox.<subdominio>.workers.dev`. Exigir las diez comprobaciones. Ante fallo cerrar el hostname y revisar la versión. Si se requiere revertir, en Deployments restaurar únicamente la versión neutra previa y verificar que las rutas sigan cerradas.
4. En perfiles limpios separados usar solo cuentas de ensayo existentes. Cuenta admitida → Continuar con GitHub → Acceso verificado y JSON de prueba 200. Cerrar sesión mediante botón → POST /_beta/logout con Origin exacto, 303 a /, ambas cookies con Max-Age=0 y portada y JSON 401. Verificar que otro origen y Origin null sigan rechazados (403). La sesión de GitHub es independiente.
5. Cuenta excluida → callback 403 sin cookie de sesión y recursos 401. Iniciar otra sesión admitida. Retirar su ID del secreto manteniendo una lista válida solo con IDs ya autorizados. Si no queda otro ID autorizado, detener esa prueba. Confirmar nueva versión, repetir con cookie existente (401) y login nuevo (403). No reintroducir el ID durante la vigencia de la cookie. El logout borra cookies en el cliente. Una copia firmada sigue válida hasta una hora si el ID continúa admitido.
6. Desactivar workers.dev al terminar incluso con fallos. Confirmar previews y rutas cerradas. Para validar ASSETS después, desde beta-access con Wrangler autenticado en la cuenta verificada, comprobar que wrangler.jsonc mantiene ./probe, run_worker_first true, keep_vars true y ambos hostnames desactivados. Ejecutar `wrangler deploy --dry-run --config wrangler.jsonc`, revisar solo los dos archivos neutros y ejecutar `wrangler deploy --config wrangler.jsonc`. Verificar secretos y callback, repetir pasos 3 a 5 y cerrar el hostname al terminar. El módulo del editor no acredita ASSETS.

## Prueba física pendiente y criterios de cierre

Repetir el flujo en iPhone con Safari y Android con Chrome, en navegación normal y privada. Comprobar Atrás, recarga, otra pestaña, suspensión y reapertura, modo avión tras logout y reconexión. Fallar si se recupera contenido privado. Inspeccionar con Safari Web Inspector o Chrome DevTools que no haya SW activo ni Cache Storage de la beta, respuestas cacheadas o tokens en almacenamiento web. Registrar por caso UTC, versión, modelo, SO, navegador, modalidad, ruta sin query, estado esperado y observado, cabeceras de privacidad y resultado. Omitir HAR, códigos, cookies, IDs y capturas con datos privados.

Antes de considerar RC16 resolver en una variante local de beta el formulario de salida ausente, registro de sw.js con precaché, persistencia localStorage y compatibilidad de Firebase externo con CSP. Conservar CSP, Spark, Ink & Butter y funciones existentes. Verificar regresiones y privacidad antes de cualquier publicación. No invitar participantes ni tocar producción.
