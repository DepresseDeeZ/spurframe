"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Copy, Download, RotateCcw, Upload } from "lucide-react";
import { getStagedFile } from "@/lib/storage";
import { formatBytes, stripExtension } from "@/lib/tools/image-utils";

export type StudioFormat = "image/webp" | "image/jpeg" | "image/png";

export const FORMAT_EXT: Record<StudioFormat, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

export interface RenderOptions {
  width: number;
  height: number;
  format?: StudioFormat;
  quality?: number;
  /** Paint an opaque backdrop first (required before JPEG, which has no alpha). */
  background?: string;
  /** Filename suffix, e.g. "-grayscale". */
  suffix?: string;
}

export interface StudioOutput {
  url: string;
  blob: Blob;
  name: string;
}

/**
 * Shared pipeline for every Images tool: pick or receive a staged image, decode it,
 * render through a draw callback, and expose download/copy controls. Keeping this in
 * one place means new tools reuse the exact same markup and tokens as existing ones.
 */
export function useImageStudio(accept = "image/*") {
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<StudioOutput | null>(null);
  const [rendering, setRendering] = useState(false);
  const [copied, setCopied] = useState(false);

  const outputUrlRef = useRef<string | null>(null);
  const sourceUrlRef = useRef<string | null>(null);

  const loadFile = useCallback(
    (next: File) => {
      if (accept !== "*/*" && !matchesAccept(next, accept)) {
        setError("Unsupported file type for this tool.");
        return;
      }
      setError(null);
      const objectUrl = URL.createObjectURL(next);
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
      sourceUrlRef.current = objectUrl;
      setFile(next);
      setUrl(objectUrl);
      setImg(null);
      setOutput(null);
    },
    [accept],
  );

  // Pick up images staged by the Home Drop Zone (`/tools/<slug>?staged=<id>`).
  useEffect(() => {
    const stagedId = searchParams.get("staged");
    if (!stagedId) return;
    let cancelled = false;
    void getStagedFile(stagedId).then((rec) => {
      if (cancelled || !rec) return;
      loadFile(new File([rec.blob], rec.name, { type: rec.type || "image/png" }));
    });
    return () => {
      cancelled = true;
    };
  }, [searchParams, loadFile]);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    const el = new Image();
    el.onload = () => {
      if (cancelled) return;
      setImg(el);
    };
    el.onerror = () => {
      if (!cancelled) setError("Failed to decode image file.");
    };
    el.src = url;
    return () => {
      cancelled = true;
    };
  }, [url]);

  useEffect(
    () => () => {
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
      if (outputUrlRef.current) URL.revokeObjectURL(outputUrlRef.current);
    },
    [],
  );

  const render = useCallback(
    (draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void, opts: RenderOptions) => {
      const {
        width,
        height,
        format = "image/png",
        quality = 0.92,
        background,
        suffix = "",
      } = opts;
      if (width < 1 || height < 1) {
        setError("Output dimensions must be at least 1 pixel.");
        return;
      }
      setRendering(true);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        setError("Canvas 2D context is unavailable in this browser.");
        setRendering(false);
        return;
      }
      if (background) {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, width, height);
      }
      try {
        draw(ctx, width, height);
      } catch {
        setError("Could not process this image.");
        setRendering(false);
        return;
      }
      canvas.toBlob(
        (blob) => {
          setRendering(false);
          if (!blob) {
            setError("Unable to encode image in the selected format.");
            return;
          }
          const base = file ? stripExtension(file.name) : "spurframe-image";
          const nextUrl = URL.createObjectURL(blob);
          if (outputUrlRef.current) URL.revokeObjectURL(outputUrlRef.current);
          outputUrlRef.current = nextUrl;
          setOutput({
            url: nextUrl,
            blob,
            name: `${base}${suffix}.${FORMAT_EXT[format]}`,
          });
        },
        format,
        quality,
      );
    },
    [file],
  );

  const download = useCallback(() => {
    if (!output) return;
    const a = document.createElement("a");
    a.href = output.url;
    a.download = output.name;
    a.click();
  }, [output]);

  const copyDataUrl = useCallback(async () => {
    if (!output) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== "string") return;
      try {
        await navigator.clipboard.writeText(reader.result);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } catch {
        setError("Clipboard access was blocked by the browser.");
      }
    };
    reader.readAsDataURL(output.blob);
  }, [output]);

  const reset = useCallback(() => {
    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
    if (outputUrlRef.current) URL.revokeObjectURL(outputUrlRef.current);
    sourceUrlRef.current = null;
    outputUrlRef.current = null;
    setFile(null);
    setUrl(null);
    setImg(null);
    setOutput(null);
    setError(null);
  }, []);

  const open = useCallback(() => inputRef.current?.click(), []);

  const inputProps = {
    ref: inputRef,
    type: "file" as const,
    accept,
    className: "sr-only",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) loadFile(f);
      e.target.value = "";
    },
  };

  return {
    file,
    url,
    img,
    width: img?.naturalWidth ?? 0,
    height: img?.naturalHeight ?? 0,
    error,
    setError,
    output,
    rendering,
    copied,
    inputProps,
    inputRef,
    open,
    loadFile,
    render,
    download,
    copyDataUrl,
    reset,
  };
}

