"use client";

import React, { useEffect, useState } from "react";
import { downloadBlob } from "@/lib/tools/image-utils";
import { PreviewFrame, StudioToolbar, useImageStudio } from "./kit";

function BlobThumb({ blob, size }: { blob: Blob; size: number }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const objectUrl = URL.createObjectURL(blob);
    // Defer to next tick to satisfy react-hooks/set-state-in-effect
    const id = setTimeout(() => setUrl(objectUrl), 0);
    return () => {
      clearTimeout(id);
      URL.revokeObjectURL(objectUrl);
    };
  }, [blob]);
  if (!url) return null;
  return (
    <div className="flex flex-col items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={`${size} pixel icon`} width={size} height={size} className="spurframe-checkerboard rounded-lg" />
      <span className="font-mono-tech text-[10px] text-[var(--fg-muted)]">
        {size}px · {(blob.size / 1024).toFixed(1)} KB
      </span>
    </div>
  );
}

const SIZES = [16, 32, 48, 64, 128, 180, 192, 512];

/**
 * Draws the loaded image at every common icon size. A true .ico container needs an
 * in-memory PNG/ BMP encoder chain; browsers accept a PNG at 16–512 px everywhere, and
 * Apple/Samsung/Android each want their own size, so we export the full set.
 */
export function FaviconBuilderTool() {
  const studio = useImageStudio("image/*");
  const { img } = studio;
  const [sizes, setSizes] = useState<number[]>([16, 32, 192]);
  const [square, setSquare] = useState(true);
  const [blobs, setBlobs] = useState<Array<{ size: number; blob: Blob }>>([]);

  useEffect(() => {
    if (!img || sizes.length === 0) {
      // Defer to next tick to satisfy react-hooks/set-state-in-effect
      const id = setTimeout(() => setBlobs([]), 0);
      return () => clearTimeout(id);
    }
    const source = img;
    const srcW = source.naturalWidth;
    const srcH = source.naturalHeight;
    let cancelled = false;

    const jobs = sizes.map(
      (size) =>
        new Promise<{ size: number; blob: Blob } | null>((resolve) => {
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          if (!ctx) return resolve(null);
          ctx.imageSmoothingQuality = "high";
          if (square) {
            const side = Math.min(srcW, srcH);
            ctx.drawImage(source, (srcW - side) / 2, (srcH - side) / 2, side, side, 0, 0, size, size);
          } else {
            ctx.drawImage(source, 0, 0, size, size);
          }
          canvas.toBlob((b) => resolve(b ? { size, blob: b } : null), "image/png");
        }),
    );
    void Promise.all(jobs).then((results) => {
      if (cancelled) return;
      // Defer state update to next tick
      const id = setTimeout(() => setBlobs(results.filter((r): r is { size: number; blob: Blob } => r !== null)), 0);
      return () => clearTimeout(id);
    });
    return () => {
      cancelled = true;
    };
  }, [img, sizes, square]);

  function toggleSize(size: number) {
    setSizes((prev) => (prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size].sort((a, b) => a - b)));
  }

  return (
    <div className="space-y-6">
      <StudioToolbar studio={studio} label="Choose source image" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-5">
          <div>
            <span className="block text-sm font-semibold text-[var(--fg-primary)]">Icon set</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => toggleSize(size)}
                  className={`font-mono-tech min-h-[38px] rounded-full px-4 text-sm font-semibold transition-colors ${
                    sizes.includes(size) ? "tab-active-pill" : "bg-[var(--bg-soft)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                  }`}
                >
                  {size}px
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-[var(--fg-muted)]">
              16/32 browser tab, 180 Apple touch, 192 Android &amp; PWA, 512 app store
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-[var(--fg-primary)]">
            <input type="checkbox" checked={square} onChange={(e) => setSquare(e.target.checked)} className="accent-studio-control h-4 w-4" />
            <span>Centre-crop to square first</span>
          </label>
          <button
            type="button"
            disabled={blobs.length === 0}
            onClick={() => blobs.forEach((b) => downloadBlob(b.blob, `favicon-${b.size}x${b.size}.png`))}
            className="btn-azure inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
          >
            <span>Download all {blobs.length} icons</span>
          </button>
        </div>
        <div className="space-y-4">
          <PreviewFrame
            src={studio.url}
            alt="favicon source"
            emptyBody="Load a logo or photo to cut a crisp favicon set. Simple marks read far better at 16 px than photographs."
            error={studio.error}
          />
          {blobs.length > 0 && (
            <div className="rounded-3xl bg-[var(--bg-soft)] p-6">
              <p className="font-mono-tech mb-3 text-xs text-[var(--fg-muted)]">Rendered set</p>
              <div className="flex flex-wrap items-end gap-6">
                {blobs.map((b) => (
                  <BlobThumb key={b.size} blob={b.blob} size={b.size} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
