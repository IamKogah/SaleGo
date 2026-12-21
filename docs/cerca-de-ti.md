# Cerca de ti · 21 de diciembre de 2026

El corte de 356 beneficios se obtiene con current() de beta-access/integration.mjs sobre ofertas, itau_expansion y tenpo_59 a las 15:00 UTC. El archivo cobertura-locales.csv identifica los 137 con direcciones, 116 sin canal presencial identificado y 103 pendientes. La cobertura de una marca puede ser parcial. No constituye una confirmación de todas las sucursales adheridas.

En site/locales.json hay 698 direcciones distintas, 580 con coordenadas y 118 solo para consulta por texto. Los 1323 registros vinculan una dirección a un beneficio por ID, nombre y enlace de condiciones. La aplicación vuelve a comprobar el catálogo, período y filtros en cada consulta. No reutilizar identificadores en una nueva campaña sin revisar sus exclusiones.

## Fuentes y límites

- Cada registro contiene source para consultar la dirección, checked para la fecha de revisión y benefitSource para el beneficio. Los enlaces de Google Maps permiten volver a buscar la ficha comercial cuando no hay una ficha directa del local. Si solo se dispone de las bases archivadas se conserva la fecha anterior. En promociones publicadas por comuna se contrastó comercio y comuna. La participación específica debe confirmarse antes de pagar.
- 542 direcciones de farmacias proceden del [directorio MINSAL](https://midas.minsal.cl/farmacia_v2/WS/getLocales.php) del 21 de diciembre. Para Cruz Verde, Dr. Simi y Ahumada se conservaron coordenadas dentro de la comuna indicada, respetando exclusiones por beneficio. Este corte no incluye toda la red, ni indica que el local esté abierto.
- Límites de referencia para el control de comuna de [geoBoundaries gbOpen CHL ADM3](https://www.geoboundaries.org/api/current/gbOpen/CHL/ADM3/), Runfola et al. (2020), CC BY 4.0. Se usaron para control, sin distribuir los polígonos.
- Coordenadas adicionales de [© colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright) bajo ODbL, [extracto de Chile de Geofabrik](https://download.geofabrik.de/south-america/chile.html) del 20 de diciembre. Los registros derivados se identifican por geo en openstreetmap.org y están disponibles en locales.json bajo ODbL. Para edificios se usa un punto de referencia del inmueble, no la puerta del local. Sin punto fiable se mantienen lat, lon y geo en null y se excluye el registro al filtrar por distancia.
- Se descartan datos ambiguos. Por ejemplo, Olmué figura con dos numeraciones distintas para Otra Cozza. Para Sushi & Burger Home se incluye solo la sede de Viña del Mar indicada por la oferta del martes. El acceso a la ficha bancaria puede depender de JavaScript o de la sesión en el emisor.

Para actualizar la beta hay que regenerar las huellas y verificar el árbol de site. Ejecutar node --test security68/locales696.test.cjs para comprobar las asociaciones y las reglas de distancia.
