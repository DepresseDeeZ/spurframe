"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { formatBytes, hexToRgb, makeRng } from "@/lib/tools/image-utils";
import {
  ColorField,
  NumberField,
  PillGroup,
  PreviewFrame,
  TextAreaField,
  type StudioFormat,
} from "./kit";

type Pattern = "flat" | "diagonal" | "dots" | "noise";

const PRESET_RATIOS = [
  { label: "16:9", value: "1280x720" },
  { label: "1:1", value: "800x800" },
  { label: "4:3", value: "1024x768" },
  { label: "9:16", value: "720x1280" },
  { label: "OG 1.91", value: "1200x630" },
  { label: "Custom", value: "custom" },
] as const;

/**
 * Deterministic canvas-only placeholder generator (no network, no picsum).
 * Same seed + settings always yields the identical image.
 */
export function PlaceholderTool() {
  const [width, setWidth] = useState(1280);
  const [height, setHeight] = useState(720);
  const [ratio, setRatio] = useState<string>("1280x720");
  const [fg, setFg] = useState("#0A291C");
  const [bg, setBg] = useState("#C8FA46");
  const [label, setLabel] = useState("");
  const [pattern, setPattern] = useState<Pattern>("diagonal");
  const [seed, setSeed] = useState(42);
  const [format, setFormat] = useState<StudioFormat>("image/png");
  const [out, setOut] = useState<{ url: string; size: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ratio === "custom") return;
    const [w, h] = ratio.split("x").map(Number);
    // Defer to next tick to satisfy react-hooks/set-state-in-effect
    const id = setTimeout(() => {
      setWidth(w);
      setHeight(h);
    }, 0);
    return () => clearTimeout(id);
  }, [ratio]);

  const draw = useCallback(() => {
    if (width < 1 || height < 1 || width * height > 40_000_000) {
      setError("Pick dimensions between 1 px and 40 MP.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("Canvas 2D context is unavailable in this browser.");
      return;
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = fg;
    ctx.strokeStyle = fg;

    if (pattern === "diagonal") {
      ctx.lineWidth = Math.max(1, Math.round(Math.min(width, height) / 120));
      for (let d = -height; d < width; d += Math.max(24, Math.round(width / 24))) {
        ctx.beginPath();
        ctx.moveTo(d, 0);
        ctx.lineTo(d + height, height);
        ctx.stroke();
      }
    } else if (pattern === "dots") {
      const rng = makeRng(seed);
      const gap = Math.max(16, Math.round(width / 24));
      for (let y = gap / 2; y < height; y += gap) {
        for (let x = gap / 2; x < width; x += gap) {
          ctx.beginPath();
          ctx.arc(x, y, gap * 0.16 * (0.4 + rng()), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (pattern === "noise") {
      const rng = makeRng(seed);
      const count = Math.min(60_000, Math.round((width * height) / 220));
      const base = hexToRgb(fg) ?? { r: 10, g: 41, b: 28 };
      for (let i = 0; i < count; i++) {
        ctx.fillStyle = `rgba(${base.r}, ${base.g}, ${base.b}, ${0.05 + rng() * 0.3})`;
        ctx.fillRect(rng() * width, rng() * height, 2, 2);
      }
    }

    const text = label.trim() || `${width} × ${height}`;
    const fontSize = Math.max(14, Math.round(Math.min(width, height) / (text.length > 18 ? 14 : 10)));
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", "Manrope", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = fg;
    ctx.fillText(text, width / 2, height / 2, width * 0.9);

    canvas.toBlob((blob) => {
      if (!blob) {
        // Defer to next tick to satisfy react-hooks/set-state-in-effect
        const id = setTimeout(() => setError("Could not encode the placeholder."), 0);
        return () => clearTimeout(id);
      }
      // Defer to next tick to satisfy react-hooks/set-state-in-effect
      const id = setTimeout(() => {
        setOut({ url: URL.createObjectURL(blob), size: blob.size });
        setError(null);
      }, 0);
      return () => clearTimeout(id);
    }, format, 0.92);
  }, [width, height, fg, bg, label, pattern, seed, format]);

  useEffect(() => {
    const t = setTimeout(() => draw(), 120);
    return () => clearTimeout(t);
  }, [draw]);

  // Replace-as-you-go disposal: revoke the previous URL whenever a new render lands.
  const outRef = React.useRef<{ url: string } | null>(null);
  useEffect(() => {
    if (outRef.current && outRef.current.url !== out?.url) URL.revokeObjectURL(outRef.current.url);
    outRef.current = out;
  }, [out]);
  useEffect(
    () => () => {
      if (outRef.current) URL.revokeObjectURL(outRef.current.url);
    },
    [],
  );

  const cssValue = useMemo(
    () => `background-color: ${bg};\nbackground-image: linear-gradient(135deg, ${bg} 0%, ${fg} 140%);`,
    [bg, fg],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={!out}
          onClick={() => {
            if (!out) return;
            const a = document.createElement("a");
            a.href = out.url;
            a.download = `placeholder-${width}x${height}.${format === "image/png" ? "png" : format === "image/jpeg" ? "jpg" : "webp"}`;
            a.click();
          }}
          className="btn-azure inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Download size={15} />
          <span>Download</span>
        </button>
        <span className="font-mono-tech text-xs text-[var(--fg-muted)]">
          {out ? `${width} × ${height} px · ${formatBytes(out.size)}` : "Rendering..."}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-5">
          <PillGroup label="Ratio preset" value={ratio} onChange={setRatio} options={PRESET_RATIOS} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField id="ph-w" label="Width (px)" value={width} onChange={(v) => { setWidth(v); setRatio("custom"); }} min={1} max={8192} />
            <NumberField id="ph-h" label="Height (px)" value={height} onChange={(v) => { setHeight(v); setRatio("custom"); }} min={1} max={8192} />
          </div>
          <PillGroup
            label="Pattern"
            value={pattern}
            onChange={setPattern}
            options={[
              { label: "Flat", value: "flat" },
              { label: "Ruled", value: "diagonal" },
              { label: "Dots", value: "dots" },
              { label: "Grain", value: "noise" },
            ]}
          />
          <ColorField id="ph-fg" label="Foreground" value={fg} onChange={setFg} />
          <ColorField id="ph-bg" label="Background" value={bg} onChange={setBg} />
          <TextAreaField id="ph-label" label="Overlay text" rows={2} value={label} onChange={setLabel} placeholder="Leave blank for dimensions" />
          <NumberField id="ph-seed" label="Seed" value={seed} onChange={setSeed} min={1} max={9999} hint="Same seed, same image — reproducible mockups." />
          <PillGroup
            label="Format"
            value={format}
            onChange={setFormat}
            options={[
              { label: "PNG", value: "image/png" },
              { label: "WebP", value: "image/webp" },
              { label: "JPEG", value: "image/jpeg" },
            ]}
          />
          <div>
            <span className="block text-sm font-semibold text-[var(--fg-primary)]">CSS fallback</span>
            <textarea
              readOnly
              value={cssValue}
              rows={2}
              className="font-mono-tech mt-2 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] p-3 text-xs text-[var(--fg-primary)]"
            />
          </div>
        </div>
        <PreviewFrame
          src={out?.url ?? null}
          alt={`${width} by ${height} placeholder`}
          emptyBody="Set dimensions and a palette to render a placeholder entirely on this device."
          error={error}
        />
      </div>
    </div>
  );
}
