"use client";

import React, { useEffect, useState } from "react";
import {
  ColorField,
  PillGroup,
  PreviewFrame,
  RangeField,
  StudioLayout,
  StudioToolbar,
  TextField,
  useImageStudio,
} from "./kit";

type Pos = "bottom-right" | "bottom-left" | "top-right" | "top-left" | "center";

export function WatermarkTool() {
  const studio = useImageStudio("image/*");
  const { img, width, height, render } = studio;
  const [text, setText] = useState("© SPURFRAME");
  const [pos, setPos] = useState<Pos>("bottom-right");
  const [color, setColor] = useState("#FFFFFF");
  const [opacity, setOpacity] = useState(80);
  const [sizePct, setSizePct] = useState(5);

  useEffect(() => {
    if (!img || !width || !height || !text.trim()) return;
    const source = img;
    render(
      (ctx, w, h) => {
        ctx.drawImage(source, 0, 0, w, h);
        const fontPx = Math.max(12, Math.round((Math.min(w, h) * sizePct) / 100));
        ctx.font = `700 ${fontPx}px "Plus Jakarta Sans", "Manrope", system-ui, sans-serif`;
        ctx.fillStyle = color;
        ctx.globalAlpha = opacity / 100;
        ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
        ctx.shadowBlur = 6;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;

        const metrics = ctx.measureText(text);
        const pad = Math.round(fontPx * 0.8);
        let x = pad;
        let y = fontPx + pad;

        if (pos === "bottom-right") {
          x = w - metrics.width - pad;
          y = h - pad;
        } else if (pos === "bottom-left") {
          x = pad;
          y = h - pad;
        } else if (pos === "top-right") {
          x = w - metrics.width - pad;
          y = fontPx + pad;
        } else if (pos === "center") {
          x = (w - metrics.width) / 2;
          y = h / 2;
        }
        ctx.fillText(text, x, y);
      },
      { width, height, format: "image/png", suffix: "-watermarked" },
    );
  }, [img, width, height, text, pos, color, opacity, sizePct, render]);

  return (
    <StudioLayout
      toolbar={<StudioToolbar studio={studio} />}
      controls={
        <>
          <TextField id="wm-text" label="Watermark text" value={text} onChange={setText} placeholder="© Your Name" />
          <PillGroup
            label="Position"
            value={pos}
            onChange={setPos}
            options={[
              { label: "Bottom Right", value: "bottom-right" },
              { label: "Bottom Left", value: "bottom-left" },
              { label: "Top Right", value: "top-right" },
              { label: "Center", value: "center" },
            ]}
          />
          <RangeField id="wm-size" label="Font scale" min={2} max={16} value={sizePct} onChange={setSizePct} suffix="%" />
          <RangeField id="wm-opacity" label="Opacity" min={10} max={100} value={opacity} onChange={setOpacity} suffix="%" />
          <ColorField id="wm-color" label="Ink color" value={color} onChange={setColor} />
        </>
      }
      preview={
        <PreviewFrame
          src={studio.output?.url ?? studio.url}
          alt="watermarked image"
          emptyBody="Load an image to stamp crisp text watermarks with drop shadows entirely in your browser."
          error={studio.error}
        />
      }
    />
  );
}
