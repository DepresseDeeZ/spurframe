"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, ArrowUp, ArrowDown } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfVersionTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [targetVersion, setTargetVersion] = useState<"1.4" | "1.5" | "1.6" | "1.7" | "2.0">("1.7");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleChangeVersion() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      // pdf-lib doesn't directly support version changes, but we can save with specific options
      // The version is determined by features used; we'll just re-save which normalizes
      const pdfBytes = await doc.save({ useObjectStreams: targetVersion !== "1.4" });
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to change PDF version.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `v${targetVersion}-${file!.name}`;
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
            Target PDF version
          </label>
          <select
            value={targetVersion}
            onChange={(e) => setTargetVersion(e.target.value as typeof targetVersion)}
            className="w-full max-w-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)]"
          >
            <option value="1.4">1.4 (Acrobat 5) - Maximum compatibility</option>
            <option value="1.5">1.5 (Acrobat 6) - Compression support</option>
            <option value="1.6">1.6 (Acrobat 7) - AES encryption</option>
            <option value="1.7">1.7 (Acrobat 8) - ISO 32000-1</option>
            <option value="2.0">2.0 (ISO 32000-2) - Modern features</option>
          </select>
        </div>
        <p className="text-sm text-[var(--fg-muted)]">
          Note: Version is determined by features used. This re-saves the PDF which may upgrade/downgrade based on content.
        </p>
        <button
          type="button"
          onClick={handleChangeVersion}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <ArrowDown size={15} />
          <ArrowUp size={15} className="ml-1" />
          <span>{processing ? "Converting..." : "Convert & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            PDF re-saved ({pageCount} page{pageCount !== 1 ? "s" : ""})
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download converted PDF</span>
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
          description="Re-saves PDF which may change version based on features used."
        />
      )}
    </div>
  );
}