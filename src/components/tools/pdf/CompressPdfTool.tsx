"use client";

import React, { useState } from "react";
import { Download } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

export function CompressPdfTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; url: string; originalSize: number } | null>(null);

  async function handleCompress() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { PDFDocument } = await import("pdf-lib");
      const { doc } = await loadPdf(file);
      const originalBytes = await file.arrayBuffer();

      // Remove metadata and use default compression
      doc.setTitle("");
      doc.setAuthor("");
      doc.setSubject("");
      doc.setKeywords([]);
      doc.setCreator("");
      doc.setProducer("SPURFRAME");

      const { blob, url } = await savePdf(doc);
      setResult({ blob, url, originalSize: originalBytes.byteLength });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to compress PDF.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `compressed-${file!.name}`;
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

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Compressed: {formatBytes(result.originalSize)} → {formatBytes(result.blob.size)} (
            {Math.round((1 - result.blob.size / result.originalSize) * 100)}% smaller)
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download compressed PDF</span>
          </button>
        </div>
      ) : file ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5 space-y-4">
          <p className="font-mono-tech text-sm text-[var(--fg-muted)]">
            {file.name}, {pageCount} page{pageCount !== 1 ? "s" : ""}, {formatBytes(file.size)}
          </p>
          <p className="text-sm text-[var(--fg-muted)]">
            Strips metadata and re-saves with default compression.
          </p>
          <button
            type="button"
            disabled={processing}
            onClick={() => void handleCompress()}
            className="btn-forest inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
          >
            <span>{processing ? "Compressing..." : "Compress PDF"}</span>
          </button>
        </div>
      ) : (
        <PdfEmptyState
          title="Choose a PDF to compress"
          description="Metadata is stripped and the file is re-saved with standard compression. No server upload."
        />
      )}
    </div>
  );
}