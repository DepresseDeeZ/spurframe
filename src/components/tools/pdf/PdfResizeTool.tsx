"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Maximize2, Minimize2 } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, setPageSize, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfResizeTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [width, setWidth] = useState(612);
  const [height, setHeight] = useState(792);
  const [preset, setPreset] = useState<"letter" | "a4" | "legal" | "a3" | "a5" | "custom">("letter");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  const presets = {
    letter: { width: 612, height: 792 },
    a4: { width: 595.28, height: 841.89 },
    legal: { width: 612, height: 1008 },
    a3: { width: 841.89, height: 1190.55 },
    a5: { width: 419.53, height: 595.28 },
  };

  function handlePresetChange(next: typeof preset) {
    setPreset(next);
    if (next !== "custom") {
      setWidth(presets[next].width);
      setHeight(presets[next].height);
    }
  }

  async function handleResize() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      await setPageSize(doc, width, height);
      const { blob, url } = await savePdf(doc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resize pages.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `resized-${file!.name}`;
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
            Preset
          </label>
          <select
            value={preset}
            onChange={(e) => handlePresetChange(e.target.value as typeof preset)}
            className="w-full max-w-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)]"
          >
            <option value="letter">US Letter (8.5×11 in)</option>
            <option value="a4">A4 (210×297 mm)</option>
            <option value="legal">US Legal (8.5×14 in)</option>
            <option value="a3">A3 (297×420 mm)</option>
            <option value="a5">A5 (148×210 mm)</option>
            <option value="custom">Custom dimensions</option>
          </select>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Width: {Math.round(width)}pt ({ (width / 72).toFixed(2) } in)
            </label>
            <input
              type="range"
              min="100"
              max="2000"
              value={width}
              onChange={(e) => { setWidth(Number(e.target.value)); setPreset("custom"); }}
              className="w-full accent-studio-control"
              disabled={preset !== "custom"}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Height: {Math.round(height)}pt ({ (height / 72).toFixed(2) } in)
            </label>
            <input
              type="range"
              min="100"
              max="3000"
              value={height}
              onChange={(e) => { setHeight(Number(e.target.value)); setPreset("custom"); }}
              className="w-full accent-studio-control"
              disabled={preset !== "custom"}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={handleResize}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Maximize2 size={15} />
          <Minimize2 size={15} className="rotate-90" />
          <span>{processing ? "Resizing..." : "Resize & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            All {pageCount} page(s) resized to {Math.round(width)}×{Math.round(height)}pt
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download resized PDF</span>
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
          description="Changes page dimensions to standard or custom sizes."
        />
      )}
    </div>
  );
}