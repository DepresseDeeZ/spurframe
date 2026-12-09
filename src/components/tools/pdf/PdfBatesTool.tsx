"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Hash } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, addBatesNumbering, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfBatesTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [prefix, setPrefix] = useState("DOC");
  const [startNumber, setStartNumber] = useState(1);
  const [digits, setDigits] = useState(6);
  const [fontSize, setFontSize] = useState(10);
  const [margin, setMargin] = useState(30);
  const [position, setPosition] = useState<"bottom-center" | "bottom-right" | "bottom-left">("bottom-center");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleAddBates() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      await addBatesNumbering(doc, {
        prefix,
        startNumber,
        digits,
        fontSize,
        margin,
        position,
      });
      const { blob, url } = await savePdf(doc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add Bates numbering.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `bates-${file!.name}`;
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
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Prefix
            </label>
            <input
              type="text"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              placeholder="DOC"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)] font-mono-tech"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Start number
            </label>
            <input
              type="number"
              min="1"
              value={startNumber}
              onChange={(e) => setStartNumber(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Digits (padding)
            </label>
            <input
              type="number"
              min="1"
              max="10"
              value={digits}
              onChange={(e) => setDigits(Math.max(1, Math.min(10, Number(e.target.value) || 6)))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)]"
            />
          </div>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Position
            </label>
            <select
              value={position}
              onChange={(e) => setPosition(e.target.value as typeof position)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)]"
            >
              <option value="bottom-center">Bottom center</option>
              <option value="bottom-right">Bottom right</option>
              <option value="bottom-left">Bottom left</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Font size: {fontSize}pt
            </label>
            <input
              type="range"
              min="8"
              max="16"
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="w-full accent-studio-control"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Margin: {margin}pt
            </label>
            <input
              type="range"
              min="15"
              max="50"
              value={margin}
              onChange={(e) => setMargin(Number(e.target.value))}
              className="w-full accent-studio-control"
            />
          </div>
        </div>
        <p className="text-sm text-[var(--fg-muted)]">
          Preview: <span className="font-mono-tech">{prefix}-{startNumber.toString().padStart(digits, "0")}</span> ...
        </p>
        <button
          type="button"
          onClick={handleAddBates}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Hash size={15} />
          <span>{processing ? "Numbering..." : "Add Bates & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Bates numbering added to {pageCount} page(s)
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download numbered PDF</span>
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
          description="Adds Bates legal document numbering with prefix and zero-padding."
        />
      )}
    </div>
  );
}