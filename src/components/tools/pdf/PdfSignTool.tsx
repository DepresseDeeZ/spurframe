"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, drawCenteredText, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfSignTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [signature, setSignature] = useState("");
  const [pageInput, setPageInput] = useState(""); // 1-based, empty = all
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  function parsePages(input: string, max: number): number[] {
    if (!input.trim()) return Array.from({ length: max }, (_, i) => i);
    const pages = new Set<number>();
    for (const part of input.split(",")) {
      const range = part.trim().split("-").map(Number);
      if (range.length === 1 && !isNaN(range[0])) {
        const p = range[0];
        if (p >= 1 && p <= max) pages.add(p - 1);
      } else if (range.length === 2 && !isNaN(range[0]) && !isNaN(range[1])) {
        const [start, end] = range.sort((a, b) => a - b);
        for (let p = Math.max(1, start); p <= Math.min(max, end); p++) pages.add(p - 1);
      }
    }
    return Array.from(pages).sort((a, b) => a - b);
  }

  async function handleSign() {
    if (!file || !signature.trim()) return;
    const pages = parsePages(pageInput, pageCount);
    if (pages.length === 0) {
      setError("Enter valid page numbers.");
      return;
    }
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      for (const idx of pages) {
        await drawCenteredText(doc.getPages()[idx], signature, {
          yOffset: -30,
          fontSize: 16,
          opacity: 0.85,
        });
      }
      const { blob, url } = await savePdf(doc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add signature.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `signed-${file!.name}`;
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
        <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
          Signature text
        </label>
        <input
          type="text"
          value={signature}
          onChange={(e) => setSignature(e.target.value)}
          placeholder="Your name / title / date"
          className="w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--fg-primary)]"
        />
        <label className="block text-sm font-semibold text-[var(--fg-primary)] mt-4 mb-2">
          Pages to sign (1-based, e.g., 1,3,5-7 (leave empty for all)
        </label>
        <input
          type="text"
          value={pageInput}
          onChange={(e) => setPageInput(e.target.value)}
          placeholder="Empty = all pages"
          className="w-full max-w-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--fg-primary)]"
        />
        <button
          type="button"
          onClick={handleSign}
          disabled={processing || !signature.trim()}
          className="btn-forest mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <span>{processing ? "Signing..." : "Sign & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Signature added to {pageInput || `all ${pageCount}`} page(s)
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download signed PDF</span>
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
          title="Choose a PDF to sign"
          description="Add a text signature stamp to selected pages (or all pages)."
        />
      )}
    </div>
  );
}