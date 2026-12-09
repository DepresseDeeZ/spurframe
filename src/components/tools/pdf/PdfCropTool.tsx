"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Crop, Maximize2 } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfCropTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [margins, setMargins] = useState({ top: 0, right: 0, bottom: 0, left: 0 });
  const [unit, setUnit] = useState<"pt" | "mm" | "in">("pt");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  const toPt = (val: number, fromUnit: string) => {
    switch (fromUnit) {
      case "mm": return val * 2.83465;
      case "in": return val * 72;
      default: return val;
    }
  };

  async function handleCrop() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      const pages = doc.getPages();

      for (const page of pages) {
        const { width, height } = page.getSize();
        const top = toPt(margins.top, unit);
        const right = toPt(margins.right, unit);
        const bottom = toPt(margins.bottom, unit);
        const left = toPt(margins.left, unit);

        if (top + bottom >= height || left + right >= width) continue;

        page.setCropBox(left, bottom, width - right, height - top);
      }

      const { blob, url } = await savePdf(doc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to crop pages.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `cropped-${file!.name}`;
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
        <div className="flex gap-2 mb-2">
          <label className="text-sm text-[var(--fg-muted)]">Unit:</label>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value as typeof unit)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--fg-primary)]"
          >
            <option value="pt">Points (pt)</option>
            <option value="mm">Millimeters (mm)</option>
            <option value="in">Inches (in)</option>
          </select>
        </div>
        <div className="grid sm:grid-cols-4 gap-4">
          {[
            { key: "top", label: "Top" },
            { key: "right", label: "Right" },
            { key: "bottom", label: "Bottom" },
            { key: "left", label: "Left" },
          ].map(({ key, label }) => (
            <div key={key}>
              <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
                {label}: {margins[key as keyof typeof margins]}{unit}
              </label>
              <input
                type="range"
                min="0"
                max={unit === "in" ? 3 : unit === "mm" ? 75 : 200}
                step={unit === "in" ? 0.1 : 1}
                value={margins[key as keyof typeof margins]}
                onChange={(e) => setMargins({ ...margins, [key]: Number(e.target.value) })}
                className="w-full accent-studio-control"
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={handleCrop}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Crop size={15} />
          <span>{processing ? "Cropping..." : "Crop & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Pages cropped ({pageCount} page{pageCount !== 1 ? "s" : ""})
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download cropped PDF</span>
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
          description="Crops pages by setting margins (reduces visible area)."
        />
      )}
    </div>
  );
}