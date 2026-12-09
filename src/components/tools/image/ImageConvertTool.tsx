"use client";

import React, { useEffect, useMemo, useState } from "react";

import {
  OutputStats,
  PillGroup,
  PreviewFrame,
  RangeField,
  StudioLayout,
  StudioToolbar,
  ToggleField,
  useImageStudio,
  type StudioFormat,
} from "./kit";

export function ImageConvertTool() {
  const studio = useImageStudio("image/*");
  const { img, width, height, render, file } = studio;
  const [format, setFormat] = useState<StudioFormat>("image/webp");
  const [quality, setQuality] = useState(90);
  const [flatten, setFlatten] = useState(true);

  const label = useMemo(
    () => ({ "image/webp": "WebP", "image/jpeg": "JPEG", "image/png": "PNG" })[format],
    [format],
  );

  useEffect(() => {
    if (!img || !width) return;
    const source = img;
    const needsBackground = format === "image/jpeg" && flatten;
    render(
      (ctx, w, h) => {
        ctx.drawImage(source, 0, 0, w, h);
      },
      {
        width,
        height,
        format,
        quality: quality / 100,
        background: needsBackground ? "#FFFFFF" : undefined,
        suffix: `-${label.toLowerCase()}`,
      },
    );
  }, [img, width, height, format, quality, flatten, label, render]);

  return (
    <StudioLayout
      toolbar={<StudioToolbar studio={studio} />}
      stats={<OutputStats sourceBytes={file?.size} output={studio.output} rendering={studio.rendering} />}
      controls={
        <>
          <PillGroup
            label="Target format"
            value={format}
            onChange={setFormat}
            options={[
              { label: "WebP", value: "image/webp" },
              { label: "JPEG", value: "image/jpeg" },
              { label: "PNG", value: "image/png" },
            ]}
          />
          <RangeField
            id="convert-quality"
            label="Quality"
            min={10}
            max={100}
            value={quality}
            onChange={setQuality}
            suffix="%"
            disabled={format === "image/png"}
            hint={format === "image/png" ? "PNG is lossless — switch to WebP or JPEG to tune size." : undefined}
          />
          {format === "image/jpeg" && (
            <ToggleField
              id="convert-flatten"
              label="Flatten transparency onto white"
              checked={flatten}
              onChange={setFlatten}
              hint="JPEG cannot store alpha, so transparent areas become white."
            />
          )}
        </>
      }
      preview={
        <PreviewFrame
          src={studio.output?.url ?? studio.url}
          alt={`${label} conversion result`}
          emptyBody="Load any image to re-encode it as WebP, JPEG, or PNG without a byte leaving your device."
          error={studio.error}
          caption={width ? `${width} × ${height} px → ${label}` : undefined}
        />
      }
    />
  );
}
