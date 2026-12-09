"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, FileText, Code } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { savePdf, formatBytes } from "@/lib/tools/pdf-utils";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export function HtmlToPdfTool() {
  const studio = usePdfSingle({ acceptAny: true });
  const { file, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [html, setHtml] = useState("");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  function htmlToText(html: string): string {
    return html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n\n")
      .replace(/<\/div>/gi, "\n")
      .replace(/<\/h[1-6]>/gi, "\n\n")
      .replace(/<\/li>/gi, "\n")
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  async function handleConvert() {
    if (!html.trim() && !file) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      let text = html;
      if (file && !html.trim()) {
        const arrayBuffer = await file.arrayBuffer();
        const decoder = new TextDecoder();
        text = decoder.decode(arrayBuffer);
      }
      text = htmlToText(text);

      const doc = await PDFDocument.create();
      const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
      const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
      const fontMono = await doc.embedFont(StandardFonts.Courier);

      const lines = text.split("\n");
      const fontSize = 11;
      const lineHeight = fontSize * 1.5;
      const pageWidth = 612;
      const pageHeight = 792;
      const margin = 72;
      const usableWidth = pageWidth - margin * 2;

      let page = doc.addPage([pageWidth, pageHeight]);
      let y = pageHeight - margin;

      for (const line of lines) {
        if (y < margin + lineHeight) {
          page = doc.addPage([pageWidth, pageHeight]);
          y = pageHeight - margin;
        }

        const cleanLine = line.trim();
        if (cleanLine === "") {
          y -= lineHeight * 0.5;
          continue;
        }

        // Simple heading detection
        const isHeading = cleanLine.match(/^[A-Z][A-Z\s]{5,}$/) || cleanLine.length < 80 && cleanLine === cleanLine.toUpperCase();

        page.drawText(cleanLine, {
          x: margin,
          y,
          size: fontSize,
          font: isHeading ? fontBold : fontRegular,
          color: rgb(0.2, 0.2, 0.2),
          maxWidth: usableWidth,
        });
        y -= lineHeight;
      }

      const { blob, url } = await savePdf(doc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to convert HTML to PDF.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = file ? `converted-${file.name.replace(/\.html?$/i, "")}.pdf` : "html-to-pdf.pdf";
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
      <input {...inputProps} accept=".html,.htm" />
      <PdfStatus error={error} processing={processing} />

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
            HTML content (or upload .html file)
          </label>
          <textarea
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            placeholder="<h1>Title</h1><p>Content...</p>"
            rows={10}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)] font-mono-tech resize-none"
          />
        </div>
        <p className="text-sm text-[var(--fg-muted)]">
          Extracts text from HTML (strips tags). For full rendering, use browser Print → Save as PDF.
        </p>
        <button
          type="button"
          onClick={handleConvert}
          disabled={processing || (!html.trim() && !file)}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Code size={15} />
          <span>{processing ? "Converting..." : "Convert to PDF & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            HTML converted to PDF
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
      ) : file ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-mono-tech text-sm text-[var(--fg-muted)]">
            {file.name}, {formatBytes(file.size)}
          </p>
        </div>
      ) : (
        <PdfEmptyState
          title="Enter HTML or upload file"
          description="Extracts text content from HTML and creates a PDF."
        />
      )}
    </div>
  );
}