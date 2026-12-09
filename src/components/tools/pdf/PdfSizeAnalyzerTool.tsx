"use client";

import React, { useState, useEffect } from "react";
import { Download, FilePlus2, RotateCcw, Copy } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfSizeAnalyzerTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [analysis, setAnalysis] = useState<{ totalSize: number; pages: Array<{ index: number; width: number; height: number }> } | null>(null);

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    (async () => {
      try {
        const { doc } = await loadPdf(file);
        if (cancelled) return;
        const pages = doc.getPages().map((page, i) => {
          const { width, height } = page.getSize();
          return { index: i + 1, width: Math.round(width), height: Math.round(height) };
        });
        setAnalysis({ totalSize: file.size, pages });
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to analyze PDF size.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [file, pageCount, setError]);

  const visibleAnalysis = file ? analysis : null;

  return (
    <div className="space-y-6">
      <PdfToolbar
        file={file}
        onOpen={() => document.querySelector<HTMLInputElement>(`input[type="file"]`)?.click()}
        onReset={reset}
        onDownload={() => {}}
        disabledDownload={!visibleAnalysis}
        downloadLabel="Copy analysis"
      />
      <input {...inputProps} accept="application/pdf,.pdf" />
      <PdfStatus error={error} processing={false} />

      {visibleAnalysis ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <div className="rounded-2xl bg-[var(--bg-surface)] p-4 text-center">
              <p className="font-display text-2xl font-bold text-[var(--fg-primary)]">
                {formatBytes(visibleAnalysis.totalSize)}
              </p>
              <p className="text-xs text-[var(--fg-muted)]">Total file size</p>
            </div>
            <div className="rounded-2xl bg-[var(--bg-surface)] p-4 text-center">
              <p className="font-display text-2xl font-bold text-[var(--fg-primary)]">
                {pageCount}
              </p>
              <p className="text-xs text-[var(--fg-muted)]">Pages</p>
            </div>
            <div className="rounded-2xl bg-[var(--bg-surface)] p-4 text-center">
              <p className="font-display text-2xl font-bold text-[var(--fg-primary)]">
                {formatBytes(visibleAnalysis.totalSize / pageCount)}
              </p>
              <p className="text-xs text-[var(--fg-muted)]">Avg per page</p>
            </div>
          </div>
          <h4 className="font-display text-sm font-bold text-[var(--fg-primary)] mb-2">
            Per-page dimensions
          </h4>
          <div className="max-h-64 overflow-auto">
            <table className="w-full text-sm font-mono-tech">
              <thead>
                <tr className="text-left text-[var(--fg-muted)] border-b border-[var(--border-subtle)]">
                  <th className="pb-2">Page</th>
                  <th className="pb-2">Width (pt)</th>
                  <th className="pb-2">Height (pt)</th>
                </tr>
              </thead>
              <tbody>
                {visibleAnalysis.pages.map((p) => (
                  <tr key={p.index} className="border-b border-[var(--border-subtle)]">
                    <td className="py-2 text-[var(--fg-primary)]">{p.index}</td>
                    <td className="py-2 text-[var(--fg-primary)]">{p.width}</td>
                    <td className="py-2 text-[var(--fg-primary)]">{p.height}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <PdfEmptyState
          title="Choose a PDF to analyze size"
          description="Shows total file size, page count, and exact point dimensions for every page."
        />
      )}
    </div>
  );
}