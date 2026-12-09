"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Palette, Eye } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfColorSpaceTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [colorSpaces, setColorSpaces] = useState<string>("");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleAnalyze() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setColorSpaces("");
    setResult(null);

    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pdf.worker.min.mjs`;

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;

      const csMap = new Map<string, Set<number>>();

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const operatorList = await page.getOperatorList();
        for (let j = 0; j < operatorList.fnArray.length; j++) {
          const op = operatorList.fnArray[j];
          if (op === pdfjs.OPS.setStrokeColorSpace || op === pdfjs.OPS.setFillColorSpace) {
            const csName = operatorList.argsArray[j][0];
            const existing = csMap.get(csName);
            if (!existing) csMap.set(csName, new Set([i]));
            else existing.add(i);
          }
        }
      }

      let output = `Color Space Analysis\n`;
      output += `====================\n\n`;
      output += `File: ${file.name}\n`;
      output += `Pages: ${pageCount}\n\n`;

      if (csMap.size === 0) {
        output += "No explicit color spaces detected (likely using default DeviceRGB).\n";
      } else {
        output += `Color spaces found: ${csMap.size}\n\n`;
        for (const [name, pages] of csMap) {
          output += `Color Space: ${name}\n`;
          output += `  Pages: ${Array.from(pages).join(", ")}\n\n`;
        }
      }

      setColorSpaces(output);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze color spaces.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!colorSpaces) return;
    const blob = new Blob([colorSpaces], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `colorspace-${file!.name.replace(/\.pdf$/i, "")}.txt`;
    a.click();
  }

  return (
    <div className="space-y-6">
      <PdfToolbar
        file={file}
        onOpen={() => document.querySelector<HTMLInputElement>(`input[type="file"]`)?.click()}
        onReset={reset}
        onDownload={handleDownload}
        disabledDownload={!colorSpaces || processing}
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
          <Palette size={15} />
          <span>{processing ? "Analyzing..." : "Analyze Color Spaces"}</span>
        </button>
      </div>

      {colorSpaces ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)] mb-3">
            Color space analysis complete
          </p>
          <pre className="font-mono-tech text-xs text-[var(--fg-secondary)] max-h-96 overflow-auto bg-[var(--bg-surface)] p-4 rounded-xl">
            {colorSpaces}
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
          description="Analyzes color spaces used in the document (DeviceRGB, DeviceCMYK, ICC, etc.)."
        />
      )}
    </div>
  );
}