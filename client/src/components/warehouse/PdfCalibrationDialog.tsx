import { useEffect, useMemo, useRef, useState } from "react";
import { FileUp, Ruler, Trash2, X } from "lucide-react";
import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { calculatePdfCalibration, type PdfBackgroundRecord, type PdfPoint } from "@/lib/pdf-background-store";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

interface PdfCalibrationDialogProps {
  initialPdf: PdfBackgroundRecord | null;
  onSave: (record: PdfBackgroundRecord) => Promise<void>;
  onDelete: () => Promise<void>;
  onClose: () => void;
}

interface PdfSource {
  fileName: string;
  fileSize: number;
  blob: Blob;
  calibration: PdfBackgroundRecord["calibration"] | null;
}

const MAX_PDF_BYTES = 20 * 1024 * 1024;
const formatNumber = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 3 });

export default function PdfCalibrationDialog({ initialPdf, onSave, onDelete, onClose }: PdfCalibrationDialogProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [source, setSource] = useState<PdfSource | null>(() => initialPdf ? {
    fileName: initialPdf.fileName,
    fileSize: initialPdf.fileSize,
    blob: initialPdf.blob,
    calibration: initialPdf.calibration,
  } : null);
  const [points, setPoints] = useState<PdfPoint[]>(() => initialPdf ? [initialPdf.calibration.pointA, initialPdf.calibration.pointB] : []);
  const [distanceInput, setDistanceInput] = useState(() => initialPdf ? String(initialPdf.calibration.knownDistanceMm) : "");
  const [pageSize, setPageSize] = useState<{ width: number; height: number; scale: number } | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!source || !canvas) return;
    let cancelled = false;
    let loadingTask: ReturnType<typeof pdfjs.getDocument> | undefined;
    setLoading(true);
    setError("");
    setNotice("");

    const renderFirstPage = async () => {
      try {
        const bytes = new Uint8Array(await source.blob.arrayBuffer());
        loadingTask = pdfjs.getDocument({ data: bytes });
        const document = await loadingTask.promise;
        const page = await document.getPage(1);
        const unitViewport = page.getViewport({ scale: 1 });
        const scale = Math.min(1.5, 1100 / unitViewport.width);
        const viewport = page.getViewport({ scale });
        if (cancelled) return;
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Este navegador no permite dibujar la vista previa del PDF.");
        await page.render({ canvas, canvasContext: context, viewport }).promise;
        if (!cancelled) {
          setPageSize({ width: unitViewport.width, height: unitViewport.height, scale });
          setPageCount(document.numPages);
          if (source.calibration) {
            setPoints([source.calibration.pointA, source.calibration.pointB]);
            setDistanceInput(String(source.calibration.knownDistanceMm));
          } else {
            setPoints([]);
          }
        }
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "No se pudo abrir el PDF.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void renderFirstPage();
    return () => {
      cancelled = true;
      void loadingTask?.destroy();
    };
  }, [source]);

  const knownDistanceMm = Number(distanceInput);
  const calibration = useMemo(() => points.length === 2
    ? calculatePdfCalibration(points[0], points[1], knownDistanceMm)
    : null, [points, knownDistanceMm]);

  const choosePdf = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_PDF_BYTES) {
      setError("El PDF supera el límite de 20 MB para esta versión.");
      return;
    }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Selecciona un archivo PDF.");
      return;
    }
    setSource({ fileName: file.name, fileSize: file.size, blob: file, calibration: null });
    setPoints([]);
    setDistanceInput("");
    setError("");
    setNotice("");
  };

  const markPoint = (event: React.MouseEvent<SVGSVGElement>) => {
    if (!pageSize) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const point = {
      x: ((event.clientX - rect.left) / rect.width) * pageSize.width,
      y: ((event.clientY - rect.top) / rect.height) * pageSize.height,
    };
    setPoints((current) => current.length >= 2 ? [point] : [...current, point]);
    setNotice("");
  };

  const saveCalibration = async () => {
    if (!source || !calibration || !pageSize) return;
    setSaving(true);
    setError("");
    try {
      await onSave({
        fileName: source.fileName,
        fileSize: source.fileSize,
        blob: source.blob,
        pageWidthPdfUnits: pageSize.width,
        pageHeightPdfUnits: pageSize.height,
        calibration,
        savedAt: new Date().toISOString(),
      });
      setSource((current) => current ? { ...current, calibration } : current);
      setNotice("PDF y calibración guardados en este navegador.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el PDF localmente.");
    } finally {
      setSaving(false);
    }
  };

  const removePdf = async () => {
    setSaving(true);
    setError("");
    try {
      await onDelete();
      setSource(null);
      setPageSize(null);
      setPoints([]);
      setDistanceInput("");
      setNotice("Se eliminó el PDF local.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo eliminar el PDF local.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pdf-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="pdf-dialog" role="dialog" aria-modal="true" aria-labelledby="pdf-dialog-title">
        <header className="pdf-dialog-header">
          <div><span className="eyebrow">REFERENCIA DE PLANO</span><h2 id="pdf-dialog-title"><Ruler size={18} /> Cargar y calibrar PDF</h2></div>
          <button className="scenario-close-button" type="button" onClick={onClose} aria-label="Cerrar calibración PDF"><X size={18} /></button>
        </header>
        <p className="pdf-intro">Carga un plano PDF, marca los extremos de una cota conocida y escribe su longitud real. Se procesa en el navegador; solo se usa la primera página.</p>
        <div className="pdf-file-row">
          <label className="scenario-primary-button pdf-file-button"><FileUp size={15} /> {source ? "Cambiar PDF" : "Seleccionar PDF"}<input type="file" accept="application/pdf,.pdf" onChange={choosePdf} /></label>
          {source && <span className="pdf-file-name" title={source.fileName}>{source.fileName} · {(source.fileSize / 1024 / 1024).toFixed(1)} MB · {pageCount || "…"} pág.</span>}
        </div>

        {source && (
          <div className="pdf-workspace">
            <div className="pdf-canvas-viewport">
              <div className="pdf-canvas-wrap">
                <canvas className="pdf-preview-canvas" ref={canvasRef} aria-label="Primera página del plano PDF" />
                {pageSize && <svg className="pdf-marker-layer" viewBox={`0 0 ${pageSize.width} ${pageSize.height}`} preserveAspectRatio="none" onClick={markPoint} aria-label="Marca dos puntos de la cota conocida">
                  {points.length === 2 && <line x1={points[0].x} y1={points[0].y} x2={points[1].x} y2={points[1].y} className="pdf-measure-line" />}
                  {points.map((point, index) => <g key={index}><circle cx={point.x} cy={point.y} r={7 / pageSize.scale} className="pdf-measure-point" /><text x={point.x + 10 / pageSize.scale} y={point.y - 10 / pageSize.scale} className="pdf-point-label">{index === 0 ? "A" : "B"}</text></g>)}
                </svg>}
                {loading && <div className="pdf-canvas-status">Renderizando la primera página…</div>}
              </div>
            </div>
            <div className="pdf-calibration-controls">
              <p>{points.length < 2 ? `Pulsa sobre los dos extremos de una cota (${points.length}/2).` : "Puntos A y B marcados. Puedes pulsar de nuevo para volver a empezar."}</p>
              <label htmlFor="pdf-known-distance">Longitud real entre A y B (mm)</label>
              <input id="pdf-known-distance" type="number" min="1" step="1" value={distanceInput} onChange={(event) => setDistanceInput(event.target.value)} placeholder="p. ej., 12000" />
              {calibration && <div className="pdf-scale-result" role="status"><strong>Factor calibrado</strong><span>{formatNumber.format(calibration.mmPerPdfUnit)} mm por unidad PDF</span><small>Cota: {formatNumber.format(calibration.knownDistanceMm)} mm</small></div>}
              <button className="scenario-secondary-button" type="button" onClick={() => { setPoints([]); setDistanceInput(""); setNotice(""); }}>Reiniciar puntos</button>
            </div>
          </div>
        )}
        {error && <p className="pdf-feedback is-error" role="alert">{error}</p>}
        {notice && <p className="pdf-feedback" role="status">{notice}</p>}
        <p className="pdf-local-note">El archivo y la escala se guardan en IndexedDB de este dispositivo; no se suben a un servidor ni se sincronizan. Aún no se superponen al trazado ni alimentan el motor de capacidad.</p>
        <footer className="pdf-dialog-footer">
          {initialPdf && <button className="scenario-secondary-button is-danger-text" type="button" disabled={saving} onClick={() => void removePdf()}><Trash2 size={14} /> Eliminar PDF guardado</button>}
          <span />
          <button className="scenario-secondary-button" type="button" onClick={onClose}>Cerrar</button>
          <button className="scenario-primary-button" type="button" disabled={!calibration || saving} onClick={() => void saveCalibration()}>{saving ? "Guardando…" : "Guardar calibración"}</button>
        </footer>
      </section>
    </div>
  );
}
