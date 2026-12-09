"use client";

import React, { useState } from "react";
import { Download, FilePlus2, Copy, RotateCcw } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfToTextTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [extractedText, setExtractedText] = useState("");

  async function handleExtract() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setExtractedText("");

    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pdf.worker.min.mjs`;

      const pdfData = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: pdfData }).promise;

      let fullText = "";
      for (let i = 1; i <= pageCount; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const pageText = content.items.map((item) => ("str" in item ? item.str : "")).join(" ");
        fullText += `--- Page ${i} ---\n${pageText}\n\n`;
      }
      setExtractedText(fullText.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to extract text from PDF.");
    } finally {
      setProcessing(false);
    }
  }

  async function handleCopy() {
    if (!extractedText) return;
    try {
      await navigator.clipboard.writeText(extractedText);
    } catch {
      setError("Clipboard access was blocked by the browser.");
    }
  }

  function handleDownload() {
    if (!extractedText) return;
    const blob = new Blob([extractedText], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${file!.name.replace(/\.pdf$/i, "")}.txt`;
    a.click();
  }

  return (
    <div className="space-y-6">
      <PdfToolbar
        file={file}
        onOpen={() => document.querySelector<HTMLInputElement>(`input[type="file"]`)?.click()}
        onReset={reset}
        onDownload={handleDownload}
        disabledDownload={!extractedText || processing}
        downloadLabel="Download .txt"
      />
      <input {...inputProps} accept="application/pdf,.pdf" />
      <PdfStatus error={error} processing={processing} />

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-semibold text-[var(--fg-primary)]">
            Extracted text ({extractedText ? extractedText.split(/\s+/).length : 0} words)
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleExtract()}
              disabled={!file || processing}
              className="btn-forest inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-45"
            >
              <span>{processing ? "Extracting..." : "Extract text"}</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!extractedText}
              className="btn-forest inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-45"
            >
              <Copy size={14} />
              <span>Copy text</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!extractedText}
              className="btn-azure inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-45"
            >
              <Download size={14} />
              <span>Download .txt</span>
            </button>
          </div>
        </div>
        <textarea
          readOnly
          rows={12}
          value={extractedText || (processing ? "Extracting text..." : "Load a PDF and click Extract to get text.")}
          className="w-full font-mono-tech text-sm text-[var(--fg-primary)] bg-[var(--bg-surface)] rounded-xl p-3 border border-[var(--border-subtle)] resize-none"
        />
      </div>

      {!file && !extractedText && (
        <PdfEmptyState
          title="Choose a PDF to extract text"
          description="Text is extracted page by page using pdf.js locally in your browser. No server upload."
        />
      )}
    </div>
  );
}