"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Type, Eye } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfFontsTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [fonts, setFonts] = useState<string>("");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleAnalyze() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setFonts("");
    setResult(null);

    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pdf.worker.min.mjs`;

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;

      const fontMap = new Map<string, { pages: Set<number>; embedded: boolean; type: string }>();

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        for (const item of textContent.items) {
          if ("fontName" in item && item.fontName) {
            const key = item.fontName;
            const style = textContent.styles?.[key];
            const label = style?.fontFamily ? `${key} (${style.fontFamily})` : key;
            const fontObj = page.commonObjs.has(key)
              ? (page.commonObjs.get(key) as { name?: string; missingFile?: boolean } | null)
              : null;
            const displayName = fontObj?.name ? `${fontObj.name}${style?.fontFamily ? ` (${style.fontFamily})` : ""}` : label;
            const existing = fontMap.get(displayName);
            const embedded = fontObj ? !fontObj.missingFile : false;
            const type = style?.vertical ? "Vertical" : "Standard / Embedded";
            if (!existing) {
              fontMap.set(displayName, { pages: new Set([i]), embedded, type });
            } else {
              existing.pages.add(i);
            }
          }
        }
      }

      let output = `Font Analysis Report\n`;
      output += `====================\n\n`;
      output += `File: ${file.name}\n`;
      output += `Pages: ${pageCount}\n\n`;

      if (fontMap.size === 0) {
        output += "No fonts detected.\n";
      } else {
        output += `Fonts found: ${fontMap.size}\n\n`;
        for (const [name, info] of fontMap) {
          output += `Font: ${name}\n`;
          output += `  Type: ${info.type}\n`;
          output += `  Embedded: ${info.embedded ? "Yes" : "No (subset or system)"}\n`;
          output += `  Pages: ${Array.from(info.pages).join(", ")}\n\n`;
        }
      }

      setFonts(output);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze fonts.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!fonts) return;
    const blob = new Blob([fonts], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fonts-${file!.name.replace(/\.pdf$/i, "")}.txt`;
    a.click();
  }

  return (
    <div className="space-y-6">
      <PdfToolbar
        file={file}
        onOpen={() => document.querySelector<HTMLInputElement>(`input[type="file"]`)?.click()}
        onReset={reset}
        onDownload={handleDownload}
        disabledDownload={!fonts || processing}
      />
      <input {...inputProps} accept="application/pdf,.pdf" />
      <PdfStatus error={error} processing={processing} />

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 space-y-4">
        <button
          type="button"
          onClick={handleAnalyze}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Eye size={15} />
          <span>{processing ? "Analyzing..." : "Analyze Fonts"}</span>
        </button>
      </div>

      {fonts ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)] mb-3">
            Font analysis complete
          </p>
          <pre className="font-mono-tech text-xs text-[var(--fg-secondary)] max-h-96 overflow-auto bg-[var(--bg-surface)] p-4 rounded-xl">
            {fonts}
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
          description="Lists all fonts used in the document with embedding status."
        />
      )}
    </div>
  );
}