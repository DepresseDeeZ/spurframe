"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Image as ImageIcon } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfScreenshotTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [format, setFormat] = useState<"png" | "jpeg" | "webp">("png");
  const [quality, setQuality] = useState(0.92);
  const [dpi, setDpi] = useState(150);
  const [result, setResult] = useState<{ blob: Blob; url: string; name: string } | null>(null);

  async function handleScreenshot() {
    if (!file || pageNumber < 1 || pageNumber > pageCount) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pdf.worker.min.mjs`;

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
      const page = await pdf.getPage(pageNumber);

      const viewport = page.getViewport({ scale: dpi / 72 });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext("2d")!;
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;

      const mime = format === "png" ? "image/png" : format === "jpeg" ? "image/jpeg" : "image/webp";
      const blob = await new Promise<Blob>((resolve) =>
        canvas.toBlob((b) => resolve(b!), mime, quality)
      );
      const url = URL.createObjectURL(blob);
      setResult({
        blob,
        url,
        name: `screenshot-p${pageNumber}-${file.name.replace(/\.pdf$/i, "")}.${format}`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to capture screenshot.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = result.name;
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

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 space-y-4">
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Page number (1-{pageCount})
            </label>
            <input
              type="number"
              min="1"
              max={pageCount}
              value={pageNumber}
              onChange={(e) => setPageNumber(Math.max(1, Math.min(pageCount, Number(e.target.value) || 1)))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Output format
            </label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as typeof format)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)]"
            >
              <option value="png">PNG (lossless)</option>
              <option value="jpeg">JPEG (compressed)</option>
              <option value="webp">WebP (modern)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Quality: {Math.round(quality * 100)}%
            </label>
            <input
              type="range"
              min="0.5"
              max="1"
              step="0.05"
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-studio-control"
            />
            <p className="text-xs text-[var(--fg-muted)] mt-1">JPEG/WebP only</p>
          </div>
          <div className="sm:col-span-3">
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              DPI: {dpi}
            </label>
            <input
              type="range"
              min="72"
              max="300"
              step="1"
              value={dpi}
              onChange={(e) => setDpi(Number(e.target.value))}
              className="w-full accent-studio-control"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={handleScreenshot}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <ImageIcon size={15} />
          <span>{processing ? "Capturing..." : "Capture & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Page {pageNumber} captured as {format.toUpperCase()}
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download screenshot</span>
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
          title="Choose a PDF to screenshot"
          description="Renders any page as a high-quality image (PNG, JPEG, or WebP)."
        />
      )}
    </div>
  );
}