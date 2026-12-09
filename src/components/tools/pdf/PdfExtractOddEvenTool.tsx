"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Minus, Plus } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfExtractOddEvenTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [mode, setMode] = useState<"odd" | "even">("odd");
  const [result, setResult] = useState<{ blob: Blob; url: string; pages: number } | null>(null);

  async function handleExtract() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      const { PDFDocument } = await import("pdf-lib");
      const newDoc = await PDFDocument.create();

      const pagesToCopy = [];
      for (let i = 1; i <= pageCount; i++) {
        const isOdd = i % 2 === 1;
        if ((mode === "odd" && isOdd) || (mode === "even" && !isOdd)) {
          pagesToCopy.push(i - 1);
        }
      }

      if (pagesToCopy.length === 0) {
        setError(`No ${mode} pages found.`);
        return;
      }

      const copiedPages = await newDoc.copyPages(doc, pagesToCopy);
      copiedPages.forEach((p) => newDoc.addPage(p));

      const { blob, url } = await savePdf(newDoc);
      setResult({ blob, url, pages: pagesToCopy.length });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to extract pages.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `${mode}-pages-${file!.name}`;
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
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => setMode("odd")}
            className={`flex-1 py-3 px-4 rounded-xl font-semibold text-sm transition ${mode === "odd" ? "btn-forest" : "bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--fg-primary)] hover:bg-[var(--bg-soft)]"}`}
          >
            <Minus size={16} className="inline-block mr-1" />
            Odd pages (1, 3, 5...)
          </button>
          <button
            type="button"
            onClick={() => setMode("even")}
            className={`flex-1 py-3 px-4 rounded-xl font-semibold text-sm transition ${mode === "even" ? "btn-forest" : "bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--fg-primary)] hover:bg-[var(--bg-soft)]"}`}
          >
            <Plus size={16} className="inline-block mr-1" />
            Even pages (2, 4, 6...)
          </button>
        </div>
        <button
          type="button"
          onClick={handleExtract}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <span>{processing ? "Extracting..." : "Extract & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Extracted {result.pages} {mode} page{result.pages !== 1 ? "s" : ""}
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
          description="Extracts only odd or even pages into a new PDF."
        />
      )}
    </div>
  );
}