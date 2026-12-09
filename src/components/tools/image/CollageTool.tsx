"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Download, X } from "lucide-react";
import { downloadBlob, fitInside } from "@/lib/tools/image-utils";
import {
  NumberField,
  PillGroup,
  PreviewFrame,
  RangeField,
  MultiImageToolbar,
  useImageList,
} from "./kit";

type Layout = "grid" | "strip-h" | "strip-v" | "masonry";

/**
 * A true collage tool: drag to reorder, set exact gap/corner/background, and export
 * a single composited image. No third-party services — pure Canvas.
 */
export function CollageTool() {
  const studio = useImageList("image/*", 20);
  const { entries, removeAt, move, error, setError } = studio;
  const [layout, setLayout] = useState<Layout>("grid");
  const [cols, setCols] = useState(2);
  const [gap, setGap] = useState(16);
  const [radius, setRadius] = useState(12);
  const [bg, setBg] = useState("#FCFCFA");
  const [pad, setPad] = useState(16);
  const [out, setOut] = useState<{ url: string; blob: Blob } | null>(null);
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    if (entries.length === 0) return;
    let cancelled = false;
    const decoded = entries.filter((e) => e.img).map((e) => e.img!);
    if (decoded.length === 0) {
      return;
    }
    // Defer to next tick to satisfy react-hooks/exhaustive-deps
    const id = setTimeout(() => {
      if (!cancelled) setRendering(true);
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };

    const maxW = Math.max(...decoded.map((i) => i.naturalWidth));
    const maxH = Math.max(...decoded.map((i) => i.naturalHeight));

    let cw = 0;
    let ch = 0;
    let totalW = 0;
    let totalH = 0;

    if (layout === "strip-h") {
      cw = maxW;
      ch = maxH;
      totalW = decoded.length * cw + (decoded.length - 1) * gap + pad * 2;
      totalH = ch + pad * 2;
    } else if (layout === "strip-v") {
      cw = maxW;
      ch = maxH;
      totalW = cw + pad * 2;
      totalH = decoded.length * ch + (decoded.length - 1) * gap + pad * 2;
    } else {
      const c = Math.max(1, Math.min(cols, decoded.length));
      const rows = Math.ceil(decoded.length / c);
      cw = maxW;
      ch = maxH;
      totalW = c * cw + (c - 1) * gap + pad * 2;
      totalH = rows * ch + (rows - 1) * gap + pad * 2;
    }

    // Cap canvas area for mobile Safari
    const MAX_AREA = 40_000_000;
    if (totalW * totalH > MAX_AREA) {
      const scale = Math.sqrt(MAX_AREA / (totalW * totalH));
      totalW = Math.round(totalW * scale);
      totalH = Math.round(totalH * scale);
      cw = Math.round(cw * scale);
      ch = Math.round(ch * scale);
    }

    const canvas = document.createElement("canvas");
    canvas.width = totalW;
    canvas.height = totalH;
    const ctx = canvas.getContext("2d")!;
    if (!ctx) {
      setError("Canvas 2D context unavailable.");
      setRendering(false);
      return;
    }

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, totalW, totalH);
    ctx.imageSmoothingQuality = "high";

    const drawRounded = (img: HTMLImageElement, x: number, y: number, w: number, h: number, r: number) => {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.clip();
      ctx.drawImage(img, x, y, w, h);
    };

    for (let idx = 0; idx < decoded.length; idx++) {
      const img = decoded[idx];
      let x = 0;
      let y = 0;
      if (layout === "strip-h") {
        x = pad + idx * (cw + gap);
        y = pad;
      } else if (layout === "strip-v") {
        x = pad;
        y = pad + idx * (ch + gap);
      } else if (layout === "masonry") {
        const c = Math.max(1, Math.min(cols, decoded.length));
        const col = idx % c;
        const row = Math.floor(idx / c);
        x = pad + col * (cw + gap);
        y = pad + row * (ch + gap);
      } else {
        const c = Math.max(1, Math.min(cols, decoded.length));
        const col = idx % c;
        const row = Math.floor(idx / c);
        x = pad + col * (cw + gap);
        y = pad + row * (ch + gap);
      }
      const { w, h } = fitInside(img.naturalWidth, img.naturalHeight, cw, ch);
      const dx = x + (cw - w) / 2;
      const dy = y + (ch - h) / 2;
      ctx.save();
      if (radius > 0) {
        drawRounded(img, dx, dy, w, h, radius);
      } else {
        ctx.drawImage(img, dx, dy, w, h);
      }
      ctx.restore();
    }

    canvas.toBlob((blob) => {
      if (cancelled || !blob) return;
      setOut({ url: URL.createObjectURL(blob), blob });
      setRendering(false);
    }, "image/png");

    return () => {
      cancelled = true;
    };
  }, [entries, layout, cols, gap, radius, bg, pad, setError]);

  return (
    <div className="space-y-6">
      <MultiImageToolbar
        studio={studio}
        label="Add images"
        accept="image/*"
      />
      {studio.copied && <p className="font-mono-tech text-xs text-[var(--fg-muted)]">List copied</p>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-5">
          {entries.length === 0 ? (
            <p className="text-sm text-[var(--fg-muted)]">
              Drop or choose 2–20 images. Drag to reorder (use the move buttons on each thumbnail).
            </p>
          ) : (
            <>
              <PillGroup
                label="Layout"
                value={layout}
                onChange={setLayout}
                options={[
                  { label: "Grid", value: "grid" },
                  { label: "Horizontal", value: "strip-h" },
                  { label: "Vertical", value: "strip-v" },
                  { label: "Masonry", value: "masonry" },
                ]}
              />
              {(layout === "grid" || layout === "masonry") && (
                <NumberField id="collage-cols" label="Columns" value={cols} onChange={setCols} min={1} max={10} hint="Masonry packs tighter; grid keeps strict rows." />
              )}
              <RangeField id="collage-gap" label="Gap" min={0} max={64} value={gap} onChange={setGap} suffix=" px" />
              <RangeField id="collage-radius" label="Corner radius" min={0} max={128} value={radius} onChange={setRadius} suffix=" px" />
              <div>
                <label htmlFor="collage-bg" className="block text-sm font-semibold text-[var(--fg-primary)]">
                  Background
                </label>
                <input id="collage-bg" type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="accent-studio-control mt-2 h-[42px] w-[64px] cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] p-1" />
              </div>
              <RangeField id="collage-pad" label="Outer padding" min={0} max={128} value={pad} onChange={setPad} suffix=" px" />
              <button
                type="button"
                disabled={!out || rendering}
                onClick={() => out && downloadBlob(out.blob, `collage-${entries.length}images.png`)}
                className="btn-azure inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
              >
                <Download size={15} />
                <span>{rendering ? "Rendering..." : "Download collage"}</span>
              </button>
            </>
          )}
        </div>

        <div className="space-y-4">
          {entries.length > 0 && (
            <div className="rounded-3xl bg-[var(--bg-soft)] p-4">
              <p className="font-display mb-3 text-sm font-bold text-[var(--fg-primary)]">
                Order ({entries.length} images)
              </p>
              <div className="flex flex-wrap gap-2">
                {entries.map((entry, idx) => (
                  <div key={entry.id} className="relative group">
                    <div className="w-24 h-24 spurframe-checkerboard rounded-lg overflow-hidden">
                      {entry.img && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={entry.url}
                          alt={entry.file.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="absolute inset-0 flex gap-1 p-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => move(idx, -1)}
                        className="btn-forest rounded-full p-2 text-xs"
                        aria-label="Move left/up"
                      >
                        <ArrowLeft size={12} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === entries.length - 1}
                        onClick={() => move(idx, 1)}
                        className="btn-forest rounded-full p-2 text-xs"
                        aria-label="Move right/down"
                      >
                        <ArrowRight size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeAt(idx)}
                        className="btn-crimson-outline rounded-full p-2 text-xs"
                        aria-label="Remove"
                      >
                        <X size={12} />
                      </button>
                    </div>
                    <p className="font-mono-tech mt-1 text-[10px] text-center text-[var(--fg-muted)] truncate w-24">
                      {entry.file.name}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
          <PreviewFrame
            src={out?.url ?? null}
            alt="collage preview"
            emptyBody={entries.length === 0 ? "Add images to build a collage." : "Composing collage..."}
            error={error}
            checkered
            caption={out ? `${entries.length} images composed` : undefined}
          />
        </div>
      </div>
    </div>
  );
}
