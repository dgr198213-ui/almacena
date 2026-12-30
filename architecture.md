# Arquitectura estática de Almacena

## Diseño

Almacena usa una dirección visual de estudio de delineación industrial: fondo claro, medidas legibles, retícula fina y naranja de señalización para destacar racks y acciones. La composición deja el plano en el centro, parámetros a la izquierda y capacidad a la derecha.

## Estructura

- React y TypeScript presentan el editor; Vite compila el sitio estático.
- `shared/warehouse/` contiene tipos y motor geométrico puro, sin acceso a red, base de datos o identidad.
- El plano se dibuja en SVG escalable. El motor busca bancos de racks simples y dobles en una rejilla de 50 mm y calcula las pérdidas de módulos que interfieren con columnas.
- `client/src/lib/scenario-store.ts` gestiona escenarios inmutables por ID, selección activa y persistencia local versionada en `localStorage`; las operaciones puras se cubren con pruebas.
- `client/src/components/warehouse/PdfCalibrationDialog.tsx` renderiza localmente la primera página con PDF.js y mide una cota entre dos puntos. El archivo y su calibración se guardan en IndexedDB, separados del JSON ligero de escenarios.
- GitHub Actions ejecuta pruebas, compila el frontend y publica `dist/public/` mediante GitHub Pages.

## Alcance y datos

La app funciona en el navegador con un proyecto local único y varios escenarios. Los parámetros se guardan automáticamente en `localStorage`; el PDF de referencia y su calibración usan IndexedDB en el mismo dispositivo. No hay cuentas ni sincronización compartida. Limpiar los datos del navegador elimina escenarios y PDF. No hay servidor, API ni base de datos.

El prototipo solo estima posiciones físicas. El PDF calibrado es aún una referencia separada: no se superpone al layout ni se usa para calcular perímetro, columnas u obstáculos. DXF, delimitación geométrica y extracción automática siguen pendientes. Tampoco calcula BOM, precios u ofertas, ni valida holguras normativas, estructura, incendios, túneles o flujos operativos. Los resultados no sirven como dimensionado de obra.

## Despliegue

El build de Actions emplea la base `/almacena/` para el dominio de proyecto de GitHub Pages; el desarrollo local usa `/`. No se incluyen credenciales ni secretos en el frontend.
