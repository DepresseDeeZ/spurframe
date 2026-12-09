"use client";

import React, { useEffect, useState } from "react";
import {
  ColorField,
  NumberField,
  PreviewFrame,
  StudioLayout,
  StudioToolbar,
  ToggleField,
  useImageStudio,
} from "./kit";

export function ImagePadTool() {
  const studio = useImageStudio("image/*");
  const { img, width, height, render } = studio;
  const [pad, setPad] = useState(64);
  const [color, setColor] = useState("#FCFCFA");
  const [transparent, setTransparent] = useState(false);

  useEffect(() => {
    if (!img) return;
    const source = img;
    const outW = width + pad * 2;
    const outH = height + pad * 2;
    render(
      (ctx) => {
        ctx.drawImage(source, pad, pad, width, height);
      },
      {
        width: outW,
        height: outH,
        format: "image/png",
        background: transparent ? undefined : color,
        suffix: "-padded",
      },
    );
  }, [img, pad, color, transparent, width, height, render]);

  return (
    <StudioLayout
      toolbar={<StudioToolbar studio={studio} />}
      controls={
        <>
          <NumberField id="pad-px" label="Padding (px on each side)" value={pad} onChange={setPad} min={0} max={2048} />
          <ToggleField id="pad-transparent" label="Keep padding transparent (PNG)" checked={transparent} onChange={setTransparent} />
          {!transparent && <ColorField id="pad-color" label="Background color" value={color} onChange={setColor} />}
        </>
      }
      preview={
        <PreviewFrame
          src={studio.output?.url ?? studio.url}
          alt="padded image"
          emptyBody="Load an image to add even breathing room around it — perfect for marketplace listings."
          error={studio.error}
          checkered={transparent}
        />
      }
    />
  );
}
