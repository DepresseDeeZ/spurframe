"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, FileText, Calculator } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfPageCounterTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [details, setDetails] = useState<string>("");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleCount() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setDetails("");
    setResult(null);

    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pdf.worker.min.mjs`;

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;

      let output = `Page Count Report\n`;
      output += `=================\n\n`;
      output += `File: ${file.name}\n`;
      output += `Total pages: ${pdf.numPages}\n`;
      output += `File size: ${formatBytes(file.size)}\n\n`;

      const pageSizes: Record<string, number> = {};
      let totalArea = 0;

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1 });
        const sizeKey = `${viewport.width.toFixed(0)}×${viewport.height.toFixed(0)}`;
        pageSizes[sizeKey] = (pageSizes[sizeKey] || 0) + 1;
        totalArea += viewport.width * viewport.height;
      }

      output += `Page size distribution:\n`;
      for (const [size, count] of Object.entries(pageSizes)) {
        output += `  ${size}pt: ${count} page${count !== 1 ? "s" : ""}\n`;
      }

      output += `\nTotal page area: ${(totalArea / 72 / 72).toFixed(2)} sq in\n`;
      output += `Average page size: ${(totalArea / pdf.numPages / 72 / 72).toFixed(2)} sq in\n`;

      setDetails(output);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to count pages.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!details) return;
    const blob = new Blob([details], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `page-count-${file!.name.replace(/\.pdf$/i, "")}.txt`;
    a.click();
  }

  return (
    <div className="space-y-6">
      <PdfToolbar
        file={file}
        onOpen={() => document.querySelector<HTMLInputElement>(`input[type="file"]`)?.click()}
        onReset={reset}
        onDownload={handleDownload}
        disabledDownload={!details || processing}
      />
      <input {...inputProps} accept="application/pdf,.pdf" />
      <PdfStatus error={error} processing={processing} />

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 space-y-4">
        <button
          type="button"
          onClick={handleCount}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Calculator size={15} />
          <span>{processing ? "Counting..." : "Count Pages & Details"}</span>
        </button>
      </div>

      {details ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)] mb-3">
            Page count complete
          </p>
          <pre className="font-mono-tech text-xs text-[var(--fg-secondary)] max-h-96 overflow-auto bg-[var(--bg-surface)] p-4 rounded-xl">
            {details}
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
          title="Choose a PDF"
          description="Counts pages and provides detailed size distribution report."
        />
      )}
    </div>
  );
}