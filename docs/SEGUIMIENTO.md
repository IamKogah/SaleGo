# Seguimiento de SaleGo

Última actualización: 26/12/2026. Detalle técnico en [mobile/CHANGELOG.md](../mobile/CHANGELOG.md).

## Dónde vamos

| Área | Estado |
|---|---|
| App móvil | En prueba en iPhone con Expo Go |
| Beta web | Candidata 7.0.0-planes.3, sin publicar |
| Pagos | Simulados en la app; Mercado Pago desactivado en la beta web |
| Publicación en tiendas | Pendiente |

## Hecho

- [x] MX-29: Inicio más claro, favoritos vacíos, billetera y portada de Empresas. Probado en iPhone.
- [x] SaleGo Plus a $1.990 en servidor, web y panel de la beta.
- [x] MX-30: eliminar cuenta. Falta probar en iPhone.
- [x] MX-31: barra de pestañas nativa de Apple con Liquid Glass. Falta probar en iPhone.

## Siguiente

1. [ ] Probar MX-30 y MX-31 en iPhone, incluida la eliminación de una cuenta de prueba.
2. [ ] Publicar de verdad las promociones de comercios. Hoy se guardan solo en el teléfono.
3. [ ] Resolver planes de comercios y el botón al portal externo según las reglas de Apple.
4. [ ] Definir el identificador de la app para App Store y Google Play.
5. [ ] Pagar la cuenta de Apple e inscribirse en su programa para pequeños negocios.
6. [ ] Integrar los pagos de Apple y Google para SaleGo Plus.
7. [ ] Publicar la política de privacidad y los términos de uso.
8. [ ] Agregar eliminación de cuenta para Google cuando se habilite ese acceso.

## Atención

- `fix/salego70-plus-1990` todavía muestra $2.990 en `site/analytics694.js`. Corregirlo antes de publicar desde esa rama.
- No registrar claves ni contraseñas en este repositorio: es público.
