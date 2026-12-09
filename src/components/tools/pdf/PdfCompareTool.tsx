"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Eye, AlertTriangle } from "lucide-react";
import { usePdfList, PdfListToolbar, PdfListView, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfCompareTool() {
  const studio = usePdfList();
  const { files, fileCount, error, setError, inputProps, loadFiles, reset, removeFile } = studio;
  const [processing, setProcessing] = useState(false);
  const [dpi, setDpi] = useState(150);
  const [result, setResult] = useState<{ blob: Blob; url: string; diffCount: number } | null>(null);

  async function handleCompare() {
    if (files.length !== 2) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pdf.worker.min.mjs`;

      const results: { blob: Blob; url: string; diffCount: number }[] = [];

      for (let fileIdx = 0; fileIdx < 2; fileIdx++) {
        const file = files[fileIdx].file;
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
        const otherFile = files[1 - fileIdx].file;
        const otherArrayBuffer = await otherFile.arrayBuffer();
        const otherPdf = await pdfjs.getDocument({ data: otherArrayBuffer }).promise;

        const maxPages = Math.max(pdf.numPages, otherPdf.numPages);
        let diffCount = 0;

        const { PDFDocument } = await import("pdf-lib");
        const diffDoc = await PDFDocument.create();

        for (let i = 1; i <= maxPages; i++) {
          const page1 = i <= pdf.numPages ? await pdf.getPage(i) : null;
          const page2 = i <= otherPdf.numPages ? await otherPdf.getPage(i) : null;

          if (!page1 || !page2) {
            diffCount++;
            continue;
          }

          const viewport1 = page1.getViewport({ scale: dpi / 72 });
          const viewport2 = page2.getViewport({ scale: dpi / 72 });

          const canvas1 = document.createElement("canvas");
          canvas1.width = viewport1.width;
          canvas1.height = viewport1.height;
          const ctx1 = canvas1.getContext("2d")!;
          await page1.render({ canvas: canvas1, canvasContext: ctx1, viewport: viewport1 }).promise;

          const canvas2 = document.createElement("canvas");
          canvas2.width = viewport2.width;
          canvas2.height = viewport2.height;
          const ctx2 = canvas2.getContext("2d")!;
          await page2.render({ canvas: canvas2, canvasContext: ctx2, viewport: viewport2 }).promise;

          const data1 = ctx1.getImageData(0, 0, canvas1.width, canvas1.height);
          const data2 = ctx2.getImageData(0, 0, canvas2.width, canvas2.height);

          if (data1.width !== data2.width || data1.height !== data2.height) {
            diffCount++;
            continue;
          }

          const diffCanvas = document.createElement("canvas");
          diffCanvas.width = data1.width;
          diffCanvas.height = data1.height;
          const diffCtx = diffCanvas.getContext("2d")!;
          const diffData = diffCtx.createImageData(data1.width, data1.height);

          let pixelDiff = 0;
          for (let j = 0; j < data1.data.length; j += 4) {
            const r1 = data1.data[j], g1 = data1.data[j + 1], b1 = data1.data[j + 2];
            const r2 = data2.data[j], g2 = data2.data[j + 1], b2 = data2.data[j + 2];
            const dr = Math.abs(r1 - r2), dg = Math.abs(g1 - g2), db = Math.abs(b1 - b2);
            if (dr > 10 || dg > 10 || db > 10) {
              pixelDiff++;
              diffData.data[j] = 255;     // Red for differences
              diffData.data[j + 1] = 0;
              diffData.data[j + 2] = 0;
              diffData.data[j + 3] = 255;
            } else {
              diffData.data[j] = r1;
              diffData.data[j + 1] = g1;
              diffData.data[j + 2] = b1;
              diffData.data[j + 3] = 255;
            }
          }

          if (pixelDiff > (data1.width * data1.height * 0.001)) diffCount++;
          diffCtx.putImageData(diffData, 0, 0);

          const newPage = diffDoc.addPage([viewport1.width, viewport1.height]);
          const pngBytes = await new Promise<Uint8Array>((resolve) =>
            diffCanvas.toBlob((b) => {
              const reader = new FileReader();
              reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
              reader.readAsArrayBuffer(b!);
            }, "image/png")
          );
          const pngImage = await diffDoc.embedPng(pngBytes);
          newPage.drawImage(pngImage, { x: 0, y: 0, width: viewport1.width, height: viewport1.height });
        }

        const { blob, url } = await savePdf(diffDoc);
        results.push({ blob, url, diffCount });
      }

      setResult({ blob: results[0].blob, url: results[0].url, diffCount: results[0].diffCount });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to compare PDFs.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `diff-${files[0].file.name}-vs-${files[1].file.name}`;
    a.click();
  }

  return (
    <div className="space-y-6">
      <PdfListToolbar
        files={files}
        onOpen={() => document.querySelector<HTMLInputElement>(`input[type="file"]`)?.click()}
        onReset={reset}
        onDownload={handleDownload}
        disabledDownload={!result || processing}
      />
      <input {...inputProps} accept="application/pdf,.pdf" multiple />
      <PdfStatus error={error} processing={processing} />

      {fileCount > 0 && (
        <PdfListView files={files} onRemove={removeFile} />
      )}

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
            DPI: {dpi}
          </label>
          <input
            type="range"
            min="72"
            max="300"
            step="1"
            value={dpi}
            onChange={(e) => setDpi(Number(e.target.value))}
            className="w-full accent-studio-control"
          />
        </div>
        <button
          type="button"
          onClick={handleCompare}
          disabled={processing || fileCount !== 2}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Eye size={15} />
          <span>{processing ? "Comparing..." : "Compare & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Comparison complete
          </p>
          <p className="font-mono-tech text-sm text-[var(--fg-muted)] mt-1">
            {result.diffCount} differing page{result.diffCount !== 1 ? "s" : ""} highlighted in red
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download diff PDF</span>
          </button>
        </div>
      ) : fileCount === 2 ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-mono-tech text-sm text-[var(--fg-muted)]">
            Ready to compare {files[0].file.name} vs {files[1].file.name}
          </p>
        </div>
      ) : (
        <PdfEmptyState
          title="Select exactly 2 PDFs to compare"
          description="Generates a visual diff highlighting pixel-level differences."
        />
      )}
    </div>
  );
}