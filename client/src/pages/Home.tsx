import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowDownToLine, ChevronDown, CircleHelp, Columns3, FileText, Layers3, RotateCcw, Ruler, Warehouse } from "lucide-react";
import PlanCanvas from "@/components/warehouse/PlanCanvas";
import { solveLayout } from "../../../shared/warehouse/solver";
import type { WarehouseInput } from "../../../shared/warehouse/types";
import "@/styles/warehouse.css";
import ScenarioManagerDialog from "@/components/warehouse/ScenarioManagerDialog";
import { createScenario, deleteScenario, duplicateScenario, getBrowserStorage, loadScenarioCollection, renameScenario, saveScenarioCollection, selectScenario, updateScenarioInput } from "@/lib/scenario-store";
import { deletePdfBackground, getUsableAreaDimensions, loadPdfBackground, savePdfBackground, type PdfBackgroundRecord } from "@/lib/pdf-background-store";

const PdfCalibrationDialog = lazy(() => import("@/components/warehouse/PdfCalibrationDialog"));

const DEMO: WarehouseInput = {
  building: { widthMm: 60_000, lengthMm: 100_000 },
  rack: { depthMm: 1_000, flueMm: 200, minAisleMm: 3_000, bayWidthMm: 2_700, positionsPerBay: 3, levels: 5 },
  columns: { widthMm: 400, depthMm: 400, spacingXmm: 12_000, spacingYmm: 12_000, offsetXmm: 6_000, offsetYmm: 6_000 },
};

