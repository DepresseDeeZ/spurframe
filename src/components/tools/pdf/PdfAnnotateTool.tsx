"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, addPageNumbers, drawCenteredText, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfAnnotateTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [text, setText] = useState("");
  const [position, setPosition] = useState<"top" | "bottom" | "center">("bottom");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleAnnotate() {
    if (!file || !text.trim()) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      for (const page of doc.getPages()) {
        await drawCenteredText(page, text, {
          yOffset: position === "top" ? 100 : position === "center" ? 0 : -50,
          fontSize: 18,
          opacity: 0.9,
        });
      }
      const { blob, url } = await savePdf(doc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add annotation.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `annotated-${file!.name}`;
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

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4">
        <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
          Annotation text
        </label>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter text to stamp on all pages"
          className="w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--fg-primary)]"
        />
        <label className="block text-sm font-semibold text-[var(--fg-primary)] mt-4 mb-2">
          Position
        </label>
        <div className="flex flex-wrap gap-2">
          {(["top", "center", "bottom"] as const).map((pos) => (
            <button
              key={pos}
              type="button"
              onClick={() => setPosition(pos)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                position === pos
                  ? "btn-forest"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
              }`}
            >
              {pos.charAt(0).toUpperCase() + pos.slice(1)}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleAnnotate}
          disabled={processing || !text.trim()}
          className="btn-forest mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <span>{processing ? "Annotating..." : "Stamp & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Annotation added to all {pageCount} page(s)
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download annotated PDF</span>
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
          title="Choose a PDF to annotate"
          description="Stamp the same text on every page at top, center, or bottom."
        />
      )}
    </div>
  );
}