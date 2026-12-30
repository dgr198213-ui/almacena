import type { LayoutBank, LayoutResult, RackBand, WarehouseInput } from "./types";

export const ENGINE_VERSION = "0.1.0";
const GRID_MM = 50;

type Column = { x: number; y: number; width: number; depth: number };
type State = { score: number; previous: number; bank: LayoutBank | null };

function ceilGrid(value: number): number {
  return Math.ceil(value / GRID_MM) * GRID_MM;
}

function overlaps(a0: number, a1: number, b0: number, b1: number): boolean {
  return a0 < b1 && b0 < a1;
}

function validate(input: WarehouseInput): string[] {
  const errors: string[] = [];
  const positive = [
    ["Ancho de nave", input.building.widthMm],
    ["Largo de nave", input.building.lengthMm],
    ["Fondo de rack", input.rack.depthMm],
    ["Ancho de pasillo", input.rack.minAisleMm],
    ["Ancho de módulo", input.rack.bayWidthMm],
    ["Posiciones por módulo", input.rack.positionsPerBay],
    ["Niveles", input.rack.levels],
    ["Ancho de columna", input.columns.widthMm],
    ["Fondo de columna", input.columns.depthMm],
  ] as const;
  for (const [label, value] of positive) {
    if (!Number.isFinite(value) || value <= 0) errors.push(`${label}: introduce un valor mayor que cero.`);
  }
  if (input.building.widthMm > 300_000 || input.building.lengthMm > 300_000) {
    errors.push("La nave de demostración admite dimensiones máximas de 300 m.");
  }
  if (input.rack.levels > 20) errors.push("El ejemplo admite hasta 20 niveles uniformes.");
  if (input.rack.positionsPerBay > 10) errors.push("El ejemplo admite hasta 10 palés por módulo y cara.");
  if (input.rack.flueMm < 0 || !Number.isFinite(input.rack.flueMm)) errors.push("La chimenea no puede ser negativa.");
  for (const value of [input.building.widthMm, input.building.lengthMm, input.rack.depthMm, input.rack.flueMm, input.rack.minAisleMm]) {
    if (Number.isFinite(value) && value % GRID_MM !== 0) errors.push("Las dimensiones principales deben avanzar en pasos de 50 mm.");
  }
  return errors;
}

function makeColumns(input: WarehouseInput): Column[] {
  const { columns, building } = input;
  if (columns.spacingXmm <= 0 || columns.spacingYmm <= 0) return [];
  const result: Column[] = [];
  for (let x = columns.offsetXmm; x < building.lengthMm; x += columns.spacingXmm) {
    for (let y = columns.offsetYmm; y < building.widthMm; y += columns.spacingYmm) {
      if (x >= 0 && y >= 0) result.push({ x, y, width: columns.depthMm, depth: columns.widthMm });
      if (result.length >= 4000) return result;
    }
  }
  return result;
}

function scoreBank(
  input: WarehouseInput,
  columns: Column[],
  yMm: number,
  kind: "single" | "double",
  bays: number,
): LayoutBank {
  const depth = ceilGrid(input.rack.depthMm);
  const flue = ceilGrid(input.rack.flueMm);
  const bands: RackBand[] = kind === "single"
    ? [{ yMm, depthMm: depth }]
    : [{ yMm, depthMm: depth }, { yMm: yMm + depth + flue, depthMm: depth }];
  const blocked = new Set<string>();
  for (let face = 0; face < bands.length; face++) {
    const band = bands[face];
    for (const column of columns) {
      if (!overlaps(band.yMm, band.yMm + band.depthMm, column.y, column.y + column.depth)) continue;
      const firstBay = Math.max(0, Math.floor((column.x - column.width / 2) / input.rack.bayWidthMm));
      const lastBay = Math.min(bays - 1, Math.floor((column.x + column.width / 2) / input.rack.bayWidthMm));
      for (let bay = firstBay; bay <= lastBay; bay++) {
        const bayStart = bay * input.rack.bayWidthMm;
        const bayEnd = Math.min(input.building.lengthMm, bayStart + input.rack.bayWidthMm);
        if (overlaps(bayStart, bayEnd, column.x - column.width / 2, column.x + column.width / 2)) {
          blocked.add(`${face}:${bay}`);
        }
      }
    }
  }
  const capacityPerBay = input.rack.positionsPerBay * input.rack.levels;
  const nominalPositions = bands.length * bays * capacityPerBay;
  return {
    kind,
    yMm,
    widthMm: bands.length === 1 ? depth : depth * 2 + flue,
    faces: bands.length,
    bands,
    positions: Math.max(0, nominalPositions - blocked.size * capacityPerBay),
    blockedBays: blocked.size,
  };
}

