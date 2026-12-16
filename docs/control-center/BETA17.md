# SaleGo 6.9.6 · Matriz técnica de beta RC17

Corte 16/12/2026 en Santiago. Solo aplicación bancaria. La decisión autoriza pruebas privadas de invitado con datos ficticios. No autoriza publicar, habilitar cuentas reales ni operar Partners. Confirmar los dos flujos en el SHA de entrega antes de ampliar el ensayo.

| Control | Estado | Evidencia y condición |
|---|---|---|
| Integración | Conforme en staging | #55 4bc7267 reconciliado en 41fb55b. #54 77ae53f reconciliado en 7346aa9. Ambos son ancestros. No se cambió main. |
| Catálogo | Conforme al corte | 460 fichas de 9 bancos. Cero duplicados, vencidas o fuera de frescura. 222 con día aplicable antes de evaluar condiciones individuales. Revisar las 42 que llegan al día siete el 18/12. |
| Comercio | Condicionado | Sin altas. No garantizar McDonald’s MACHBANK en $12.000 exactos. Quedan en revisión las discrepancias de Justo, Tololo Beach, Dunkin’ y Buin Zoo según RC16. No trasladar campañas de diciembre a enero. |
| Ink & Butter | Integración comprobada, origen pendiente | Tinta #171719, crema #FAF6EE, amarillo #F2D36B. Iconos PNG 192 y 512, icono de pantalla de inicio y manifiesto versionados. Falta el paquete identificable de Brand Integration 1.0 para certificar equivalencia oficial. |
| Invitado | GO privado | ZIP servido, 15 recursos y cinco rutas restringidas comprobadas. WebKit y Chromium probaron búsqueda, filtro Itaú, favorito, lista de locales, asistente y comparador. La IP HTTP solo cubre pruebas básicas. |
| Mapa | Parcial | Con Leaflet 1.9.4 local y sin solicitudes externas, cuatro marcadores para cuatro filas. En la vista aislada la lista funciona al fallar el mapa. Faltan teselas reales y permiso de ubicación en teléfono. |
| Registro | Solo demo | Formularios de registro y acceso en dos contextos por motor, persistencia al recargar, restauración, sincronización voluntaria, denegación de Smart Admin y cierre de sesión verificados en demo-salego-s15. Sin OAuth real ni entrega de correos. |
| Rendimiento | Muestra local | En origen privado a 390 × 844, catálogo listo en 0,60 s en WebKit y 0,49 s en Chromium. Una medición por motor. No equivale a red móvil, percentiles ni tiempo de instalación. |
| Accesibilidad | Parcial | Se ampliaron los enlaces de créditos y fuentes. Cero infracciones automáticas con axe-core 4.10.3 en Chromium, tema claro, nueve pantallas. Faltan VoiceOver, TalkBack y texto ampliado en dispositivos físicos. |
| Seguridad | Condicionado | Exigir los dos flujos del SHA de entrega y comprobar reglas efectivas antes de cuentas reales. Los emuladores no prueban la protección de producción ante cierre y alta de Push simultáneos. |
| Teléfonos | Pendiente | Los 12 controles físicos de una versión previa no certifican RC17. Registrar cada dispositivo por separado. |
| Producción y Partners | NO-GO | Sin publicación. Canjes, emisión de derechos y backend comercial fuera de alcance. |

## Alcance de la integración

