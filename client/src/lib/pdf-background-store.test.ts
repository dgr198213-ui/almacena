import { describe, expect, it } from "vitest";
import { calculatePdfCalibration } from "./pdf-background-store";

describe("calibración de plano PDF", () => {
  it("calcula el factor de unidades PDF a milímetros desde dos puntos conocidos", () => {
    const calibration = calculatePdfCalibration({ x: 10, y: 20 }, { x: 310, y: 420 }, 5_000);
    expect(calibration).toEqual({
      pointA: { x: 10, y: 20 },
      pointB: { x: 310, y: 420 },
      knownDistanceMm: 5_000,
      mmPerPdfUnit: 10,
    });
  });

  it("rechaza cotas nulas, no finitas y puntos coincidentes", () => {
    expect(calculatePdfCalibration({ x: 0, y: 0 }, { x: 0, y: 0 }, 1_000)).toBeNull();
    expect(calculatePdfCalibration({ x: 0, y: 0 }, { x: 1, y: 0 }, 0)).toBeNull();
    expect(calculatePdfCalibration({ x: 0, y: 0 }, { x: 1, y: 0 }, Number.NaN)).toBeNull();
  });
});
