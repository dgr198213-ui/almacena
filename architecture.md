# Arquitectura estática de Almacena

## Diseño

Almacena usa una dirección visual de estudio de delineación industrial: fondo claro, medidas legibles, retícula fina y naranja de señalización para destacar racks y acciones. La composición deja el plano en el centro, parámetros a la izquierda y capacidad a la derecha.

## Estructura

- React y TypeScript presentan el editor; Vite compila el sitio estático.
- `shared/warehouse/` contiene tipos y motor geométrico puro, sin acceso a red, base de datos o identidad.
- El plano se dibuja en SVG escalable. El motor busca bancos de racks simples y dobles en una rejilla de 50 mm y calcula las pérdidas de módulos que interfieren con columnas.
- `client/src/lib/scenario-store.ts` gestiona escenarios inmutables por ID, selección activa y persistencia local versionada en `localStorage`; las operaciones puras se cubren con pruebas.
- `client/src/components/warehouse/PdfCalibrationDialog.tsx` renderiza localmente la primera página con PDF.js, calibra una cota y permite marcar dos esquinas de un rectángulo útil alineado a los ejes de la página. El PDF, la calibración y la huella se guardan en IndexedDB, separados del JSON ligero de escenarios. Las dimensiones derivadas se aplican a los escenarios locales.
- GitHub Actions ejecuta pruebas, compila el frontend y publica `dist/public/` mediante GitHub Pages.

## Alcance y datos

La app funciona en el navegador con un proyecto local único y varios escenarios. Los parámetros se guardan automáticamente en `localStorage`; el PDF de referencia y su calibración usan IndexedDB en el mismo dispositivo. No hay cuentas ni sincronización compartida. Limpiar los datos del navegador elimina escenarios y PDF. No hay servidor, API ni base de datos.

El prototipo estima posiciones físicas y superpone el trazado al rectángulo útil manualmente marcado en el PDF. La capacidad se calcula usando las dimensiones rectangulares derivadas y la retícula de columnas parametrizada, no columnas u obstáculos detectados del plano. No admite perímetros irregulares, giro del plano ni extracción automática. DXF, BOM, precios, ofertas, validación de holguras normativas, estructura, incendios, túneles y flujos operativos siguen pendientes. Los resultados no sirven como dimensionado de obra.

## Despliegue

El build de Actions emplea la base `/almacena/` para el dominio de proyecto de GitHub Pages; el desarrollo local usa `/`. No se incluyen credenciales ni secretos en el frontend.
