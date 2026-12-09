"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfToImagesTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [format, setFormat] = useState<"png" | "jpg" | "webp">("png");
  const [quality, setQuality] = useState(0.9);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleConvert() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { PDFDocument } = await import("pdf-lib");
      const { doc } = await loadPdf(file);
      const pdfjs = await import("pdfjs-dist");

      // Use pdfjs-dist for rendering
      const pdfData = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: pdfData }).promise;

      const outDoc = await PDFDocument.create();

      for (let i = 1; i <= pageCount; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2 }); // 2x for quality
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext("2d")!;
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;

        const targetMime = format === "png" || format === "webp" ? "image/png" : "image/jpeg";
        const imgBlob = await new Promise<Blob>((resolve) => {
          canvas.toBlob((b) => resolve(b!), targetMime, quality);
        });

        // Embed into new PDF as page images
        const arrayBuffer = await imgBlob.arrayBuffer();
        const image = targetMime === "image/png"
          ? await outDoc.embedPng(arrayBuffer)
          : await outDoc.embedJpg(arrayBuffer);

        const outPage = outDoc.addPage([image.width, image.height]);
        outPage.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
      }

      const pdfBytes = await outDoc.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to convert PDF to images.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `pdf-to-${format}-${file!.name.replace(/\.pdf$/i, "")}.pdf`;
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
          <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">Output format</label>
          <div className="flex flex-wrap gap-2 mb-4">
            {(["png", "jpg", "webp"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFormat(f)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                  format === f
                    ? "btn-forest"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                }`}
              >
                {f.toUpperCase()}
              </button>
            ))}
          </div>
          {(format === "jpg" || format === "webp") && (
            <div>
              <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-1">
                Quality: {Math.round(quality * 100)}%
              </label>
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.05"
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-studio-control"
              />
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => void handleConvert()}
          disabled={!file || processing}
          className="btn-forest inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <span>{processing ? "Converting..." : "Convert PDF Pages"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Rendered {pageCount} page{pageCount !== 1 ? "s" : ""} as {format.toUpperCase()}
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download PDF with rendered pages</span>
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
          title="Choose a PDF to convert to images"
          description="Each page is rendered at 2x scale and assembled into a new PDF with embedded page images."
        />
      )}
    </div>
  );
}