export function solveLayout(input: WarehouseInput): LayoutResult {
  const errors = validate(input);
  if (errors.length) {
    return {
      engineVersion: ENGINE_VERSION, banks: [], positions: 0, nominalPositions: 0,
      lostPositions: 0, bays: 0, occupiedWidthMm: 0, unusedWidthMm: input.building.widthMm,
      warnings: errors,
    };
  }

  const bays = Math.floor(input.building.lengthMm / input.rack.bayWidthMm);
  const widthUnits = Math.floor(input.building.widthMm / GRID_MM);
  const columns = makeColumns(input);
  const dp: Array<State | undefined> = Array(widthUnits + 1);
  dp[0] = { score: 0, previous: -1, bank: null };
  const options = ["double", "single"] as const;

  for (let yUnit = 0; yUnit <= widthUnits; yUnit++) {
    const current = dp[yUnit];
    if (!current) continue;
    const yMm = yUnit * GRID_MM;
    for (const kind of options) {
      const bank = scoreBank(input, columns, yMm, kind, bays);
      const storageUnits = Math.ceil(bank.widthMm / GRID_MM);
      const aisleUnits = Math.ceil(ceilGrid(input.rack.minAisleMm) / GRID_MM);
      const next = yUnit + storageUnits + aisleUnits;
      if (next > widthUnits) continue;
      const score = current.score + bank.positions;
      if (!dp[next] || score > dp[next]!.score) dp[next] = { score, previous: yUnit, bank };
    }
  }

  let terminal = 0;
  for (let i = 1; i <= widthUnits; i++) {
    if (dp[i] && dp[i]!.score > (dp[terminal]?.score ?? -1)) terminal = i;
  }
  const banks: LayoutBank[] = [];
  let cursor = terminal;
  while (cursor > 0 && dp[cursor]?.bank) {
    const state = dp[cursor]!;
    banks.push(state.bank!);
    cursor = state.previous;
  }
  banks.reverse();
  const positions = banks.reduce((sum, bank) => sum + bank.positions, 0);
  const nominalPositions = banks.reduce((sum, bank) => sum + bank.faces * bays * input.rack.positionsPerBay * input.rack.levels, 0);
  const occupiedWidthMm = banks.reduce((sum, bank) => sum + bank.widthMm + ceilGrid(input.rack.minAisleMm), 0);
  const warnings: string[] = [];
  if (bays === 0) warnings.push("El largo de la nave no permite alojar un módulo completo.");
  if (banks.length === 0) warnings.push("No cabe una fila válida con el fondo de rack y el pasillo indicados.");
  if (positions === 0 && banks.length > 0) warnings.push("Las columnas bloquean todas las posiciones calculadas.");
  if (nominalPositions > positions) warnings.push("Algunas posiciones se han descontado por interferencia con columnas.");
  warnings.push("Cálculo preliminar: no verifica estructura, holguras normativas, incendios ni operación.");
  return {
    engineVersion: ENGINE_VERSION, banks, positions, nominalPositions,
    lostPositions: nominalPositions - positions, bays, occupiedWidthMm,
    unusedWidthMm: Math.max(0, input.building.widthMm - occupiedWidthMm), warnings,
  };
}
