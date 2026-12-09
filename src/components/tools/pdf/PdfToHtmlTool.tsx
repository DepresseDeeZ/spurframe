"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Code, FileText } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfToHtmlTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [html, setHtml] = useState("");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleConvert() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setHtml("");
    setResult(null);

    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pdf.worker.min.mjs`;

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;

      let output = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${file.name.replace(/\.pdf$/i, "")}</title>
  <style>
    body { font-family: system-ui, sans-serif; line-height: 1.6; max-width: 800px; margin: 2rem auto; padding: 0 1rem; }
    .page { margin-bottom: 3rem; padding-bottom: 2rem; border-bottom: 1px solid #eee; }
    .page:last-child { border-bottom: none; }
    .page-header { font-size: 0.9rem; color: #666; margin-bottom: 1rem; }
    .text-content { white-space: pre-wrap; font-family: Georgia, serif; }
  </style>
</head>
<body>
  <h1>${file.name.replace(/\.pdf$/i, "")}</h1>
  <p><em>Converted from PDF (${pageCount} page${pageCount !== 1 ? "s" : ""})</em></p>`;

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const text = textContent.items.map((item) => ("str" in item ? item.str : "")).join(" ");

        output += `
  <div class="page">
    <div class="page-header">Page ${i}</div>
    <div class="text-content">${text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</div>
  </div>`;
      }

      output += `
</body>
</html>`;

      setHtml(output);

      const blob = new Blob([output], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to convert PDF to HTML.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `${file!.name.replace(/\.pdf$/i, "")}.html`;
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

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 space-y-4">
        <button
          type="button"
          onClick={handleConvert}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Code size={15} />
          <span>{processing ? "Converting..." : "Convert to HTML & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            PDF converted to HTML
          </p>
          <p className="font-mono-tech text-sm text-[var(--fg-muted)] mt-1">
            Structured HTML with page-by-page content
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download HTML</span>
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
          description="Extracts text content and creates structured HTML with page separation."
        />
      )}
    </div>
  );
}