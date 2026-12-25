# SaleGo — beta nativa Ink & Butter

Referencia web: `feat/planes-negocios`, versión 7.0.0-planes.1. Esta beta usa Expo SDK 58, React Native y TypeScript. La rama `feat/salego-mobile` es independiente de la web; no publicar ni fusionar automáticamente a producción.

## Arranque en Windows (PowerShell)

En una copia actualizada del repositorio:

```powershell
Set-Location "$env:USERPROFILE\SaleGo-Planes"
git switch feat/salego-mobile
git pull --ff-only
Set-Location mobile
npm.cmd ci
npx.cmd @expo/agent-cli status
npm.cmd run test:native
```

Para iniciar Expo Go, PC y teléfono deben poder comunicarse por red:

```powershell
npx.cmd expo start --clear
```

Si no funciona la red local, el túnel oficial de SDK 58 requiere una cuenta Expo: ejecutar `npx.cmd expo login` y luego `npx.cmd expo start --tunnel --clear`. En caso de preferir ngrok, la alternativa es `npx.cmd expo start --tunnel ngrok --clear`. No compartir credenciales ni códigos de acceso por chat. Si Expo Go no es compatible con el SDK o la combinación de módulos, seguir el diagnóstico de `npx.cmd @expo/agent-cli status`.

## Validación antes de la beta

- `npm run sync:native`: importa catálogo, suplementos, locales, SVG, iconos bancarios y reglas lifecycle696 de la web local; no modifica la web.
- `npm run test:native`: pruebas de catálogo, membresías, billetera, planes y ahorro.
- `npx @expo/agent-cli typecheck` y `npx @expo/agent-cli lint`: validaciones de código.
- Probar las cinco pantallas en un dispositivo iOS y Android, con modo claro y oscuro, teclado, zona segura, listas largas y persistencia al cerrar y reabrir.
- Confirmar el icono de la app en los dispositivos. El icono oficial existente se usa para iOS, Android y favicon; queda pendiente preparar un icono adaptativo Android y revisar el arranque en una compilación nativa.
- No ejecutar `npm audit fix --force`, publicar la app, configurar cobros reales ni cambiar producción como parte de esta revisión.

## Funciones implementadas

- **Inicio:** identidad Ink & Butter, modos visuales, cupones, búsqueda, bancos, categorías, filtros, ranking, ofertas según billetera, favoritos y detalles con condiciones y locales vinculados.
- **Billetera:** bancos y tarjetas de crédito, débito y prepago; orden y preferida; directorios de tarjetas municipales y programas de telefonía. Los directorios no son promociones verificadas ni garantizan elegibilidad. No se guardan números de tarjeta.
- **Favoritos:** cupones guardados, filtros de período, planes locales y acceso a condiciones.
- **Mi ahorro:** simulador manual con condiciones y topes confirmados, registro de compras, historial mensual y presupuestos por rubro. La simulación no certifica el beneficio.
- **Mi cuenta:** perfil local, borrador de críticas y mejoras (compartir de forma manual), intereses, resumen financiero con ingresos registrados y enlaces al piloto web de Empresas.

## Límites actuales

Las preferencias, planes, compras, ingresos y favoritos se guardan exclusivamente en AsyncStorage en el dispositivo. Los avisos son locales, no push. No hay autenticación nativa, sincronización entre dispositivos, cobros, mapas ni importación automática de cartolas. Los enlaces al piloto web requieren acceso independiente.

El catálogo es un snapshot local, no se actualiza por red. Las promociones con revisión de más de siete días, vencidas o contradictorias se ocultan. «Hoy» se refiere al calendario, no confirma stock, cupos, elegibilidad ni medio de pago. Antes de invitar usuarios externos, actualizar el catálogo desde fuentes oficiales y verificar las fechas reales; nunca extender la vigencia o la fecha de revisión artificialmente.

## Siguiente etapa

Validar la experiencia real en iOS y Android, resolver apariencia/arranque y catálogo fresco, después diseñar autenticación y sincronización con controles de acceso. Mantener la rama móvil aislada hasta aprobar el piloto.
