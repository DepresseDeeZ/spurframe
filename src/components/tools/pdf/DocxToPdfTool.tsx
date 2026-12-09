"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, FileText, AlertCircle } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { savePdf, formatBytes } from "@/lib/tools/pdf-utils";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export function DocxToPdfTool() {
  const studio = usePdfSingle({ acceptAny: true });
  const { file, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleConvert() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      // Use mammoth.js for DOCX parsing
      const mammoth = await import("mammoth");
      const arrayBuffer = await file.arrayBuffer();
      const { value: html } = await mammoth.convertToHtml({ arrayBuffer });

      // Simple HTML to text extraction
      const text = html
        .replace(/<[^>]*>/g, "\n")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/\n+/g, "\n")
        .trim();

      const doc = await PDFDocument.create();
      const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
      const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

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

        const isBold = line.startsWith("<b>") || line.startsWith("<strong>") || line.match(/^#{1,6}\s/);
        const cleanLine = line.replace(/<\/?[^>]+>/g, "");

        if (cleanLine.trim() === "") {
          y -= lineHeight * 0.5;
          continue;
        }

        page.drawText(cleanLine, {
          x: margin,
          y,
          size: fontSize,
          font: isBold ? fontBold : fontRegular,
          color: rgb(0.2, 0.2, 0.2),
          maxWidth: usableWidth,
        });
        y -= lineHeight;
      }

      const { blob, url } = await savePdf(doc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to convert DOCX to PDF. Ensure mammoth is installed.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `converted-${file!.name.replace(/\.docx?$/i, "")}.pdf`;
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
      <input {...inputProps} accept=".docx,.doc" />
      <PdfStatus error={error} processing={processing} />

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 space-y-4">
        <p className="text-sm text-[var(--fg-muted)]">
          Converts DOCX files to PDF using text extraction. Complex formatting (tables, columns, images) may not be preserved.
        </p>
        <button
          type="button"
          onClick={handleConvert}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <FileText size={15} />
          <span>{processing ? "Converting..." : "Convert to PDF & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            DOCX converted to PDF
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
          title="Choose a DOCX file"
          description="Converts Word documents to PDF (text-based conversion)."
        />
      )}
    </div>
  );
}