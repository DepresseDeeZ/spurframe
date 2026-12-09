"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Layout, Grid } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfNUpTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [rows, setRows] = useState(2);
  const [cols, setCols] = useState(1);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleNUp() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      const { PDFDocument } = await import("pdf-lib");
      const newDoc = await PDFDocument.create();

      const pagesPerSheet = rows * cols;
      const totalSheets = Math.ceil(pageCount / pagesPerSheet);

      for (let sheet = 0; sheet < totalSheets; sheet++) {
        const page = newDoc.addPage([612, 792]); // Letter
        const pageWidth = 612;
        const pageHeight = 792;
        const cellWidth = pageWidth / cols;
        const cellHeight = pageHeight / rows;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const pageIndex = sheet * pagesPerSheet + r * cols + c;
            if (pageIndex >= pageCount) continue;

            const embeddedPage = await newDoc.embedPage(doc.getPage(pageIndex));
            const { width, height } = embeddedPage.size();
            const scale = Math.min(cellWidth / width, cellHeight / height) * 0.95;

            const x = c * cellWidth + (cellWidth - width * scale) / 2;
            const y = pageHeight - (r + 1) * cellHeight + (cellHeight - height * scale) / 2;

            page.drawPage(embeddedPage, { x, y, xScale: scale, yScale: scale });
          }
        }
      }

      const { blob, url } = await savePdf(newDoc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create N-up layout.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `nup-${rows}x${cols}-${file!.name}`;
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
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Rows: {rows}
            </label>
            <input
              type="range"
              min="1"
              max="4"
              value={rows}
              onChange={(e) => setRows(Number(e.target.value))}
              className="w-full accent-studio-control"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Columns: {cols}
            </label>
            <input
              type="range"
              min="1"
              max="4"
              value={cols}
              onChange={(e) => setCols(Number(e.target.value))}
              className="w-full accent-studio-control"
            />
          </div>
        </div>
        <p className="text-sm text-[var(--fg-muted)]">
          Layout: {rows}×{cols} = {rows * cols} pages per sheet. Output: {Math.ceil(pageCount / (rows * cols))} sheet{Math.ceil(pageCount / (rows * cols)) !== 1 ? "s" : ""}.
        </p>
        <button
          type="button"
          onClick={handleNUp}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Grid size={15} />
          <span>{processing ? "Creating..." : "Create N-up & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            N-up created: {rows}×{cols} layout
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download PDF</span>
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
          description="Arranges multiple pages per sheet (2-up, 4-up, etc.)."
        />
      )}
    </div>
  );
}