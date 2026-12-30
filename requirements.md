# Requisitos del producto — Almacena

## Objetivo

Prototipar un editor de planta para fabricantes e integradores de estanterías. El recorrido futuro del producto va de un plano a un trazado selectivo, un conteo, una BOM y una oferta basados en la misma revisión.

## Prototipo estático actual

La app muestra una nave rectangular de demostración y permite cambiar dimensiones, parámetros de rack, pasillo, niveles y retícula de columnas. El motor TypeScript recalcula posiciones físicas de forma determinista y explica interferencias y límites. Dentro de un proyecto local único, el usuario puede crear, seleccionar, duplicar, renombrar y eliminar escenarios; cada uno conserva sus propios parámetros y se guarda automáticamente en el almacenamiento local de ese navegador. El usuario también puede cargar la primera página de un PDF de referencia, marcar dos puntos de una cota conocida y guardar la calibración local del archivo. No se sincroniza entre dispositivos.

## Alcance previsto para el MVP comercial

- Importar DXF y usar PDF como fondo calibrado manualmente, sin extracción automática.
- Delimitar perímetro, columnas, obstáculos y zonas excluidas.
- Diseñar estantería selectiva con niveles uniformes por escenario, un tipo de palé y una familia de fabricante validada.
- Generar plano preliminar PDF y DXF por capas.
- Derivar BOM, precios y ofertas desde una revisión trazable; artículos sin SKU o precio válido bloquean la emisión.

Túneles, DWG como función comprometida, extracción automática de PDF, IA, tipologías drive-in/shuttle/cantilever, simulación, WMS, racks TI y cálculo estructural propio quedan fuera de ese MVP.

## Límites actuales

El editor usa geometría rectangular y una discretización de 50 mm. El PDF calibrado aún no modifica el motor ni actúa como fondo del trazado; no hay delimitación de perímetro/obstáculos, importación DXF, extracción automática ni exportación CAD. No gestiona varios proyectos ni usuarios, no sincroniza datos, y no tiene autenticación, servidor, base de datos, catálogo ni cotización. Limpiar los datos del navegador elimina escenarios y PDF local. Los resultados son preliminares y no aptos para obra.
