"use client";

import React, { useMemo, useState } from "react";
import qrcode from "qrcode-generator";
import { Copy, Download, RotateCcw } from "lucide-react";

type EcLevel = "L" | "M" | "Q" | "H";

export function QrGeneratorTool() {
  const [text, setText] = useState("https://spurframe.local");
  const [ecLevel, setEcLevel] = useState<EcLevel>("M");
  const [scale, setScale] = useState(8);
  const [fgColor, setFgColor] = useState("#0A291C");
  const [bgColor, setBgColor] = useState("#FCFAF6");
  const [copied, setCopied] = useState(false);

  const qrResult = useMemo(() => {
    const trimmed = text.trim();
    if (!trimmed) {
      return { ok: false as const, error: "Enter text or a URL to generate a QR code." };
    }
    try {
      const qr = qrcode(0, ecLevel);
      qr.addData(trimmed);
      qr.make();
      const count = qr.getModuleCount();
      const margin = 4;
      const total = count + margin * 2;
      const cells: string[] = [];
      for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
          if (qr.isDark(r, c)) {
            cells.push(`<rect x="${c + margin}" y="${r + margin}" width="1" height="1" />`);
          }
        }
      }
      const px = total * scale;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${px}" height="${px}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${bgColor}"/><g fill="${fgColor}">${cells.join("")}</g></svg>`;
      return { ok: true as const, svg, modules: count, px };
    } catch {
      return { ok: false as const, error: "Input exceeds the maximum QR capacity." };
    }
  }, [text, ecLevel, scale, fgColor, bgColor]);

  async function handleCopySvg() {
    if (!qrResult.ok) return;
    await navigator.clipboard.writeText(qrResult.svg);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleDownloadSvg() {
    if (!qrResult.ok) return;
    const blob = new Blob([qrResult.svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "spurframe-qr.svg";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleDownloadPng() {
    if (!qrResult.ok) return;
    const svgBlob = new Blob([qrResult.svg], { type: "image/svg+xml;charset=utf-8" });
    const svgUrl = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = qrResult.px;
      canvas.height = qrResult.px;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((pngBlob) => {
          if (!pngBlob) return;
          const pngUrl = URL.createObjectURL(pngBlob);
          const a = document.createElement("a");
          a.href = pngUrl;
          a.download = "spurframe-qr.png";
          a.click();
          URL.revokeObjectURL(pngUrl);
        }, "image/png");
      }
      URL.revokeObjectURL(svgUrl);
    };
    img.src = svgUrl;
  }

  function handleReset() {
    setText("https://spurframe.local");
    setEcLevel("M");
    setScale(8);
    setFgColor("#0A291C");
    setBgColor("#FCFAF6");
  }

  return (
    <div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Configuration */}
        <div className="space-y-4">
          <div>
            <label htmlFor="qr-text" className="block text-sm font-semibold text-[var(--fg-primary)]">
              Payload (URL or text)
            </label>
            <textarea
              id="qr-text"
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="https://example.com"
              className="mt-2 w-full rounded-3xl bg-[var(--bg-soft)] p-4 text-sm text-[var(--fg-ink)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="qr-ec"
                className="block text-sm font-semibold text-[var(--fg-primary)]"
              >
                Error correction
              </label>
              <select
                id="qr-ec"
                value={ecLevel}
                onChange={(e) => setEcLevel(e.target.value as EcLevel)}
                className="mt-2 min-h-[40px] w-full rounded-full bg-[var(--bg-soft)] px-4 text-sm text-[var(--fg-primary)]"
              >
                <option value="L">L (7%)</option>
                <option value="M">M (15%)</option>
                <option value="Q">Q (25%)</option>
                <option value="H">H (30%)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="qr-scale"
                className="block text-sm font-semibold text-[var(--fg-primary)]"
              >
                Module scale ({scale} px)
              </label>
              <input
                id="qr-scale"
                type="range"
                min={4}
                max={14}
                value={scale}
                onChange={(e) => setScale(Number(e.target.value))}
                className="accent-studio-control mt-4 w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="qr-fg"
                className="block text-xs font-semibold text-[var(--fg-muted)]"
              >
                Ink color
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="qr-fg"
                  type="color"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  className="h-9 w-11 cursor-pointer rounded-full bg-transparent"
                />
                <span className="font-mono-tech text-xs text-[var(--fg-primary)]">{fgColor}</span>
              </div>
            </div>
            <div>
              <label
                htmlFor="qr-bg"
                className="block text-xs font-semibold text-[var(--fg-muted)]"
              >
                Paper color
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="qr-bg"
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-9 w-11 cursor-pointer rounded-full bg-transparent"
                />
                <span className="font-mono-tech text-xs text-[var(--fg-primary)]">{bgColor}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              disabled={!qrResult.ok}
              onClick={handleDownloadPng}
              className="btn-forest inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 text-xs font-semibold disabled:opacity-45"
            >
              <Download size={15} />
              <span>Download PNG</span>
            </button>
            <button
              type="button"
              disabled={!qrResult.ok}
              onClick={handleDownloadSvg}
              className="btn-azure inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 text-xs font-semibold disabled:opacity-45"
            >
              <Download size={15} />
              <span>Download SVG</span>
            </button>
            <button
              type="button"
              disabled={!qrResult.ok}
              onClick={() => void handleCopySvg()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--bg-soft)] px-4 text-xs font-semibold text-[var(--fg-primary)] disabled:opacity-45"
            >
              <Copy size={15} />
              <span>{copied ? "Copied" : "Copy SVG"}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 text-xs text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Preview */}
        <div className="flex flex-col items-center justify-center rounded-3xl bg-[var(--bg-soft)] p-6">
          {!qrResult.ok ? (
            <p className="text-sm text-[var(--accent-crimson)]">{qrResult.error}</p>
          ) : (
            <>
              <div
                className="max-w-full overflow-hidden rounded-3xl p-2 shadow-sm"
                dangerouslySetInnerHTML={{ __html: qrResult.svg }}
              />
              <p className="font-mono-tech mt-3 text-xs text-[var(--fg-muted)]">
                {qrResult.modules}×{qrResult.modules} modules ({qrResult.px}×{qrResult.px} px)
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
