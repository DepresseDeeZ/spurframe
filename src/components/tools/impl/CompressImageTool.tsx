"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Copy, Download, RotateCcw, Upload } from "lucide-react";
import { getStagedFile } from "@/lib/storage";

type OutputFormat = "image/webp" | "image/jpeg" | "image/png";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function CompressImageTool() {
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{ w: number; h: number } | null>(null);
  const [format, setFormat] = useState<OutputFormat>("image/webp");
  const [quality, setQuality] = useState<number>(80);
  const [maxWidth, setMaxWidth] = useState<number>(0);

  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [encodedKey, setEncodedKey] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const currentKey = sourceUrl ? `${sourceUrl}|${format}|${quality}|${maxWidth}` : "";
  const processing = Boolean(sourceUrl) && encodedKey !== currentKey;

  const loadImageFile = useCallback((file: File) => {
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Please select a JPEG, PNG, or WebP image file.");
      return;
    }
    setSourceFile(file);
    setSourceUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  }, []);

  useEffect(() => {
    const stagedId = searchParams.get("staged");
    if (!stagedId) return;
    void getStagedFile(stagedId).then((rec) => {
      if (rec) {
        const f = new File([rec.blob], rec.name, { type: rec.type || "image/png" });
        loadImageFile(f);
      }
    });
  }, [searchParams, loadImageFile]);

  useEffect(() => {
    if (!sourceUrl) return;
    let cancelled = false;
    const jobKey = `${sourceUrl}|${format}|${quality}|${maxWidth}`;

    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const targetW =
        maxWidth > 0 && img.naturalWidth > maxWidth ? maxWidth : img.naturalWidth;
      const targetH = Math.round((img.naturalHeight * targetW) / img.naturalWidth);
      setDimensions({ w: targetW, h: targetH });

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        setError("Canvas 2D context is unavailable in this browser.");
        setEncodedKey(jobKey);
        return;
      }

      if (format === "image/jpeg") {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, targetW, targetH);
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);

      canvas.toBlob(
        (blob) => {
          if (cancelled) return;
          if (!blob) {
            setError("Unable to encode image in this format.");
            setEncodedKey(jobKey);
            return;
          }
          setResultBlob(blob);
          setResultUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return URL.createObjectURL(blob);
          });
          setEncodedKey(jobKey);
        },
        format,
        quality / 100,
      );
    };
    img.onerror = () => {
      if (!cancelled) {
        setError("Failed to decode image file.");
        setEncodedKey(jobKey);
      }
    };
    img.src = sourceUrl;

    return () => {
      cancelled = true;
    };
  }, [sourceUrl, format, quality, maxWidth]);

  function handleDownload() {
    if (!resultUrl || !sourceFile) return;
    const ext = format === "image/webp" ? "webp" : format === "image/jpeg" ? "jpg" : "png";
    const baseName = sourceFile.name.replace(/\.[^.]+$/, "");
    const a = document.createElement("a");
    a.href = resultUrl;
    a.download = `${baseName}-compressed.${ext}`;
    a.click();
  }

  async function handleCopyDataUrl() {
    if (!resultBlob) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === "string") {
        await navigator.clipboard.writeText(reader.result);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    };
    reader.readAsDataURL(resultBlob);
  }

  function handleReset() {
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setSourceFile(null);
    setSourceUrl(null);
    setResultBlob(null);
    setResultUrl(null);
    setDimensions(null);
    setError(null);
    setQuality(80);
    setMaxWidth(0);
    setFormat("image/webp");
  }

  const savingsPct =
    sourceFile && resultBlob
      ? Math.round(((sourceFile.size - resultBlob.size) / sourceFile.size) * 100)
      : null;

  return (
    <div className="space-y-6">
      <div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.4fr]">
          {/* Controls */}
          <div className="space-y-5">
            <div>
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) loadImageFile(f);
                }}
              />
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="btn-forest inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-transform hover:scale-[1.02]"
              >
                <Upload size={16} />
                <span>{sourceFile ? "Replace image" : "Choose image"}</span>
              </button>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[var(--fg-primary)]">
                Output format
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2 rounded-full bg-[var(--bg-soft)] p-1">
                {(
                  [
                    { label: "WebP", value: "image/webp" },
                    { label: "JPEG", value: "image/jpeg" },
                    { label: "PNG", value: "image/png" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFormat(opt.value)}
                    className={`min-h-[38px] rounded-full text-sm font-semibold transition-colors ${
                      format === opt.value
                        ? "tab-active-pill"
                        : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="img-quality" className="font-semibold text-[var(--fg-primary)]">
                  Quality
                </label>
                <span className="font-mono-tech font-semibold text-[var(--accent-azure)]">{quality}%</span>
              </div>
              <input
                id="img-quality"
                type="range"
                min={10}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                disabled={format === "image/png"}
                className="accent-studio-control mt-2 w-full"
              />
              {format === "image/png" && (
                <p className="mt-1 text-xs text-[var(--fg-muted)]">
                  PNG is lossless; switch to WebP or JPEG to control compression ratio.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="img-max-width" className="block text-sm font-semibold text-[var(--fg-primary)]">
                Maximum width
              </label>
              <select
                id="img-max-width"
                value={maxWidth}
                onChange={(e) => setMaxWidth(Number(e.target.value))}
                className="mt-2 min-h-[42px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-3.5 text-sm text-[var(--fg-primary)]"
              >
                <option value={0}>Keep original width</option>
                <option value={1920}>Cap at 1920 px</option>
                <option value={1280}>Cap at 1280 px</option>
                <option value={800}>Cap at 800 px</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                disabled={!resultUrl || processing}
                onClick={handleDownload}
                className="btn-forest inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-semibold disabled:opacity-45"
              >
                <Download size={15} />
                <span>Download</span>
              </button>
              <button
                type="button"
                disabled={!resultBlob}
                onClick={() => void handleCopyDataUrl()}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-[var(--bg-soft)] px-4 py-2 text-sm font-semibold text-[var(--fg-primary)] disabled:opacity-45"
              >
                <Copy size={15} />
                <span>{copied ? "Copied" : "Copy Base64"}</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
              >
                <RotateCcw size={15} />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Preview */}
          <div className="flex flex-col justify-between rounded-3xl bg-[var(--bg-soft)] p-6">
            {error ? (
              <p className="text-sm text-[var(--accent-crimson)]">{error}</p>
            ) : !sourceFile ? (
              <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
                <p className="font-display text-2xl font-semibold text-[var(--fg-primary)]">
                  No image loaded
                </p>
                <p className="mt-1 max-w-sm text-sm text-[var(--fg-muted)]">
                  Select a JPEG, PNG, or WebP file on the left to inspect size savings and preview
                  the compressed output.
                </p>
              </div>
            ) : (
              <>
                <div className="mb-4 grid grid-cols-3 gap-3 border-b border-[var(--border-subtle)] pb-4 text-sm">
                  <div>
                    <span className="block text-xs text-[var(--fg-muted)]">Original</span>
                    <span className="font-mono-tech font-semibold text-[var(--fg-primary)]">
                      {formatBytes(sourceFile.size)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-[var(--fg-muted)]">Compressed</span>
                    <span className="font-mono-tech font-semibold text-[var(--accent-azure)]">
                      {processing || !resultBlob ? "Encoding..." : formatBytes(resultBlob.size)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-[var(--fg-muted)]">Delta</span>
                    <span className="font-mono-tech font-semibold text-[var(--fg-primary)]">
                      {savingsPct !== null
                        ? savingsPct >= 0
                          ? `-${savingsPct}%`
                          : `+${Math.abs(savingsPct)}%`
                        : "N/A"}
                    </span>
                  </div>
                </div>

                {resultUrl && (
                  <div className="flex flex-col items-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resultUrl}
                      alt={`Compressed preview of ${sourceFile.name}`}
                      className="max-h-[340px] w-auto rounded-2xl object-contain"
                    />
                    {dimensions && (
                      <p className="font-mono-tech mt-3 text-xs text-[var(--fg-muted)]">
                        {dimensions.w} × {dimensions.h} px
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
