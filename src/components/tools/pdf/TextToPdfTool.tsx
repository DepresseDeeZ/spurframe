"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Type, FileText } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { savePdf, formatBytes } from "@/lib/tools/pdf-utils";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export function TextToPdfTool() {
  const studio = usePdfSingle({ acceptAny: true });
  const { file, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [text, setText] = useState("");
  const [fontSize, setFontSize] = useState(12);
  const [fontFamily, setFontFamily] = useState<"helvetica" | "times" | "courier">("helvetica");
  const [margin, setMargin] = useState(72);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleConvert() {
    if (!text.trim()) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const doc = await PDFDocument.create();
      const fontMap = {
        helvetica: StandardFonts.Helvetica,
        times: StandardFonts.TimesRoman,
        courier: StandardFonts.Courier,
      };
      const font = await doc.embedFont(fontMap[fontFamily]);

      const lines = text.split("\n");
      const lineHeight = fontSize * 1.4;
      const pageWidth = 612;
      const pageHeight = 792;
      const usableWidth = pageWidth - margin * 2;
      const usableHeight = pageHeight - margin * 2;

      let page = doc.addPage([pageWidth, pageHeight]);
      let y = pageHeight - margin;
      let pageNum = 1;

      for (const line of lines) {
        const words = line.split(" ");
        let currentLine = "";

        for (const word of words) {
          const testLine = currentLine + (currentLine ? " " : "") + word;
          const width = font.widthOfTextAtSize(testLine, fontSize);

          if (width > usableWidth && currentLine) {
            page.drawText(currentLine, { x: margin, y, size: fontSize, font, color: rgb(0, 0, 0) });
            y -= lineHeight;
            currentLine = word;

            if (y < margin) {
              page = doc.addPage([pageWidth, pageHeight]);
              y = pageHeight - margin;
              pageNum++;
            }
          } else {
            currentLine = testLine;
          }
        }

        if (currentLine) {
          page.drawText(currentLine, { x: margin, y, size: fontSize, font, color: rgb(0, 0, 0) });
          y -= lineHeight;
        } else {
          y -= lineHeight * 0.5;
        }

        if (y < margin) {
          page = doc.addPage([pageWidth, pageHeight]);
          y = pageHeight - margin;
          pageNum++;
        }
      }

      const { blob, url } = await savePdf(doc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to convert text to PDF.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = "text-to-pdf.pdf";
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
      <input {...inputProps} accept=".txt,.text,.md" />
      <PdfStatus error={error} processing={processing} />

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
            Text content
          </label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste or type your text here..."
            rows={12}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)] font-mono-tech resize-none"
          />
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Font
            </label>
            <select
              value={fontFamily}
              onChange={(e) => setFontFamily(e.target.value as typeof fontFamily)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)]"
            >
              <option value="helvetica">Helvetica</option>
              <option value="times">Times Roman</option>
              <option value="courier">Courier (monospace)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Font size: {fontSize}pt
            </label>
            <input
              type="range"
              min="8"
              max="24"
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="w-full accent-studio-control"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Margin: {margin}pt ({ (margin / 72).toFixed(1) } in)
            </label>
            <input
              type="range"
              min="36"
              max="144"
              value={margin}
              onChange={(e) => setMargin(Number(e.target.value))}
              className="w-full accent-studio-control"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={handleConvert}
          disabled={processing || !text.trim()}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <FileText size={15} />
          <span>{processing ? "Converting..." : "Convert to PDF & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            PDF created from text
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
      ) : (
        <PdfEmptyState
          title="Enter text to convert"
          description="Creates a PDF from plain text with word wrapping and pagination."
        />
      )}
    </div>
  );
}