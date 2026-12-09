"use client";

import React, { useEffect, useState } from "react";
import {
  ColorField,
  NumberField,
  PillGroup,
  PreviewFrame,
  StudioLayout,
  StudioToolbar,
  useImageStudio,
} from "./kit";

type Style = "solid" | "double" | "dashed";

export function ImageBorderTool() {
  const studio = useImageStudio("image/*");
  const { img, width, height, render } = studio;
  const [thickness, setThickness] = useState(24);
  const [color, setColor] = useState("#0A291C");
  const [style, setStyle] = useState<Style>("solid");
  const [innerGap, setInnerGap] = useState(8);

  useEffect(() => {
    if (!img) return;
    const source = img;
    const gap = style === "double" ? innerGap : 0;
    const outW = width + (thickness + gap) * 2;
    const outH = height + (thickness + gap) * 2;
    render(
      (ctx) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, outW, outH);
        ctx.drawImage(source, thickness + gap, thickness + gap, width, height);

        if (style === "double") {
          ctx.clearRect(thickness, thickness, width + gap * 2, height + gap * 2);
          ctx.fillStyle = color;
          ctx.fillRect(thickness, thickness, width + gap * 2, gap);
          ctx.fillRect(thickness, thickness + height + gap, width + gap * 2, gap);
          ctx.fillRect(thickness, thickness, gap, height + gap * 2);
          ctx.fillRect(thickness + width + gap, thickness, gap, height + gap * 2);
        } else if (style === "dashed") {
          // Punch transparent notches along the inner edge for a ticket-stub feel.
          ctx.save();
          ctx.globalCompositeOperation = "destination-out";
          const dash = Math.max(6, thickness);
          const step = dash * 2;
          for (let px = thickness + gap; px < outW - thickness - gap; px += step) {
            ctx.fillRect(px, thickness + gap, dash, thickness);
            ctx.fillRect(px, outH - thickness - gap, dash, thickness);
          }
          for (let py = thickness + gap; py < outH - thickness - gap; py += step) {
            ctx.fillRect(thickness + gap, py, thickness, dash);
            ctx.fillRect(outW - thickness - gap, py, thickness, dash);
          }
          ctx.restore();
        }
      },
      { width: outW, height: outH, format: "image/png", suffix: "-bordered" },
    );
  }, [img, width, height, thickness, color, style, innerGap, render]);

  return (
    <StudioLayout
      toolbar={<StudioToolbar studio={studio} />}
      controls={
        <>
          <PillGroup
            label="Border style"
            value={style}
            onChange={setStyle}
            options={[
              { label: "Solid", value: "solid" },
              { label: "Double", value: "double" },
              { label: "Dashed", value: "dashed" },
            ]}
          />
          <NumberField id="border-thickness" label="Thickness (px)" value={thickness} onChange={setThickness} min={1} max={512} />
          {style === "double" && (
            <NumberField id="border-gap" label="Gap between rules (px)" value={innerGap} onChange={setInnerGap} min={2} max={64} />
          )}
          <ColorField id="border-color" label="Border color" value={color} onChange={setColor} />
        </>
      }
      preview={
        <PreviewFrame
          src={studio.output?.url ?? studio.url}
          alt="framed image"
          emptyBody="Load an image to frame it with a solid, double, or dashed border in any color."
          error={studio.error}
          checkered={style === "dashed"}
        />
      }
    />
  );
}
