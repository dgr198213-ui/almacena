# Almacena — editor preliminar de almacenes

Prototipo web para explorar distribuciones de estantería selectiva en una nave rectangular. Los parámetros se editan en el navegador y el motor determinista estima posiciones físicas.

## Desarrollo

Requisitos: Node.js 22 o posterior y pnpm 10.18.0.

```sh
pnpm install
pnpm dev
pnpm check
pnpm test
pnpm build
```

El sitio compilado queda en `dist/public/`. GitHub Actions publica ese directorio en GitHub Pages al actualizar `main`.

## Datos y limitaciones

El prototipo no tiene cuentas, servidor ni base de datos. Permite crear, seleccionar, duplicar, renombrar y eliminar escenarios, y comparar sus posiciones calculadas. Se guardan automáticamente en `localStorage` de este navegador/dispositivo; no se sincronizan y borrar los datos del navegador los elimina. El escenario base se conserva. La geometría demo no valida reglas de ingeniería, seguridad, incendios o permisos y no debe usarse como dimensionado de obra.

Aún no incluye importación/exportación DXF/PDF, catálogo, BOM, tarifas ni ofertas.
