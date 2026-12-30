import { useEffect, useMemo, useState } from "react";
import { Copy, Layers3, Pencil, Plus, Trash2, X } from "lucide-react";
import { solveLayout } from "../../../../shared/warehouse/solver";
import { BASE_SCENARIO_ID, type WarehouseScenario } from "@/lib/scenario-store";

interface ScenarioManagerDialogProps {
  scenarios: WarehouseScenario[];
  activeScenarioId: string;
  storageWarning: string | null;
  onSelect: (id: string) => void;
  onCreate: (name: string) => void;
  onDuplicate: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

const numberFormat = new Intl.NumberFormat("es-ES");

type FormMode = "create" | "rename" | null;

export default function ScenarioManagerDialog({
  scenarios,
  activeScenarioId,
  storageWarning,
  onSelect,
  onCreate,
  onDuplicate,
  onRename,
  onDelete,
  onClose,
}: ScenarioManagerDialogProps) {
  const [formMode, setFormMode] = useState<FormMode>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [formError, setFormError] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const stats = useMemo(() => scenarios.map((scenario) => ({
    id: scenario.id,
    result: solveLayout(scenario.input),
  })), [scenarios]);
  const activePositions = stats.find((entry) => entry.id === activeScenarioId)?.result.positions ?? 0;
  const deleting = scenarios.find((scenario) => scenario.id === deleteId);

  const openCreate = () => {
    setFormMode("create");
    setEditingId(null);
    setDraftName("Escenario nuevo");
    setFormError("");
  };

  const openRename = (scenario: WarehouseScenario) => {
    setFormMode("rename");
    setEditingId(scenario.id);
    setDraftName(scenario.name);
    setFormError("");
  };

  const closeForm = () => {
    setFormMode(null);
    setEditingId(null);
    setFormError("");
  };

  const submitName = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = draftName.trim();
    if (!name) {
      setFormError("Escribe un nombre para el escenario.");
      return;
    }
    if (formMode === "create") onCreate(name);
    if (formMode === "rename" && editingId) onRename(editingId, name);
    closeForm();
  };

  return (
    <div className="scenario-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="scenario-dialog" role="dialog" aria-modal="true" aria-labelledby="scenario-dialog-title">
        <header className="scenario-dialog-header">
          <div>
            <span className="eyebrow">PROYECTO LOCAL</span>
            <h2 id="scenario-dialog-title"><Layers3 size={18} /> Escenarios</h2>
          </div>
          <button className="scenario-close-button" type="button" onClick={onClose} aria-label="Cerrar gestor de escenarios"><X size={18} /></button>
        </header>

        <p className="scenario-intro">Cada alternativa conserva sus propios parámetros. Compara aquí la capacidad calculada frente al escenario activo.</p>
        {storageWarning && <p className="scenario-storage-warning" role="status">{storageWarning}</p>}

        {formMode && (
          <form className="scenario-name-form" onSubmit={submitName}>
            <label htmlFor="scenario-name">{formMode === "create" ? "Nombre del nuevo escenario" : "Renombrar escenario"}</label>
            <input id="scenario-name" value={draftName} autoFocus maxLength={80} onChange={(event) => { setDraftName(event.target.value); setFormError(""); }} />
            {formError && <p className="scenario-form-error" role="alert">{formError}</p>}
            <div className="scenario-form-actions">
              <button className="scenario-secondary-button" type="button" onClick={closeForm}>Cancelar</button>
              <button className="scenario-primary-button" type="submit">{formMode === "create" ? "Crear escenario" : "Guardar nombre"}</button>
            </div>
          </form>
        )}

        {deleting && (
          <div className="scenario-delete-confirm" role="alert">
            <strong>¿Eliminar «{deleting.name}»?</strong>
            <span>Esta acción solo elimina esta alternativa de este navegador. No se puede deshacer.</span>
            <div className="scenario-form-actions">
              <button className="scenario-secondary-button" type="button" onClick={() => setDeleteId(null)}>Cancelar</button>
              <button className="scenario-danger-button" type="button" onClick={() => { onDelete(deleting.id); setDeleteId(null); }}>Eliminar escenario</button>
            </div>
          </div>
        )}

        <div className="scenario-list-heading">
          <span>{scenarios.length} {scenarios.length === 1 ? "escenario" : "escenarios"}</span>
          <button className="scenario-primary-button" type="button" onClick={openCreate}><Plus size={15} /> Nuevo</button>
        </div>
        <ul className="scenario-list">
          {scenarios.map((scenario) => {
            const active = scenario.id === activeScenarioId;
            const comparison = (stats.find((entry) => entry.id === scenario.id)?.result.positions ?? 0) - activePositions;
            const isBase = scenario.id === BASE_SCENARIO_ID;
            return (
              <li className={`scenario-card${active ? " is-active" : ""}`} key={scenario.id}>
                <button className="scenario-choice" type="button" aria-pressed={active} onClick={() => onSelect(scenario.id)}>
                  <span className="scenario-choice-title">
                    <strong>{scenario.name}</strong>
                    {isBase && <small className="scenario-base-tag">BASE</small>}
                    {active && <small className="scenario-active-tag">ACTIVO</small>}
                  </span>
                  <span className="scenario-capacity">{numberFormat.format(stats.find((entry) => entry.id === scenario.id)?.result.positions ?? 0)} posiciones · {stats.find((entry) => entry.id === scenario.id)?.result.banks.length ?? 0} bancos</span>
                  {!active && <span className={`scenario-delta${comparison > 0 ? " is-positive" : comparison < 0 ? " is-negative" : ""}`}>
                    {comparison === 0 ? "Igual capacidad que el activo" : `${comparison > 0 ? "+" : "−"}${numberFormat.format(Math.abs(comparison))} posiciones frente al activo`}
                  </span>}
                </button>
                <div className="scenario-card-actions">
                  <button type="button" className="scenario-icon-button" aria-label={`Duplicar ${scenario.name}`} title="Duplicar" onClick={() => onDuplicate(scenario.id)}><Copy size={15} /></button>
                  <button type="button" className="scenario-icon-button" aria-label={`Renombrar ${scenario.name}`} title="Renombrar" onClick={() => openRename(scenario)}><Pencil size={15} /></button>
                  <button type="button" className="scenario-icon-button is-danger" aria-label={isBase ? "El escenario base se conserva" : `Eliminar ${scenario.name}`} title={isBase ? "El escenario base se conserva" : "Eliminar"} disabled={isBase} onClick={() => setDeleteId(scenario.id)}><Trash2 size={15} /></button>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="scenario-local-note">«Nuevo» parte de la nave demo. Para crear una variante del activo, usa «Duplicar» y cambia, por ejemplo, el pasillo o la retícula de columnas. El guardado es local: no sincroniza entre dispositivos.</p>
        <footer className="scenario-dialog-footer">
          <span>Escenario base protegido</span>
          <button className="scenario-secondary-button" type="button" onClick={onClose}>Cerrar</button>
        </footer>
      </section>
    </div>
  );
}
