"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, FileText, Eye } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfStructureTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [structure, setStructure] = useState<string>("");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleAnalyze() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setStructure("");
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pdf.worker.min.mjs`;

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;

      let output = `PDF Structure Analysis\n`;
      output += `========================\n\n`;
      output += `Pages: ${pageCount}\n`;
      output += `File size: ${formatBytes(file.size)}\n\n`;

      // PDF metadata
      const metadata = await pdf.getMetadata();
      if (metadata.info) {
        output += `Metadata:\n`;
        for (const [key, value] of Object.entries(metadata.info)) {
          if (value) output += `  ${key}: ${value}\n`;
        }
        output += `\n`;
      }

      // Page details
      output += `Page Details:\n`;
      for (let i = 1; i <= Math.min(pageCount, 20); i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1 });
        const rotation = page.rotate;
        const annotations = await page.getAnnotations();
        output += `  Page ${i}: ${viewport.width.toFixed(0)}×${viewport.height.toFixed(0)}pt`;
        if (rotation) output += `, rotation: ${rotation}°`;
        if (annotations.length > 0) output += `, ${annotations.length} annotation(s)`;
        output += `\n`;
      }
      if (pageCount > 20) {
        output += `  ... and ${pageCount - 20} more pages\n`;
      }

      // Fonts
      output += `\nFonts (first 5 pages):\n`;
      const fontSet = new Set<string>();
      for (let i = 1; i <= Math.min(pageCount, 5); i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        for (const item of textContent.items) {
          if ('fontName' in item && item.fontName) {
            fontSet.add(item.fontName);
          }
        }
      }
      for (const font of fontSet) {
        output += `  - ${font}\n`;
      }

      setStructure(output);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze structure.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!structure) return;
    const blob = new Blob([structure], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `structure-${file!.name.replace(/\.pdf$/i, "")}.txt`;
    a.click();
  }

  return (
    <div className="space-y-6">
      <PdfToolbar
        file={file}
        onOpen={() => document.querySelector<HTMLInputElement>(`input[type="file"]`)?.click()}
        onReset={reset}
        onDownload={handleDownload}
        disabledDownload={!structure || processing}
      />
      <input {...inputProps} accept="application/pdf,.pdf" />
      <PdfStatus error={error} processing={processing} />

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 space-y-4">
        <button
          type="button"
          onClick={handleAnalyze}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Eye size={15} />
          <span>{processing ? "Analyzing..." : "Analyze Structure"}</span>
        </button>
      </div>

      {structure ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)] mb-3">
            Structure analyzed
          </p>
          <pre className="font-mono-tech text-xs text-[var(--fg-secondary)] max-h-96 overflow-auto bg-[var(--bg-surface)] p-4 rounded-xl">
            {structure}
          </pre>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download report (.txt)</span>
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
          title="Choose a PDF to analyze"
          description="Generates a detailed structure report with metadata, page sizes, fonts, and annotations."
        />
      )}
    </div>
  );
}