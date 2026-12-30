import type { LayoutResult, WarehouseInput } from "../../../../shared/warehouse/types";

interface PlanCanvasProps {
  input: WarehouseInput;
  result: LayoutResult;
}

export default function PlanCanvas({ input, result }: PlanCanvasProps) {
  const scale = Math.min(880 / input.building.lengthMm, 470 / input.building.widthMm);
  const columns: Array<{ x: number; y: number }> = [];
  const { columns: grid, building } = input;
  if (grid.spacingXmm > 0 && grid.spacingYmm > 0) {
    for (let x = grid.offsetXmm; x < building.lengthMm && columns.length < 1000; x += grid.spacingXmm) {
      for (let y = grid.offsetYmm; y < building.widthMm && columns.length < 1000; y += grid.spacingYmm) {
        if (x >= 0 && y >= 0) columns.push({ x, y });
      }
    }
  }
  const size = Math.max(180, grid.widthMm);

  return (
    <div className="plan-canvas" role="img" aria-label="Plano preliminar de la nave con filas de estantería y columnas">
      <svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="plan-grid" width="22" height="22" patternUnits="userSpaceOnUse">
            <path d="M 22 0 L 0 0 0 22" fill="none" stroke="#e9e7e0" strokeWidth="1" />
          </pattern>
          <pattern id="aisle-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="8" stroke="#edeae3" strokeWidth="2" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="1000" height="600" fill="#f8f7f2" />
        <rect x="40" y="40" width="920" height="520" rx="10" fill="url(#plan-grid)" />
        <g transform={`translate(68 74) scale(${scale})`}>
          <rect x="0" y="0" width={building.lengthMm} height={building.widthMm} fill="#fffefa" stroke="#26343d" strokeWidth={Math.max(90, 1 / scale)} />
          {result.banks.map((bank, bankIndex) => (
            <g key={`${bank.kind}-${bankIndex}`}>
              {bank.bands.map((band, bandIndex) => (
                <g key={bandIndex}>
                  <rect x="0" y={band.yMm} width={building.lengthMm} height={band.depthMm} fill="#dc7d36" stroke="#ac5720" strokeWidth={Math.max(25, 0.7 / scale)} rx={Math.max(35, 0.5 / scale)} />
                  {Array.from({ length: Math.max(0, result.bays - 1) }, (_, index) => {
                    const x = (index + 1) * input.rack.bayWidthMm;
                    return <line key={index} x1={x} y1={band.yMm} x2={x} y2={band.yMm + band.depthMm} stroke="#9e4f21" strokeWidth={Math.max(18, 0.45 / scale)} opacity="0.8" />;
                  })}
                </g>
              ))}
            </g>
          ))}
          {columns.map((column, index) => (
            <g key={index}>
              <rect x={column.x - size / 2 - grid.depthMm / 2} y={column.y - size / 2 - grid.widthMm / 2} width={grid.depthMm + size} height={grid.widthMm + size} fill="#c5d9d8" opacity="0.2" />
              <rect x={column.x - grid.depthMm / 2} y={column.y - grid.widthMm / 2} width={grid.depthMm} height={grid.widthMm} fill="#37464d" stroke="#fffefa" strokeWidth={Math.max(45, 1 / scale)} rx={Math.max(35, 0.5 / scale)} />
            </g>
          ))}
        </g>
        <text x="68" y="35" className="svg-label">PLANTA PRELIMINAR · ESTANTERÍA SELECTIVA</text>
        <text x="68" y="582" className="svg-dimension">LARGO {Math.round(building.lengthMm / 1000)} m</text>
        <text x="800" y="582" className="svg-dimension">ANCHO {Math.round(building.widthMm / 1000)} m</text>
      </svg>
      <div className="canvas-legend">
        <span><i className="legend-rack" /> Rack selectivo</span>
        <span><i className="legend-column" /> Columna</span>
        <span><i className="legend-aisle" /> Pasillo / área libre</span>
      </div>
    </div>
  );
}
