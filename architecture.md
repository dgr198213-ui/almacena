# Arquitectura y diseño

## Dirección de diseño

Alternativas consideradas: **estudio de delineación industrial** (0,08), tablero logístico de alto contraste (0,05) y herramienta de taller minimalista (0,07). Se elige el estudio de delineación industrial: interfaz clara, precisa y orientada a geometría, con superficies cálidas y acentos de seguridad naranja.

- **Movimiento:** software de delineación técnica contemporánea, no una imitación de CAD pesado.
- **Principios:** medidas legibles; controles directos; cambios y restricciones visibles; jerarquía visual para diferenciar trazado, obstáculos y capacidad.
- **Color:** fondo marfil técnico y tinta azul carbón; naranja para racks y acciones; rojo reservado para bloqueos.
- **Composición:** espacio de trabajo central amplio, panel de parámetros a la izquierda y resumen de capacidad a la derecha.
- **Elementos distintivos:** retícula fina del plano; racks en naranja; columnas en grafito con halo de interferencia.
- **Interacción:** cada cambio de parámetro actualiza el resultado y explica pérdidas o restricciones.
- **Movimiento:** transiciones breves de cifras y paneles; sin animación decorativa.
- **Tipografía:** sistema sans legible para controles y números tabulares para dimensiones/capacidad.
- **Marca:** “Almacena”, el espacio técnico donde el trazado y la oferta comparten una misma revisión. Personalidad: precisa, sobria, colaborativa.
- **Voz:** directa y técnica. Ejemplos: “La retícula limita la capacidad en esta zona.” / “Esta revisión aún requiere validación técnica.”
- **Símbolo:** una A geométrica formada por dos pórticos de rack y un pasillo central.
- **Color de marca:** naranja señalización, usado solo en trazado activo y acciones principales.

## Componentes

- Aplicación web React + TypeScript del starter `web-db-user`.
- Motor geométrico como módulo TypeScript puro, independiente de React y persistencia; el primer corte corre en el cliente y sus pruebas se ejecutan con Vitest.
- Vista de planta SVG escalable; 3D queda para una etapa posterior del MVP.
- Backend Express/tRPC y MySQL/Drizzle disponibles para persistir proyectos y revisiones en la siguiente etapa. No se escriben filas reales durante las pruebas iniciales.
- Importación/exportación DXF mediante un módulo aislado posterior; PDF calibrado manualmente sin extracción geométrica.
- Rutas primarias estables declaradas en `public/manus-routes.json`.

## Modelo y restricciones iniciales

Las dimensiones se representan en milímetros enteros. El motor coloca bandas de rack simple o doble sobre una rejilla de 50 mm y busca la capacidad máxima reproducible para una nave rectangular. Una columna que intersecta la banda de almacenamiento invalida el módulo de palé afectado en esa cara. Es una aproximación para validar el flujo; requiere contrastarse con planos y reglas aprobadas antes de cotizar.

El primer corte no modela holguras de seguridad, cálculo estructural, normativa contra incendios, túneles ni validación del flujo operativo. Los avisos explican estas limitaciones y el estado de demostración.
