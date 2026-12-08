"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Film, Upload } from "lucide-react";

interface VideoMeta {
  name: string;
  sizeMb: number;
  width: number;
  height: number;
  durationSec: number;
  url: string;
}

export default function VideoStudioPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [meta, setMeta] = useState<VideoMeta | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleSelect(file: File) {
    setError(null);
    if (!file.type.startsWith("video/")) {
      setError("Please select an MP4, WebM, MOV, or MKV video file.");
      return;
    }
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      setMeta((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return {
          name: file.name,
          sizeMb: Number((file.size / (1024 * 1024)).toFixed(2)),
          width: video.videoWidth,
          height: video.videoHeight,
          durationSec: Number(video.duration.toFixed(2)),
          url,
        };
      });
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      setError("Browser could not read metadata for this video container.");
    };
    video.src = url;
  }

  return (
    <div className="space-y-8">
      <header className="rounded-[2.4rem] bg-[var(--bg-forest)] p-7 text-[var(--fg-on-forest)] sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--accent-lime)] text-[var(--accent-lime-ink)]">
              <Film size={22} />
            </span>
            <div>
              <h1 className="font-display text-4xl font-extrabold text-[var(--accent-lime)]">
                SPURFRAME Video Studio
              </h1>
              <p className="mt-1.5 max-w-[65ch] text-base text-[var(--fg-on-forest-muted)]">
                Inspect source dimensions and duration locally today; full ffmpeg.wasm timeline
                editing lands in Phases 3 and 4.
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-forest-deep)] px-5 py-2.5 text-sm font-semibold hover:bg-[var(--accent-lime)] hover:text-[var(--accent-lime-ink)]"
          >
            <ArrowLeft size={15} />
            <span>Back to Toolbox</span>
          </Link>
        </div>
      </header>

      <section className="studio-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[var(--fg-primary)]">
              Local video inspector
            </h2>
            <p className="text-sm text-[var(--fg-muted)]">
              Verify MP4, MOV, WebM, or MKV metadata directly in your browser without uploading.
            </p>
          </div>
          <div>
            <input
              ref={inputRef}
              type="file"
              accept="video/*,.mkv,.mov,.mp4,.webm"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleSelect(f);
              }}
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="btn-forest inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold transition-transform hover:scale-105"
            >
              <Upload size={16} />
              <span>Inspect video file</span>
            </button>
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-2xl bg-[var(--accent-crimson-solid)] p-3.5 text-sm text-[var(--accent-crimson-ink)]">
            {error}
          </p>
        )}

        {meta && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.618fr_1fr]">
            <video
              src={meta.url}
              poster="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'%3E%3Crect width='16' height='9' fill='%230A291C'/%3E%3C/svg%3E"
              controls
              className="max-h-[360px] w-full rounded-3xl bg-[var(--bg-forest-deep)]"
            />
            <dl className="space-y-3 rounded-3xl bg-[var(--bg-soft)] p-5 text-sm">
              <div>
                <dt className="text-xs text-[var(--fg-muted)]">File</dt>
                <dd className="font-semibold text-[var(--fg-primary)]">{meta.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--fg-muted)]">Source dimensions</dt>
                <dd className="font-mono-tech font-bold text-[var(--fg-primary)]">
                  {meta.width} × {meta.height}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--fg-muted)]">Duration</dt>
                <dd className="font-mono-tech font-bold text-[var(--fg-primary)]">
                  {meta.durationSec}s
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--fg-muted)]">File size</dt>
                <dd className="font-mono-tech font-bold text-[var(--fg-primary)]">
                  {meta.sizeMb} MB{" "}
                  {meta.sizeMb > 250 && (
                    <span className="text-[var(--accent-crimson)]">
                      (large file memory warning)
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </section>
    </div>
  );
}
