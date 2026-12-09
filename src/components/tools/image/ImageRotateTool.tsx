"use client";

import React, { useEffect, useState } from "react";
import {
  NumberField,
  PillGroup,
  PreviewFrame,
  StudioLayout,
  StudioToolbar,
  ToggleField,
  useImageStudio,
} from "./kit";

type Turn = "0" | "90" | "180" | "270" | "fine";

export function ImageRotateTool() {
  const studio = useImageStudio("image/*");
  const { img, width, height, render } = studio;
  const [turn, setTurn] = useState<Turn>("90");
  const [fine, setFine] = useState(15);
  const [expand, setExpand] = useState(true);

  useEffect(() => {
    if (!img) return;
    const source = img;
    const base = turn === "fine" ? fine : Number(turn);
    const rad = (base * Math.PI) / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    const outW = expand
      ? Math.max(1, Math.round(width * cos + height * sin))
      : width;
    const outH = expand
      ? Math.max(1, Math.round(width * sin + height * cos))
      : height;
    render(
      (ctx) => {
        ctx.translate(outW / 2, outH / 2);
        ctx.rotate(rad);
        ctx.drawImage(source, -width / 2, -height / 2, width, height);
      },
      { width: outW, height: outH, format: "image/png", suffix: "-rotated" },
    );
  }, [img, turn, fine, expand, width, height, render]);

  return (
    <StudioLayout
      toolbar={<StudioToolbar studio={studio} />}
      controls={
        <>
          <PillGroup
            label="Rotation"
            value={turn}
            onChange={setTurn}
            options={[
              { label: "90°", value: "90" },
              { label: "180°", value: "180" },
              { label: "270°", value: "270" },
              { label: "Fine", value: "fine" },
            ]}
          />
          {turn === "fine" && (
            <NumberField id="rotate-fine" label="Angle (degrees)" value={fine} onChange={setFine} min={-180} max={180} hint="Straighten tilted horizons from -180° to 180°." />
          )}
          <ToggleField
            id="rotate-expand"
            label="Expand canvas so corners are never clipped"
            checked={expand}
            onChange={setExpand}
          />
        </>
      }
      preview={
        <PreviewFrame
          src={studio.output?.url ?? studio.url}
          alt="rotated image"
          emptyBody="Load an image to rotate it by exact quarters or a fine angle, losslessly via PNG."
          error={studio.error}
        />
      }
    />
  );
}