RC16 cerró en 764353c con [regresión](https://github.com/IamKogah/SaleGo/actions/runs/49805380010) y [seguridad](https://github.com/IamKogah/SaleGo/actions/runs/49805386951) aprobadas. En RC17 se conciliaron nueve conflictos de #55 y ocho de #54 sobre los cambios ya aplicados en c8532a9 y c6bade9. Se conservan la cuarentena por ID, el separador de fechas de estadía, los límites de cupones, la caché actual y la investigación reconciliada. El informe antiguo de 338 fichas permanece en #55. Se recuperaron los documentos históricos y las pruebas sin habilitar el piloto de navegación externa. Ninguna modificación de Firebase.

## Medición privada

- Activación. En el panel privado, perfiles voluntarios con una apertura de ficha sobre perfiles únicos del mismo lote. Se deduplica cada perfil aunque haya varias aperturas. El indicador es acumulado, no una conversión el primer día ni un recuento de personas.
- Recurrencia. D1, D7 y D30 cuentan el regreso en el día exacto desde la primera actividad. Dividir por perfiles con observación completa del día. No mezclar exportaciones de prueba y beta. Una muestra insuficiente se registra sin tasa.
- Errores. Para cada versión, plataforma y tarea, registrar intentos, fallos y clase del fallo en la matriz local. Dividir fallos por intentos. Un cero sin intentos no es éxito. Separar errores de conectividad y fallos reproducibles. El monitor local da contexto, no envía informes.
- No recopilar consultas, ubicación, identificadores de cuenta, códigos de canje, tarjetas, tokens o trazas. Los resúmenes voluntarios de actividad pueden contener categorías y fichas consultadas. Son seudónimos, no anónimos. Solo importarlos en privado con consentimiento y separar perfiles. El historial local de la muestra tiene un límite de 90 días. Sin nuevos eventos ni transporte automático. En staging solo usar muestras de prueba.

## Protocolo físico

1. Anotar RC17, SHA, modelo, sistema, navegador, modo y fecha. Probar iPhone con Safari y Android con Chrome por separado. La vista privada debe mostrar RC17 y permitir continuar sin cuenta. Si el portal pierde la sesión, anotar el fallo y usar la red local para la parte HTTP.
2. En Windows extraer el ZIP en carpeta nueva, abrir Iniciar.cmd, seleccionar la IPv4 de Wi-Fi y escanear el QR desde la misma red privada. No abrir puertos del router. Revisar que Mi ahorro conserva la fecha de Smart Delivery tras seleccionar y girar. Revisar cabecera y barra inferior, tamaños de texto y nombres largos.
3. Buscar un comercio vigente, filtrar por banco, abrir la ficha, añadir y quitar un favorito. Comparar condiciones, comprobar los avisos ante falta de datos y consultar el asistente. En Cerca de ti, probar sin ubicación. En la vista sin mapa, verificar la lista. Nunca alterar el reloj para forzar descuentos.
4. Con HTTPS de confianza, comprobar Compartir → Añadir a pantalla de inicio en Safari y menú → Instalar en Chrome. Abrir con red, guardar favorito, cerrar, activar modo avión con Wi-Fi apagada y volver a abrir. Confirmar aviso de caché y favorito. Reconectar, volver al primer plano y revisar actualización sin duplicados.
5. Probar navegación por foco, VoiceOver o TalkBack, texto ampliado y modo oscuro. Alternar orientación y comprobar que se pueden pulsar créditos y fuentes. Detener ante mezcla de perfiles, descuentos incorrectos, datos privados expuestos o pérdida de favoritos. Guardar solo evidencia sin información personal.
6. Las cuentas, Push y permisos reales no se prueban en el ZIP. En un entorno autorizado y aislado comprobar alta, acceso, consentimiento, salida y separación de perfiles. No usar producción para resolver fallos de la beta.

## Recuperación

SHA-256 del ZIP RC17 `2c13a6da123306b0123d77f8f1957db0fef1346700e3cc390530e7d736087dc5`. Ante regresión, detener el servidor, conservar preferencias y el diagnóstico sin secretos, reconstruir la herramienta de preview desde la versión 764353c en una carpeta separada y aplicar el [procedimiento de respaldo](SPRINT15.md). Verificar frescura, cuarentenas, favoritos y caché antes de distribuir. Para una actualización correctiva usar una nueva versión de caché. No revertir los historiales de integración ni tocar main.
