# Requisitos del producto — Almacena

## Objetivo

Prototipar un editor de planta para fabricantes e integradores de estanterías. El recorrido futuro del producto va de un plano a un trazado selectivo, un conteo, una BOM y una oferta basados en la misma revisión.

## Prototipo estático actual

La app muestra una nave rectangular de demostración y permite cambiar dimensiones, parámetros de rack, pasillo, niveles y retícula de columnas. El motor TypeScript recalcula posiciones físicas de forma determinista y explica interferencias y límites. Se ejecuta íntegramente en el navegador y no sincroniza datos entre dispositivos.

## Alcance previsto para el MVP comercial

- Importar DXF y usar PDF como fondo calibrado manualmente, sin extracción automática.
- Delimitar perímetro, columnas, obstáculos y zonas excluidas.
- Diseñar estantería selectiva con niveles uniformes por escenario, un tipo de palé y una familia de fabricante validada.
- Generar plano preliminar PDF y DXF por capas.
- Derivar BOM, precios y ofertas desde una revisión trazable; artículos sin SKU o precio válido bloquean la emisión.

Túneles, DWG como función comprometida, extracción automática de PDF, IA, tipologías drive-in/shuttle/cantilever, simulación, WMS, racks TI y cálculo estructural propio quedan fuera de ese MVP.

## Límites actuales

El editor usa geometría rectangular y una discretización de 50 mm. No tiene autenticación, servidor, base de datos, almacenamiento compartido, importación/exportación CAD, catálogo ni cotización. Sus resultados son preliminares y no aptos para obra.
