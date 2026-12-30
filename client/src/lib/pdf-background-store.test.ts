import { describe, expect, it } from "vitest";
import { calculatePdfCalibration, getUsableAreaDimensions, normalizePdfArea } from "./pdf-background-store";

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

  it("deriva largo y ancho del rectángulo útil y ajusta a la rejilla del solver", () => {
    expect(getUsableAreaDimensions({ pointA: { x: 100, y: 80 }, pointB: { x: 1_100, y: 580 } }, 10))
      .toEqual({ lengthMm: 10_000, widthMm: 5_000 });
  });

  it("normaliza esquinas en cualquier orden y rechaza áreas degeneradas", () => {
    expect(normalizePdfArea({ pointA: { x: 9, y: 8 }, pointB: { x: 1, y: 2 } }))
      .toEqual({ pointA: { x: 1, y: 2 }, pointB: { x: 9, y: 8 } });
    expect(getUsableAreaDimensions({ pointA: { x: 1, y: 1 }, pointB: { x: 1, y: 10 } }, 1)).toBeNull();
  });

  it("rechaza dimensiones fuera del rango aceptado por el editor de nave", () => {
    expect(getUsableAreaDimensions({ pointA: { x: 0, y: 0 }, pointB: { x: 4_000, y: 4_000 } }, 1)).toBeNull();
    expect(getUsableAreaDimensions({ pointA: { x: 0, y: 0 }, pointB: { x: 301_000, y: 10_000 } }, 1)).toBeNull();
  });
});
