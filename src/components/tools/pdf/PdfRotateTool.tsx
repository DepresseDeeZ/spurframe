"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, RotateCw } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";
import { PDFDocument, degrees } from "pdf-lib";

export function PdfRotateTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [angle, setAngle] = useState<90 | 180 | 270>(90);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleRotate() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      for (const page of doc.getPages()) {
        page.setRotation(degrees(angle));
      }
      const { blob, url } = await savePdf(doc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to rotate PDF.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `rotated-${file!.name}`;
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
            Rotation angle
          </label>
          <div className="flex flex-wrap gap-2">
            {( [90, 180, 270] as const ).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAngle(a)}
                className={`rounded-xl px-5 py-2.5 text-sm font-semibold ${
                  angle === a
                    ? "btn-forest"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                }`}
              >
                {a}°
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-[var(--fg-muted)]">
            All {pageCount} page{pageCount !== 1 ? "s" : ""} will be rotated clockwise by the selected angle.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleRotate()}
          disabled={!file || processing}
          className="btn-forest inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <span>{processing ? "Rotating..." : `Rotate PDF ${angle}°`}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Rotated {angle}° clockwise
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download rotated PDF</span>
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
          title="Choose a PDF to rotate"
          description="All pages are rotated by the same angle (90°, 180°, or 270° clockwise)."
        />
      )}
    </div>
  );
}