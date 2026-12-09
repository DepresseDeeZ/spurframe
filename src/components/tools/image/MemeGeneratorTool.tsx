"use client";

import React, { useEffect, useState } from "react";
import {
  ColorField,
  NumberField,
  PreviewFrame,
  RangeField,
  StudioLayout,
  StudioToolbar,
  TextField,
  ToggleField,
  useImageStudio,
} from "./kit";

export function MemeGeneratorTool() {
  const studio = useImageStudio("image/*");
  const { img, width, height, render } = studio;
  const [top, setTop] = useState("");
  const [bottom, setBottom] = useState("");
  const [fontSize, setFontSize] = useState(4);
  const [color, setColor] = useState("#FFFFFF");
  const [stroke, setStroke] = useState("#000000");
  const [strokeWidth, setStrokeWidth] = useState(6);
  const [contain, setContain] = useState(false);
  const [pad, setPad] = useState(64);

  useEffect(() => {
    if (!img) return;
    const source = img;
    const fontPx = Math.max(14, Math.round((Math.min(width, height) * fontSize) / 100));
    const strokePx = Math.max(1, Math.round(fontPx / 8));

    render(
      (ctx, w, h) => {
        ctx.drawImage(source, 0, 0, w, h);
        ctx.font = `800 ${fontPx}px "Plus Jakarta Sans", "Manrope", system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = color;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = strokePx;
        ctx.lineJoin = "round";

        function drawLine(text: string, y: number) {
          if (!text.trim()) return;
          ctx.strokeText(text, w / 2, y);
          ctx.fillText(text, w / 2, y);
        }

        const topY = fontPx + fontPx * 0.6;
        const bottomY = h - fontPx * 0.6;
        drawLine(top, topY);
        drawLine(bottom, bottomY);
      },
      {
        width: contain ? width + pad * 2 : width,
        height: contain ? height + pad * 2 : height,
        format: "image/png",
        suffix: "-meme",
      },
    );
  }, [img, width, height, top, bottom, fontSize, color, stroke, strokeWidth, contain, pad, render]);

  return (
    <StudioLayout
      toolbar={<StudioToolbar studio={studio} />}
      controls={
        <>
          <TextField id="meme-top" label="Top text" value={top} onChange={setTop} placeholder="TOP TEXT" />
          <TextField id="meme-bottom" label="Bottom text" value={bottom} onChange={setBottom} placeholder="BOTTOM TEXT" />
          <RangeField id="meme-size" label="Font scale" min={2} max={12} value={fontSize} onChange={setFontSize} suffix="%" />
          <RangeField id="meme-stroke" label="Stroke width" min={1} max={16} value={strokeWidth} onChange={setStrokeWidth} suffix=" px" />
          <ColorField id="meme-fill" label="Fill color" value={color} onChange={setColor} />
          <ColorField id="meme-stroke" label="Stroke color" value={stroke} onChange={setStroke} />
          <ToggleField
            id="meme-contain"
            label="Add caption padding (expands canvas)"
            checked={contain}
            onChange={setContain}
            hint="Adds breathing room above/below so text never covers the image."
          />
          {contain && (
            <NumberField id="meme-pad" label="Caption padding (px)" value={pad} onChange={setPad} min={16} max={256} />
          )}
        </>
      }
      preview={
        <PreviewFrame
          src={studio.output?.url ?? studio.url}
          alt="meme image"
          emptyBody="Load an image to caption it with bold Impact-style text, stroke, and shadow — all rendered locally."
          error={studio.error}
        />
      }
    />
  );
}
