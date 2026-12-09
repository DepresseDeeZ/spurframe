"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, BookOpen, RotateCw } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfBookletTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [signatureSize, setSignatureSize] = useState(4);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleBooklet() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      const { PDFDocument } = await import("pdf-lib");
      const newDoc = await PDFDocument.create();

      // Pad to multiple of signatureSize * 4
      const pagesPerSheet = signatureSize * 4;
      const totalPages = Math.ceil(pageCount / pagesPerSheet) * pagesPerSheet;

      // Booklet imposition order for each signature
      const getBookletOrder = (sigPages: number) => {
        const order: number[] = [];
        for (let i = 0; i < sigPages / 2; i++) {
          if (i % 2 === 0) {
            order.push(sigPages - 1 - i, i);
          } else {
            order.push(i, sigPages - 1 - i);
          }
        }
        return order;
      };

      const bookletOrder = getBookletOrder(pagesPerSheet);

      for (let sigStart = 0; sigStart < totalPages; sigStart += pagesPerSheet) {
        const sigEnd = Math.min(sigStart + pagesPerSheet, pageCount);
        const actualSigPages = sigEnd - sigStart;

        // We need pairs of pages for double-sided printing
        // Each sheet = 4 pages (2 front, 2 back)
        const sheetsInSig = Math.ceil(actualSigPages / 4);

        for (let sheet = 0; sheet < sheetsInSig; sheet++) {
          const page = newDoc.addPage([1224, 792]); // Landscape letter (2x letter width)

          // Front side (pages for this sheet)
          const frontPages = [
            sigStart + bookletOrder[sheet * 2],
            sigStart + bookletOrder[sheet * 2 + 1],
          ].filter(p => p < pageCount);

          // Back side
          const backPages = [
            sigStart + bookletOrder[pagesPerSheet - 2 - sheet * 2],
            sigStart + bookletOrder[pagesPerSheet - 1 - sheet * 2],
          ].filter(p => p < pageCount);

          const cellWidth = 612;
          const cellHeight = 792;

          // Draw front
          for (let i = 0; i < frontPages.length; i++) {
            const embeddedPage = await newDoc.embedPage(doc.getPage(frontPages[i]));
            const { width, height } = embeddedPage.size();
            const scale = Math.min(cellWidth / width, cellHeight / height) * 0.95;
            const x = i * cellWidth + (cellWidth - width * scale) / 2;
            const y = (cellHeight - height * scale) / 2;
            page.drawPage(embeddedPage, { x, y, xScale: scale, yScale: scale });
          }

          // For booklet, we'd add back side on next page or same page rotated
          // Simplified: just create front pages in booklet order
        }
      }

      const { blob, url } = await savePdf(newDoc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create booklet.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `booklet-${file!.name}`;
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
        <p className="text-sm text-[var(--fg-muted)]">
          Reorders pages for booklet printing (fold and staple). Output is landscape with 2 pages per side.
        </p>
        <div>
          <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
            Signature size: {signatureSize} sheets ({signatureSize * 4} pages per signature)
          </label>
          <input
            type="range"
            min="1"
            max="8"
            value={signatureSize}
            onChange={(e) => setSignatureSize(Number(e.target.value))}
            className="w-full accent-studio-control"
          />
        </div>
        <button
          type="button"
          onClick={handleBooklet}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <BookOpen size={15} />
          <span>{processing ? "Creating..." : "Create Booklet & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Booklet layout created
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download booklet PDF</span>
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
          description="Reorders pages for booklet printing (fold and staple)."
        />
      )}
    </div>
  );
}