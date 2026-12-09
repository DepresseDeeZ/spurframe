"use client";

import React, { useEffect, useState } from "react";
import { extractPalette, sampleRgb } from "@/lib/tools/image-utils";
import {
  PreviewFrame,
  RangeField,
  StudioLayout,
  StudioToolbar,
  useImageStudio,
} from "./kit";

/**
 * Extracts a reproducible colour palette from any image using median-cut on
 * downsampled RGB samples. Lets you export the palette as CSS variables.
 */
export function PaletteExtractorTool() {
  const studio = useImageStudio("image/*");
  const { img, width, height, url, error } = studio;
  const [count, setCount] = useState(6);
  const [format, setFormat] = useState<"hex" | "rgb" | "css">("hex");
  const [palette, setPalette] = useState<string[]>([]);

  useEffect(() => {
    if (!img || !width || !height) {
      // Defer to next tick to satisfy react-hooks/set-state-in-effect
      const id = setTimeout(() => setPalette([]), 0);
      return () => clearTimeout(id);
    }
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 400 / Math.max(width, height));
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const rgb = sampleRgb(data, 2);
    // Defer to next tick to satisfy react-hooks/set-state-in-effect
    const id = setTimeout(() => setPalette(extractPalette(rgb, count)), 0);
    return () => clearTimeout(id);
  }, [img, width, height, count]);

  const css = React.useMemo(
    () =>
      palette
        .map((c, i) => `--palette-${i + 1}: ${c};`)
        .join("\n"),
    [palette],
  );

  return (
    <StudioLayout
      toolbar={<StudioToolbar studio={studio} />}
      controls={
        <>
          <RangeField id="palette-count" label="Colours to extract" min={2} max={16} value={count} onChange={setCount} />
          <div>
            <span className="block text-sm font-semibold text-[var(--fg-primary)]">Output format</span>
            <div className="mt-2 grid grid-cols-3 gap-2 rounded-full bg-[var(--bg-soft)] p-1">
              {(
                [
                  { label: "HEX", value: "hex" },
                  { label: "RGB", value: "rgb" },
                  { label: "CSS vars", value: "css" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFormat(opt.value)}
                  className={`min-h-[38px] rounded-full text-sm font-semibold transition-colors ${
                    format === opt.value ? "tab-active-pill" : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-3xl bg-[var(--bg-soft)] p-4">
            <span className="block text-sm font-semibold text-[var(--fg-primary)]">Palette</span>
            <div className="mt-3 flex flex-wrap gap-2">
              {palette.map((c, i) => (
                <div key={i} className="relative group flex flex-col items-center">
                  <div
                    className="h-12 w-12 rounded-xl border border-[var(--border-subtle)] shadow-sm"
                    style={{ backgroundColor: c }}
                  />
                  <span className="font-mono-tech mt-2 text-xs text-[var(--fg-primary)]">
                    {format === "rgb"
                      ? `rgb(${parseInt(c.slice(1, 3), 16)}, ${parseInt(c.slice(3, 5), 16)}, ${parseInt(c.slice(5, 7), 16)})`
                      : c}
                  </span>
                  <button
                    type="button"
                    className="absolute bottom-[-22px] left-1/2 -translate-x-1/2 text-[10px] text-[var(--fg-muted)] hover:text-[var(--accent-azure)] transition-colors"
                    onClick={() => navigator.clipboard.writeText(c)}
                  >
                    Copy
                  </button>
                </div>
              ))}
            </div>
            {format === "css" && palette.length > 0 && (
              <div className="mt-4">
                <span className="block text-xs text-[var(--fg-muted)]">CSS custom properties</span>
                <textarea
                  readOnly
                  value={css}
                  rows={3}
                  className="font-mono-tech mt-2 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-xs text-[var(--fg-primary)]"
                />
              </div>
            )}
          </div>
        </>
      }
      preview={
        <PreviewFrame
          src={url}
          alt="source image"
          emptyBody="Load an image to pull a harmonious colour palette for your next design system."
          error={error}
        />
      }
    />
  );
}
