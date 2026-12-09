"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Layout, Layers, Scissors, RotateCw, Image as ImageIcon } from "lucide-react";
import { usePdfList, PdfListToolbar, PdfListView, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

type OperationParams = {
  angle?: number;
  order?: number[];
  pages?: string;
};

type StudioOperation = {
  id: string;
  type: string;
  params: OperationParams;
};

export function PdfStudioTool() {
  const studio = usePdfList();
  const { files, fileCount, error, setError, inputProps, reset, removeFile } = studio;
  const [processing, setProcessing] = useState(false);
  const [operations, setOperations] = useState<StudioOperation[]>([]);
  const nextOpIdRef = React.useRef(1);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  const opTypes = [
    { id: "rotate", label: "Rotate", icon: RotateCw, params: { angle: 90 } as OperationParams },
    { id: "reorder", label: "Reorder", icon: Layout, params: { order: [] as number[] } as OperationParams },
    { id: "delete", label: "Delete pages", icon: Scissors, params: { pages: "" } as OperationParams },
    { id: "extract", label: "Extract pages", icon: ImageIcon, params: { pages: "" } as OperationParams },
  ];

  function addOperation(type: string) {
    const op = opTypes.find(o => o.id === type);
    if (op) {
      const id = `op-${nextOpIdRef.current++}`;
      setOperations([...operations, { id, type, params: { ...op.params } }]);
    }
  }

  function removeOperation(id: string) {
    setOperations(operations.filter(o => o.id !== id));
  }

  function updateOperation(id: string, params: OperationParams) {
    setOperations(operations.map(o => o.id === id ? { ...o, params } : o));
  }

  async function handleProcess() {
    if (files.length === 0 || operations.length === 0) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const docs = await Promise.all(files.map(f => loadPdf(f.file)));
      const { PDFDocument, degrees } = await import("pdf-lib");
      const newDoc = await PDFDocument.create();

      // For simplicity, process first file with all operations
      const { doc } = docs[0];
      let pages = doc.getPages();

      for (const op of operations) {
        switch (op.type) {
          case "rotate": {
            const angle = op.params.angle || 90;
            pages = pages.map(p => {
              p.setRotation(degrees(angle));
              return p;
            });
            break;
          }
          case "delete": {
            const toDelete = (op.params.pages ?? "").split(",").map((s: string) => parseInt(s.trim(), 10) - 1).filter((n: number) => !isNaN(n) && n >= 0 && n < pages.length);
            pages = pages.filter((_, i) => !toDelete.includes(i));
            break;
          }
          case "extract": {
            const toExtract = (op.params.pages ?? "").split(",").map((s: string) => parseInt(s.trim(), 10) - 1).filter((n: number) => !isNaN(n) && n >= 0 && n < pages.length);
            pages = pages.filter((_, i) => toExtract.includes(i));
            break;
          }
          case "reorder": {
            const order = (op.params.order ?? []).map((n: number) => n - 1).filter((n: number) => n >= 0 && n < pages.length);
            pages = order.map((i: number) => pages[i]);
            break;
          }
        }
      }

      for (const page of pages) {
        const [copied] = await newDoc.copyPages(doc, [doc.getPages().indexOf(page)]);
        newDoc.addPage(copied);
      }

      const { blob, url } = await savePdf(newDoc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process PDF.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `studio-${files[0].file.name.replace(/\.pdf$/i, "")}.pdf`;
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
        <div className="flex flex-wrap gap-2">
          {opTypes.map(op => (
            <button
              key={op.id}
              type="button"
              onClick={() => addOperation(op.id)}
              className="btn-forest/10 hover:btn-forest/20 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium"
            >
              <op.icon size={14} />
              <span>{op.label}</span>
            </button>
          ))}
        </div>

        {operations.length > 0 && (
          <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
            <p className="font-semibold text-sm text-[var(--fg-primary)]">Operations queue:</p>
            {operations.map((op, idx) => {
              const def = opTypes.find((o) => o.id === op.type);
              const OpIcon = def?.icon;
              return (
                <div key={op.id} className="flex items-center gap-3 p-3 bg-[var(--bg-surface)] rounded-xl">
                  <span className="font-mono-tech text-xs text-[var(--fg-muted)]">{idx + 1}.</span>
                  {OpIcon && <OpIcon size={16} className="text-[var(--fg-muted)]" />}
                  <span className="text-sm text-[var(--fg-primary)] capitalize">{op.type}</span>
                  {op.type === "rotate" && (
                    <select
                      value={op.params.angle}
                      onChange={(e) => updateOperation(op.id, { ...op.params, angle: Number(e.target.value) })}
                      className="ml-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-sm text-[var(--fg-primary)]"
                    >
                      <option value={90}>90°</option>
                      <option value={180}>180°</option>
                      <option value={270}>270°</option>
                    </select>
                  )}
                  {op.type === "delete" && (
                    <input
                      type="text"
                      value={op.params.pages}
                      onChange={(e) => updateOperation(op.id, { ...op.params, pages: e.target.value })}
                      placeholder="1,3,5-10"
                      className="ml-2 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-sm text-[var(--fg-primary)] font-mono-tech"
                    />
                  )}
                  {op.type === "extract" && (
                    <input
                      type="text"
                      value={op.params.pages}
                      onChange={(e) => updateOperation(op.id, { ...op.params, pages: e.target.value })}
                      placeholder="1,3,5-10"
                      className="ml-2 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-sm text-[var(--fg-primary)] font-mono-tech"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => removeOperation(op.id)}
                    className="text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                  >
                    <span className="sr-only">Remove</span>
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={handleProcess}
          disabled={processing || operations.length === 0}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Layers size={15} />
          <span>{processing ? "Processing..." : "Apply Operations & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Operations applied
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
      ) : fileCount > 0 ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-mono-tech text-sm text-[var(--fg-muted)]">
            {files[0].file.name}: {fileCount} file{fileCount !== 1 ? "s" : ""} loaded. Add operations above.
          </p>
        </div>
      ) : (
        <PdfEmptyState
          title="Choose PDF(s) for studio"
          description="Chain multiple operations: rotate, reorder, delete, extract pages."
        />
      )}
    </div>
  );
}