import { describe, expect, it } from "vitest";
import { BASE_SCENARIO_ID, SCENARIO_STORAGE_KEY, createInitialScenarioCollection, createScenario, deleteScenario, duplicateScenario, loadScenarioCollection, renameScenario, saveScenarioCollection, selectScenario, updateScenarioInput, type StorageLike } from "./scenario-store";
import type { WarehouseInput } from "../../../shared/warehouse/types";

const DEMO: WarehouseInput = {
  building: { widthMm: 60_000, lengthMm: 100_000 },
  rack: { depthMm: 1_000, flueMm: 200, minAisleMm: 3_000, bayWidthMm: 2_700, positionsPerBay: 3, levels: 5 },
  columns: { widthMm: 400, depthMm: 400, spacingXmm: 12_000, spacingYmm: 12_000, offsetXmm: 6_000, offsetYmm: 6_000 },
};

class MemoryStorage implements StorageLike {
  values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
}

function active(collection = createInitialScenarioCollection(DEMO, "2026-01-01T00:00:00.000Z")) {
  return collection.scenarios.find((scenario) => scenario.id === collection.activeScenarioId)!;
}

describe("gestión de escenarios", () => {
  it("inicia con un escenario base y crea/duplica/renombra alternativas independientes", () => {
    const base = createInitialScenarioCollection(DEMO, "2026-01-01T00:00:00.000Z");
    expect(base.activeScenarioId).toBe(BASE_SCENARIO_ID);
    expect(base.scenarios).toHaveLength(1);

    const variant = createScenario(base, "Pasillo ampliado", DEMO, { id: "variant", now: "2026-01-02T00:00:00.000Z" });
    const changed = updateScenarioInput(variant, "variant", {
      ...DEMO,
      rack: { ...DEMO.rack, minAisleMm: 4_500 },
    }, "2026-01-03T00:00:00.000Z");
    const copy = duplicateScenario(changed, "variant", { id: "variant-copy", now: "2026-01-04T00:00:00.000Z" });

    expect(active(copy).name).toBe("Pasillo ampliado (copia)");
    expect(active(copy).input.rack.minAisleMm).toBe(4_500);
    expect(active(copy).input).not.toBe(changed.scenarios.find((scenario) => scenario.id === "variant")!.input);
    expect(copy.scenarios.find((scenario) => scenario.id === BASE_SCENARIO_ID)!.input.rack.minAisleMm).toBe(3_000);

    const renamed = renameScenario(copy, "variant-copy", "Alternativa B", "2026-01-05T00:00:00.000Z");
    expect(active(renamed).name).toBe("Alternativa B");
  });

  it("cambia de escenario y vuelve al base al eliminar la alternativa activa; protege el base", () => {
    const base = createInitialScenarioCollection(DEMO, "2026-01-01T00:00:00.000Z");
    const variant = createScenario(base, "Opción", DEMO, { id: "variant" });
    const selected = selectScenario(variant, BASE_SCENARIO_ID);
    expect(selected.activeScenarioId).toBe(BASE_SCENARIO_ID);
    expect(selectScenario(selected, "no-existe")).toBe(selected);

    const deleteBase = deleteScenario(variant, BASE_SCENARIO_ID);
    expect(deleteBase.scenarios).toHaveLength(2);
    const deleted = deleteScenario(variant, "variant");
    expect(deleted.scenarios).toHaveLength(1);
    expect(deleted.activeScenarioId).toBe(BASE_SCENARIO_ID);
  });

  it("guarda y carga el estado versionado desde almacenamiento local", () => {
    const storage = new MemoryStorage();
    const initial = createInitialScenarioCollection(DEMO, "2026-01-01T00:00:00.000Z");
    const variant = createScenario(initial, "Alternativa", DEMO, { id: "variant", now: "2026-01-02T00:00:00.000Z" });
    expect(saveScenarioCollection(storage, variant)).toBe(true);
    const loaded = loadScenarioCollection(storage, DEMO, "2026-01-03T00:00:00.000Z");
    expect(loaded.warning).toBeNull();
    expect(loaded.collection).toEqual(variant);
  });

  it("recupera JSON inválido, guarda una copia recuperable y vuelve al escenario base", () => {
    const storage = new MemoryStorage();
    storage.setItem(SCENARIO_STORAGE_KEY, "{ esto no es json");
    const loaded = loadScenarioCollection(storage, DEMO, "2026-01-01T00:00:00.000Z");
    expect(loaded.collection.activeScenarioId).toBe(BASE_SCENARIO_ID);
    expect(loaded.warning).toMatch(/copia local de recuperación/);
    expect(storage.getItem(`${SCENARIO_STORAGE_KEY}.recovery`)).toBe("{ esto no es json");
  });

  it("migra colecciones válidas sin escenario base, conservando la selección activa", () => {
    const storage = new MemoryStorage();
    const initial = createInitialScenarioCollection(DEMO, "2026-01-01T00:00:00.000Z");
    const variant = createScenario(initial, "Alternativa", DEMO, { id: "variant" });
    const oldShape = { ...variant, scenarios: variant.scenarios.filter((scenario) => scenario.id !== BASE_SCENARIO_ID) };
    storage.setItem(SCENARIO_STORAGE_KEY, JSON.stringify(oldShape));

    const migrated = loadScenarioCollection(storage, DEMO, "2026-01-03T00:00:00.000Z");
    expect(migrated.collection.scenarios.map((scenario) => scenario.id)).toContain(BASE_SCENARIO_ID);
    expect(migrated.collection.activeScenarioId).toBe("variant");
  });
});
