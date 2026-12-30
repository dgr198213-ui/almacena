export interface WarehouseInput {
  building: { widthMm: number; lengthMm: number };
  rack: {
    depthMm: number;
    flueMm: number;
    minAisleMm: number;
    bayWidthMm: number;
    positionsPerBay: number;
    levels: number;
  };
  columns: {
    widthMm: number;
    depthMm: number;
    spacingXmm: number;
    spacingYmm: number;
    offsetXmm: number;
    offsetYmm: number;
  };
}

export interface RackBand {
  yMm: number;
  depthMm: number;
}

export interface LayoutBank {
  kind: "single" | "double";
  yMm: number;
  widthMm: number;
  faces: number;
  bands: RackBand[];
  positions: number;
  blockedBays: number;
}

export interface LayoutResult {
  engineVersion: string;
  banks: LayoutBank[];
  positions: number;
  nominalPositions: number;
  lostPositions: number;
  bays: number;
  occupiedWidthMm: number;
  unusedWidthMm: number;
  warnings: string[];
}
