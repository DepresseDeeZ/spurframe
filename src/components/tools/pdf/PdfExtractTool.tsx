"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, copyPages, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfExtractTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [pageInput, setPageInput] = useState("");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  function parsePages(input: string, max: number): number[] {
    const pages = new Set<number>();
    for (const part of input.split(",")) {
      const range = part.trim().split("-").map(Number);
      if (range.length === 1 && !isNaN(range[0])) {
        const p = range[0];
        if (p >= 1 && p <= max) pages.add(p);
      } else if (range.length === 2 && !isNaN(range[0]) && !isNaN(range[1])) {
        const [start, end] = range.sort((a, b) => a - b);
        for (let p = Math.max(1, start); p <= Math.min(max, end); p++) pages.add(p);
      }
    }
    return Array.from(pages).sort((a, b) => a - b);
  }

  async function handleExtract() {
    if (!file) return;
    const pages = parsePages(pageInput, pageCount);
    if (pages.length === 0) {
      setError("Enter valid page numbers (e.g., 1,3,5-7).");
      return;
    }
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      const out = await PDFDocument.create();
      await copyPages(out, doc, pages.map((p) => p - 1));
      const { blob, url } = await savePdf(out);
      setResult({ blob, url });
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
    a.download = `extracted-${file!.name}`;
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
            Pages to extract (1-based, e.g., 1,3,5-7)
          </label>
          <input
            type="text"
            value={pageInput}
            onChange={(e) => setPageInput(e.target.value)}
            placeholder="e.g., 1,3,5-7"
            className="w-full max-w-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)]"
          />
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            Total pages: {pageCount}. Separate with commas, use hyphens for ranges.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleExtract()}
          disabled={!file || !pageInput.trim() || processing}
          className="btn-forest inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <span>{processing ? "Extracting..." : "Extract Pages"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Extracted {pageInput.split(/[,\-]/).filter(Boolean).length} page(s)
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download extracted PDF</span>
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
          title="Choose a PDF to extract pages"
          description="Enter page numbers to pull into a new PDF. Use commas for single pages, hyphens for ranges."
        />
      )}
    </div>
  );
}