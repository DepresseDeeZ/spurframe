"use client";

import React, { useEffect, useMemo, useState } from "react";
import { roundedRectPath } from "@/lib/tools/image-utils";
import {
  NumberField,
  PreviewFrame,
  RangeField,
  StudioLayout,
  StudioToolbar,
  ToggleField,
  useImageStudio,
} from "./kit";

export function RoundCornersTool({ slug = "round-corners" }: { slug?: string }) {
  const circleByDefault = slug === "circle-avatar";
  const studio = useImageStudio("image/*");
  const { img, width, height, render } = studio;
  const [radius, setRadius] = useState(48);
  const [circle, setCircle] = useState(circleByDefault);
  const [outputW, setOutputW] = useState(0);

  useEffect(() => {
    if (img) {
      // Defer to next tick to satisfy react-hooks/set-state-in-effect
      const id = setTimeout(() => setOutputW(Math.min(img.naturalWidth, 1200)), 0);
      return () => clearTimeout(id);
    }
  }, [img]);

  const scale = useMemo(() => (width && outputW ? outputW / width : 1), [width, outputW]);
  const outW = Math.max(1, Math.round(width * scale));
  const outH = Math.max(1, Math.round(height * scale));
  const effRadius = circle ? Math.round(Math.min(outW, outH) / 2) : radius;

  useEffect(() => {
    if (!img || !outputW) return;
    const source = img;
    render(
      (ctx, w, h) => {
        roundedRectPath(ctx, 0, 0, w, h, circle ? Math.min(w, h) / 2 : effRadius);
        ctx.clip();
        ctx.drawImage(source, 0, 0, w, h);
      },
      { width: outW, height: outH, format: "image/png", suffix: circle ? "-avatar" : "-rounded" },
    );
  }, [img, outW, outH, effRadius, circle, outputW, render]);

  return (
    <StudioLayout
      toolbar={<StudioToolbar studio={studio} />}
      controls={
        <>
          <ToggleField
            id="round-circle"
            label={circleByDefault ? "Circular avatar crop" : "Circle crop (radius = half the short side)"}
            checked={circle}
            onChange={setCircle}
          />
          {!circle && (
            <RangeField id="round-radius" label="Corner radius" min={0} max={512} value={radius} onChange={setRadius} suffix=" px" />
          )}
          <NumberField
            id="round-out"
            label="Output width (px)"
            value={outputW || 0}
            onChange={setOutputW}
            min={16}
            max={4096}
            hint="Profile pictures export fastest at 400–800 px."
          />
        </>
      }
      preview={
        <PreviewFrame
          src={studio.output?.url ?? studio.url}
          alt={circle ? "circular avatar" : "rounded image"}
          emptyBody="Load an image to round its corners or cut a perfect circular avatar with alpha preserved."
          error={studio.error}
          checkered
          caption={`${outW || "—"} × ${outH || "—"} px${circle ? "" : ` · r=${effRadius}`}`}
        />
      }
    />
  );
}
