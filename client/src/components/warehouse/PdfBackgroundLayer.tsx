import { useEffect, useRef, useState } from "react";
import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { PdfBackgroundRecord } from "@/lib/pdf-background-store";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export default function PdfBackgroundLayer({ record }: { record: PdfBackgroundRecord }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let task: ReturnType<typeof pdfjs.getDocument> | undefined;
    const render = async () => {
      try {
        const bytes = new Uint8Array(await record.blob.arrayBuffer());
        task = pdfjs.getDocument({ data: bytes });
        const document = await task.promise;
        const page = await document.getPage(1);
        const viewport = page.getViewport({ scale: 1 });
        const scale = Math.min(1.5, 1400 / viewport.width);
        const scaled = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");
        if (!canvas || !context || cancelled) return;
        canvas.width = Math.ceil(scaled.width);
        canvas.height = Math.ceil(scaled.height);
        await page.render({ canvas, canvasContext: context, viewport: scaled }).promise;
      } catch {
        if (!cancelled) setError(true);
      }
    };
    void render();
    return () => { cancelled = true; void task?.destroy(); };
  }, [record.blob]);

  return <>{error && <div className="pdf-overlay-error">No se pudo renderizar el PDF.</div>}<canvas className="pdf-background-canvas" ref={canvasRef} aria-hidden="true" /></>;
}