function matchesAccept(file: File, accept: string): boolean {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(",")
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) => {
      if (rule.startsWith(".")) return name.endsWith(rule);
      if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
      return type === rule;
    });
}

/** Multiple images at once: batch operations, blends, collages. */
export function useImageList(accept = "image/*", max = 12) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [entries, setEntries] = useState<
    Array<{ id: string; file: File; url: string; img: HTMLImageElement | null }>
  >([]);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const objectUrls = useRef(new Map<string, string>());

  useEffect(
    () => () => {
      for (const u of objectUrls.current.values()) URL.revokeObjectURL(u);
      objectUrls.current.clear();
    },
    [],
  );

  const addFiles = useCallback(
    (files: FileList | File[]) => {
      const images = Array.from(files).filter((f) => matchesAccept(f, accept));
      if (images.length === 0) {
        setError("No supported image files were selected.");
        return;
      }
      setError(null);
      setEntries((prev) => {
        const next = [...prev];
        for (const f of images) {
          if (next.length >= max) break;
          const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
          const objectUrl = URL.createObjectURL(f);
          objectUrls.current.set(id, objectUrl);
          next.push({ id, file: f, url: objectUrl, img: null });
        }
        return next;
      });
      // Decode outside the state updater so React never sees a stale closure.
      setEntries((prev) => {
        let changed = false;
        const next = prev.map((entry) => {
          if (entry.img) return entry;
          const el = new Image();
          el.onload = () => {
            setEntries((cur) =>
              cur.map((c) => (c.id === entry.id ? { ...c, img: el } : c)),
            );
          };
          el.onerror = () => setError(`Could not decode ${entry.file.name}.`);
          el.src = entry.url;
          changed = true;
          return entry;
        });
        return changed ? next : prev;
      });
    },
    [accept, max],
  );

  const removeAt = useCallback((index: number) => {
    setEntries((prev) => {
      const target = prev[index];
      if (target) {
        const u = objectUrls.current.get(target.id);
        if (u) URL.revokeObjectURL(u);
        objectUrls.current.delete(target.id);
      }
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  const move = useCallback((index: number, dir: -1 | 1) => {
    setEntries((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    for (const u of objectUrls.current.values()) URL.revokeObjectURL(u);
    objectUrls.current.clear();
    setEntries([]);
    setError(null);
  }, []);

  const downloadBlob = useCallback((blob: Blob, name: string) => {
    const u = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = u;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  }, []);

  const copyText = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Clipboard access was blocked by the browser.");
    }
  }, []);

  const inputProps = {
    ref: inputRef,
    type: "file" as const,
    accept,
    multiple: true,
    className: "sr-only",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) addFiles(e.target.files);
      e.target.value = "";
    },
  };

  return {
    entries,
    error,
    setError,
    copied,
    inputProps,
    inputRef,
    open: () => inputRef.current?.click(),
    addFiles,
    removeAt,
    move,
    clear,
    downloadBlob,
    copyText,
  };
}

export function readCanvasBlob(canvas: HTMLCanvasElement, format: StudioFormat, quality = 0.92): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), format, quality));
}

export async function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return readCanvasBlob(canvas, "image/png");
}

/* ---------------------------------- UI ---------------------------------- */

export function StudioToolbar({
  studio,
  label = "Choose image",
  replaceLabel = "Replace image",
  accept,
}: {
  studio: ReturnType<typeof useImageStudio>;
  label?: string;
  replaceLabel?: string;
  accept?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <input {...studio.inputProps} accept={accept ?? studio.inputProps.accept} />
      <button
        type="button"
        onClick={studio.open}
        className="btn-forest inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-transform hover:scale-[1.02]"
      >
        <Upload size={16} />
        <span>{studio.file ? replaceLabel : label}</span>
      </button>
      <button
        type="button"
        disabled={!studio.output || studio.rendering}
        onClick={studio.download}
        className="btn-azure inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
      >
        <Download size={15} />
        <span>Download</span>
      </button>
      <button
        type="button"
        disabled={!studio.output}
        onClick={() => void studio.copyDataUrl()}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[var(--bg-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--fg-primary)] disabled:opacity-45"
      >
        <Copy size={15} />
        <span>{studio.copied ? "Copied" : "Copy Base64"}</span>
      </button>
      <button
        type="button"
        onClick={studio.reset}
        disabled={!studio.file}
        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 py-2.5 text-sm text-[var(--fg-muted)] hover:text-[var(--fg-primary)] disabled:opacity-45"
      >
        <RotateCcw size={15} />
        <span>Reset</span>
      </button>
    </div>
  );
}

