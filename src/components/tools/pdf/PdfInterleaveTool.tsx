"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Shuffle, ArrowUpDown } from "lucide-react";
import { usePdfList, PdfListToolbar, PdfListView, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf } from "@/lib/tools/pdf-utils";

export function PdfInterleaveTool() {
  const studio = usePdfList();
  const { files, fileCount, error, setError, inputProps, loadFiles, reset, removeFile } = studio;
  const [processing, setProcessing] = useState(false);
  const [mode, setMode] = useState<"alternate" | "append">("alternate");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleInterleave() {
    if (files.length < 2) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const docs = await Promise.all(files.map(f => loadPdf(f.file)));
      const { PDFDocument } = await import("pdf-lib");
      const newDoc = await PDFDocument.create();

      if (mode === "alternate") {
        const maxPages = Math.max(...docs.map(d => d.doc.getPageCount()));
        for (let i = 0; i < maxPages; i++) {
          for (const { doc } of docs) {
            if (i < doc.getPageCount()) {
              const [page] = await newDoc.copyPages(doc, [i]);
              newDoc.addPage(page);
            }
          }
        }
      } else {
        // Append mode - just concatenate
        for (const { doc } of docs) {
          const pages = await newDoc.copyPages(doc, doc.getPageIndices());
          pages.forEach(p => newDoc.addPage(p));
        }
      }

      const { blob, url } = await savePdf(newDoc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to interleave PDFs.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `interleaved-${files.map(f => f.file.name.replace(/\.pdf$/i, "")).join("-")}.pdf`;
    a.click();
  }

  return (
    <div className="space-y-6">
      <PdfListToolbar
        files={files}
        onOpen={() => document.querySelector<HTMLInputElement>(`input[type="file"]`)?.click()}
        onReset={reset}
        onDownload={handleDownload}
        disabledDownload={!result || processing}
      />
      <input {...inputProps} accept="application/pdf,.pdf" multiple />
      <PdfStatus error={error} processing={processing} />

      {fileCount > 0 && (
        <PdfListView files={files} onRemove={removeFile} />
      )}

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 space-y-4">
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => setMode("alternate")}
            className={`flex-1 py-3 px-4 rounded-xl font-semibold text-sm transition ${mode === "alternate" ? "btn-forest" : "bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--fg-primary)] hover:bg-[var(--bg-soft)]"}`}
          >
            <Shuffle size={16} className="inline-block mr-1" />
            Alternate pages (1,1,2,2...)
          </button>
          <button
            type="button"
            onClick={() => setMode("append")}
            className={`flex-1 py-3 px-4 rounded-xl font-semibold text-sm transition ${mode === "append" ? "btn-forest" : "bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--fg-primary)] hover:bg-[var(--bg-soft)]"}`}
          >
            <ArrowUpDown size={16} className="inline-block mr-1" />
            Append (all pages of 1, then 2...)
          </button>
        </div>
        <button
          type="button"
          onClick={handleInterleave}
          disabled={processing || fileCount < 2}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <span>{processing ? "Interleaving..." : "Interleave & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            PDFs interleaved ({mode} mode)
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download PDF</span>
          </button>
        </div>
      ) : fileCount >= 2 ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-mono-tech text-sm text-[var(--fg-muted)]">
            Ready to interleave {fileCount} PDFs
          </p>
        </div>
      ) : (
        <PdfEmptyState
          title="Select 2+ PDFs to interleave"
          description="Combines multiple PDFs by alternating pages or appending."
        />
      )}
    </div>
  );
}