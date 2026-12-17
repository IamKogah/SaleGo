# Engineering 12 — Firebase Beta isolation preflight

The Firebase console confirmed the separate project `salego-beta` with Spark ($0/month). Gemini and Analytics were disabled during project creation. Production is not changed. The founder approved Santiago (southamerica-west1) as the permanent location for salego-beta. Creation remains unconfirmed; initial rules must deny all client access. Do not deploy these candidate rules as part of the initial database creation.

Candidate Firestore rules permit only bounded, owner-specific Cloud Sync documents when a server-issued beta claim AND an active unexpired server-managed admission document are present. Client-side membership changes, admin, plan, campaign and Push access are denied. Closing a sync record cannot be reversed by the client. Production rules remain untouched.

**Required before activating Cloud Sync:**
1. Confirm live Firebase project ID, Spark, database region and deny-all default rules.
2. Design trusted server token exchange bound to the current verified GitHub OAuth session, without passing OAuth or signing secrets to the browser. Use isolated Firebase identity and separate IAM credentials; never reuse the production keys. Never store secrets in the repository or Notion.
3. Provision the admission registry server-side only. Synchronize revocation and expiry with the gate; a stale Firebase token must not authorize data reads after withdrawal.
4. Verify candidate rules in the local demo emulator (no live deployment). Stage a minimal client using a dedicated beta-only config, while refusing production config. Test real admitted, excluded, revoked and closed-account behavior, then get explicit authorization before opening a live data path.
5. Keep Service Worker, Push, Admin and Plus inactive until independent controls pass; no paid services or billing.

This is a review-only candidate, not an authentication integration, deployment or production configuration.
## Engineering 12 · Validación privada posterior al PR #62

**Estado de despliegue pendiente.** CI previo de #61 (50055259360) y #62 (50058270967) aprobado. Cinco rutas anónimas del sandbox devolvieron 401 y private, no-store (raíz, index.html, ofertas.json, version.json y sw.js). Esto no identifica el build instalado.

En una copia limpia ejecutar `node beta-access/stage-e11.mjs`. La configuración de integración usa únicamente los 27 recursos extraídos del árbol de e11.1 de #61. Quedan fuera sw.js y las configuraciones Firebase y Push. El script rechaza árboles diferentes o directorios existentes. No subir el directorio por separado. Antes del despliegue comprobar en Cloudflare cuenta, Worker salego-beta-sandbox, ruta privada, secretos existentes, lista cerrada, plan gratuito y versión de reversión. Mantener previews apagadas. Validar sesión admitida, excluida y revocada, versión, navegación móvil y ausencia de caché privada. Revertir al despliegue anterior y cerrar acceso si falla cualquiera. No se certifica prueba física.

En security68 ejecutar `npm ci --ignore-scripts --no-audit --no-fund` y `node run-beta-isolation.mjs` con Node 24 y Java 21. Pasaron 7/7 pruebas locales. La sesión GitHub se simula con firma de prueba. El adaptador de servidor identity.mjs solo admite demo y está fuera del router. Liga el perfil autenticado a un UID preasignado por la autoridad de prueba. Auth usa memoria. Firestore permite personalización propia y deniega acceso ajeno y lectura y escritura tras revocar, incluso con el token anterior. El token sin firma pertenece exclusivamente al test local.

Para abrir datos reales se requiere verificar la región autorizada (Santiago), denegación inicial, emisor confiable con firma y proyecto aislado, vínculo único persistente, revocación de membresía y de refresco, tratamiento de rotación de clave y cierre de cuenta. No vincular por correo, valor local ni perfil enviado por cliente. La revocación del servidor no borra copias locales. Validar limpieza, conflictos y desconexión antes de sincronizar.

Smart Health conserva los estados de e11.1. GitHub no acredita Firebase. Preferencias locales por perfil, Cloud Sync apagado, Push y SW apagados, Admin sin permisos, Plus sin cobros. No activar servicios por resultados del emulador. Ensayar Push solo tras aislar caché y permisos, Admin con roles de servidor y Plus sin facturación.
