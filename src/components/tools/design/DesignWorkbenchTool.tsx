"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Download, RefreshCw, Upload } from "lucide-react";
import { formatCss } from "@/lib/tools/developer-utils";
import {
  buildBlobSvg,
  buildIcoFromPngs,
  computeClampCss,
  computeTypeScale,
  generateHarmonyPalette,
  inspectSvgMarkup,
  optimizeSvgMarkup,
  simulateColorBlindHex,
  type HarmonyMode,
  type VisionType,
} from "@/lib/tools/design-utils";

const FONT_PAIRINGS = [
  { name: "Kinetic Botanical", display: "Bricolage Grotesque", body: "Manrope", mono: "JetBrains Mono", vibe: "Editorial software studio" },
  { name: "Classic Broadsheet", display: "Playfair Display", body: "Inter", mono: "IBM Plex Mono", vibe: "High-contrast serif + neutral UI" },
  { name: "Swiss Industrial", display: "Space Grotesk", body: "Plus Jakarta Sans", mono: "Fira Code", vibe: "Tight technical geometric" },
  { name: "Craft Atelier", display: "Fraunces", body: "Work Sans", mono: "JetBrains Mono", vibe: "Warm expressive headlines" },
];

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
  <!-- Decorative geometric emblem -->
  <circle cx="120" cy="120" r="96" fill="#0A291C" />
  <circle cx="120" cy="120" r="56" fill="#C8FA46" />
  <path d="M 80 120 Q 120 72 160 120 Q 120 168 80 120 Z" fill="#1453AD" />
