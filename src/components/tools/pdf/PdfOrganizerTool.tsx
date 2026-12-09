"use client";

import React, { useState } from "react";
import { Download, FilePlus2, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, copyPages, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfOrganizerTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  function togglePage(idx: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  function movePage(index: number, delta: -1 | 1) {
    const arr = Array.from(selected).sort((a, b) => a - b);
    const pos = arr.indexOf(index);
    if (pos === -1) return;
    const target = pos + delta;
    if (target < 0 || target >= arr.length) return;
    const [removed] = arr.splice(pos, 1);
    arr.splice(target, 0, removed);
    setSelected(new Set(arr));
  }

  async function handleOrganize() {
    if (!file) return;
    const order = Array.from(selected).sort((a, b) => a - b);
    if (order.length === 0) {
      setError("Select at least one page to keep.");
      return;
    }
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
      setError(err instanceof Error ? err.message : "Failed to organize pages.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `organized-${file!.name}`;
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
              Select &amp; reorder ({selected.size} of {pageCount} pages selected)
            </label>
            <button
              type="button"
              onClick={handleOrganize}
              disabled={processing || selected.size === 0}
              className="btn-azure inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-45"
            >
              <Download size={14} />
              <span>{processing ? "Organizing..." : "Apply & Download"}</span>
            </button>
          </div>
          <ul className="divide-y divide-[var(--border-subtle)] max-h-96 overflow-auto">
            {Array.from({ length: pageCount }, (_, i) => (
              <li key={i} className="flex items-center justify-between gap-4 px-3 py-2.5">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selected.has(i)}
                    onChange={() => togglePage(i)}
                    className="rounded border-[var(--border-strong)] text-[var(--accent-forest)]"
                  />
                  <span className="font-mono-tech text-sm text-[var(--fg-primary)]">
                    Page {i + 1}
                  </span>
                </label>
                {selected.has(i) && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={Array.from(selected).sort((a, b) => a - b)[0] === i}
                      onClick={() => movePage(i, -1)}
                      className="rounded-full bg-[var(--bg-surface)] p-1.5 text-[var(--fg-primary)] disabled:opacity-35"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={Array.from(selected).sort((a, b) => a - b).slice(-1)[0] === i}
                      onClick={() => movePage(i, 1)}
                      className="rounded-full bg-[var(--bg-surface)] p-1.5 text-[var(--fg-primary)] disabled:opacity-35"
                    >
                      <ArrowDown size={14} />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Organized {selected.size} page(s)
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download organized PDF</span>
          </button>
        </div>
      ) : !file ? (
        <PdfEmptyState
          title="Choose a PDF to organize pages"
          description="Select pages to keep, drag to reorder, then apply and download."
        />
      ) : null}
    </div>
  );
}