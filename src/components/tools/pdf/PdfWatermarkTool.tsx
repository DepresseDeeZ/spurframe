"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, drawDiagonalWatermark, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfWatermarkTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [text, setText] = useState("CONFIDENTIAL");
  const [opacity, setOpacity] = useState(0.15);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleWatermark() {
    if (!file || !text.trim()) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      await drawDiagonalWatermark(doc, text, { opacity });
      const { blob, url } = await savePdf(doc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add watermark.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `watermarked-${file!.name}`;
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
          Watermark text
        </label>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="CONFIDENTIAL"
          className="w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--fg-primary)]"
        />
        <label className="block text-sm font-semibold text-[var(--fg-primary)] mt-4 mb-2">
          Opacity: {Math.round(opacity * 100)}%
        </label>
        <input
          type="range"
          min="0.05"
          max="0.5"
          step="0.05"
          value={opacity}
          onChange={(e) => setOpacity(Number(e.target.value))}
          className="w-full accent-studio-control"
        />
        <button
          type="button"
          onClick={handleWatermark}
          disabled={processing || !text.trim()}
          className="btn-forest mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <span>{processing ? "Watermarking..." : "Apply & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Diagonal watermark added to all {pageCount} page(s)
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download watermarked PDF</span>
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
          title="Choose a PDF to watermark"
          description="Adds diagonal semi-transparent text across every page."
        />
      )}
    </div>
  );
}