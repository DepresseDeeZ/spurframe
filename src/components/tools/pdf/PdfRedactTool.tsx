"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, EyeOff, Search, Square } from "lucide-react";
import { rgb } from "pdf-lib";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { loadPdf, savePdf, formatBytes } from "@/lib/tools/pdf-utils";

type Redaction = { page: number; x: number; y: number; width: number; height: number };

export function PdfRedactTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [currentPage, setCurrentPage] = useState(1);
  const [redactions, setRedactions] = useState<Redaction[]>([]);
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState<Array<{ page: number; x: number; y: number; width: number; height: number }>>([]);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [scale] = useState(1.2);
  const [dragging, setDragging] = useState<{ startX: number; startY: number; currX: number; currY: number } | null>(null);

  React.useEffect(() => {
    if (!file || !canvasRef.current) return;
    let cancelled = false;

    async function renderPage() {
      if (!file || !canvasRef.current) return;
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pdf.worker.min.mjs`;

        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
        const page = await pdf.getPage(currentPage);
        const viewport = page.getViewport({ scale });
        if (cancelled || !canvasRef.current) return;

        const canvas = canvasRef.current;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;

        const pageRedactions = redactions.filter(r => r.page === currentPage);
        for (const red of pageRedactions) {
          ctx.fillStyle = "#000000";
          ctx.fillRect(red.x, red.y, red.width, red.height);
        }

        if (searchText) {
          ctx.strokeStyle = "#ff0000";
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          for (const hit of searchResults.filter(r => r.page === currentPage)) {
            ctx.strokeRect(hit.x, hit.y, hit.width, hit.height);
          }
          ctx.setLineDash([]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to render page.");
        }
      }
    }

    void renderPage();
    return () => {
      cancelled = true;
    };
  }, [file, currentPage, redactions, scale, searchResults, searchText, setError]);

  async function handleSearch() {
    if (!file || !searchText.trim()) return;
    setSearchResults([]);

    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pdf.worker.min.mjs`;

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;

      const hits: Array<{ page: number; x: number; y: number; width: number; height: number }> = [];

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const items = textContent.items;

        for (const item of items) {
          if ('str' in item && item.str && item.str.toLowerCase().includes(searchText.toLowerCase())) {
            const transform = item.transform;
            const x = transform[4];
            const y = transform[5];
            const fontSize = Math.sqrt(transform[0] * transform[0] + transform[1] * transform[1]);
            const width = item.width * fontSize;
            const height = fontSize;

            // Convert PDF coords to canvas coords
            const viewport = page.getViewport({ scale: 1 });
            hits.push({
              page: i,
              x: x * scale,
              y: (viewport.height - y - height) * scale,
              width: width * scale,
              height: height * scale,
            });
          }
        }
      }

      setSearchResults(hits);
      if (hits.length > 0) {
        setCurrentPage(hits[0].page);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed.");
    }
  }

  function handleCanvasMouseDown(e: React.MouseEvent<HTMLCanvasElement>) {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;
    setDragging({ startX: x, startY: y, currX: x, currY: y });
  }

  function handleCanvasMouseMove(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!dragging) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;
    setDragging({ ...dragging, currX: x, currY: y });
  }

  function handleCanvasMouseUp(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!dragging) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;

    const width = Math.abs(x - dragging.startX);
    const height = Math.abs(y - dragging.startY);
    const left = Math.min(x, dragging.startX);
    const top = Math.min(y, dragging.startY);

    if (width > 5 && height > 5) {
      setRedactions([...redactions, { page: currentPage, x: left, y: top, width, height }]);
    }
    setDragging(null);
  }

  async function handleRedact() {
    if (!file || redactions.length === 0) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const { doc } = await loadPdf(file);
      const pages = doc.getPages();

      for (const red of redactions) {
        if (red.page < 1 || red.page > pages.length) continue;
        const page = pages[red.page - 1];
        const { width: pageWidth, height: pageHeight } = page.getSize();

        // Convert canvas coords back to PDF coords
        const pdfX = red.x / scale;
        const pdfY = pageHeight - (red.y + red.height) / scale;
        const pdfWidth = red.width / scale;
        const pdfHeight = red.height / scale;

        // Draw black rectangle over content
        page.drawRectangle({
          x: pdfX,
          y: pdfY,
          width: pdfWidth,
          height: pdfHeight,
          color: rgb(0, 0, 0),
        });
      }

      const { blob, url } = await savePdf(doc);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to apply redactions.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `redacted-${file!.name}`;
    a.click();
  }

  function handleClearRedactions() {
    setRedactions([]);
  }

  function handleAddSearchResults() {
    setRedactions([...redactions, ...searchResults]);
    setSearchResults([]);
    setSearchText("");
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
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[200px] flex gap-2">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search text to redact..."
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)]"
            />
            <button
              type="button"
              onClick={handleSearch}
              className="btn-forest/10 hover:btn-forest/20 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium"
            >
              <Search size={14} />
              <span>Search</span>
            </button>
          </div>
          {searchResults.length > 0 && (
            <button
              type="button"
              onClick={handleAddSearchResults}
              className="btn-forest inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold"
            >
              <EyeOff size={14} />
              <span>Redact all {searchResults.length} matches</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-4">
          <label className="text-sm text-[var(--fg-muted)]">Page:</label>
          <select
            value={currentPage}
            onChange={(e) => setCurrentPage(Number(e.target.value))}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--fg-primary)]"
          >
            {Array.from({ length: pageCount }, (_, i) => i + 1).map(p => (
              <option key={p} value={p}>Page {p}</option>
            ))}
          </select>
          {redactions.length > 0 && (
            <button
              type="button"
              onClick={handleClearRedactions}
              className="ml-auto text-sm text-red-500 hover:underline"
            >
              Clear all redactions
            </button>
          )}
        </div>

        <div className="relative">
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleCanvasMouseMove}
            onMouseUp={handleCanvasMouseUp}
            onMouseLeave={handleCanvasMouseUp}
            className="spurframe-checkerboard max-w-full h-auto cursor-crosshair"
            style={{ imageRendering: "crisp-edges" }}
          />
          {dragging && (
            <div
              className="absolute border-2 border-red-500 bg-red-500/20 pointer-events-none"
              style={{
                left: `${Math.min(dragging.startX, dragging.currX) * scale}px`,
                top: `${Math.min(dragging.startY, dragging.currY) * scale}px`,
                width: `${Math.abs(dragging.currX - dragging.startX) * scale}px`,
                height: `${Math.abs(dragging.currY - dragging.startY) * scale}px`,
              }}
            />
          )}
        </div>
      </div>

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 flex items-center justify-between">
        <button
          type="button"
          onClick={handleRedact}
          disabled={processing || redactions.length === 0}
          className="btn-forest inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <EyeOff size={15} />
          <span>{processing ? "Redacting..." : "Apply Redactions & Download"}</span>
        </button>
        {redactions.length > 0 && (
          <span className="font-mono-tech text-sm text-[var(--fg-muted)]">
            {redactions.length} redaction{redactions.length !== 1 ? "s" : ""} across {new Set(redactions.map(r => r.page)).size} page{new Set(redactions.map(r => r.page)).size !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Redactions applied permanently
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download redacted PDF</span>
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
          title="Choose a PDF to redact"
          description="Permanently removes sensitive content by drawing black boxes. Search for text or draw manually."
        />
      )}
    </div>
  );
}