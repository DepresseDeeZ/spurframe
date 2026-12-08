"use client";

import React, { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";

export function ImageResizeTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [srcUrl, setSrcUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("image.png");
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const [targetW, setTargetW] = useState(1080);
  const [targetH, setTargetH] = useState(1080);
  const [lockAspect, setLockAspect] = useState(true);

  function loadFile(file: File) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setNatural({ w: img.naturalWidth, h: img.naturalHeight });
      setTargetW(img.naturalWidth);
      setTargetH(img.naturalHeight);
      setFileName(file.name);
      setSrcUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    };
    img.src = url;
  }

  function updateWidth(w: number) {
    const safeW = Math.max(1, w);
    setTargetW(safeW);
    if (lockAspect && natural.w > 0) {
      setTargetH(Math.max(1, Math.round((natural.h * safeW) / natural.w)));
    }
  }

  function exportResized() {
    if (!srcUrl) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, targetW, targetH);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const outUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = outUrl;
        a.download = `${fileName.replace(/\.[^.]+$/, "")}-${targetW}x${targetH}.png`;
        a.click();
        URL.revokeObjectURL(outUrl);
      }, "image/png");
    };
    img.src = srcUrl;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) loadFile(f);
            }}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="btn-forest inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold"
          >
            <Upload size={14} />
            <span>{srcUrl ? "Replace image" : "Choose image"}</span>
          </button>
        </div>

        <button
          type="button"
          disabled={!srcUrl}
          onClick={exportResized}
          className="btn-azure inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold disabled:opacity-45"
        >
          <Download size={14} />
          <span>Export {targetW} × {targetH} PNG</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-3xl bg-[var(--bg-soft)] p-4">
          <label htmlFor="resize-w" className="block text-xs font-semibold text-[var(--fg-muted)]">
            Width (px)
          </label>
          <input
            id="resize-w"
            type="number"
            min={1}
            max={8192}
            value={targetW}
            onChange={(e) => updateWidth(Number(e.target.value) || 1)}
            className="font-mono-tech mt-2 min-h-[40px] w-full rounded-full bg-[var(--bg-surface)] px-4 text-sm font-bold"
          />
        </div>
        <div className="rounded-3xl bg-[var(--bg-soft)] p-4">
          <label htmlFor="resize-h" className="block text-xs font-semibold text-[var(--fg-muted)]">
            Height (px)
          </label>
          <input
            id="resize-h"
            type="number"
            min={1}
            max={8192}
            value={targetH}
            onChange={(e) => setTargetH(Math.max(1, Number(e.target.value) || 1))}
            className="font-mono-tech mt-2 min-h-[40px] w-full rounded-full bg-[var(--bg-surface)] px-4 text-sm font-bold"
          />
        </div>
        <label className="flex cursor-pointer items-center gap-3 rounded-3xl bg-[var(--bg-soft)] p-4 text-sm font-semibold">
          <input
            type="checkbox"
            checked={lockAspect}
            onChange={(e) => setLockAspect(e.target.checked)}
            className="accent-studio-control h-4 w-4"
          />
          <span>Lock aspect ratio</span>
        </label>
      </div>

      {natural.w > 0 && (
        <p className="font-mono-tech text-xs text-[var(--fg-muted)]">
          Source: {fileName} ({natural.w} × {natural.h} px)
        </p>
      )}
    </div>
  );
}
