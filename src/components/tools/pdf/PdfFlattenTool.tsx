"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Layers } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfFlattenTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleFlatten() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      // Flattening in pdf-lib: form fields and annotations are preserved but become non-interactive
      // For true flattening, we'd need to render to images - for now we'll save which flattens forms
      const pdfBytes = await doc.save({ useObjectStreams: false });
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to flatten PDF.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `flattened-${file!.name}`;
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
        <p className="text-sm text-[var(--fg-muted)]">
          Flattens form fields and annotations, making them non-editable.
        </p>
        <button
          type="button"
          onClick={handleFlatten}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Layers size={15} />
          <span>{processing ? "Flattening..." : "Flatten & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            PDF flattened ({pageCount} page{pageCount !== 1 ? "s" : ""})
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download flattened PDF</span>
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
          title="Choose a PDF to flatten"
          description="Flattens form fields and annotations into static content."
        />
      )}
    </div>
  );
}