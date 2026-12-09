"use client";

import React, { useEffect, useLayoutEffect, useState } from "react";
import {
  extractPalette,
  formatBytes,
  histogramFromData,
  readExifFromSegment,
  sampleRgb,
} from "@/lib/tools/image-utils";
import { PreviewFrame, StudioToolbar, useImageStudio } from "./kit";

export function ImageInfoTool() {
  const studio = useImageStudio("image/*");
  const { file, width, height, url, img } = studio;
  const [exif, setExif] = useState<Record<string, string>>({});
  const [palette, setPalette] = useState<string[]>([]);
  const [histogram, setHistogram] = useState<{ r: number[]; g: number[]; b: number[]; lum: number[] } | null>(null);

  // Reset state when source disappears
  useLayoutEffect(() => {
    if (!file || !img || !width || !height) {
      // Defer to next tick to satisfy react-hooks/set-state-in-effect
      const id = setTimeout(() => {
        setExif({});
        setPalette([]);
        setHistogram(null);
      }, 0);
      return () => clearTimeout(id);
    }
  }, [file, img, width, height]);

  useEffect(() => {
    if (!file || !img || !width || !height) return;
    let cancelled = false;

    // 1. Extract EXIF if JPEG.
    if (file.type === "image/jpeg" || file.name.toLowerCase().endsWith(".jpg") || file.name.toLowerCase().endsWith(".jpeg")) {
      void file.arrayBuffer().then((buf) => {
        if (cancelled) return;
        setExif(readExifFromSegment(buf));
      });
    }

    // 2. Extract palette and histogram via a resized canvas pass.
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 400 / Math.max(width, height));
    const cw = Math.max(1, Math.round(width * scale));
    const ch = Math.max(1, Math.round(height * scale));
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(img, 0, 0, cw, ch);
      const data = ctx.getImageData(0, 0, cw, ch).data;
      const rgb = sampleRgb(data, 2);
      // Defer to next tick to satisfy react-hooks/set-state-in-effect
      const id = setTimeout(() => {
        setPalette(extractPalette(rgb, 6));
        setHistogram(histogramFromData(data));
      }, 0);
      return () => clearTimeout(id);
    }

    return () => {
      cancelled = true;
    };
  }, [file, img, width, height]);

  return (
    <div className="space-y-6">
      <StudioToolbar studio={studio} label="Choose image" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-5 rounded-3xl bg-[var(--bg-soft)] p-6">
          <h3 className="font-display text-lg font-bold text-[var(--fg-primary)]">File properties</h3>
          {!file ? (
            <p className="text-sm text-[var(--fg-muted)]">Load an image to inspect metadata, dominant colours, and exposure histogram.</p>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
                <span className="text-[var(--fg-muted)]">Filename</span>
                <span className="font-mono-tech font-semibold text-[var(--fg-primary)]">{file.name}</span>
              </div>
              <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
                <span className="text-[var(--fg-muted)]">Format</span>
                <span className="font-mono-tech font-semibold text-[var(--fg-primary)]">{file.type || "image/*"}</span>
              </div>
              <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
                <span className="text-[var(--fg-muted)]">File size</span>
                <span className="font-mono-tech font-semibold text-[var(--fg-primary)]">{formatBytes(file.size)}</span>
              </div>
              <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
                <span className="text-[var(--fg-muted)]">Dimensions</span>
                <span className="font-mono-tech font-semibold text-[var(--fg-primary)]">{width} × {height} px</span>
              </div>
              <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
                <span className="text-[var(--fg-muted)]">Megapixels</span>
                <span className="font-mono-tech font-semibold text-[var(--fg-primary)]">{((width * height) / 1_000_000).toFixed(2)} MP</span>
              </div>

              {palette.length > 0 && (
                <div className="pt-3">
                  <span className="block text-xs text-[var(--fg-muted)]">Dominant colors</span>
                  <div className="mt-2 flex gap-2">
                    {palette.map((c) => (
                      <div key={c} className="group relative flex flex-col items-center">
                        <div className="h-8 w-10 rounded-lg border border-[var(--border-subtle)] shadow-sm" style={{ backgroundColor: c }} />
                        <span className="font-mono-tech mt-1 text-[10px] text-[var(--fg-muted)]">{c}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Object.keys(exif).length > 0 && (
                <div className="pt-3">
                  <span className="block text-xs text-[var(--fg-muted)]">EXIF metadata</span>
                  <div className="mt-2 space-y-1">
                    {Object.entries(exif).map(([k, v]) => (
                      <div key={k} className="flex justify-between text-xs">
                        <span className="text-[var(--fg-muted)]">{k}</span>
                        <span className="font-mono-tech text-[var(--fg-primary)]">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <PreviewFrame src={url} alt="image preview" emptyBody="Load an image to view its properties." error={studio.error} />
          {histogram && (
            <div className="rounded-3xl bg-[var(--bg-soft)] p-6">
              <p className="font-display mb-3 text-sm font-bold text-[var(--fg-primary)]">Luminance histogram</p>
              <div className="flex h-24 items-end gap-[1px]">
                {histogram.lum.map((v, i) => {
                  const max = Math.max(...histogram.lum) || 1;
                  const hPct = Math.round((v / max) * 100);
                  return <div key={i} className="flex-1 bg-[var(--fg-primary)] opacity-75" style={{ height: `${hPct}%` }} />;
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
