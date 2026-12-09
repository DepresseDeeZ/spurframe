"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, FileText, AlertCircle } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { savePdf, formatBytes } from "@/lib/tools/pdf-utils";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export function PptxToPdfTool() {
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
      // Use pptx2json or similar for PPTX parsing
      // For now, extract text from PPTX XML
      const JSZip = (await import("jszip")).default;
      const arrayBuffer = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(arrayBuffer);

      const slideTexts: string[] = [];

      // Find slide files
      for (const [name, zipEntry] of Object.entries(zip.files)) {
        if (name.match(/ppt\/slides\/slide\d+\.xml$/)) {
          const xml = await zipEntry.async("text");
          // Extract text from XML
          const text = xml
            .replace(/<a:t[^>]*>([^<]*)<\/a:t>/g, "$1 ")
            .replace(/<[^>]*>/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          if (text) slideTexts.push(text);
        }
      }

      if (slideTexts.length === 0) {
        setError("No text content found in PPTX slides.");
        return;
      }

      const doc = await PDFDocument.create();
      const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
      const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

      const fontSize = 14;
      const lineHeight = fontSize * 1.5;
      const pageWidth = 612;
      const pageHeight = 792;
      const margin = 72;
      const usableWidth = pageWidth - margin * 2;

      for (let i = 0; i < slideTexts.length; i++) {
        const page = doc.addPage([pageWidth, pageHeight]);
        let y = pageHeight - margin;

        // Slide number
        page.drawText(`Slide ${i + 1}`, { x: margin, y, size: fontSize + 4, font: fontBold, color: rgb(0.1, 0.1, 0.1) });
        y -= lineHeight * 2;

        const lines = slideTexts[i].split(". ");
        for (const line of lines) {
          if (y < margin + lineHeight) break;
          const cleanLine = line.trim();
          if (cleanLine) {
            page.drawText(cleanLine, { x: margin, y, size: fontSize, font: fontRegular, color: rgb(0.2, 0.2, 0.2), maxWidth: usableWidth });
            y -= lineHeight;
          }
        }
      }

      const { blob, url } = await savePdf(doc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to convert PPTX to PDF. Ensure jszip is installed.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `converted-${file!.name.replace(/\.pptx?$/i, "")}.pdf`;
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
      <input {...inputProps} accept=".pptx,.ppt" />
      <PdfStatus error={error} processing={processing} />

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 space-y-4">
        <p className="text-sm text-[var(--fg-muted)]">
          Converts PPTX slides to PDF (text extraction only). Images, shapes, and complex formatting not preserved.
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
            PPTX converted to PDF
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
          title="Choose a PPTX file"
          description="Converts PowerPoint slides to PDF (text-based conversion)."
        />
      )}
    </div>
  );
}