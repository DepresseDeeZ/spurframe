"use client";

import React, { useState, useEffect } from "react";
import { Download, FilePlus2, RotateCcw, Copy } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, formatBytes } from "@/lib/tools/pdf-utils";

export function PdfInspectorTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [metadata, setMetadata] = useState<Record<string, string> | null>(null);

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    (async () => {
      try {
        const { doc } = await loadPdf(file);
        if (cancelled) return;
        const meta: Record<string, string> = {};
        meta["File name"] = file.name;
        meta["File size"] = formatBytes(file.size);
        meta["Page count"] = String(pageCount);

        const info = await doc.getTitle();
        if (info) meta["Title"] = info;
        const author = await doc.getAuthor();
        if (author) meta["Author"] = author;
        const subject = await doc.getSubject();
        if (subject) meta["Subject"] = subject;
        const keywords = await doc.getKeywords();
        if (keywords) meta["Keywords"] = keywords;
        const creator = await doc.getCreator();
        if (creator) meta["Creator"] = creator;
        const producer = await doc.getProducer();
        if (producer) meta["Producer"] = producer;
        const creationDate = await doc.getCreationDate();
        if (creationDate) meta["Creation date"] = creationDate.toISOString();
        const modificationDate = await doc.getModificationDate();
        if (modificationDate) meta["Modified date"] = modificationDate.toISOString();

        for (let i = 0; i < pageCount; i++) {
          const page = doc.getPages()[i];
          const { width, height } = page.getSize();
          meta[`Page ${i + 1} size`] = `${Math.round(width)} x ${Math.round(height)} pt`;
        }

        if (!cancelled) setMetadata(meta);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to inspect PDF.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [file, pageCount, setError]);

  const visibleMetadata = file ? metadata : null;

  function handleCopy() {
    if (!visibleMetadata) return;
    const text = Object.entries(visibleMetadata).map(([k, v]) => `${k}: ${v}`).join("\n");
    navigator.clipboard.writeText(text).catch(() => setError("Clipboard blocked."));
  }

  return (
    <div className="space-y-6">
      <PdfToolbar
        file={file}
        onOpen={() => document.querySelector<HTMLInputElement>(`input[type="file"]`)?.click()}
        onReset={reset}
        onDownload={handleCopy}
        disabledDownload={!visibleMetadata}
        downloadLabel="Copy metadata"
      />
      <input {...inputProps} accept="application/pdf,.pdf" />
      <PdfStatus error={error} processing={false} />

      {visibleMetadata ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <h3 className="font-display text-lg font-bold text-[var(--fg-primary)] mb-3">
            PDF Metadata
          </h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono-tech text-sm">
            {Object.entries(visibleMetadata).map(([key, value]) => (
              <React.Fragment key={key}>
                <dt className="text-[var(--fg-muted)]">{key}</dt>
                <dd className="text-[var(--fg-primary)] break-all">{value}</dd>
              </React.Fragment>
            ))}
          </dl>
        </div>
      ) : (
        <PdfEmptyState
          title="Choose a PDF to inspect"
          description="View all metadata fields, page count, file size, and per-page dimensions."
        />
      )}
    </div>
  );
}