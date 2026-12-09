"use client";

import React, { useState } from "react";
import { Download } from "lucide-react";
import { usePdfList, PdfListToolbar, PdfListView, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, copyPages, formatBytes } from "@/lib/tools/pdf-utils";

export function SplitPdfTool() {
  const studio = usePdfList();
  const { items, error, setError, downloadBlob, clear } = studio;
  const [processing, setProcessing] = useState(false);

  async function handleSplit() {
    if (items.length === 0) return;
    setProcessing(true);
    setError(null);

    try {
      const { PDFDocument } = await import("pdf-lib");

      for (const item of items) {
        const { doc, pageCount } = await loadPdf(item.file);

        for (let i = 0; i < pageCount; i++) {
          const out = await PDFDocument.create();
          await copyPages(out, doc, [i]);
          const { blob, url } = await savePdf(out);
          downloadBlob(blob, `${item.file.name.replace(/\.pdf$/i, "")}_page-${i + 1}.pdf`);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to split PDF.");
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="space-y-6">
      <PdfListToolbar
        items={items}
        onOpen={studio.open}
        onDownloadAll={handleSplit}
        onClear={clear}
        minFiles={1}
        actionLabel="Split Pages"
        disabledDownload={processing}
      />
      <input {...studio.inputProps} accept="application/pdf,.pdf" />
      <PdfStatus error={error} processing={processing} />
      {items.length === 0 ? (
        <PdfEmptyState
          title="Add PDF documents to split"
          description="Each page will be saved as a separate PDF file. Files stay in browser memory."
        />
      ) : (
        <PdfListView
          items={items}
          onMove={studio.moveItem}
          onRemove={studio.removeItem}
        />
      )}
    </div>
  );
}