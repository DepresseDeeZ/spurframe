"use client";

import React, { useEffect, useMemo, useState } from "react";
import { getFilterSpec, filterDefaults } from "@/lib/tools/image-filters";
import {
  ColorField,
  OutputStats,
  PreviewFrame,
  RangeField,
  StudioLayout,
  StudioToolbar,
  useImageStudio,
} from "./kit";

// Browsers cap canvas area (~16.7M px on iOS Safari); larger photos are scaled to fit.
const MAX_PIXELS = 16_000_000;

export function ImageFilterTool({ slug }: { slug: string }) {
  const spec = useMemo(() => getFilterSpec(slug), [slug]);
  const studio = useImageStudio("image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp");
  const { img, file, width, height, render, error, output, rendering } = studio;

  const [params, setParams] = useState(() => (spec ? filterDefaults(spec) : {}));
  const [debounced, setDebounced] = useState(params);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(params), 140);
    return () => clearTimeout(t);
  }, [params]);

  const target = useMemo(() => {
    if (!width || !height) return null;
    const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (width * height)));
    return {
      w: Math.max(1, Math.round(width * scale)),
      h: Math.max(1, Math.round(height * scale)),
      scaled: scale < 1,
    };
  }, [width, height]);

  useEffect(() => {
    if (!spec || !img || !target) return;
    const source = img;
    render(
      (ctx, w, h) => {
        ctx.drawImage(source, 0, 0, w, h);
        const frame = ctx.getImageData(0, 0, w, h);
        spec.apply(frame.data, w, h, debounced);
        ctx.putImageData(frame, 0, 0);
      },
      { width: target.w, height: target.h, format: "image/png", suffix: `-${slug}` },
    );
  }, [spec, img, target, debounced, render, slug]);

  if (!spec) {
    return (
      <div className="rounded-3xl bg-[var(--bg-soft)] p-6 text-sm text-[var(--accent-crimson)]">
        Filter definition not found for &ldquo;{slug}&rdquo;.
      </div>
    );
  }

  const setParam = (key: string, value: number | string) =>
    setParams((prev) => ({ ...prev, [key]: value }));

  return (
    <StudioLayout
      toolbar={<StudioToolbar studio={studio} />}
      stats={
        target ? (
          <OutputStats
            sourceBytes={file?.size}
            output={output}
            rendering={rendering}
          />
        ) : null
      }
      controls={
        <>
          {spec.controls.length === 0 && (
            <p className="text-sm text-[var(--fg-muted)]">
              One-tap effect — load an image and download the result.
            </p>
          )}
          {spec.controls.map((c) =>
            c.type === "range" ? (
              <RangeField
                key={c.key}
                id={`${slug}-${c.key}`}
                label={c.label}
                min={c.min ?? 0}
                max={c.max ?? 100}
                step={c.step ?? 1}
                suffix={c.suffix ?? ""}
                value={typeof params[c.key] === "number" ? (params[c.key] as number) : (typeof c.initial === "number" ? c.initial : 0)}
                onChange={(v) => setParam(c.key, v)}
                hint={c.hint}
              />
            ) : (
              <ColorField
                key={c.key}
                id={`${slug}-${c.key}`}
                label={c.label}
                value={typeof params[c.key] === "string" ? (params[c.key] as string) : String(c.initial)}
                onChange={(v) => setParam(c.key, v)}
              />
            ),
          )}
        </>
      }
      preview={
        <PreviewFrame
          src={output?.url ?? studio.url}
          alt={file ? `${spec.name} result for ${file.name}` : "filtered image"}
          emptyBody={`Load a JPEG, PNG, or WebP file to preview ${spec.name.toLowerCase()} applied entirely on this device.`}
          error={error}
          caption={
            target && (
              <span>
                {target.w} × {target.h} px
                {target.scaled && " (capped at 16M px canvas)"}
              </span>
            )
          }
        />
      }
    />
  );
}
