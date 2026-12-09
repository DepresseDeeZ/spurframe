"use client";

import React, { useCallback, useState } from "react";
import {
  NumberField,
  OutputStats,
  PillGroup,
  PreviewFrame,
  StudioLayout,
  StudioToolbar,
  useImageStudio,
  type StudioFormat,
} from "./kit";

/**
 * Compresses an image to fit under a specific KB target (e.g. "under 200 KB for passport upload").
 * Binary-searches quality percentage and, if needed, scales down dimensions.
 */
export function TargetSizeCompressTool() {
  const studio = useImageStudio("image/*");
  const { img, width, height, render, file } = studio;
  const [targetKb, setTargetKb] = useState(200);
  const [format, setFormat] = useState<StudioFormat>("image/webp");
  const [searching, setSearching] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);

  const runCompress = useCallback(async () => {
    if (!img || !width || !height) return;
    const targetBytes = targetKb * 1024;
    setSearching(true);
    setSummary("Searching optimal quality settings...");
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      studio.setError("Canvas unavailable.");
      setSearching(false);
      return;
    }
    const source = img;

    // Phase 1: Binary-search quality [0.10 .. 0.95] at full resolution.
    let bestBlob: Blob | null = null;
    let bestQ = 0.8;
    let bestScale = 1;
    let low = 0.05;
    let high = 0.95;

    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(source, 0, 0);

    for (let i = 0; i < 7; i++) {
      const q = (low + high) / 2;
      const b = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, format, q));
      if (!b) break;
      if (b.size <= targetBytes) {
        bestBlob = b;
        bestQ = q;
        low = q; // Try higher quality
      } else {
        high = q; // Overshot; dial back
      }
    }

    // Phase 2: If even quality=0.05 is over budget, scale down resolution until it fits.
    if (!bestBlob) {
      let scale = 0.9;
      while (scale > 0.1) {
        const sw = Math.max(1, Math.round(width * scale));
        const sh = Math.max(1, Math.round(height * scale));
        canvas.width = sw;
        canvas.height = sh;
        ctx.drawImage(source, 0, 0, sw, sh);
        const b = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, format, 0.65));
        if (b && b.size <= targetBytes) {
          bestBlob = b;
          bestQ = 0.65;
          bestScale = scale;
          break;
        }
        scale -= 0.1;
      }
    }

    setSearching(false);
    if (!bestBlob) {
      studio.setError(`Target of ${targetKb} KB is too small for this image.`);
      setSummary(null);
      return;
    }

    const sw = Math.max(1, Math.round(width * bestScale));
    const sh = Math.max(1, Math.round(height * bestScale));
    setSummary(
      `Fitted at ${Math.round(bestQ * 100)}% quality${bestScale < 1 ? ` (${sw} × ${sh} px)` : ""}`,
    );

    render(
      (c, w, h) => {
        c.drawImage(source, 0, 0, w, h);
      },
      {
        width: sw,
        height: sh,
        format,
        quality: bestQ,
        suffix: `-under-${targetKb}kb`,
      },
    );
  }, [img, width, height, targetKb, format, render, studio]);

  return (
    <StudioLayout
      toolbar={<StudioToolbar studio={studio} />}
      stats={<OutputStats sourceBytes={file?.size} output={studio.output} rendering={searching || studio.rendering} />}
      controls={
        <>
          <NumberField id="target-kb" label="Target size (KB)" value={targetKb} onChange={setTargetKb} min={10} max={100_000} hint="Forms capping uploads at 'under 200 KB' or 'under 500 KB'." />
          <PillGroup
            label="Format"
            value={format}
            onChange={setFormat}
            options={[
              { label: "WebP", value: "image/webp" },
              { label: "JPEG", value: "image/jpeg" },
            ]}
          />
          <button
            type="button"
            disabled={!img || searching}
            onClick={() => void runCompress()}
            className="btn-forest inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
          >
            <span>{searching ? "Searching quality..." : `Compress under ${targetKb} KB`}</span>
          </button>
        </>
      }
      preview={
        <PreviewFrame
          src={studio.output?.url ?? studio.url}
          alt="compressed result"
          emptyBody="Load an image and set a target KB ceiling — quality and dimensions are auto-tuned to land just under."
          error={studio.error}
          caption={summary}
        />
      }
    />
  );
}