export function MultiImageToolbar({
  studio,
  label = "Add images",
  accept,
}: {
  studio: ReturnType<typeof useImageList>;
  label?: string;
  accept?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <input {...studio.inputProps} accept={accept ?? studio.inputProps.accept} />
      <button
        type="button"
        onClick={studio.open}
        className="btn-forest inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-transform hover:scale-[1.02]"
      >
        <Upload size={16} />
        <span>{label}</span>
      </button>
      <button
        type="button"
        disabled={studio.entries.length === 0}
        onClick={() => studio.copyText(studio.entries.map(e => e.file.name).join(", "))}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[var(--bg-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--fg-primary)] disabled:opacity-45"
      >
        <Copy size={15} />
        <span>{studio.copied ? "Copied" : "Copy List"}</span>
      </button>
      <button
        type="button"
        onClick={studio.clear}
        disabled={studio.entries.length === 0}
        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 py-2.5 text-sm text-[var(--fg-muted)] hover:text-[var(--fg-primary)] disabled:opacity-45"
      >
        <RotateCcw size={15} />
        <span>Clear All</span>
      </button>
    </div>
  );
}

export function PreviewFrame({
  src,
  alt,
  caption,
  emptyTitle = "No image loaded",
  emptyBody,
  error,
  checkered,
}: {
  src: string | null;
  alt: string;
  caption?: React.ReactNode;
  emptyTitle?: string;
  emptyBody: string;
  error?: string | null;
  /** Show a checkerboard so transparency is visible. */
  checkered?: boolean;
}) {
  return (
    <div className="flex flex-col justify-between rounded-3xl bg-[var(--bg-soft)] p-6">
      {error ? (
        <p className="text-sm text-[var(--accent-crimson)]">{error}</p>
      ) : !src ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
          <p className="font-display text-2xl font-semibold text-[var(--fg-primary)]">
            {emptyTitle}
          </p>
          <p className="mt-1 max-w-sm text-sm text-[var(--fg-muted)]">{emptyBody}</p>
        </div>
      ) : (
        <div className="flex flex-col items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            className={`max-h-[340px] w-auto rounded-2xl object-contain ${
              checkered ? "spurframe-checkerboard" : ""
            }`}
          />
          {caption && <div className="font-mono-tech mt-3 text-xs text-[var(--fg-muted)]">{caption}</div>}
        </div>
      )}
    </div>
  );
}

export function StatTile({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  tone?: "default" | "accent";
}) {
  return (
    <div>
      <span className="block text-xs text-[var(--fg-muted)]">{label}</span>
      <span
        className={`font-mono-tech font-semibold ${
          tone === "accent" ? "text-[var(--accent-azure)]" : "text-[var(--fg-primary)]"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

export function StatRow({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="grid gap-3 border-b border-[var(--border-subtle)] pb-4 text-sm"
      style={{ gridTemplateColumns: `repeat(${React.Children.count(children)}, minmax(0, 1fr))` }}
    >
      {children}
    </div>
  );
}

export function RangeField({
  id,
  label,
  min,
  max,
  step = 1,
  value,
  onChange,
  suffix = "",
  disabled,
  hint,
}: {
  id: string;
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  suffix?: string;
  disabled?: boolean;
  hint?: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <label htmlFor={id} className="font-semibold text-[var(--fg-primary)]">
          {label}
        </label>
        <span className="font-mono-tech font-semibold text-[var(--accent-azure)]">
          {value}
          {suffix}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="accent-studio-control mt-2 w-full disabled:opacity-45"
      />
      {hint && <p className="mt-1 text-xs text-[var(--fg-muted)]">{hint}</p>}
    </div>
  );
}

export function NumberField({
  id,
  label,
  value,
  onChange,
  min = 0,
  max = 999999,
  step = 1,
  placeholder,
  hint,
}: {
  id: string;
  label: string;
  value: number | "";
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-[var(--fg-primary)]">
        {label}
      </label>
      <input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value === "" ? min : Number(e.target.value))}
        className="mt-2 min-h-[42px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-3.5 text-sm text-[var(--fg-primary)]"
      />
      {hint && <p className="mt-1 text-xs text-[var(--fg-muted)]">{hint}</p>}
    </div>
  );
}

export function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-[var(--fg-primary)]">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 min-h-[42px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-3.5 text-sm text-[var(--fg-primary)]"
      />
      {hint && <p className="mt-1 text-xs text-[var(--fg-muted)]">{hint}</p>}
    </div>
  );
}

