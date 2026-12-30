export interface PdfPoint {
  x: number;
  y: number;
}

export interface PdfCalibration {
  pointA: PdfPoint;
  pointB: PdfPoint;
  knownDistanceMm: number;
  mmPerPdfUnit: number;
}

export interface PdfUsableArea {
  pointA: PdfPoint;
  pointB: PdfPoint;
}

export interface BuildingDimensionsMm {
  lengthMm: number;
  widthMm: number;
}

export interface PdfBackgroundRecord {
  fileName: string;
  fileSize: number;
  blob: Blob;
  pageWidthPdfUnits: number;
  pageHeightPdfUnits: number;
  calibration: PdfCalibration;
  usableArea?: PdfUsableArea;
  savedAt: string;
}

const DATABASE_NAME = "almacena-local-files";
const DATABASE_VERSION = 1;
const STORE_NAME = "pdf-backgrounds";
const ACTIVE_KEY = "local-project";

export function calculatePdfCalibration(pointA: PdfPoint, pointB: PdfPoint, knownDistanceMm: number): PdfCalibration | null {
  if (!Number.isFinite(knownDistanceMm) || knownDistanceMm <= 0) return null;
  const distance = Math.hypot(pointB.x - pointA.x, pointB.y - pointA.y);
  if (!Number.isFinite(distance) || distance <= 0) return null;
  return {
    pointA: { ...pointA },
    pointB: { ...pointB },
    knownDistanceMm,
    mmPerPdfUnit: knownDistanceMm / distance,
  };
}

export function getUsableAreaDimensions(area: PdfUsableArea, mmPerPdfUnit: number): BuildingDimensionsMm | null {
  if (!Number.isFinite(mmPerPdfUnit) || mmPerPdfUnit <= 0) return null;
  const lengthMm = Math.abs(area.pointB.x - area.pointA.x) * mmPerPdfUnit;
  const widthMm = Math.abs(area.pointB.y - area.pointA.y) * mmPerPdfUnit;
  if (!Number.isFinite(lengthMm) || !Number.isFinite(widthMm) || lengthMm <= 0 || widthMm <= 0) return null;
  const snapToSolverGrid = (value: number) => Math.round(value / 50) * 50;
  const dimensions = { lengthMm: snapToSolverGrid(lengthMm), widthMm: snapToSolverGrid(widthMm) };
  if (dimensions.lengthMm < 5_000 || dimensions.widthMm < 5_000) return null;
  if (dimensions.lengthMm > 300_000 || dimensions.widthMm > 300_000) return null;
  return dimensions;
}

export function normalizePdfArea(area: PdfUsableArea): PdfUsableArea {
  return {
    pointA: { x: Math.min(area.pointA.x, area.pointB.x), y: Math.min(area.pointA.y, area.pointB.y) },
    pointB: { x: Math.max(area.pointA.x, area.pointB.x), y: Math.max(area.pointA.y, area.pointB.y) },
  };
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB no está disponible en este navegador."));
      return;
    }
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("No se pudo abrir el almacenamiento local."));
  });
}

export async function loadPdfBackground(): Promise<PdfBackgroundRecord | null> {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(ACTIVE_KEY);
      request.onsuccess = () => resolve((request.result as PdfBackgroundRecord | undefined) ?? null);
      request.onerror = () => reject(request.error ?? new Error("No se pudo leer el PDF local."));
    });
  } finally {
    database.close();
  }
}

export async function savePdfBackground(record: PdfBackgroundRecord): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put(record, ACTIVE_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("No se pudo guardar el PDF."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Se canceló el guardado del PDF."));
    });
  } finally {
    database.close();
  }
}

export async function deletePdfBackground(): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).delete(ACTIVE_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("No se pudo eliminar el PDF local."));
    });
  } finally {
    database.close();
  }
}
