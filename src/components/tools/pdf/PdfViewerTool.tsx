"use client";

import React, { useState, useEffect, useRef } from "react";
import { Download, FilePlus2, RotateCcw, Eye, Minimize2, Maximize2, ChevronLeft, ChevronRight } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfViewerTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.5);
  const [rendering, setRendering] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!file || !canvasRef.current) return;
    let cancelled = false;

    async function renderPage() {
      if (!file || !canvasRef.current) return;
      setRendering(true);
      setError(null);

      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pdf.worker.min.mjs`;

        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
        const page = await pdf.getPage(currentPage);
        const viewport = page.getViewport({ scale });
        if (cancelled || !canvasRef.current) return;

        const canvas = canvasRef.current;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to render page.");
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    }

    void renderPage();
    return () => {
      cancelled = true;
    };
  }, [file, currentPage, scale, setError]);

  return (
    <div className="space-y-6">
      <PdfToolbar
        file={file}
        onOpen={() => document.querySelector<HTMLInputElement>(`input[type="file"]`)?.click()}
        onReset={reset}
        onDownload={() => {}}
        disabledDownload={true}
      />
      <input {...inputProps} accept="application/pdf,.pdf" />
      <PdfStatus error={error} processing={rendering} />

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage <= 1 || rendering}
              className="btn-forest/10 hover:btn-forest/20 disabled:opacity-45 p-2 rounded-xl"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="font-mono-tech text-sm text-[var(--fg-primary)]">
              Page {currentPage} / {pageCount}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage(p => Math.min(pageCount, p + 1))}
              disabled={currentPage >= pageCount || rendering}
              className="btn-forest/10 hover:btn-forest/20 disabled:opacity-45 p-2 rounded-xl"
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-[var(--fg-muted)]">Zoom:</label>
            <select
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--fg-primary)]"
            >
              <option value={0.5}>50%</option>
              <option value={0.75}>75%</option>
              <option value={1}>100%</option>
              <option value={1.5}>150%</option>
              <option value={2}>200%</option>
              <option value={3}>300%</option>
            </select>
          </div>
        </div>
        <div className="flex justify-center">
          <div className="bg-[var(--bg-surface)] rounded-xl p-4 shadow-inner max-w-full overflow-auto">
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className="spurframe-checkerboard max-w-full h-auto"
              style={{ imageRendering: "crisp-edges" }}
            />
          </div>
        </div>
      </div>

      {file ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-mono-tech text-sm text-[var(--fg-muted)]">
            {file.name}, {pageCount} page{pageCount !== 1 ? "s" : ""}, {formatBytes(file.size)}
          </p>
        </div>
      ) : (
        <PdfEmptyState
          title="Choose a PDF to view"
          description="Renders pages client-side with zoom and navigation."
        />
      )}
    </div>
  );
}