"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Paperclip, FileDown } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { formatBytes } from "@/lib/tools/pdf-utils";

export function PdfAttachmentsTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [attachments, setAttachments] = useState<Array<{ name: string; size: number; blob: Blob }>>([]);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleExtract() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setAttachments([]);
    setResult(null);

    try {
      const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: false });
      const embeds = doc.getAttachments();

      if (embeds.length === 0) {
        setError("No embedded attachments found in this PDF.");
        return;
      }

      const extracted = embeds.map((embed) => {
        const bytes = new Uint8Array(embed.data);
        const blob = new Blob([bytes], { type: embed.mimeType ?? "application/octet-stream" });
        return { name: embed.name, size: bytes.length, blob };
      });
      setAttachments(extracted);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to extract attachments.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownloadAll() {
    if (attachments.length === 0) return;
    // Create a zip-like download by downloading each
    attachments.forEach((att, idx) => {
      setTimeout(() => {
        const url = URL.createObjectURL(att.blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = att.name;
        a.click();
      }, idx * 100);
    });
  }

  return (
    <div className="space-y-6">
      <PdfToolbar
        file={file}
        onOpen={() => document.querySelector<HTMLInputElement>(`input[type="file"]`)?.click()}
        onReset={reset}
        onDownload={handleDownloadAll}
        disabledDownload={attachments.length === 0 || processing}
      />
      <input {...inputProps} accept="application/pdf,.pdf" />
      <PdfStatus error={error} processing={processing} />

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 space-y-4">
        <button
          type="button"
          onClick={handleExtract}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Paperclip size={15} />
          <span>{processing ? "Extracting..." : "Extract Attachments"}</span>
        </button>
      </div>

      {attachments.length > 0 ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)] mb-3">
            Found {attachments.length} attachment{attachments.length !== 1 ? "s" : ""}
          </p>
          <ul className="space-y-2 max-h-64 overflow-auto">
            {attachments.map((att, idx) => (
              <li key={idx} className="flex items-center justify-between py-2 px-3 bg-[var(--bg-surface)] rounded-xl">
                <div className="flex items-center gap-3">
                  <Paperclip size={18} className="text-[var(--fg-muted)]" />
                  <div>
                    <p className="font-mono-tech text-sm text-[var(--fg-primary)]">{att.name}</p>
                    <p className="font-mono-tech text-xs text-[var(--fg-muted)]">{formatBytes(att.size)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const url = URL.createObjectURL(att.blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = att.name;
                    a.click();
                  }}
                  className="btn-forest text-xs px-3 py-1.5 rounded-full"
                >
                  <FileDown size={12} />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={handleDownloadAll}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download all</span>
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
          description="Extracts embedded file attachments from the PDF."
        />
      )}
    </div>
  );
}