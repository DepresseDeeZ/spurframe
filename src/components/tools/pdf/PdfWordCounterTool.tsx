"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Calculator, FileText } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfWordCounterTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [stats, setStats] = useState<string>("");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleCount() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setStats("");
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pdf.worker.min.mjs`;

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;

      let totalWords = 0;
      let totalChars = 0;
      let totalLines = 0;
      const pageStats: Array<{ page: number; words: number; chars: number; lines: number }> = [];

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const text = textContent.items.map((item) => ("str" in item ? item.str : "")).join(" ");
        const words = text.trim().split(/\s+/).filter(w => w.length > 0).length;
        const chars = text.length;
        const lines = text.split("\n").length;

        totalWords += words;
        totalChars += chars;
        totalLines += lines;
        pageStats.push({ page: i, words, chars, lines });
      }

      let output = `Word Count Report\n`;
      output += `=================\n\n`;
      output += `File: ${file.name}\n`;
      output += `Pages: ${pdf.numPages}\n\n`;
      output += `Total words: ${totalWords.toLocaleString()}\n`;
      output += `Total characters: ${totalChars.toLocaleString()}\n`;
      output += `Total lines: ${totalLines.toLocaleString()}\n\n`;
      output += `Average words/page: ${Math.round(totalWords / pdf.numPages)}\n`;
      output += `Average chars/page: ${Math.round(totalChars / pdf.numPages)}\n\n`;
      output += `Per-page breakdown:\n`;
      for (const ps of pageStats) {
        output += `  Page ${ps.page}: ${ps.words} words, ${ps.chars} chars, ${ps.lines} lines\n`;
      }

      setStats(output);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to count words.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!stats) return;
    const blob = new Blob([stats], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wordcount-${file!.name.replace(/\.pdf$/i, "")}.txt`;
    a.click();
  }

  return (
    <div className="space-y-6">
      <PdfToolbar
        file={file}
        onOpen={() => document.querySelector<HTMLInputElement>(`input[type="file"]`)?.click()}
        onReset={reset}
        onDownload={handleDownload}
        disabledDownload={!stats || processing}
      />
      <input {...inputProps} accept="application/pdf,.pdf" />
      <PdfStatus error={error} processing={processing} />

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 space-y-4">
        <button
          type="button"
          onClick={handleCount}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Calculator size={15} />
          <span>{processing ? "Counting..." : "Count Words & Details"}</span>
        </button>
      </div>

      {stats ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)] mb-3">
            Word count complete
          </p>
          <pre className="font-mono-tech text-xs text-[var(--fg-secondary)] max-h-96 overflow-auto bg-[var(--bg-surface)] p-4 rounded-xl">
            {stats}
          </pre>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download report (.txt)</span>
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
          description="Counts words, characters, and lines per page and total."
        />
      )}
    </div>
  );
}