</svg>`;

const SAMPLE_IPSUM =
  "SPURFRAME replaces heavyweight cloud utilities with crisp local browser instruments crafted on canvas, Web Crypto, and typographic precision.";

export function DesignWorkbenchTool({ slug }: { slug: string }) {
  const [baseHex, setBaseHex] = useState("#1453AD");
  const [accentHex, setAccentHex] = useState("#C8FA46");
  const [harmony, setHarmony] = useState<HarmonyMode>("analogous");
  const [visionType, setVisionType] = useState<VisionType>("deuteranopia");
  const [copied, setCopied] = useState(false);

  // CSS generator sliders
  const [angle, setAngle] = useState(135);
  const [blurPx, setBlurPx] = useState(18);
  const [radiusPx, setRadiusPx] = useState(28);
  const [offsetPx, setOffsetPx] = useState(8);
  const [blobSeed, setBlobSeed] = useState(7);

  // Typography / spacing calculators
  const [basePx, setBasePx] = useState(16);
  const [minPx, setMinPx] = useState(18);
  const [maxPx, setMaxPx] = useState(56);
  const [ratio, setRatio] = useState(1.25);
  const [pxInput, setPxInput] = useState(24);
  const [goldenDim, setGoldenDim] = useState(1200);
  const [aspectW, setAspectW] = useState(1920);
  const [aspectH, setAspectH] = useState(1080);
  const [loremCount, setLoremCount] = useState(3);

  // Image color extraction, favicon, sprite sheet, font inspector, CSS playground
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [extractedHexes, setExtractedHexes] = useState<string[]>(["#0A291C", "#C8FA46", "#1453AD", "#FF7864", "#FCFCFA"]);
  const [faviconText, setFaviconText] = useState("SF");
  const [svgInput, setSvgInput] = useState(SAMPLE_SVG);
  const [cssInput, setCssInput] = useState(".badge {\n  display: inline-flex;\n  padding: 12px 24px;\n  border-radius: 9999px;\n  background: #C8FA46;\n  color: #0A291C;\n}");
  const [htmlPlay, setHtmlPlay] = useState("<button class=\"badge\">SPURFRAME Preview</button>");
  const [spriteUrls, setSpriteUrls] = useState<string[]>([]);
  const [spriteCss, setSpriteCss] = useState("");
  const spriteCanvasRef = useRef<HTMLCanvasElement>(null);
  const noiseCanvasRef = useRef<HTMLCanvasElement>(null);
  const [fontMeta, setFontMeta] = useState<string>("");

  useEffect(() => {
    if (slug !== "noise-texture-generator" && slug !== "css-noise-generator") return;
    const c = noiseCanvasRef.current;
    if (!c) return;
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const imgData = ctx.createImageData(256, 256);
    const buf = imgData.data;
    const density = Math.max(8, Math.min(255, blurPx * 6));
    for (let i = 0; i < buf.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      buf[i] = v;
      buf[i + 1] = v;
      buf[i + 2] = v;
      buf[i + 3] = density;
    }
    ctx.putImageData(imgData, 0, 0);
  }, [slug, blurPx]);

  async function copyCss(val: string) {
    await navigator.clipboard.writeText(val);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function extractColorsFromFile(file: File) {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.src = url;
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
    const c = document.createElement("canvas");
    c.width = 48;
    c.height = 48;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, 48, 48);
    const data = ctx.getImageData(0, 0, 48, 48).data;
    const buckets = new Map<string, number>();
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const q = (v: number) => Math.min(240, Math.round(v / 24) * 24);
      const hex = `#${[q(data[i]), q(data[i + 1]), q(data[i + 2])].map((n) => n.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
      buckets.set(hex, (buckets.get(hex) ?? 0) + 1);
    }
    URL.revokeObjectURL(url);
    const top = Array.from(buckets.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => k);
    if (top.length) setExtractedHexes(top);
  }

  const palette = useMemo(() => generateHarmonyPalette(baseHex, harmony), [baseHex, harmony]);

  // 1. Palette & Color Tools
  if (slug === "color-tools" || slug === "palette-generator") {
    const cssVars = palette.map((c, i) => `--token-${i + 1}: ${c};`).join("\n");
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input type="color" value={baseHex} onChange={(e) => setBaseHex(e.target.value)} aria-label="Base hex color" className="h-10 w-12 rounded-xl" />
            {(["analogous", "complementary", "triadic", "split", "tetradic", "monochrome"] as HarmonyMode[]).map((m) => (
              <button key={m} type="button" onClick={() => setHarmony(m)} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${harmony === m ? "tab-active-pill" : "bg-[var(--bg-soft)]"}`}>
                {m}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => void copyCss(cssVars)} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
            {copied ? <Check size={14} /> : <Copy size={14} />} <span>{copied ? "Copied CSS" : "Copy CSS tokens"}</span>
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {palette.map((hex) => (
            <button key={hex} type="button" onClick={() => void copyCss(hex)} className="overflow-hidden rounded-3xl bg-[var(--bg-soft)] text-left transition-transform hover:-translate-y-0.5">
              <div className="h-24 w-full" style={{ backgroundColor: hex }} />
              <p className="font-mono-tech p-3 text-xs font-bold">{hex}</p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 2. Color Blindness Simulator
  if (slug === "color-blindness-simulator") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {(["protanopia", "deuteranopia", "tritanopia", "achromatopsia"] as VisionType[]).map((v) => (
            <button key={v} type="button" onClick={() => setVisionType(v)} className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize ${visionType === v ? "tab-active-pill" : "bg-[var(--bg-soft)]"}`}>
              {v}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {palette.map((hex) => {
            const sim = simulateColorBlindHex(hex, visionType);
            return (
              <div key={hex} className="rounded-3xl bg-[var(--bg-soft)] p-3">
                <div className="h-14 rounded-2xl" style={{ backgroundColor: hex }} />
                <p className="font-mono-tech mt-2 text-[11px]">Original: {hex}</p>
                <div className="mt-2 h-14 rounded-2xl" style={{ backgroundColor: sim }} />
                <p className="font-mono-tech mt-2 text-[11px] font-bold">{visionType}: {sim}</p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 3. Color Extractor / Image Palette
  if (slug === "color-extractor" || slug === "image-palette") {
    return (
      <div className="space-y-4">
        <input ref={fileInputRef} type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void extractColorsFromFile(f); }} />
        <button type="button" onClick={() => fileInputRef.current?.click()} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold">
          <Upload size={14} /> <span>Upload image to sample colors</span>
        </button>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
          {extractedHexes.map((hex) => (
            <button key={hex} type="button" onClick={() => void copyCss(hex)} className="overflow-hidden rounded-3xl bg-[var(--bg-soft)] text-left">
              <div className="h-20 w-full" style={{ backgroundColor: hex }} />
              <p className="font-mono-tech p-3 text-xs font-bold">{hex}</p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 4. CSS Playground / CSS Formatter
  if (slug === "css-playground" || slug === "css-formatter") {
    const doc = `<style>${cssInput}</style><div style="padding:24px">${htmlPlay}</div>`;
    return (
      <div className="space-y-4">
        <div className="flex justify-end gap-2">
          {slug === "css-formatter" && (
            <>
              <button type="button" onClick={() => setCssInput((prev) => formatCss(prev, false))} className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
                Format CSS
              </button>
              <button type="button" onClick={() => setCssInput((prev) => formatCss(prev, true))} className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
                Minify CSS
              </button>
            </>
          )}
          <button type="button" onClick={() => void copyCss(cssInput)} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
            {copied ? <Check size={14} /> : <Copy size={14} />} <span>{copied ? "Copied CSS" : "Copy CSS"}</span>
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <textarea rows={9} value={cssInput} onChange={(e) => setCssInput(e.target.value)} aria-label="CSS source" className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-4 text-xs" />
          <div className="space-y-3">
            {slug === "css-playground" && (
              <input value={htmlPlay} onChange={(e) => setHtmlPlay(e.target.value)} aria-label="Preview HTML markup" className="font-mono-tech w-full rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs" />
            )}
            <iframe title="CSS preview" sandbox="allow-scripts" srcDoc={doc} className="h-52 w-full rounded-3xl bg-white" />
          </div>
        </div>
      </div>
    );
  }

  // 5. CSS Visual Effects Generators (Gradient, Mesh, Background, Shadow, Text Shadow, Radius, Glassmorphism, Neumorphism, Neo-Brutalism, Button, Pattern, Noise)
  if ([
    "gradient-generator", "mesh-gradient-generator", "background-generator", "css-shadow",
    "text-shadow-generator", "border-radius", "glassmorphism-generator", "neumorphism-generator",
    "neo-brutalism-generator", "css-button-generator", "pattern-generator", "css-pattern-generator",
    "noise-texture-generator", "css-noise-generator",
  ].includes(slug)) {
    let previewStyle: React.CSSProperties = { background: `linear-gradient(${angle}deg, ${baseHex}, ${accentHex})` };
    let cssCode = `background: linear-gradient(${angle}deg, ${baseHex}, ${accentHex});`;

    if (slug === "mesh-gradient-generator" || slug === "background-generator") {
      const bg = `radial-gradient(circle at 20% 20%, ${accentHex} 0%, transparent 55%), radial-gradient(circle at 80% 75%, ${baseHex} 0%, transparent 60%), #0A291C`;
      previewStyle = { background: bg };
      cssCode = `background: ${bg};`;
    } else if (slug === "css-shadow") {
      const sh = `0px ${offsetPx}px ${blurPx}px rgba(10, 41, 28, 0.28)`;
      previewStyle = { background: "#FFFFFF", color: "#0A291C", boxShadow: sh, borderRadius: `${radiusPx}px` };
      cssCode = `box-shadow: ${sh};\nborder-radius: ${radiusPx}px;`;
    } else if (slug === "text-shadow-generator") {
      const ts = `${offsetPx}px ${offsetPx}px ${blurPx}px ${baseHex}`;
      previewStyle = { background: "#0A291C", color: accentHex, textShadow: ts };
      cssCode = `text-shadow: ${ts};`;
    } else if (slug === "border-radius") {
      const br = `${radiusPx}px ${Math.max(4, radiusPx - 12)}px ${radiusPx}px ${Math.max(4, Math.round(radiusPx * 0.4))}px`;
      previewStyle = { background: baseHex, color: "#FCFAF6", borderRadius: br };
      cssCode = `border-radius: ${br};`;
    } else if (slug === "glassmorphism-generator") {
      previewStyle = { background: "rgba(255,255,255,0.28)", backdropFilter: `blur(${blurPx}px)`, border: "1px solid rgba(255,255,255,0.45)", borderRadius: `${radiusPx}px`, color: "#0A291C" };
      cssCode = `background: rgba(255, 255, 255, 0.28);\nbackdrop-filter: blur(${blurPx}px);\nborder: 1px solid rgba(255, 255, 255, 0.45);\nborder-radius: ${radiusPx}px;`;
    } else if (slug === "neumorphism-generator") {
      const d = offsetPx;
      previewStyle = { background: "#E8ECE7", color: "#0A291C", borderRadius: `${radiusPx}px`, boxShadow: `${d}px ${d}px ${blurPx}px #c7cbc6, -${d}px -${d}px ${blurPx}px #ffffff` };
      cssCode = `background: #E8ECE7;\nborder-radius: ${radiusPx}px;\nbox-shadow: ${d}px ${d}px ${blurPx}px #c7cbc6, -${d}px -${d}px ${blurPx}px #ffffff;`;
    } else if (slug === "neo-brutalism-generator") {
      previewStyle = { background: accentHex, color: "#0A291C", border: "3px solid #181513", boxShadow: `${offsetPx}px ${offsetPx}px 0px #181513`, borderRadius: `${Math.min(16, radiusPx)}px` };
      cssCode = `border: 3px solid #181513;\nbox-shadow: ${offsetPx}px ${offsetPx}px 0px #181513;\nborder-radius: ${Math.min(16, radiusPx)}px;`;
    } else if (slug === "css-button-generator") {
      cssCode = `.studio-btn {\n  background: ${baseHex};\n  color: #FCFAF6;\n  border-radius: ${radiusPx}px;\n  padding: 14px 28px;\n  cursor: pointer;\n}`;
      previewStyle = { background: baseHex, color: "#FCFAF6", borderRadius: `${radiusPx}px` };
    } else if (slug === "pattern-generator" || slug === "css-pattern-generator") {
      const pat = `radial-gradient(${baseHex} 2px, transparent 2px)`;
      previewStyle = { backgroundColor: "#F2F4F0", backgroundImage: pat, backgroundSize: `${Math.max(12, radiusPx)}px ${Math.max(12, radiusPx)}px` };
      cssCode = `background-color: #F2F4F0;\nbackground-image: ${pat};\nbackground-size: ${Math.max(12, radiusPx)}px ${Math.max(12, radiusPx)}px;`;
    } else if (slug === "noise-texture-generator" || slug === "css-noise-generator") {
      cssCode = `background-image: radial-gradient(rgba(0,0,0,0.08) 1px, transparent 0);\nbackground-size: 6px 6px;`;
    }

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-4">
          <input type="color" value={baseHex} onChange={(e) => setBaseHex(e.target.value)} aria-label="Primary color" className="h-9 w-11 rounded-lg" />
          <input type="color" value={accentHex} onChange={(e) => setAccentHex(e.target.value)} aria-label="Accent color" className="h-9 w-11 rounded-lg" />
          <label className="flex items-center gap-2 text-xs font-semibold">Angle {angle}deg <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} /></label>
          <label className="flex items-center gap-2 text-xs font-semibold">Blur {blurPx}px <input type="range" min={0} max={48} value={blurPx} onChange={(e) => setBlurPx(Number(e.target.value))} /></label>
          <label className="flex items-center gap-2 text-xs font-semibold">Radius {radiusPx}px <input type="range" min={0} max={48} value={radiusPx} onChange={(e) => setRadiusPx(Number(e.target.value))} /></label>
          <label className="flex items-center gap-2 text-xs font-semibold">Offset {offsetPx}px <input type="range" min={1} max={24} value={offsetPx} onChange={(e) => setOffsetPx(Number(e.target.value))} /></label>
        </div>

        <div className="flex min-h-[210px] items-center justify-center rounded-3xl bg-[var(--bg-soft)] p-8">
          {slug === "noise-texture-generator" || slug === "css-noise-generator" ? (
            <canvas ref={noiseCanvasRef} aria-label="Noise texture canvas" className="h-44 w-44 rounded-3xl border border-[var(--border-subtle)]" />
          ) : (
            <div style={previewStyle} className="flex h-36 w-72 items-center justify-center p-6 font-display text-xl font-bold">
              SPURFRAME Studio
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-[var(--bg-soft)] p-4">
          <pre className="font-mono-tech overflow-auto text-xs">{cssCode}</pre>
          <div className="flex gap-2">
            <button type="button" onClick={() => void copyCss(cssCode)} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
              {copied ? <Check size={14} /> : <Copy size={14} />} <span>{copied ? "Copied" : "Copy CSS"}</span>
            </button>
            {(slug === "noise-texture-generator" || slug === "css-noise-generator") && (
              <button type="button" onClick={() => noiseCanvasRef.current?.toBlob((b) => b && downloadBlob(b, "noise-texture.png"))} className="rounded-full bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold">
                Download PNG
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 6. SVG Tools (Blob, Optimizer, Inspector)
  if (slug === "css-blob-generator" || slug === "svg-tools" || slug === "svg-optimizer" || slug === "svg-inspector") {
    const activeSvg = slug === "css-blob-generator" ? buildBlobSvg(8, 0.28, blobSeed, accentHex) : svgInput;
    const opt = optimizeSvgMarkup(activeSvg);
    const info = inspectSvgMarkup(activeSvg);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {slug === "css-blob-generator" && (
            <button type="button" onClick={() => setBlobSeed((s) => s + 1)} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
              <RefreshCw size={14} /> <span>New organic blob</span>
            </button>
          )}
          <button type="button" onClick={() => void copyCss(opt.optimized)} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
            {copied ? <Check size={14} /> : <Copy size={14} />} <span>{copied ? "Copied SVG" : "Copy optimized SVG"}</span>
          </button>
          <button type="button" onClick={() => downloadBlob(new Blob([opt.optimized], { type: "image/svg+xml" }), `${slug}.svg`)} className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
            <Download size={14} className="mr-1 inline" /> Download SVG
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex min-h-[220px] items-center justify-center rounded-3xl bg-[var(--bg-soft)] p-6">
            <div className="h-44 w-44" dangerouslySetInnerHTML={{ __html: opt.optimized }} />
          </div>
          <div className="space-y-3">
            <textarea rows={6} value={activeSvg} onChange={(e) => setSvgInput(e.target.value)} aria-label="SVG markup" className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-4 text-xs" />
            <p className="font-mono-tech text-xs text-[var(--fg-muted)]">
              viewBox: {info.viewBox} | paths: {info.paths} | shapes: {info.shapes} | {opt.beforeBytes}B → {opt.afterBytes}B
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 7. Favicon Generator (.ico & .png) & Text Favicon
  if (slug === "favicon-generator" || slug === "text-favicon") {
    async function exportFaviconIco() {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = baseHex;
      ctx.beginPath();
      ctx.roundRect(0, 0, 64, 64, 16);
      ctx.fill();
      ctx.fillStyle = accentHex;
      ctx.font = "bold 28px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText((faviconText || "SF").slice(0, 3), 32, 33);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      if (!blob) return;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const ico = buildIcoFromPngs([{ size: 64, bytes }]);
      downloadBlob(new Blob([ico.buffer as ArrayBuffer], { type: "image/x-icon" }), "favicon.ico");
    }

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <input value={faviconText} onChange={(e) => setFaviconText(e.target.value)} maxLength={3} aria-label="Monogram letters" className="font-mono-tech w-24 rounded-full bg-[var(--bg-soft)] px-4 py-2 text-sm font-bold" />
          <input type="color" value={baseHex} onChange={(e) => setBaseHex(e.target.value)} aria-label="Background color" />
          <input type="color" value={accentHex} onChange={(e) => setAccentHex(e.target.value)} aria-label="Ink color" />
          <button type="button" onClick={() => void exportFaviconIco()} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
            <Download size={14} /> <span>Download favicon.ico</span>
          </button>
        </div>
        <div style={{ backgroundColor: baseHex, color: accentHex }} className="flex h-20 w-20 items-center justify-center rounded-2xl font-display text-2xl font-extrabold">
          {(faviconText || "SF").slice(0, 3)}
        </div>
      </div>
    );
  }

  // 8. Sprite Sheet Generator
  if (slug === "sprite-sheet-generator") {
    async function packSprites(files: FileList) {
      const list = Array.from(files).slice(0, 16);
      const urls = list.map((f) => URL.createObjectURL(f));
      setSpriteUrls(urls);
      const c = spriteCanvasRef.current;
      if (!c) return;
      const tile = 64;
      c.width = tile * list.length;
      c.height = tile;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, c.width, c.height);
      const cssRows: string[] = [];
      for (let i = 0; i < list.length; i++) {
        const img = new Image();
        img.src = urls[i];
        await new Promise((r) => { img.onload = r; });
        ctx.drawImage(img, i * tile, 0, tile, tile);
        cssRows.push(`.sprite-${i} { background-position: -${i * tile}px 0; width: ${tile}px; height: ${tile}px; }`);
      }
      setSpriteCss(cssRows.join("\n"));
    }
    return (
      <div className="space-y-4">
        <input ref={fileInputRef} type="file" multiple accept="image/*" className="sr-only" onChange={(e) => { if (e.target.files?.length) void packSprites(e.target.files); }} />
        <button type="button" onClick={() => fileInputRef.current?.click()} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
          <Upload size={14} /> <span>Select multiple icons ({spriteUrls.length} loaded)</span>
        </button>
        <canvas ref={spriteCanvasRef} aria-label="Sprite sheet canvas" className="max-w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)]" />
        {spriteCss && <pre className="font-mono-tech rounded-3xl bg-[var(--bg-soft)] p-4 text-xs">{spriteCss}</pre>}
      </div>
    );
  }

  // 9. Font Inspector / Font Pairing / Lorem Ipsum / Type & Layout Calculators
  if (slug === "font-pairing") {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {FONT_PAIRINGS.map((p) => (
          <div key={p.name} className="rounded-3xl bg-[var(--bg-soft)] p-5">
            <p className="text-xs font-semibold text-[var(--fg-muted)]">{p.vibe}</p>
            <h3 className="font-display mt-2 text-2xl font-bold">{p.name}</h3>
            <p className="font-mono-tech mt-2 text-xs">Display: {p.display} | Body: {p.body} | Mono: {p.mono}</p>
          </div>
        ))}
      </div>
    );
  }

  if (slug === "font-inspector") {
    return (
      <div className="space-y-4">
        <input
          ref={fileInputRef}
          type="file"
          accept=".ttf,.otf,.woff,.woff2"
          className="sr-only"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const buf = await f.arrayBuffer();
            const sig = new TextDecoder("ascii").decode(buf.slice(0, 4));
            setFontMeta(`File: ${f.name}\nSize: ${(f.size / 1024).toFixed(1)} KB\nSignature header: ${sig}`);
          }}
        />
        <button type="button" onClick={() => fileInputRef.current?.click()} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
          <Upload size={14} /> <span>Inspect local font file (.ttf / .otf / .woff2)</span>
        </button>
        <pre className="font-mono-tech rounded-3xl bg-[var(--bg-soft)] p-5 text-xs">{fontMeta || "Upload a local font binary to inspect its byte size and format header offline."}</pre>
      </div>
    );
  }

  if (slug === "lorem-ipsum") {
    const out = Array.from({ length: Math.max(1, Math.min(12, loremCount)) }, (_, i) => `${i + 1}. ${SAMPLE_IPSUM}`).join("\n\n");
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-semibold">
            Paragraphs ({loremCount})
            <input type="range" min={1} max={12} value={loremCount} onChange={(e) => setLoremCount(Number(e.target.value))} />
          </label>
          <button type="button" onClick={() => void copyCss(out)} className="btn-forest rounded-full px-4 py-2 text-xs font-semibold">
            {copied ? "Copied" : "Copy copy text"}
          </button>
        </div>
        <pre className="whitespace-pre-wrap rounded-3xl bg-[var(--bg-soft)] p-5 text-sm leading-relaxed">{out}</pre>
      </div>
    );
  }

  // Calculators (Type scale, Clamp, Responsive font, Spacing, PX to REM, Viewport, Grid, Golden Ratio, Aspect Ratio, DPI)
  const clampCss = computeClampCss(minPx, maxPx, 375, 1280, basePx);
  const scale = computeTypeScale(basePx, ratio, 7);
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const d = gcd(Math.max(1, aspectW), Math.max(1, aspectH));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="rounded-2xl bg-[var(--bg-soft)] p-3 text-xs font-semibold">
          Base (px)
          <input type="number" value={basePx} onChange={(e) => setBasePx(Number(e.target.value) || 16)} className="font-mono-tech mt-1 w-full rounded-xl bg-[var(--bg-surface)] px-3 py-1.5" />
        </label>
        <label className="rounded-2xl bg-[var(--bg-soft)] p-3 text-xs font-semibold">
          Value / Width
          <input type="number" value={slug === "golden-ratio" ? goldenDim : slug === "aspect-ratio" || slug === "dpi-calculator" ? aspectW : pxInput} onChange={(e) => {
            const v = Number(e.target.value) || 1;
            if (slug === "golden-ratio") setGoldenDim(v);
            else if (slug === "aspect-ratio" || slug === "dpi-calculator") setAspectW(v);
            else setPxInput(v);
          }} className="font-mono-tech mt-1 w-full rounded-xl bg-[var(--bg-surface)] px-3 py-1.5" />
        </label>
        <label className="rounded-2xl bg-[var(--bg-soft)] p-3 text-xs font-semibold">
          Min px / Height
          <input type="number" value={slug === "aspect-ratio" || slug === "dpi-calculator" ? aspectH : minPx} onChange={(e) => {
            const v = Number(e.target.value) || 1;
            if (slug === "aspect-ratio" || slug === "dpi-calculator") setAspectH(v);
            else setMinPx(v);
          }} className="font-mono-tech mt-1 w-full rounded-xl bg-[var(--bg-surface)] px-3 py-1.5" />
        </label>
        <label className="rounded-2xl bg-[var(--bg-soft)] p-3 text-xs font-semibold">
          Max px / Scale ratio
          <input type="number" step="0.05" value={slug === "type-scale" ? ratio : maxPx} onChange={(e) => slug === "type-scale" ? setRatio(Number(e.target.value) || 1.25) : setMaxPx(Number(e.target.value) || 56)} className="font-mono-tech mt-1 w-full rounded-xl bg-[var(--bg-surface)] px-3 py-1.5" />
        </label>
      </div>

      <div className="rounded-3xl bg-[var(--bg-soft)] p-5 font-mono-tech text-xs space-y-2">
        {slug === "clamp-generator" || slug === "responsive-font-calculator" ? (
          <p className="text-base font-bold text-[var(--fg-primary)]">font-size: {clampCss};</p>
        ) : slug === "golden-ratio" ? (
          <p className="text-base font-bold text-[var(--fg-primary)]">Major: {(goldenDim / 1.618).toFixed(1)}px | Minor: {(goldenDim - goldenDim / 1.618).toFixed(1)}px</p>
        ) : slug === "aspect-ratio" || slug === "dpi-calculator" ? (
          <p className="text-base font-bold text-[var(--fg-primary)]">Simplified Ratio: {Math.round(aspectW / d)}:{Math.round(aspectH / d)} | 300 DPI Print: {(aspectW / 300).toFixed(2)}in x {(aspectH / 300).toFixed(2)}in</p>
        ) : slug === "px-to-rem" || slug === "viewport-calculator" || slug === "grid-calculator" ? (
          <p className="text-base font-bold text-[var(--fg-primary)]">{pxInput}px = {(pxInput / basePx).toFixed(3)}rem | {((pxInput / 1440) * 100).toFixed(2)}vw</p>
        ) : (
          scale.map((row) => <div key={row.token} className="flex justify-between"><span>--text-{row.token}</span><span>{row.px}px ({row.rem}rem)</span></div>)
        )}
      </div>
    </div>
  );
}
