"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Edit, Type, Square, Circle, Minus, Image as ImageIcon, Trash2 } from "lucide-react";
import { rgb } from "pdf-lib";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

type Annotation =
  | { type: "text"; x: number; y: number; text: string; fontSize: number; color: string; page: number }
  | { type: "rect"; x: number; y: number; width: number; height: number; color: string; strokeWidth: number; page: number }
  | { type: "circle"; x: number; y: number; radius: number; color: string; strokeWidth: number; page: number }
  | { type: "line"; x1: number; y1: number; x2: number; y2: number; color: string; strokeWidth: number; page: number };

export function PdfEditorTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [currentPage, setCurrentPage] = useState(1);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [tool, setTool] = useState<"select" | "text" | "rect" | "circle" | "line">("select");
  const [fontSize, setFontSize] = useState(14);
  const [color, setColor] = useState("#000000");
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [scale] = useState(1.2);

  React.useEffect(() => {
    if (!file || !canvasRef.current) return;
    let cancelled = false;

    async function renderPage() {
      if (!file || !canvasRef.current) return;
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

        const pageAnnotations = annotations.filter(a => a.page === currentPage);
        for (const ann of pageAnnotations) {
          ctx.strokeStyle = ann.color;
          ctx.fillStyle = ann.color;

          switch (ann.type) {
            case "text":
              ctx.font = `${ann.fontSize}px Helvetica`;
              ctx.fillText(ann.text, ann.x, ann.y);
              break;
            case "rect":
              ctx.lineWidth = ann.strokeWidth;
              ctx.strokeRect(ann.x, ann.y, ann.width, ann.height);
              break;
            case "circle":
              ctx.lineWidth = ann.strokeWidth;
              ctx.beginPath();
              ctx.arc(ann.x, ann.y, ann.radius, 0, Math.PI * 2);
              ctx.stroke();
              break;
            case "line":
              ctx.lineWidth = ann.strokeWidth;
              ctx.beginPath();
              ctx.moveTo(ann.x1, ann.y1);
              ctx.lineTo(ann.x2, ann.y2);
              ctx.stroke();
              break;
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to render page.");
        }
      }
    }

    void renderPage();
    return () => {
      cancelled = true;
    };
  }, [file, currentPage, annotations, scale, setError]);

  function handleCanvasClick(e: React.MouseEvent<HTMLCanvasElement>) {
    if (tool === "select") return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;

    if (tool === "text") {
      const text = prompt("Enter text:");
      if (text) {
        setAnnotations([...annotations, { type: "text", x, y, text, fontSize, color, page: currentPage }]);
      }
    } else if (tool === "rect") {
      setAnnotations([...annotations, { type: "rect", x, y, width: 100, height: 60, color, strokeWidth, page: currentPage }]);
    } else if (tool === "circle") {
      setAnnotations([...annotations, { type: "circle", x, y, radius: 30, color, strokeWidth, page: currentPage }]);
    } else if (tool === "line") {
      setAnnotations([...annotations, { type: "line", x1: x, y1: y, x2: x + 100, y2: y, color, strokeWidth, page: currentPage }]);
    }
  }

  async function handleSave() {
    if (!file) return;
    setProcessing(true);
    setError(null);

    try {
      const { doc } = await loadPdf(file);
      const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
      const font = await doc.embedFont(StandardFonts.Helvetica);

      // Group annotations by page
      const annByPage = new Map<number, Annotation[]>();
      for (const ann of annotations) {
        if (!annByPage.has(ann.page)) annByPage.set(ann.page, []);
        annByPage.get(ann.page)!.push(ann);
      }

      const pages = doc.getPages();
      for (const [pageNum, anns] of annByPage) {
        if (pageNum < 1 || pageNum > pages.length) continue;
        const page = pages[pageNum - 1];
        const { width, height } = page.getSize();

        for (const ann of anns) {
          const pdfColor = rgb(
            parseInt(ann.color.slice(1, 3), 16) / 255,
            parseInt(ann.color.slice(3, 5), 16) / 255,
            parseInt(ann.color.slice(5, 7), 16) / 255
          );

          switch (ann.type) {
            case "text":
              page.drawText(ann.text, {
                x: ann.x / scale,
                y: height - ann.y / scale,
                size: ann.fontSize,
                font,
                color: pdfColor,
              });
              break;
            case "rect":
              page.drawRectangle({
                x: ann.x / scale,
                y: height - (ann.y + ann.height) / scale,
                width: ann.width / scale,
                height: ann.height / scale,
                borderColor: pdfColor,
                borderWidth: ann.strokeWidth / scale,
              });
              break;
            case "circle":
              // Draw circle as ellipse
              page.drawEllipse({
                x: ann.x / scale,
                y: height - ann.y / scale,
                xScale: ann.radius / scale,
                yScale: ann.radius / scale,
                borderColor: pdfColor,
                borderWidth: ann.strokeWidth / scale,
              });
              break;
            case "line":
              page.drawLine({
                start: { x: ann.x1 / scale, y: height - ann.y1 / scale },
                end: { x: ann.x2 / scale, y: height - ann.y2 / scale },
                color: pdfColor,
                thickness: ann.strokeWidth / scale,
              });
              break;
          }
        }
      }

      const { blob, url } = await savePdf(doc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save annotations.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `edited-${file!.name}`;
    a.click();
  }

  return (
    <div className="space-y-6">
      <PdfToolbar
        file={file}
        onOpen={() => document.querySelector<HTMLInputElement>(`input[type="file"]`)?.click()}
        onReset={reset}
        onDownload={handleDownload}
        disabledDownload={!result || processing}
      />
      <input {...inputProps} accept="application/pdf,.pdf" />
      <PdfStatus error={error} processing={processing} />

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4">
        <div className="flex flex-wrap items-center gap-4 mb-4">
          <div className="flex gap-1 bg-[var(--bg-surface)] rounded-xl p-1">
            {["select", "text", "rect", "circle", "line"].map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setTool(t as typeof tool)}
                className={`p-2 rounded-lg transition ${tool === t ? "btn-forest text-white" : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"}`}
              >
                {t === "select" && <span className="text-xs">↖</span>}
                {t === "text" && <Type size={16} />}
                {t === "rect" && <Square size={16} />}
                {t === "circle" && <Circle size={16} />}
                {t === "line" && <Minus size={16} />}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <label className="text-sm text-[var(--fg-muted)]">Page:</label>
            <select
              value={currentPage}
              onChange={(e) => setCurrentPage(Number(e.target.value))}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--fg-primary)]"
            >
              {Array.from({ length: pageCount }, (_, i) => i + 1).map(p => (
                <option key={p} value={p}>Page {p}</option>
              ))}
            </select>
          </div>
        </div>

        {(tool === "text" || tool === "rect" || tool === "circle" || tool === "line") && (
          <div className="flex flex-wrap items-center gap-4 mb-4 p-3 bg-[var(--bg-surface)] rounded-xl">
            {tool === "text" && (
              <>
                <label className="text-sm text-[var(--fg-muted)]">Size:</label>
                <input type="range" min="8" max="48" value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-32 accent-studio-control" />
                <span className="font-mono-tech text-sm">{fontSize}pt</span>
              </>
            )}
            <label className="text-sm text-[var(--fg-muted)]">Color:</label>
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-8 h-8 rounded border-0 cursor-pointer" />
            <label className="text-sm text-[var(--fg-muted)]">Stroke:</label>
            <input type="range" min="1" max="10" value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))} className="w-32 accent-studio-control" />
            <span className="font-mono-tech text-sm">{strokeWidth}px</span>
          </div>
        )}

        <div className="flex justify-center">
          <div className="bg-[var(--bg-surface)] rounded-xl p-2 shadow-inner">
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              onClick={handleCanvasClick}
              className="spurframe-checkerboard cursor-crosshair"
              style={{ imageRendering: "crisp-edges", maxWidth: "100%" }}
            />
          </div>
        </div>
      </div>

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 flex items-center justify-between">
        <button
          type="button"
          onClick={handleSave}
          disabled={processing || annotations.length === 0}
          className="btn-forest inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Edit size={15} />
          <span>{processing ? "Saving..." : "Save Annotations & Download"}</span>
        </button>
        {annotations.length > 0 && (
          <span className="font-mono-tech text-sm text-[var(--fg-muted)]">
            {annotations.length} annotation{annotations.length !== 1 ? "s" : ""} across {new Set(annotations.map(a => a.page)).size} page{new Set(annotations.map(a => a.page)).size !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Annotations saved
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download edited PDF</span>
          </button>
        </div>
      ) : file ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-mono-tech text-sm text-[var(--fg-muted)]">
            {file.name}, {pageCount} page{pageCount !== 1 ? "s" : ""}, {formatBytes(file.size)}
          </p>
        </div>
      ) : (
        <PdfEmptyState
          title="Choose a PDF to annotate"
          description="Add text, shapes, and drawings to PDF pages."
        />
      )}
    </div>
  );
}