function Metric({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return <div className="metric"><span>{label}</span><strong>{value}{unit && <small>{unit}</small>}</strong></div>;
}

function NumberField({ label, value, min = 0, max, step = 50, unit, onChange }: {
  label: string; value: number; min?: number; max?: number; step?: number; unit: string; onChange: (value: number) => void;
}) {
  return (
    <label className="field-row">
      <span>{label}</span>
      <span className="field-input-wrap">
        <input type="number" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
        <em>{unit}</em>
      </span>
    </label>
  );
}

export default function Home() {
  const [initialLoad] = useState(() => loadScenarioCollection(getBrowserStorage(), DEMO));
  const [scenarioStore, setScenarioStore] = useState(initialLoad.collection);
  const [scenarioManagerOpen, setScenarioManagerOpen] = useState(false);
  const [pdfDialogOpen, setPdfDialogOpen] = useState(false);
  const [pdfBackground, setPdfBackground] = useState<PdfBackgroundRecord | null>(null);
  const [pdfLoadStatus, setPdfLoadStatus] = useState<"loading" | "ready" | "error">("loading");
  const [saveStatus, setSaveStatus] = useState<"saved" | "error">("saved");
  const activeScenario = scenarioStore.scenarios.find((scenario) => scenario.id === scenarioStore.activeScenarioId) ?? scenarioStore.scenarios[0];
  const input = activeScenario.input;
  useEffect(() => {
    setSaveStatus(saveScenarioCollection(getBrowserStorage(), scenarioStore) ? "saved" : "error");
  }, [scenarioStore]);
  useEffect(() => {
    let active = true;
    void loadPdfBackground().then((record) => {
      if (!active) return;
      setPdfBackground(record);
      setPdfLoadStatus("ready");
    }).catch(() => {
      if (!active) return;
      setPdfLoadStatus("error");
    });
    return () => { active = false; };
  }, []);
  const result = useMemo(() => solveLayout(input), [input]);
  const updateActiveInput = (update: (current: WarehouseInput) => WarehouseInput) => setScenarioStore((current) => {
    const selected = current.scenarios.find((scenario) => scenario.id === current.activeScenarioId) ?? current.scenarios[0];
    return selected ? updateScenarioInput(current, selected.id, update(selected.input)) : current;
  });
  const updateBuilding = (key: "widthMm" | "lengthMm", value: number) => updateActiveInput((current) => ({ ...current, building: { ...current.building, [key]: value } }));
  const updateRack = (key: keyof WarehouseInput["rack"], value: number) => updateActiveInput((current) => ({ ...current, rack: { ...current.rack, [key]: value } }));
  const updateColumns = (key: keyof WarehouseInput["columns"], value: number) => updateActiveInput((current) => ({ ...current, columns: { ...current.columns, [key]: value } }));
  const positionsText = new Intl.NumberFormat("es-ES").format(result.positions);
  const lostText = new Intl.NumberFormat("es-ES").format(result.lostPositions);
  const persistPdfBackground = async (record: PdfBackgroundRecord) => {
    await savePdfBackground(record);
    setPdfBackground(record);
    if (record.usableArea) {
      const dimensions = getUsableAreaDimensions(record.usableArea, record.calibration.mmPerPdfUnit);
      if (dimensions) setScenarioStore((current) => ({
        ...current,
        scenarios: current.scenarios.map((scenario) => ({
          ...scenario,
          input: { ...scenario.input, building: dimensions },
        })),
      }));
    }
  };
  const removePdfBackground = async () => {
    await deletePdfBackground();
    setPdfBackground(null);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href={import.meta.env.BASE_URL} aria-label="Almacena, inicio">
          <span className="brand-mark"><i /><i /><i /></span>
          <span>almacena<small>DISEÑO TÉCNICO</small></span>
        </a>
        <div className="project-crumb"><span>Proyecto local</span><b>/</b><select className="scenario-select" aria-label="Escenario activo" value={activeScenario.id} onChange={(event) => setScenarioStore((current) => selectScenario(current, event.target.value))}>{scenarioStore.scenarios.map((scenario) => <option key={scenario.id} value={scenario.id}>{scenario.name}</option>)}</select><ChevronDown size={15} /></div>
        <div className="topbar-actions">
          <span className={`draft-pill${saveStatus === "error" ? " is-error" : ""}`} role="status" title={saveStatus === "saved" ? "Guardado en este navegador" : "No se pudo guardar en este navegador"}><i /> {saveStatus === "saved" ? "Guardado local" : "No guardado"}</span>
          <button className="icon-button" aria-label="Ayuda" title="Ayuda"><CircleHelp size={17} /></button>
        </div>
      </header>

      <main className="workspace">
        <aside className="control-panel">
          <div className="panel-heading">
            <div><span className="eyebrow">EDITOR DE PLANTA</span><h1>Parámetros</h1></div>
            <button className="reset-button" onClick={() => updateActiveInput(() => DEMO)} title="Restaurar parámetros demo para este escenario"><RotateCcw size={15} /></button>
          </div>
          <section className="control-section">
            <h2><Warehouse size={16} /> Nave</h2>
            <NumberField label="Largo útil" value={input.building.lengthMm} min={5_000} max={300_000} step={1_000} unit="mm" onChange={(v) => updateBuilding("lengthMm", v)} />
            <NumberField label="Ancho útil" value={input.building.widthMm} min={5_000} max={300_000} step={1_000} unit="mm" onChange={(v) => updateBuilding("widthMm", v)} />
            {pdfBackground?.usableArea && <p className="field-hint">Dimensiones obtenidas del área PDF y aplicadas a todos los escenarios; puedes ajustarlas por escenario.</p>}
          </section>
          <section className="control-section">
            <h2><Layers3 size={16} /> Estantería selectiva</h2>
            <NumberField label="Fondo de rack" value={input.rack.depthMm} min={500} max={2_500} unit="mm" onChange={(v) => updateRack("depthMm", v)} />
            <NumberField label="Pasillo mínimo" value={input.rack.minAisleMm} min={1_000} max={10_000} step={100} unit="mm" onChange={(v) => updateRack("minAisleMm", v)} />
            <NumberField label="Ancho de módulo" value={input.rack.bayWidthMm} min={1_000} max={5_000} step={100} unit="mm" onChange={(v) => updateRack("bayWidthMm", v)} />
            <div className="field-pair">
              <NumberField label="Palés / módulo" value={input.rack.positionsPerBay} min={1} max={10} step={1} unit="uds" onChange={(v) => updateRack("positionsPerBay", v)} />
              <NumberField label="Niveles" value={input.rack.levels} min={1} max={20} step={1} unit="uds" onChange={(v) => updateRack("levels", v)} />
            </div>
          </section>
          <section className="control-section">
            <h2><Columns3 size={16} /> Retícula de columnas</h2>
            <NumberField label="Separación longitudinal" value={input.columns.spacingXmm} min={0} max={60_000} step={1_000} unit="mm" onChange={(v) => updateColumns("spacingXmm", v)} />
            <NumberField label="Separación transversal" value={input.columns.spacingYmm} min={0} max={60_000} step={1_000} unit="mm" onChange={(v) => updateColumns("spacingYmm", v)} />
            <NumberField label="Sección de columna" value={input.columns.widthMm} min={100} max={2_000} step={50} unit="mm" onChange={(v) => { updateColumns("widthMm", v); updateColumns("depthMm", v); }} />
            <p className="field-hint">La retícula se genera a partir de las separaciones y desfases de demostración.</p>
          </section>
          <div className="panel-footnote"><AlertTriangle size={15} /><span>Los resultados son preliminares y requieren validación técnica.</span></div>
        </aside>

        <section className="drawing-area">
          <div className="drawing-toolbar">
            <div className="drawing-title"><span className="eyebrow">PROYECTO LOCAL · ESCENARIO</span><h2>{activeScenario.name}</h2><p>Plano conceptual · Unidades en milímetros</p></div>
            <div className="drawing-tools"><span className="tool-chip"><Ruler size={15} /> Planta 2D</span><button className={`toolbar-button${pdfBackground ? " is-active" : ""}`} disabled={pdfLoadStatus === "loading"} onClick={() => setPdfDialogOpen(true)}><FileText size={15} /> {pdfLoadStatus === "loading" ? "PDF…" : pdfBackground ? "PDF calibrado" : "Cargar PDF"}</button><button className="toolbar-button" onClick={() => setScenarioManagerOpen(true)}><Layers3 size={15} /> Escenarios · {scenarioStore.scenarios.length}</button><button className="toolbar-button" onClick={() => updateActiveInput(() => DEMO)}><ArrowDownToLine size={15} /> Cargar ejemplo</button></div>
          </div>
          <div className="canvas-frame"><PlanCanvas input={input} result={result} pdfBackground={pdfBackground} /></div>
          <div className="drawing-caption"><span><i className="status-dot" /> Cálculo local · motor v{result.engineVersion}</span><span>{pdfBackground?.usableArea ? "PDF calibrado · retícula de columnas parametrizada" : "Vista esquemática, no apta para obra"}</span></div>
        </section>

        <aside className="insight-panel" aria-live="polite">
          <div className="insight-head"><div><span className="eyebrow">CAPACIDAD PRELIMINAR</span><h2>Resumen</h2></div><span className="prelim-tag">NO VALIDADO</span></div>
          <div className="capacity-card"><span>Posiciones físicas</span><strong>{positionsText}</strong><small>posiciones estimadas</small></div>
          <div className="metric-list">
            <Metric label="Módulos longitudinales" value={String(result.bays)} />
            <Metric label="Bancos de estantería" value={String(result.banks.length)} />
            <Metric label="Pérdida por columnas" value={lostText} unit="pos." />
          </div>
          <div className="summary-divider" />
          <div className="spec-block"><span className="eyebrow">CONFIGURACIÓN</span><div><span>Palé / escenario</span><strong>Estándar · demo</strong></div><div><span>Niveles uniformes</span><strong>{input.rack.levels}</strong></div><div><span>Pasillo mínimo</span><strong>{(input.rack.minAisleMm / 1000).toFixed(1)} m</strong></div></div>
          <div className="warning-box"><AlertTriangle size={16} /><div><strong>Estimación de capacidad</strong><p>El conteo descuenta módulos interferidos por columnas. No valida estructura, holguras ni normativa.</p></div></div>
          <div className="engine-note">Motor determinista · rejilla de 50 mm</div>
        </aside>
      </main>
      {scenarioManagerOpen && <ScenarioManagerDialog
        scenarios={scenarioStore.scenarios}
        activeScenarioId={scenarioStore.activeScenarioId}
        storageWarning={initialLoad.warning}
        onSelect={(id) => setScenarioStore((current) => selectScenario(current, id))}
        onCreate={(name) => setScenarioStore((current) => createScenario(current, name, DEMO))}
        onDuplicate={(id) => setScenarioStore((current) => duplicateScenario(current, id))}
        onRename={(id, name) => setScenarioStore((current) => renameScenario(current, id, name))}
        onDelete={(id) => setScenarioStore((current) => deleteScenario(current, id))}
        onClose={() => setScenarioManagerOpen(false)}
      />}
      {pdfDialogOpen && pdfLoadStatus !== "loading" && <Suspense fallback={<div className="pdf-modal-backdrop"><p className="pdf-dialog-loading">Cargando herramientas PDF…</p></div>}>
        <PdfCalibrationDialog
          initialPdf={pdfBackground}
          onSave={persistPdfBackground}
          onDelete={removePdfBackground}
          onClose={() => setPdfDialogOpen(false)}
        />
      </Suspense>}
    </div>
  );
}
