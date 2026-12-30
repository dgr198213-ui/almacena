# Requisitos del producto — Almacena

## Objetivo

Prototipar un editor de planta para fabricantes e integradores de estanterías. El recorrido futuro del producto va de un plano a un trazado selectivo, un conteo, una BOM y una oferta basados en la misma revisión.

## Prototipo estático actual

La app muestra un editor local de nave y permite cambiar parámetros de rack, pasillo, niveles y retícula de columnas. El motor TypeScript recalcula posiciones físicas de forma determinista y explica interferencias y límites. Dentro de un proyecto local único, el usuario puede crear, seleccionar, duplicar, renombrar y eliminar escenarios; cada uno conserva sus parámetros y se guarda en el almacenamiento local. El usuario puede cargar la primera página de un PDF, calibrar una cota conocida, marcar dos esquinas opuestas del rectángulo útil y aplicar sus dimensiones a los escenarios. El trazado esquemático se superpone al PDF y el motor calcula capacidad dentro de ese rectángulo usando la retícula de columnas parametrizada existente. No se detectan columnas ni se sincroniza entre dispositivos.

## Alcance previsto para el MVP comercial

- Importar DXF y usar PDF como fondo calibrado manualmente, sin extracción automática.
- Delimitar perímetro, columnas, obstáculos y zonas excluidas.
- Diseñar estantería selectiva con niveles uniformes por escenario, un tipo de palé y una familia de fabricante validada.
- Generar plano preliminar PDF y DXF por capas.
- Derivar BOM, precios y ofertas desde una revisión trazable; artículos sin SKU o precio válido bloquean la emisión.

Túneles, DWG como función comprometida, extracción automática de PDF, IA, tipologías drive-in/shuttle/cantilever, simulación, WMS, racks TI y cálculo estructural propio quedan fuera de ese MVP.

## Límites actuales

El editor y el solver siguen usando geometría rectangular y discretización de 50 mm. La huella del PDF es un rectángulo alineado a los ejes de la página; no admite perímetros irregulares, giro/rotación, detección o marcado individual de columnas/obstáculos, ni extracción automática. Las columnas siguen siendo una retícula parametrizada. Tampoco hay importación DXF, exportación CAD, varios proyectos/usuarios, sincronización, autenticación, servidor, base de datos, catálogo ni cotización. Limpiar los datos del navegador elimina escenarios y PDF local. Los resultados son preliminares y no aptos para obra.
