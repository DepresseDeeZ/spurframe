"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Download, FilePlus2, RotateCcw, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { getStagedFile } from "@/lib/storage";
import { formatBytes as fmtBytes } from "@/lib/tools/pdf-utils";

/** Hook for tools that work with a list of PDF files (or images/other files when acceptAny is true). */
export function usePdfList(max = 50, opts?: { acceptAny?: boolean }) {
  const acceptAny = Boolean(opts?.acceptAny);
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Array<{ id: string; file: File; pageCount: number }>>([]);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const objectUrls = useRef(new Map<string, string>());

  useEffect(
    () => () => {
      for (const u of objectUrls.current.values()) URL.revokeObjectURL(u);
      objectUrls.current.clear();
    },
    [],
  );

  const addFiles = useCallback(
    async (files: FileList | File[]) => {
      const incoming = Array.from(files).slice(0, max);
      if (incoming.length === 0) return;
      setError(null);
      const { PDFDocument } = acceptAny ? { PDFDocument: null } : await import("@cantoo/pdf-lib");
      const next: Array<{ id: string; file: File; pageCount: number }> = [];

      for (const file of incoming) {
        if (acceptAny) {
          next.push({
            id: `${file.name}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
            file,
            pageCount: 1,
          });
          continue;
        }
        if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
          setError(`Skipped "${file.name}" because it is not a PDF file.`);
          continue;
        }
        try {
          const bytes = await file.arrayBuffer();
          const doc = await PDFDocument!.load(bytes, { ignoreEncryption: true });
          next.push({
            id: `${file.name}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
            file,
            pageCount: doc.getPageCount(),
          });
        } catch {
          setError(`Could not read "${file.name}". Malformed or unsupported PDF structure.`);
        }
      }

      if (next.length > 0) {
        setItems((prev) => [...prev, ...next].slice(0, max));
      }
    },
    [acceptAny, max],
  );

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const stagedId = searchParams.get("staged");
    if (!stagedId) return;
    void getStagedFile(stagedId).then((rec) => {
      if (rec) {
        const f = new File([rec.blob], rec.name, { type: "application/pdf" });
        void addFiles([f]);
      }
    });
  }, [addFiles]);

  const moveItem = useCallback((index: number, delta: -1 | 1) => {
    setItems((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [removed] = copy.splice(index, 1);
      copy.splice(target, 0, removed);
      return copy;
    });
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clear = useCallback(() => {
    setItems([]);
  }, []);

  const downloadBlob = useCallback((blob: Blob, name: string) => {
    const u = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = u;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  }, []);

  const copyText = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Clipboard access was blocked by the browser.");
    }
  }, []);

  const inputProps = {
    ref: inputRef,
    type: "file" as const,
    accept: "application/pdf,.pdf",
    multiple: true,
    className: "sr-only",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const selected = e.target.files ? Array.from(e.target.files) : [];
      e.target.value = "";
      if (selected.length > 0) void addFiles(selected);
    },
  };

  return {
    items,
    files: items,
    fileCount: items.length,
    error,
    setError,
    copied,
    inputProps,
    inputRef,
    open: () => inputRef.current?.click(),
    addFiles,
    loadFiles: addFiles,
    removeItem,
    removeFile: removeItem,
    moveItem,
    clear,
    reset: clear,
    downloadBlob,
    copyText,
  };
}

/** Hook for single PDF (or document/text) file tools. */
export function usePdfSingle(opts?: { acceptAny?: boolean }) {
  const acceptAny = Boolean(opts?.acceptAny);
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const loadFile = useCallback(async (next: File) => {
    setError(null);
    if (acceptAny) {
      setFile(next);
      setPageCount(1);
      return;
    }
    if (next.type !== "application/pdf" && !next.name.toLowerCase().endsWith(".pdf")) {
      setError("Please choose a PDF file.");
      return;
    }
    try {
      const { PDFDocument } = await import("@cantoo/pdf-lib");
      const bytes = await next.arrayBuffer();
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setFile(next);
      setPageCount(doc.getPageCount());
    } catch {
      setError("Could not read this PDF. It may be corrupted or unsupported.");
    }
  }, [acceptAny]);

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const stagedId = searchParams.get("staged");
    if (!stagedId) return;
    void getStagedFile(stagedId).then((rec) => {
      if (rec) {
        const f = new File([rec.blob], rec.name, { type: rec.type || "application/pdf" });
        void loadFile(f);
      }
    });
  }, [loadFile]);

  const inputProps = {
    ref: inputRef,
    type: "file" as const,
    accept: acceptAny ? undefined : "application/pdf,.pdf",
    className: "sr-only",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const picked = e.target.files?.[0];
      e.target.value = "";
      if (picked) void loadFile(picked);
    },
  };

  const reset = useCallback(() => {
    setFile(null);
    setPageCount(0);
    setError(null);
  }, []);

  return {
    file,
    pageCount,
    error,
    setError,
    inputProps,
    inputRef,
    open: () => inputRef.current?.click(),
    loadFile,
    reset,
  };
}

