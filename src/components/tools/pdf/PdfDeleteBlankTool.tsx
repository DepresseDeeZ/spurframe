"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Trash2 } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfDeleteBlankTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [threshold, setThreshold] = useState(0.98);
  const [result, setResult] = useState<{ blob: Blob; url: string; removed: number } | null>(null);

  async function handleDeleteBlank() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pdf.worker.min.mjs`;

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
      const pagesToKeep: number[] = [];

      for (let i = 1; i <= pageCount; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 0.5 });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext("2d")!;
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        let whitePixels = 0;
        for (let j = 3; j < data.length; j += 4) {
          if (data[j] > 250) whitePixels++;
        }
        const whiteRatio = whitePixels / (canvas.width * canvas.height);
        if (whiteRatio < threshold) {
          pagesToKeep.push(i);
        }
      }

      if (pagesToKeep.length === pageCount) {
        setResult(null);
        setError("No blank pages found with current threshold.");
        return;
      }

      const newDoc = await import("pdf-lib").then((m) => m.PDFDocument.create());
      for (const pageNum of pagesToKeep) {
        const [copiedPage] = await newDoc.copyPages(doc, [pageNum - 1]);
        newDoc.addPage(copiedPage);
      }

      const { blob, url } = await savePdf(newDoc);
      setResult({ blob, url, removed: pageCount - pagesToKeep.length });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete blank pages.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `noblank-${file!.name}`;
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
        <div>
          <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
            Blank threshold: {Math.round(threshold * 100)}%
          </label>
          <input
            type="range"
            min="0.9"
            max="0.999"
            step="0.001"
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="w-full accent-studio-control"
          />
          <p className="text-xs text-[var(--fg-muted)] mt-1">
            Higher = stricter (page must be more white to be considered blank)
          </p>
        </div>
        <button
          type="button"
          onClick={handleDeleteBlank}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Trash2 size={15} />
          <span>{processing ? "Removing..." : "Remove Blank Pages & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Removed {result.removed} blank page{result.removed !== 1 ? "s" : ""}
          </p>
          <p className="font-mono-tech text-sm text-[var(--fg-muted)] mt-1">
            {pageCount - result.removed} page{pageCount - result.removed !== 1 ? "s" : ""} remaining
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download cleaned PDF</span>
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
          title="Choose a PDF to clean"
          description="Detects and removes blank/empty pages based on whitespace threshold."
        />
      )}
    </div>
  );
}