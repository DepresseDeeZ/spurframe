"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, Download, FilePlus2, RotateCcw, Trash2 } from "lucide-react";
import { getStagedFile } from "@/lib/storage";

interface PdfQueueItem {
  id: string;
  file: File;
  pageCount: number;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MergePdfTool() {
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<PdfQueueItem[]>([]);
  const [merging, setMerging] = useState(false);
  const [mergedUrl, setMergedUrl] = useState<string | null>(null);
  const [mergedBytes, setMergedBytes] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const addPdfFiles = useCallback(async (files: FileList | File[]) => {
    const incoming = Array.from(files);
    if (incoming.length === 0) return;
    setError(null);
    const { PDFDocument } = await import("@cantoo/pdf-lib");
    const next: PdfQueueItem[] = [];

    for (const file of incoming) {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        setError(`Skipped "${file.name}" because it is not a PDF file.`);
        continue;
      }
      try {
        const bytes = await file.arrayBuffer();
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        next.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
          file,
          pageCount: doc.getPageCount(),
        });
      } catch {
        setError(`Could not read "${file.name}". Malformed or unsupported PDF.`);
      }
    }

    if (next.length > 0) {
      setItems((prev) => [...prev, ...next]);
      setMergedUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setMergedBytes(null);
    }
  }, []);

  useEffect(() => {
    const stagedId = searchParams.get("staged");
    if (!stagedId) return;
    void getStagedFile(stagedId).then((rec) => {
      if (rec) {
        const f = new File([rec.blob], rec.name, { type: "application/pdf" });
        void addPdfFiles([f]);
      }
    });
  }, [searchParams, addPdfFiles]);

  function moveItem(index: number, delta: -1 | 1) {
    setItems((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [removed] = copy.splice(index, 1);
      copy.splice(target, 0, removed);
      return copy;
    });
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleMerge() {
    if (items.length < 2) return;
    setMerging(true);
    setError(null);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const outPdf = await PDFDocument.create();

      for (const item of items) {
        const buf = await item.file.arrayBuffer();
        const src = await PDFDocument.load(buf);
        const copiedPages = await outPdf.copyPages(src, src.getPageIndices());
        for (const page of copiedPages) {
          outPdf.addPage(page);
        }
      }

      const bytes = await outPdf.save();
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
      setMergedBytes(blob.size);
      setMergedUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to merge PDF documents.");
    } finally {
      setMerging(false);
    }
  }

  function handleDownload() {
    if (!mergedUrl) return;
    const a = document.createElement("a");
    a.href = mergedUrl;
    a.download = "spurframe-merged.pdf";
    a.click();
  }

  function handleReset() {
    if (mergedUrl) URL.revokeObjectURL(mergedUrl);
    setItems([]);
    setMergedUrl(null);
    setMergedBytes(null);
    setError(null);
  }

  const totalPages = items.reduce((sum, item) => sum + item.pageCount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(e) => {
              const selected = e.target.files ? Array.from(e.target.files) : [];
              e.target.value = "";
              if (selected.length > 0) {
                void addPdfFiles(selected);
              }
            }}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="btn-forest inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <FilePlus2 size={16} />
            <span>Add PDF files</span>
          </button>

          <button
            type="button"
            disabled={items.length < 2 || merging}
            onClick={() => void handleMerge()}
            className="btn-azure inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
          >
            <span>{merging ? "Merging..." : "Merge PDFs"}</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          {mergedUrl && (
            <button
              type="button"
              onClick={handleDownload}
              className="btn-forest inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold"
            >
              <Download size={15} />
              <span>
                Download merged ({mergedBytes ? formatBytes(mergedBytes) : "PDF"})
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
          >
            <RotateCcw size={15} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-2xl bg-[var(--accent-crimson-solid)] px-4 py-2.5 text-sm text-[var(--accent-crimson-ink)]">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.length) void addPdfFiles(e.dataTransfer.files);
          }}
          className="cursor-pointer rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-soft)] px-6 py-12 text-center transition-colors hover:border-[var(--accent-azure)]"
        >
          <p className="font-display text-2xl font-bold text-[var(--fg-primary)]">
            Add at least two PDF documents
          </p>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Click here or drag PDFs directly. Files stay in browser memory and are assembled locally.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
            <span>Document sequence</span>
            <span className="font-mono-tech text-[var(--fg-primary)]">
              {items.length} files, {totalPages} pages total
            </span>
          </div>
          <ul className="divide-y divide-[var(--border-subtle)] rounded-3xl bg-[var(--bg-soft)]">
            {items.map((item, idx) => (
              <li key={item.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[var(--fg-primary)]">{item.file.name}</p>
                  <p className="font-mono-tech text-xs text-[var(--fg-muted)]">
                    {item.pageCount} {item.pageCount === 1 ? "page" : "pages"},{" "}
                    {formatBytes(item.file.size)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    aria-label={`Move ${item.file.name} up`}
                    className="rounded-full bg-[var(--bg-surface)] p-2 text-[var(--fg-primary)] disabled:opacity-35"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    aria-label={`Move ${item.file.name} down`}
                    className="rounded-full bg-[var(--bg-surface)] p-2 text-[var(--fg-primary)] disabled:opacity-35"
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Remove ${item.file.name}`}
                    className="rounded-full bg-[var(--bg-surface)] p-2 text-[var(--accent-crimson)]"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
