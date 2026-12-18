# SaleGo 7.0 — conciliación y recuperación de la base activa

Corte: 18/12/2026 (Chile). Estado: NO-GO para despliegue; preflight de datos listo.

## Evidencia

- Cloudflare mostró `7.0.0-dinamico.3`, versión `de327867`, al 100% del tráfico de salego-beta-sandbox (Wrangler, 18/12 08:01:53 UTC). El editor del Worker solo enumeró integration.js: no contiene el árbol fuente del frontend. La portada del sandbox sigue pidiendo GitHub. No se cambió ningún ajuste ni versión.
- GitHub: PR #65 sigue en borrador, abierto, no fusionado, SHA `13baf15dccdefd6118170a7f9c1b88821d45c895`, base Pure.4. No sustituye una versión 7.0 más reciente.
- No se encontró una rama, commit por búsqueda de mensaje, release ni artefacto reciente que identifique inequívocamente el código de 7.0.0-dinamico.3. Se requiere recuperar el checkout original del despliegue (incluidos cambios sin commit si los hubo), no confundir main, Pure.4 ni el Worker compilado con esa fuente.
- `main` en `887af3134f5632ce5767e95c1477d8b299a5dcec` contiene el PR #64 (170 beneficios digitales/retail). Su cargador de catálogo usa ofertas.json, itau_expansion.json, tenpo_59.json y digital70.json; se compararon sus copias de GitHub, no los datos del Worker activo.

## Resultado mecánico sobre main (no sobre la beta activa)

| Archivo | Filas |
| --- | ---: |
| site/ofertas.json | 294 |
| site/itau_expansion.json | 31 |
| site/tenpo_59.json | 13 |
| site/digital70.json | 170 |
| Total | 508 |
| Lote regional del PR #65 | 148 |

- 508 IDs únicos en main; 148 IDs únicos en el suplemento regional.
- Cero coincidencias exactas de ID, documento fuente, o comercio y emisor normalizados (agrupando BICE/Security solo para revisión). 24 pares con mismo comercio y distinto emisor se preservan como ofertas potencialmente diferentes.
- Las 148 filas pasan las comprobaciones mecánicas de campos, fechas, fuente HTTPS y frescura al corte; 137 terminan el 31/12/2026. No se reabrieron las fuentes oficiales en esta ejecución. No son 656 descuentos publicados, ni una cifra de elegibilidad actual.
- 9 pruebas unitarias aprobadas. El ensayo sobre las copias reales devolvió código 2 (esperado), porque no acreditan build, commit ni checkout limpio de la candidata activa.

## Herramienta de preflight (solo lectura)

`scripts/preflight_regional70.py` recibe una lista **explícita** de archivos cargados por la versión objetivo. El informe identifica base, IDs, datos faltantes, frescura, cruces por fuente y coincidencias de comercio; no escribe catálogos, ni clasifica una oferta como aprobada comercialmente. Un documento de fuente compartido exige revisión humana; los alias aproximados pueden escapar del control.

```bash
python -m unittest discover -s scripts -p test_preflight_regional70.py
# Una vez recuperada la versión real, sustituir SHA y lista de archivos
# por la evidencia de su código fuente; el archivo regional se toma del PR 65.
python scripts/preflight_regional70.py \
  --target-root /ruta/checkout-recuperado \
  --expected-build 7.0.0-dinamico.3 \
  --expected-commit SHA_EXACTO \
  --catalog site/ofertas.json \
  --catalog site/itau_expansion.json \
  --catalog site/tenpo_59.json \
  --regional-file /ruta/checkout-pr65/site/ofertas.json
```

La lista de ejemplo es orientativa: no se ha confirmado qué archivos carga 7.0.0-dinamico.3. Si la versión no tiene site/version.json, adaptar la comprobación a evidencia equivalente sin falsificar el build. El programa falla de forma segura al detectar conflictos, base no identificada, cambios del checkout, lote incompleto o verificaciones caducadas. El preflight exitoso no sustituye revisión de fuentes ni pruebas de aplicación.

## Siguiente paso

1. Localizar la carpeta o artefacto exacto usado para Wrangler el 18/12. Conservar hash del árbol, build y manifestación de recursos. Publicar el código fuente en una rama de recuperación (sin secretos, tokens, valores privados o despliegue automático).
2. Contrastar el release-check autenticado y los recursos con ese árbol, verificar Worker, bindings por nombre y tipo y base exacta.
3. Ejecutar preflight sobre todos los archivos realmente cargados, revalidar las fuentes oficiales, resolver variantes, aplicar solo cambios del lote regional del PR #65 a una nueva rama desde la base recuperada. Mantener cashback manual, calendario chileno, tope, fuente y geografía.
4. Validar regresión, navegador móvil y manifestaciones antes de proponer versión privada. No publicar ni promocionar sin autorización del fundador. Presupuesto adicional: 0 CLP.

Referencias: [Entrega regional en Notion](https://app.notion.com/p/43ae925c71d2817aadd3cdaa5809c976), [PR #65](https://github.com/IamKogah/SaleGo/pull/65), [PR #64](https://github.com/IamKogah/SaleGo/pull/64).
