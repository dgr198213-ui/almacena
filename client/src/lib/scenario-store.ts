import type { WarehouseInput } from "../../../shared/warehouse/types";

export const SCENARIO_STORAGE_KEY = "almacena.scenario-store.v1";
export const SCENARIO_SCHEMA_VERSION = 1 as const;
export const BASE_SCENARIO_ID = "scenario-base";

export interface WarehouseScenario {
  id: string;
  name: string;
  input: WarehouseInput;
  createdAt: string;
  updatedAt: string;
}

export interface ScenarioCollection {
  schemaVersion: typeof SCENARIO_SCHEMA_VERSION;
  activeScenarioId: string;
  scenarios: WarehouseScenario[];
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface ScenarioLoadResult {
  collection: ScenarioCollection;
  warning: string | null;
}

function cloneInput(input: WarehouseInput): WarehouseInput {
  return {
    building: { ...input.building },
    rack: { ...input.rack },
    columns: { ...input.columns },
  };
}

function newId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return `scenario-${globalThis.crypto.randomUUID()}`;
  }
  return `scenario-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createInitialScenarioCollection(
  demoInput: WarehouseInput,
  now = new Date().toISOString(),
): ScenarioCollection {
  return {
    schemaVersion: SCENARIO_SCHEMA_VERSION,
    activeScenarioId: BASE_SCENARIO_ID,
    scenarios: [{
      id: BASE_SCENARIO_ID,
      name: "Escenario base",
      input: cloneInput(demoInput),
      createdAt: now,
      updatedAt: now,
    }],
  };
}

export function getBrowserStorage(): StorageLike | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isWarehouseInput(value: unknown): value is WarehouseInput {
  if (!isRecord(value) || !isRecord(value.building) || !isRecord(value.rack) || !isRecord(value.columns)) return false;
  const values = [
    value.building.widthMm,
    value.building.lengthMm,
    value.rack.depthMm,
    value.rack.flueMm,
    value.rack.minAisleMm,
    value.rack.bayWidthMm,
    value.rack.positionsPerBay,
    value.rack.levels,
    value.columns.widthMm,
    value.columns.depthMm,
    value.columns.spacingXmm,
    value.columns.spacingYmm,
    value.columns.offsetXmm,
    value.columns.offsetYmm,
  ];
  return values.every((entry) => typeof entry === "number" && Number.isFinite(entry));
}

function isScenario(value: unknown): value is WarehouseScenario {
  return isRecord(value)
    && typeof value.id === "string" && value.id.length > 0
    && typeof value.name === "string" && value.name.trim().length > 0
    && typeof value.createdAt === "string"
    && typeof value.updatedAt === "string"
    && isWarehouseInput(value.input);
}

function parseCollection(value: unknown): ScenarioCollection | null {
  if (!isRecord(value) || value.schemaVersion !== SCENARIO_SCHEMA_VERSION || !Array.isArray(value.scenarios)) return null;
  const scenarios = value.scenarios;
  if (scenarios.length === 0 || !scenarios.every(isScenario)) return null;
  const ids = scenarios.map((scenario) => scenario.id);
  if (new Set(ids).size !== ids.length || typeof value.activeScenarioId !== "string") return null;
  return {
    schemaVersion: SCENARIO_SCHEMA_VERSION,
    activeScenarioId: value.activeScenarioId,
    scenarios: scenarios.map((scenario) => ({ ...scenario, input: cloneInput(scenario.input) })),
  };
}

function migrateCollection(collection: ScenarioCollection, demoInput: WarehouseInput, now: string): ScenarioCollection {
  let scenarios = collection.scenarios;
  if (!scenarios.some((scenario) => scenario.id === BASE_SCENARIO_ID)) {
    const base = createInitialScenarioCollection(demoInput, now).scenarios[0];
    scenarios = [base, ...scenarios];
  }
  const activeScenarioId = scenarios.some((scenario) => scenario.id === collection.activeScenarioId)
    ? collection.activeScenarioId
    : BASE_SCENARIO_ID;
  return { ...collection, activeScenarioId, scenarios };
}

function preserveRecoveryCopy(storage: StorageLike, raw: string): void {
  try {
    storage.setItem(`${SCENARIO_STORAGE_KEY}.recovery`, raw);
  } catch {
    // Keep loading the demo even when there is no room for the optional recovery copy.
  }
}

export function loadScenarioCollection(
  storage: StorageLike | undefined,
  demoInput: WarehouseInput,
  now = new Date().toISOString(),
): ScenarioLoadResult {
  const fallback = createInitialScenarioCollection(demoInput, now);
  if (!storage) {
    return { collection: fallback, warning: "El almacenamiento local no está disponible; los cambios no persistirán al recargar." };
  }

  let raw: string | null;
  try {
    raw = storage.getItem(SCENARIO_STORAGE_KEY);
  } catch {
    return { collection: fallback, warning: "No se pudo leer el almacenamiento local; los cambios podrían perderse al recargar." };
  }
  if (raw === null) return { collection: fallback, warning: null };

  try {
    const parsed = parseCollection(JSON.parse(raw));
    if (parsed) return { collection: migrateCollection(parsed, demoInput, now), warning: null };
  } catch {
    // Invalid JSON is retained in a recovery key below before the demo is saved.
  }

  preserveRecoveryCopy(storage, raw);
  return {
    collection: fallback,
    warning: "El guardado anterior no era válido. Se cargó el escenario base y se conservó una copia local de recuperación.",
  };
}

export function saveScenarioCollection(storage: StorageLike | undefined, collection: ScenarioCollection): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SCENARIO_STORAGE_KEY, JSON.stringify(collection));
    return true;
  } catch {
    return false;
  }
}

export function selectScenario(collection: ScenarioCollection, scenarioId: string): ScenarioCollection {
  if (!collection.scenarios.some((scenario) => scenario.id === scenarioId)) return collection;
  return { ...collection, activeScenarioId: scenarioId };
}

export function updateScenarioInput(
  collection: ScenarioCollection,
  scenarioId: string,
  input: WarehouseInput,
  now = new Date().toISOString(),
): ScenarioCollection {
  return {
    ...collection,
    scenarios: collection.scenarios.map((scenario) => scenario.id === scenarioId
      ? { ...scenario, input: cloneInput(input), updatedAt: now }
      : scenario),
  };
}

export function createScenario(
  collection: ScenarioCollection,
  name: string,
  input: WarehouseInput,
  options: { id?: string; now?: string } = {},
): ScenarioCollection {
  const cleanedName = name.trim();
  if (!cleanedName) return collection;
  const now = options.now ?? new Date().toISOString();
  const scenario: WarehouseScenario = {
    id: options.id ?? newId(),
    name: cleanedName,
    input: cloneInput(input),
    createdAt: now,
    updatedAt: now,
  };
  return {
    ...collection,
    activeScenarioId: scenario.id,
    scenarios: [...collection.scenarios, scenario],
  };
}

export function duplicateScenario(
  collection: ScenarioCollection,
  scenarioId: string,
  options: { id?: string; now?: string } = {},
): ScenarioCollection {
  const source = collection.scenarios.find((scenario) => scenario.id === scenarioId);
  if (!source) return collection;
  return createScenario(collection, `${source.name} (copia)`, source.input, options);
}

export function renameScenario(
  collection: ScenarioCollection,
  scenarioId: string,
  name: string,
  now = new Date().toISOString(),
): ScenarioCollection {
  const cleanedName = name.trim();
  if (!cleanedName) return collection;
  return {
    ...collection,
    scenarios: collection.scenarios.map((scenario) => scenario.id === scenarioId
      ? { ...scenario, name: cleanedName, updatedAt: now }
      : scenario),
  };
}

export function deleteScenario(collection: ScenarioCollection, scenarioId: string): ScenarioCollection {
  if (scenarioId === BASE_SCENARIO_ID || collection.scenarios.length <= 1) return collection;
  if (!collection.scenarios.some((scenario) => scenario.id === scenarioId)) return collection;
  const scenarios = collection.scenarios.filter((scenario) => scenario.id !== scenarioId);
  const activeScenarioId = collection.activeScenarioId === scenarioId
    ? (scenarios.some((scenario) => scenario.id === BASE_SCENARIO_ID) ? BASE_SCENARIO_ID : scenarios[0].id)
    : collection.activeScenarioId;
  return { ...collection, activeScenarioId, scenarios };
}
