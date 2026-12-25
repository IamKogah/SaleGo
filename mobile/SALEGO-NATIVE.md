# SaleGo — migración visual nativa

Referencia inspeccionada: `feat/planes-negocios` (1f642d1), web 7.0.0-planes.1.
La sincronización utiliza la copia local de `site/` y su versión efectiva, sin cambiarla.

## Actualización
Desde mobile:
- `npm run sync:native`: importar catálogo, suplementos, locales, SVG, iconos bancarios y reglas lifecycle696 de la web local.
- `npm run test:native`: pruebas de lógica de catálogo.
- `npx tsc --noEmit`: revisar tipos.
- `npx expo start --clear`: abrir en Expo Go.

## Alcance
Inicio React Native con Ink & Butter, modos visuales, cupones, búsqueda, bancos, categorías, ranking, favoritos y detalles con condiciones y locales. Billetera por banco, simulador manual, historial y preferencias locales. Los avisos son locales; no son push. Las preferencias se guardan en AsyncStorage bajo una nueva clave y no se importan de la web. Se genera un snapshot local y no se actualiza por red. Se filtran registros expirados, inconsistentes o con revisión de más de siete días. La disponibilidad «Hoy» representa calendario, no confirma stock, medios de pago ni requisitos. No incluye mapas, autenticación, planes, pagos, simulador avanzado ni análisis de cartolas. No se usa merchant-media en los cupones compactos de la captura.
No desplegar ni ejecutar npm audit fix --force desde este instalador.
