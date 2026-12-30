# Requisitos del producto — plataforma de almacenes

## Objetivo

Ayudar a fabricantes e integradores de estanterías a pasar de un plano a una distribución selectiva revisable, con posiciones y materiales coherentes, y preparar una oferta desde la misma revisión.

## Alcance del MVP confirmado

- Importar DXF y usar PDF como fondo calibrado manualmente; no extraer geometría automáticamente de PDF.
- Definir perímetro, columnas, obstáculos y zonas excluidas.
- Diseñar estantería selectiva con niveles uniformes por escenario, un tipo de palé y una familia de fabricante validada.
- Recalcular capacidad de forma determinista cuando cambien dimensiones, pasillo, retícula o restricciones.
- Exportar plano preliminar PDF y DXF por capas.
- Mantener revisiones trazables; una oferta emitida conserva trazado, catálogo, tarifa y versión del motor.
- Una pieza requerida sin SKU o precio válido bloquea la emisión de la oferta.

## Primer corte de implementación

Este corte valida el motor geométrico y la interacción antes de conectar archivos CAD y persistencia. Incluye un editor 2D con nave rectangular de demostración, retícula de columnas, parámetros de rack y cálculo local determinista. La vista de demostración no certifica un dimensionado ni reemplaza una validación de ingeniería.

## Fuera del MVP

Túneles, DWG comprometido como función, extracción automática de PDF, asistente de IA, tipologías drive-in/shuttle/cantilever, simulación, conectores WMS, racks TI y cálculo estructural propio.

## Criterios de salida

- Casos controlados exactos y repetibles para trazado, conteo y BOM.
- Validación de diez planos reales de tres empresas; cada diferencia frente al trazado de referencia se registra y aprueba.
- p95 de recálculo ≤2 s en casos de hasta 2.000 posiciones. ≤100 ms es objetivo de interacción, no puerta inicial.
- Piloto: reducir al menos 50 % la mediana del tiempo hasta el primer presupuesto revisado y convertir dos pilotos en suscripciones.