export function TextAreaField({
  id,
  label,
  value,
  onChange,
  placeholder,
  rows = 5,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-[var(--fg-primary)]">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="font-mono-tech mt-2 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] p-3.5 text-sm text-[var(--fg-primary)]"
      />
      {hint && <p className="mt-1 text-xs text-[var(--fg-muted)]">{hint}</p>}
    </div>
  );
}

export function SelectField<T extends string | number>({
  id,
  label,
  value,
  onChange,
  options,
  hint,
}: {
  id: string;
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: Array<{ label: string; value: T }>;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-[var(--fg-primary)]">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => {
          const raw = e.target.value;
          const match = options.find((o) => String(o.value) === raw);
          if (match) onChange(match.value);
        }}
        className="mt-2 min-h-[42px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-3.5 text-sm text-[var(--fg-primary)]"
      >
        {options.map((opt) => (
          <option key={String(opt.value)} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {hint && <p className="mt-1 text-xs text-[var(--fg-muted)]">{hint}</p>}
    </div>
  );
}

export function PillGroup<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<{ label: string; value: T }>;
}) {
  return (
    <div>
      <span className="block text-sm font-semibold text-[var(--fg-primary)]">{label}</span>
      <div
        className="mt-2 grid gap-2 rounded-full bg-[var(--bg-soft)] p-1"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`min-h-[38px] rounded-full text-sm font-semibold transition-colors ${
              value === opt.value
                ? "tab-active-pill"
                : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ToggleField({
  id,
  label,
  checked,
  onChange,
  hint,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-[var(--fg-primary)]">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="accent-studio-control h-4 w-4"
        />
        <span>{label}</span>
      </label>
      {hint && <p className="mt-1 text-xs text-[var(--fg-muted)]">{hint}</p>}
    </div>
  );
}

export function ColorField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-[var(--fg-primary)]">
        {label}
      </label>
      <div className="mt-2 flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="accent-studio-control h-[42px] w-[52px] cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] p-1"
          aria-label={`${label} colour picker`}
        />
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="font-mono-tech min-h-[42px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] px-3.5 text-sm text-[var(--fg-primary)]"
        />
      </div>
    </div>
  );
}

export function ControlColumn({ children }: { children: React.ReactNode }) {
  return <div className="space-y-5">{children}</div>;
}

export function StudioLayout({
  controls,
  preview,
  toolbar,
  stats,
}: {
  controls: React.ReactNode;
  preview: React.ReactNode;
  toolbar: React.ReactNode;
  stats?: React.ReactNode;
}) {
  return (
    <div className="space-y-6">
      {toolbar}
      {stats}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.4fr]">
        <ControlColumn>{controls}</ControlColumn>
        <div>{preview}</div>
      </div>
    </div>
  );
}

export function OutputStats({
  sourceBytes,
  output,
  rendering,
  extra,
}: {
  sourceBytes?: number;
  output: StudioOutput | null;
  rendering: boolean;
  extra?: React.ReactNode;
}) {
  const savings =
    sourceBytes && output ? Math.round(((sourceBytes - output.blob.size) / sourceBytes) * 100) : null;
  return (
    <StatRow>
      {sourceBytes !== undefined && (
        <StatTile label="Original" value={formatBytes(sourceBytes)} />
      )}
      <StatTile
        label="Result"
        value={rendering ? "Rendering..." : output ? formatBytes(output.blob.size) : "N/A"}
        tone="accent"
      />
      {savings !== null && (
        <StatTile label="Delta" value={savings >= 0 ? `-${savings}%` : `+${Math.abs(savings)}%`} />
      )}
      {extra}
    </StatRow>
  );
}

/** Stable, human-readable label list for aspect-ratio and preset pickers. */
export const RATIO_PRESETS = [
  { label: "Free", value: "free" },
  { label: "1:1", value: "1" },
  { label: "4:5", value: "0.8" },
  { label: "16:9", value: "1.7778" },
  { label: "9:16", value: "0.5625" },
  { label: "3:2", value: "1.5" },
  { label: "4:3", value: "1.3333" },
] as const;

/** Handy target dimensions surfaced by the resize and crop tools. */
export const COMMON_SIZES = [
  "1920 x 1080",
  "1280 x 720",
  "1080 x 1080",
  "1080 x 1920",
  "1200 x 630",
  "800 x 800",
  "512 x 512",
  "256 x 256",
  "64 x 64",
] as const;
