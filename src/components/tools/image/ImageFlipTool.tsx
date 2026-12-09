"use client";

import React, { useEffect, useState } from "react";
import {
  PillGroup,
  PreviewFrame,
  StudioLayout,
  StudioToolbar,
  useImageStudio,
} from "./kit";

type Axis = "horizontal" | "vertical" | "both";

export function ImageFlipTool() {
  const studio = useImageStudio("image/*");
  const { img, width, height, render } = studio;
  const [axis, setAxis] = useState<Axis>("horizontal");

  useEffect(() => {
    if (!img) return;
    const source = img;
    const sx = axis === "horizontal" || axis === "both" ? -1 : 1;
    const sy = axis === "vertical" || axis === "both" ? -1 : 1;
    render(
      (ctx) => {
        ctx.scale(sx, sy);
        ctx.drawImage(source, sx < 0 ? -width : 0, sy < 0 ? -height : 0, width, height);
      },
      { width, height, format: "image/png", suffix: "-flipped" },
    );
  }, [img, axis, width, height, render]);

  return (
    <StudioLayout
      toolbar={<StudioToolbar studio={studio} />}
      controls={
        <PillGroup
          label="Mirror axis"
          value={axis}
          onChange={setAxis}
          options={[
            { label: "Horizontal", value: "horizontal" },
            { label: "Vertical", value: "vertical" },
            { label: "Both", value: "both" },
          ]}
        />
      }
      preview={
        <PreviewFrame
          src={studio.output?.url ?? studio.url}
          alt="mirrored image"
          emptyBody="Load an image to mirror it horizontally, vertically, or point-symmetric."
          error={studio.error}
        />
      }
    />
  );
}
