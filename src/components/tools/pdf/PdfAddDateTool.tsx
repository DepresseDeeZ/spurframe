"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Calendar } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export function PdfAddDateTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [position, setPosition] = useState<"top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right">("bottom-right");
  const [format, setFormat] = useState("MMMM d, yyyy");
  const [fontSize, setFontSize] = useState(10);
  const [margin, setMargin] = useState(30);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  function formatDate(template: string): string {
    const now = new Date();
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const shortMonthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const day = now.getDate();
    const month = now.getMonth();
    const year = now.getFullYear();
    const shortYear = year.toString().slice(-2);
    const hours = now.getHours().toString().padStart(2, "0");
    const minutes = now.getMinutes().toString().padStart(2, "0");

    return template
      .replace("MMMM", monthNames[month])
      .replace("MMM", shortMonthNames[month])
      .replace("MM", (month + 1).toString().padStart(2, "0"))
      .replace("M", (month + 1).toString())
      .replace("dd", day.toString().padStart(2, "0"))
      .replace("d", day.toString())
      .replace("yyyy", year.toString())
      .replace("yy", shortYear)
      .replace("HH", hours)
      .replace("mm", minutes);
  }

  async function handleAddDate() {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const dateStr = formatDate(format);

      const posMap = {
        "top-left": { x: margin, y: doc.getPage(0).getHeight() - margin - fontSize },
        "top-center": { x: doc.getPage(0).getWidth() / 2, y: doc.getPage(0).getHeight() - margin - fontSize },
        "top-right": { x: doc.getPage(0).getWidth() - margin, y: doc.getPage(0).getHeight() - margin - fontSize },
        "bottom-left": { x: margin, y: margin },
        "bottom-center": { x: doc.getPage(0).getWidth() / 2, y: margin },
        "bottom-right": { x: doc.getPage(0).getWidth() - margin, y: margin },
      };

      const alignMap = {
        "top-left": "left", "bottom-left": "left",
        "top-center": "center", "bottom-center": "center",
        "top-right": "right", "bottom-right": "right",
      };

      const pages = doc.getPages();
      for (const page of pages) {
        const { width, height } = page.getSize();
        const pos = {
          "top-left": { x: margin, y: height - margin - fontSize },
          "top-center": { x: width / 2, y: height - margin - fontSize },
          "top-right": { x: width - margin, y: height - margin - fontSize },
          "bottom-left": { x: margin, y: margin },
          "bottom-center": { x: width / 2, y: margin },
          "bottom-right": { x: width - margin, y: margin },
        }[position];

        page.drawText(dateStr, {
          x: pos.x,
          y: pos.y,
          size: fontSize,
          font,
          color: rgb(0.3, 0.3, 0.3),
          opacity: 0.7,
        });
      }

      const { blob, url } = await savePdf(doc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add date.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `dated-${file!.name}`;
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
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Position
            </label>
            <select
              value={position}
              onChange={(e) => setPosition(e.target.value as typeof position)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)]"
            >
              <option value="top-left">Top left</option>
              <option value="top-center">Top center</option>
              <option value="top-right">Top right</option>
              <option value="bottom-left">Bottom left</option>
              <option value="bottom-center">Bottom center</option>
              <option value="bottom-right">Bottom right</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Date format
            </label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)] font-mono-tech"
            >
              <option value="MMMM d, yyyy">January 15, 2024</option>
              <option value="MMM d, yyyy">Jan 15, 2024</option>
              <option value="MM/dd/yyyy">01/15/2024</option>
              <option value="dd/MM/yyyy">15/01/2024</option>
              <option value="yyyy-MM-dd">2024-01-15</option>
              <option value="MMMM d, yyyy HH:mm">January 15, 2024 14:30</option>
            </select>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Font size: {fontSize}pt
            </label>
            <input
              type="range"
              min="8"
              max="16"
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="w-full accent-studio-control"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              Margin: {margin}pt
            </label>
            <input
              type="range"
              min="15"
              max="50"
              value={margin}
              onChange={(e) => setMargin(Number(e.target.value))}
              className="w-full accent-studio-control"
            />
          </div>
        </div>
        <p className="text-sm text-[var(--fg-muted)]">
          Preview: <span className="font-mono-tech">{formatDate(format)}</span>
        </p>
        <button
          type="button"
          onClick={handleAddDate}
          disabled={processing}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Calendar size={15} />
          <span>{processing ? "Adding..." : "Add Date & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Date stamp added to {pageCount} page(s)
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download dated PDF</span>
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
          description="Adds a date stamp to every page with customizable format and position."
        />
      )}
    </div>
  );
}