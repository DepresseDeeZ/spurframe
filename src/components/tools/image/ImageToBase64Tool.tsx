"use client";

import React, { useEffect, useState } from "react";
import { Copy } from "lucide-react";
import { buildDataUrl } from "@/lib/tools/image-utils";
import { PillGroup, PreviewFrame, StudioLayout, StudioToolbar, useImageStudio } from "./kit";

type Mode = "data-url" | "base64";

export function ImageToBase64Tool() {
  const studio = useImageStudio("image/*");
  const { file } = studio;
  const [mode, setMode] = useState<Mode>("data-url");
  const [value, setValue] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!file) {
      // Defer to next tick to satisfy react-hooks/set-state-in-effect
      const id = setTimeout(() => setValue(""), 0);
      return () => clearTimeout(id);
    }
    let cancelled = false;
    void buildDataUrl(file).then((dataUrl) => {
      if (cancelled) return;
      // Defer to next tick to satisfy react-hooks/set-state-in-effect
      const id = setTimeout(() => setValue(mode === "data-url" ? dataUrl : dataUrl.slice(dataUrl.indexOf(",") + 1)), 0);
      return () => clearTimeout(id);
    });
    return () => {
      cancelled = true;
    };
  }, [file, mode]);

  async function copy() {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked; the textarea stays selectable */
    }
  }

  return (
    <StudioLayout
      toolbar={<StudioToolbar studio={studio} />}
      stats={
        <p className="font-mono-tech text-xs text-[var(--fg-muted)]">
          {value ? `${value.length.toLocaleString()} characters · ~${Math.round(((value.length * 3) / 4 / 1024) * 10) / 10} KB decoded` : "Base64 adds roughly 33% overhead"}
        </p>
      }
      controls={
        <PillGroup
          label="Output"
          value={mode}
          onChange={setMode}
          options={[
            { label: "Data URL", value: "data-url" },
            { label: "Raw Base64", value: "base64" },
          ]}
        />
      }
      preview={
        <div className="space-y-3">
          <PreviewFrame
            src={studio.url}
            alt="source image"
            emptyBody="Load an image to inline it as a data: URL or raw Base64 string for CSS, HTML, or JSON."
            error={studio.error}
          />
          {value && (
            <div>
              <textarea
                readOnly
                value={value}
                rows={5}
                className="font-mono-tech w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] p-3.5 text-xs text-[var(--fg-primary)]"
              />
              <button
                type="button"
                onClick={() => void copy()}
                className="btn-forest mt-2 inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold"
              >
                <Copy size={15} />
                <span>{copied ? "Copied" : "Copy string"}</span>
              </button>
            </div>
          )}
        </div>
      }
    />
  );
}
