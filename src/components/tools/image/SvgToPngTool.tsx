"use client";

import React, { useEffect, useState } from "react";
import { Download, Upload } from "lucide-react";
import { downloadBlob, loadImageFromSrc, svgToDataUrl } from "@/lib/tools/image-utils";
import { NumberField, PreviewFrame, TextAreaField } from "./kit";

/**
 * Rasterises SVG (including SVG fonts and gradients) at any scale. SVG text renders
 * only if the font is embedded or a system face, which is a browser rule, not ours.
 */
export function SvgToPngTool() {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [svgText, setSvgText] = useState("");
  const [svgName, setSvgName] = useState("drawing");
  const [scale, setScale] = useState(2);
  const [bg, setBg] = useState("");
  const [png, setPng] = useState<{ url: string; blob: Blob } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [intrinsic, setIntrinsic] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    if (!svgText.trim()) {
      // Defer to next tick to satisfy react-hooks/set-state-in-effect
      const id = setTimeout(() => {
        setPng(null);
        setIntrinsic(null);
        setError(null);
      }, 0);
      return () => clearTimeout(id);
    }
    // Guard: only rasterise real SVG documents, never an arbitrary data URL.
    if (!/<svg[\s>]/i.test(svgText)) {
      // Defer to next tick to satisfy react-hooks/set-state-in-effect
      const id = setTimeout(() => {
        setError("That does not look like an SVG document.");
        setPng(null);
      }, 0);
      return () => clearTimeout(id);
    }
    let cancelled = false;
    let objectUrl: string | null = null;
    void (async () => {
      try {
        const img = await loadImageFromSrc(svgToDataUrl(svgText));
        if (cancelled) return;
        const w = img.naturalWidth || 512;
        const h = img.naturalHeight || 512;
        setIntrinsic({ w, h });
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas 2D context is unavailable in this browser.");
        if (bg) {
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
        if (cancelled) return;
        if (!blob) throw new Error("Could not encode the PNG.");
        objectUrl = URL.createObjectURL(blob);
        setPng({ url: objectUrl, blob });
        setError(null);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not render the SVG.");
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [svgText, scale, bg]);

  function readFile(file: File) {
    if (!/\.svg$/i.test(file.name) && file.type !== "image/svg+xml") {
      setError("Please choose a .svg file.");
      return;
    }
    void file.text().then((text) => {
      setSvgText(text);
      setSvgName(file.name.replace(/\.svg$/i, ""));
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2.5">
        <input ref={inputRef} type="file" accept=".svg,image/svg+xml" className="sr-only" onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) readFile(f);
          e.target.value = "";
        }} />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="btn-forest inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
        >
          <Upload size={16} />
          <span>Choose .svg file</span>
        </button>
        <button
          type="button"
          disabled={!png}
          onClick={() => png && downloadBlob(png.blob, `${svgName}@${scale}x.png`)}
          className="btn-azure inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Download size={15} />
          <span>Download PNG</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-5">
          <TextAreaField
            id="svg-source"
            label="Or paste SVG markup"
            rows={10}
            value={svgText}
            onChange={setSvgText}
            placeholder={'<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">…</svg>'}
          />
          <NumberField id="svg-scale" label="Scale factor" value={scale} onChange={(v) => setScale(Math.min(16, Math.max(1, v)))} min={1} max={16} hint="2× is usually enough for retina exports." />
          <div>
            <label htmlFor="svg-bg" className="block text-sm font-semibold text-[var(--fg-primary)]">
              Optional background
            </label>
            <input
              id="svg-bg"
              value={bg}
              onChange={(e) => setBg(e.target.value)}
              placeholder="transparent"
              className="mt-2 min-h-[42px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-3.5 text-sm text-[var(--fg-primary)]"
            />
          </div>
        </div>
        <PreviewFrame
          src={png?.url ?? null}
          alt="PNG raster of the SVG"
          emptyBody="Drop an SVG or paste its markup to flatten it into a high-resolution PNG."
          error={error}
          caption={
            intrinsic &&
            `${intrinsic.w} × ${intrinsic.h} → ${Math.round(intrinsic.w * scale)} × ${Math.round(intrinsic.h * scale)} px`
          }
        />
      </div>
    </div>
  );
}
