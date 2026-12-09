"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, FileText, Type } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { savePdf, formatBytes } from "@/lib/tools/pdf-utils";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export function MarkdownToPdfTool() {
  const studio = usePdfSingle({ acceptAny: true });
  const { file, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [markdown, setMarkdown] = useState("");
  const [fontSize, setFontSize] = useState(11);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  function parseMarkdown(md: string) {
    const lines = md.split("\n");
    const elements: Array<{ type: string; content: string; level?: number }> = [];

    for (const line of lines) {
      const headingMatch = line.match(/^(#{1,6})\s+(.*)/);
      if (headingMatch) {
        elements.push({ type: "heading", content: headingMatch[2], level: headingMatch[1].length });
        continue;
      }
      if (line.startsWith("```")) {
        elements.push({ type: "code-block", content: "" });
        continue;
      }
      if (line.startsWith("> ")) {
        elements.push({ type: "blockquote", content: line.slice(2) });
        continue;
      }
      if (line.match(/^[-*+]\s+/)) {
        elements.push({ type: "list-item", content: line.replace(/^[-*+]\s+/, "") });
        continue;
      }
      if (line.match(/^\d+\.\s+/)) {
        elements.push({ type: "ordered-item", content: line.replace(/^\d+\.\s+/, "") });
        continue;
      }
      if (line.trim() === "") {
        elements.push({ type: "paragraph", content: "" });
        continue;
      }
      elements.push({ type: "paragraph", content: line });
    }
    return elements;
  }

  async function handleConvert() {
    if (!markdown.trim()) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const doc = await PDFDocument.create();
      const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
      const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
      const fontItalic = await doc.embedFont(StandardFonts.HelveticaOblique);
      const fontMono = await doc.embedFont(StandardFonts.Courier);

      const elements = parseMarkdown(markdown);
      const lineHeight = fontSize * 1.5;
      const pageWidth = 612;
      const pageHeight = 792;
      const margin = 72;
      const usableWidth = pageWidth - margin * 2;

      let page = doc.addPage([pageWidth, pageHeight]);
      let y = pageHeight - margin;
      let inCodeBlock = false;
      let codeLines: string[] = [];

      for (const el of elements) {
        if (el.type === "code-block") {
          inCodeBlock = !inCodeBlock;
          if (!inCodeBlock && codeLines.length > 0) {
            // Draw code block
            const codeFontSize = fontSize - 1;
            const codeLineHeight = codeFontSize * 1.4;
            for (const codeLine of codeLines) {
              if (y < margin + codeLineHeight) {
                page = doc.addPage([pageWidth, pageHeight]);
                y = pageHeight - margin;
              }
              page.drawText(codeLine, { x: margin + 10, y, size: codeFontSize, font: fontMono, color: rgb(0.2, 0.2, 0.2) });
              y -= codeLineHeight;
            }
            codeLines = [];
            y -= lineHeight * 0.5;
          }
          continue;
        }

        if (inCodeBlock) {
          codeLines.push(el.content);
          continue;
        }

        if (y < margin + lineHeight) {
          page = doc.addPage([pageWidth, pageHeight]);
          y = pageHeight - margin;
        }

        switch (el.type) {
          case "heading": {
            const hSize = fontSize + (4 - (el.level || 1)) * 2;
            page.drawText(el.content, { x: margin, y, size: hSize, font: fontBold, color: rgb(0.1, 0.1, 0.1) });
            y -= hSize * 1.3;
            break;
          }
          case "blockquote": {
            page.drawRectangle({ x: margin, y: y - lineHeight + 4, width: 4, height: lineHeight - 4, color: rgb(0.6, 0.6, 0.6) });
            page.drawText(el.content, { x: margin + 12, y, size: fontSize, font: fontItalic, color: rgb(0.3, 0.3, 0.3), maxWidth: usableWidth - 12 });
            y -= lineHeight;
            break;
          }
          case "list-item": {
            page.drawText("•", { x: margin + 10, y, size: fontSize, font: fontRegular, color: rgb(0.2, 0.2, 0.2) });
            page.drawText(el.content, { x: margin + 22, y, size: fontSize, font: fontRegular, color: rgb(0.2, 0.2, 0.2), maxWidth: usableWidth - 22 });
            y -= lineHeight;
            break;
          }
          case "ordered-item": {
            page.drawText(el.content, { x: margin + 10, y, size: fontSize, font: fontRegular, color: rgb(0.2, 0.2, 0.2), maxWidth: usableWidth - 10 });
            y -= lineHeight;
            break;
          }
          case "paragraph": {
            if (el.content === "") {
              y -= lineHeight * 0.5;
            } else {
              page.drawText(el.content, { x: margin, y, size: fontSize, font: fontRegular, color: rgb(0.2, 0.2, 0.2), maxWidth: usableWidth });
              y -= lineHeight;
            }
            break;
          }
        }
      }

      const { blob, url } = await savePdf(doc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to convert Markdown to PDF.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = "markdown-to-pdf.pdf";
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
      <input {...inputProps} accept=".md,.markdown,.txt" />
      <PdfStatus error={error} processing={processing} />

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
            Markdown content
          </label>
          <textarea
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            placeholder="# Heading\n\n**Bold** and *italic* text\n\n- List item 1\n- List item 2\n\n```\ncode block\n```"
            rows={12}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)] font-mono-tech resize-none"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
            Base font size: {fontSize}pt
          </label>
          <input
            type="range"
            min="9"
            max="16"
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            className="w-full accent-studio-control"
          />
        </div>
        <button
          type="button"
          onClick={handleConvert}
          disabled={processing || !markdown.trim()}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <FileText size={15} />
          <span>{processing ? "Converting..." : "Convert to PDF & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            PDF created from Markdown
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
          title="Enter Markdown to convert"
          description="Renders Markdown with headings, lists, code blocks, blockquotes, and formatting."
        />
      )}
    </div>
  );
}