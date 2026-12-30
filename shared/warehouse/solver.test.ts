import { describe, expect, it } from "vitest";
import { solveLayout } from "./solver";
import type { WarehouseInput } from "./types";

const base: WarehouseInput = {
  building: { widthMm: 6_000, lengthMm: 5_000 },
  rack: { depthMm: 1_000, flueMm: 200, minAisleMm: 3_000, bayWidthMm: 2_500, positionsPerBay: 2, levels: 2 },
  columns: { widthMm: 400, depthMm: 400, spacingXmm: 0, spacingYmm: 0, offsetXmm: 1_250, offsetYmm: 500 },
};

describe("solveLayout", () => {
  it("repeats the same result for identical inputs", () => {
    expect(solveLayout(base)).toEqual(solveLayout(base));
    expect(solveLayout(base).positions).toBe(16);
  });

  it("removes a bay face when a column crosses the rack band", () => {
    const withColumn: WarehouseInput = {
      ...base,
      columns: { ...base.columns, spacingXmm: 10_000, spacingYmm: 10_000 },
    };
    const result = solveLayout(withColumn);
    expect(result.nominalPositions).toBe(16);
    expect(result.positions).toBe(12);
    expect(result.lostPositions).toBe(4);
  });

  it("returns a clear warning when no rack bank fits", () => {
    const result = solveLayout({ ...base, building: { widthMm: 3_000, lengthMm: 5_000 } });
    expect(result.positions).toBe(0);
    expect(result.warnings.some((warning) => warning.includes("No cabe"))).toBe(true);
  });

  it("rejects levels outside the supported range", () => {
    const result = solveLayout({ ...base, rack: { ...base.rack, levels: 21 } });
    expect(result.positions).toBe(0);
    expect(result.warnings.some((warning) => warning.includes("20 niveles"))).toBe(true);
  });
});
