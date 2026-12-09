"use client";

import React, { useState } from "react";
import { Download, FilePlus2, ArrowUp, ArrowDown, Trash2, GripVertical } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, copyPages, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfReorderTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [order, setOrder] = useState<number[]>([]);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  // Initialize order when file changes
  if (file && order.length !== pageCount) {
    setOrder(Array.from({ length: pageCount }, (_, i) => i));
  }

  function movePage(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= order.length) return;
    const copy = [...order];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    setOrder(copy);
  }

  async function handleReorder() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      const out = await PDFDocument.create();
      await copyPages(out, doc, order);
      const { blob, url } = await savePdf(out);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reorder pages.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `reordered-${file!.name}`;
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

      {file && (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-4">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-semibold text-[var(--fg-primary)]">
              Drag to reorder ({order.length} pages)
            </label>
            <button
              type="button"
              onClick={handleReorder}
              disabled={processing}
              className="btn-azure inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-45"
            >
              <Download size={14} />
              <span>{processing ? "Reordering..." : "Apply & Download"}</span>
            </button>
          </div>
          <ul className="divide-y divide-[var(--border-subtle)]">
            {order.map((pageIdx, displayIdx) => (
              <li key={displayIdx} className="flex items-center justify-between gap-4 px-3 py-2.5">
                <div className="flex items-center gap-3">
                  <span className="text-[var(--fg-muted)] cursor-grab"><GripVertical size={16} /></span>
                  <span className="font-mono-tech text-sm text-[var(--fg-primary)]">
                    Page {pageIdx + 1} → Position {displayIdx + 1}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={displayIdx === 0}
                    onClick={() => movePage(displayIdx, -1)}
                    className="rounded-full bg-[var(--bg-surface)] p-1.5 text-[var(--fg-primary)] disabled:opacity-35"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={displayIdx === order.length - 1}
                    onClick={() => movePage(displayIdx, 1)}
                    className="rounded-full bg-[var(--bg-surface)] p-1.5 text-[var(--fg-primary)] disabled:opacity-35"
                  >
                    <ArrowDown size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Pages reordered successfully
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download reordered PDF</span>
          </button>
        </div>
      ) : !file ? (
        <PdfEmptyState
          title="Choose a PDF to reorder pages"
          description="Drag pages into a new sequence, then apply and download the reordered PDF."
        />
      ) : null}
    </div>
  );
}