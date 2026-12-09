"use client";

import React, { useState } from "react";
import { Download, FilePlus2, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { usePdfList, PdfListToolbar, PdfListView, PdfEmptyState, PdfStatus } from "./kit";
import { PDFDocument } from "pdf-lib";
import { formatBytes } from "@/lib/tools/pdf-utils";

export function ImagesToPdfTool() {
  const studio = usePdfList(100, { acceptAny: true });
  const { items, error, setError, downloadBlob, clear } = studio;
  const [processing, setProcessing] = useState(false);
  const [pageSize, setPageSize] = useState<"a4" | "letter" | "fit">("fit");

  async function embedImageFile(doc: PDFDocument, file: File) {
    const bytes = await file.arrayBuffer();
    if (file.type === "image/png" || file.name.toLowerCase().endsWith(".png")) {
      return doc.embedPng(bytes);
    }
    if (file.type === "image/jpeg" || /\.(jpe?g)$/i.test(file.name)) {
      return doc.embedJpg(bytes);
    }
    // Convert WebP/BMP/GIF via Canvas to PNG bytes so pdf-lib can embed cleanly
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    const pngBlob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Image canvas conversion failed."))), "image/png"),
    );
    return doc.embedPng(await pngBlob.arrayBuffer());
  }

  async function handleConvert() {
    if (items.length === 0) return;
    setProcessing(true);
    setError(null);

    try {
      const doc = await PDFDocument.create();

      for (const item of items) {
        const image = await embedImageFile(doc, item.file);

        if (pageSize === "fit") {
          const page = doc.addPage([image.width, image.height]);
          page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
        } else if (pageSize === "a4") {
          const page = doc.addPage([595.28, 841.89]); // A4 in points
          const scale = Math.min(595.28 / image.width, 841.89 / image.height);
          const w = image.width * scale;
          const h = image.height * scale;
          page.drawImage(image, { x: (595.28 - w) / 2, y: (841.89 - h) / 2, width: w, height: h });
        } else {
          const page = doc.addPage([612, 792]); // Letter in points
          const scale = Math.min(612 / image.width, 792 / image.height);
          const w = image.width * scale;
          const h = image.height * scale;
          page.drawImage(image, { x: (612 - w) / 2, y: (792 - h) / 2, width: w, height: h });
        }
      }

      const pdfBytes = await doc.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      downloadBlob(blob, "images-to-pdf.pdf");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to convert images to PDF.");
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="space-y-6">
      <PdfListToolbar
        items={items}
        onOpen={studio.open}
        onDownloadAll={handleConvert}
        onClear={clear}
        minFiles={1}
        actionLabel="Create & Download PDF"
        disabledDownload={processing || items.length === 0}
      />
      <input {...studio.inputProps} accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" />
      <PdfStatus error={error} processing={processing} />

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4">
        <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">Page size</label>
        <div className="flex flex-wrap gap-2">
          {(["fit", "a4", "letter"] as const).map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setPageSize(size)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                pageSize === size
                  ? "btn-forest"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
              }`}
            >
              {size === "fit" ? "Fit to image" : size.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <PdfEmptyState
          title="Add images to convert to PDF"
          description="JPG, PNG, WebP supported. Pages are assembled in order. Choose A4, Letter, or fit-to-image sizing."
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