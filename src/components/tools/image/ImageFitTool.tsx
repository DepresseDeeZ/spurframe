"use client";

import React, { useEffect, useMemo, useState } from "react";
import { fitCover } from "@/lib/tools/image-utils";
import {
  NumberField,
  PillGroup,
  PreviewFrame,
  StudioLayout,
  StudioToolbar,
  useImageStudio,
} from "./kit";

type Focus = "center" | "top" | "bottom" | "left" | "right";

const FOCUS_OFFSET: Record<Focus, number> = { center: 0.5, top: 0, bottom: 1, left: 0, right: 1 };

/**
 * Target-size resizer: scale then centre-crop to hit exact pixels without distortion.
 * This is the tool people reach for when a platform demands "exactly 1200 x 628".
 */
export function ImageFitTool() {
  const studio = useImageStudio("image/*");
  const { img, width, height, render } = studio;
  const [targetW, setTargetW] = useState(1200);
  const [targetH, setTargetH] = useState(628);
  const [focus, setFocus] = useState<Focus>("center");
  const [contain, setContain] = useState(false);
  const [background, setBackground] = useState("#FFFFFF");

  const plan = useMemo(() => {
    if (!width || !height) return null;
    if (contain) {
      const s = Math.min(targetW / width, targetH / height);
      const w = Math.max(1, Math.round(width * s));
      const h = Math.max(1, Math.round(height * s));
      return { mode: "contain" as const, w, h, ox: Math.round((targetW - w) / 2), oy: Math.round((targetH - h) / 2) };
    }
    const cover = fitCover(width, height, targetW, targetH);
    const ox = Math.round((cover.w - targetW) * FOCUS_OFFSET[focus]);
    const oy = Math.round((cover.h - targetH) * FOCUS_OFFSET[focus]);
    return { mode: "cover" as const, w: cover.w, h: cover.h, ox, oy };
  }, [width, height, targetW, targetH, focus, contain]);

  useEffect(() => {
    if (!img || !plan) return;
    const source = img;
    render(
      plan.mode === "contain"
        ? (ctx) => {
            ctx.drawImage(source, plan.ox, plan.oy, plan.w, plan.h);
          }
        : (ctx) => {
            ctx.drawImage(source, -plan.ox, -plan.oy, plan.w, plan.h);
          },
      {
        width: targetW,
        height: targetH,
        format: "image/jpeg",
        quality: 0.92,
        background: contain ? background : undefined,
        suffix: `-${targetW}x${targetH}`,
      },
    );
  }, [img, plan, targetW, targetH, contain, background, render]);

  return (
    <StudioLayout
      toolbar={<StudioToolbar studio={studio} />}
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <NumberField id="fit-w" label="Exact width (px)" value={targetW} onChange={setTargetW} min={1} max={8192} />
            <NumberField id="fit-h" label="Exact height (px)" value={targetH} onChange={setTargetH} min={1} max={8192} />
          </div>
          <PillGroup
            label="Fit method"
            value={contain ? "contain" : "cover"}
            onChange={(v) => setContain(v === "contain")}
            options={[
              { label: "Crop to fill", value: "cover" },
              { label: "Fit inside", value: "contain" },
            ]}
          />
          {contain ? (
            <div>
              <label htmlFor="fit-bg" className="block text-sm font-semibold text-[var(--fg-primary)]">
                Matte color
              </label>
              <input id="fit-bg" type="color" value={background} onChange={(e) => setBackground(e.target.value)} className="accent-studio-control mt-2 h-[42px] w-[64px] cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] p-1" />
            </div>
          ) : (
            <PillGroup
              label="Crop focus"
              value={focus}
              onChange={setFocus}
              options={[
                { label: "Center", value: "center" },
                { label: "Top", value: "top" },
                { label: "Bottom", value: "bottom" },
                { label: "Left", value: "left" },
                { label: "Right", value: "right" },
              ]}
            />
          )}
        </>
      }
      preview={
        <PreviewFrame
          src={studio.output?.url ?? studio.url}
          alt="resized image"
          emptyBody="Load an image and force it to exact pixel dimensions without stretching — ideal for OG cards and ad specs."
          error={studio.error}
          caption={`Output ${targetW} × ${targetH} px`}
        />
      }
    />
  );
}