/** Simple toolbar for single-file PDF tools. */
export function PdfToolbar({
  file,
  onOpen,
  onReset,
  onDownload,
  disabledDownload = false,
  downloadLabel = "Download",
}: {
  file: File | null;
  onOpen: () => void;
  onReset: () => void;
  onDownload: () => void;
  disabledDownload?: boolean;
  downloadLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={onOpen}
        className="btn-forest inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
      >
        <FilePlus2 size={16} />
        <span>{file ? "Replace file" : "Choose file"}</span>
      </button>
      <button
        type="button"
        disabled={disabledDownload}
        onClick={onDownload}
        className="btn-azure inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
      >
        <Download size={15} />
        <span>{downloadLabel}</span>
      </button>
      <button
        type="button"
        onClick={onReset}
        disabled={!file}
        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 py-2.5 text-sm text-[var(--fg-muted)] hover:text-[var(--fg-primary)] disabled:opacity-45"
      >
        <RotateCcw size={15} />
        <span>Reset</span>
      </button>
    </div>
  );
}

/** Toolbar for multi-file PDF tools. */
export function PdfListToolbar({
  items,
  files,
  onOpen,
  onDownloadAll,
  onDownload,
  onClear,
  onReset,
  disabledDownload = false,
  minFiles = 2,
  actionLabel = "Download All",
}: {
  items?: Array<{ id: string; file: File; pageCount: number }>;
  files?: Array<{ id: string; file: File; pageCount: number }>;
  onOpen: () => void;
  onDownloadAll?: () => void;
  onDownload?: () => void;
  onClear?: () => void;
  onReset?: () => void;
  disabledDownload?: boolean;
  minFiles?: number;
  actionLabel?: string;
}) {
  const list = items ?? files ?? [];
  const handleDownload = onDownloadAll ?? onDownload ?? (() => {});
  const handleClear = onClear ?? onReset ?? (() => {});

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={onOpen}
        className="btn-forest inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
      >
        <FilePlus2 size={16} />
        <span>Add files</span>
      </button>
      <button
        type="button"
        disabled={list.length < minFiles || disabledDownload}
        onClick={handleDownload}
        className="btn-azure inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
      >
        <Download size={15} />
        <span>{actionLabel}</span>
      </button>
      <button
        type="button"
        onClick={handleClear}
        disabled={list.length === 0}
        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 py-2.5 text-sm text-[var(--fg-muted)] hover:text-[var(--fg-primary)] disabled:opacity-45"
      >
        <RotateCcw size={15} />
        <span>Clear All</span>
      </button>
    </div>
  );
}

/** Common PDF list view with reorder/remove. */
export function PdfListView({
  items,
  files,
  onMove,
  onRemove,
  title = "Document sequence",
}: {
  items?: Array<{ id: string; file: File; pageCount: number }>;
  files?: Array<{ id: string; file: File; pageCount: number }>;
  onMove?: (index: number, delta: -1 | 1) => void;
  onRemove: (id: string) => void;
  title?: string;
}) {
  const list = items ?? files ?? [];
  const totalPages = list.reduce((sum, item) => sum + item.pageCount, 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
        <span>{title}</span>
        <span className="font-mono-tech text-[var(--fg-primary)]">
          {list.length} files, {totalPages} pages total
        </span>
      </div>
      <ul className="divide-y divide-[var(--border-subtle)] rounded-3xl bg-[var(--bg-soft)]">
        {list.map((item, idx) => (
          <li key={item.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div className="min-w-0">
              <p className="truncate font-semibold text-[var(--fg-primary)]">{item.file.name}</p>
              <p className="font-mono-tech text-xs text-[var(--fg-muted)]">
                {item.pageCount} {item.pageCount === 1 ? "page" : "pages"},{" "}
                {fmtBytes(item.file.size)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {onMove && (
                <>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMove(idx, -1)}
                    aria-label={`Move ${item.file.name} up`}
                    className="rounded-full bg-[var(--bg-surface)] p-2 text-[var(--fg-primary)] disabled:opacity-35"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === list.length - 1}
                    onClick={() => onMove(idx, 1)}
                    aria-label={`Move ${item.file.name} down`}
                    className="rounded-full bg-[var(--bg-surface)] p-2 text-[var(--fg-primary)] disabled:opacity-35"
                  >
                    <ArrowDown size={14} />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => onRemove(item.id)}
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
  );
}

/** Empty state for PDF tools. */
export function PdfEmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-soft)] px-6 py-12 text-center">
      <p className="font-display text-2xl font-bold text-[var(--fg-primary)]">{title}</p>
      <p className="mt-1 text-sm text-[var(--fg-muted)]">{description}</p>
    </div>
  );
}

/** Status/error display. */
export function PdfStatus({ error, processing }: { error?: string | null; processing?: boolean }) {
  if (error) {
    return (
      <p className="rounded-2xl bg-[var(--accent-crimson-solid)] px-4 py-2.5 text-sm text-[var(--accent-crimson-ink)]">
        {error}
      </p>
    );
  }
  if (processing) {
    return (
      <p className="rounded-2xl bg-[var(--accent-azure)] px-4 py-2.5 text-sm text-[var(--accent-azure-ink)]">
        Processing...
      </p>
    );
  }
  return null;
}