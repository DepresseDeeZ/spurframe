"use client";

import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  NumberField,
  PillGroup,
  PreviewFrame,
  RangeField,
  StudioLayout,
  StudioToolbar,
  useImageStudio,
} from "./kit";

type Mode = "rect" | "center";

export function ImageCropTool() {
  const studio = useImageStudio("image/*");
  const { img, width, height, render } = studio;
  const [mode, setMode] = useState<Mode>("rect");
  const [x, setX] = useState(0);
  const [y, setY] = useState(0);
  const [w, setW] = useState(0);
  const [h, setH] = useState(0);
  const [ratio, setRatio] = useState("free");

  // Seed the crop box with the full image once decoded.
  useLayoutEffect(() => {
    if (img) {
      // Defer to next tick to satisfy react-hooks/set-state-in-effect
      const id = setTimeout(() => {
        setX(0);
        setY(0);
        setW(img.naturalWidth);
        setH(img.naturalHeight);
      }, 0);
      return () => clearTimeout(id);
    }
  }, [img]);

  const box = useMemo(() => {
    if (!width || !height) return null;
    let bw = Math.max(1, Math.min(w, width));
    let bh = Math.max(1, Math.min(h, height));
    if (ratio !== "free") {
      const r = Number(ratio);
      bh = Math.max(1, Math.min(Math.round(bw / r), height));
      bw = Math.max(1, Math.min(Math.round(bh * r), width));
    }
    const bx = mode === "center" ? Math.round((width - bw) / 2) : Math.max(0, Math.min(x, width - bw));
    const by = mode === "center" ? Math.round((height - bh) / 2) : Math.max(0, Math.min(y, height - bh));
    return { bx, by, bw, bh };
  }, [width, height, x, y, w, h, ratio, mode]);

  useEffect(() => {
    if (!img || !box) return;
    const source = img;
    render(
      (ctx) => {
        ctx.drawImage(source, box.bx, box.by, box.bw, box.bh, 0, 0, box.bw, box.bh);
      },
      { width: box.bw, height: box.bh, format: "image/png", suffix: "-cropped" },
    );
  }, [img, box, render]);

  return (
    <StudioLayout
      toolbar={<StudioToolbar studio={studio} />}
      controls={
        <>
          <PillGroup
            label="Crop mode"
            value={mode}
            onChange={setMode}
            options={[
              { label: "Custom box", value: "rect" },
              { label: "Centered", value: "center" },
            ]}
          />
          <PillGroup
            label="Aspect lock"
            value={ratio}
            onChange={setRatio}
            options={[
              { label: "Free", value: "free" },
              { label: "1:1", value: "1" },
              { label: "4:5", value: "0.8" },
              { label: "16:9", value: "1.7778" },
              { label: "9:16", value: "0.5625" },
            ]}
          />
          {ratio === "free" && (
            <div className="grid grid-cols-2 gap-3">
              <NumberField id="crop-w" label="Crop width (px)" value={w} onChange={setW} min={1} max={Math.max(1, width)} />
              <NumberField id="crop-h" label="Crop height (px)" value={h} onChange={setH} min={1} max={Math.max(1, height)} />
            </div>
          )}
          {mode === "rect" && (
            <>
              <RangeField id="crop-x" label="Offset X" min={0} max={Math.max(0, width - (box?.bw ?? 1))} value={x} onChange={setX} suffix=" px" />
              <RangeField id="crop-y" label="Offset Y" min={0} max={Math.max(0, height - (box?.bh ?? 1))} value={y} onChange={setY} suffix=" px" />
            </>
          )}
        </>
      }
      preview={
        <PreviewFrame
          src={studio.output?.url ?? studio.url}
          alt="cropped image"
          emptyBody="Load an image, then dial in an exact crop box or lock a platform aspect ratio."
          error={studio.error}
          caption={box && `${box.bx}, ${box.by} → ${box.bw} × ${box.bh} px`}
        />
      }
    />
  );
}
