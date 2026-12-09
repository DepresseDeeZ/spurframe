"use client";

import React, { useMemo, useState } from "react";

interface MediaFormat {
  id: string;
  label: string;
  quality: string;
  ext: string;
  type: "video" | "audio";
  url: string;
  size?: string;
}

interface DetectResponse {
  title: string;
  thumbnail: string | null;
  duration: string | number | null;
  source: string;
  formats: MediaFormat[];
}

function detectSourceFromUrl(rawUrl: string): string | null {
  const lower = rawUrl.trim().toLowerCase();
  if (!lower) return null;
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "YouTube";
  if (lower.includes("instagram.com")) return "Instagram";
  if (lower.includes("tiktok.com")) return "TikTok";
  if (lower.includes("x.com") || lower.includes("twitter.com")) return "X (Twitter)";
  if (lower.includes("facebook.com") || lower.includes("fb.watch")) return "Facebook";
  if (lower.includes("reddit.com")) return "Reddit";
  if (lower.includes("vimeo.com")) return "Vimeo";
  return "Web Video";
}

export function LinkStudioTool({ initialUrl = "" }: { initialUrl?: string }) {
  const [url, setUrl] = useState(initialUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DetectResponse | null>(null);
  const [confirmedRights, setConfirmedRights] = useState(false);
  const detectedSource = useMemo(() => detectSourceFromUrl(url), [url]);

  async function handleDetect(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) {
      setError("Please paste a video link first.");
      return;
    }
    if (!confirmedRights) {
      setError("Confirm that you have permission to process this link.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/link-studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = (await res.json()) as DetectResponse & { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to analyze link.");
      if (!data.formats || data.formats.length === 0) {
        throw new Error("No downloadable formats found for this link.");
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-forest)] p-6 shadow-xl">
        <form onSubmit={(e) => void handleDetect(e)} className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste Facebook, Reddit, TikTok, YouTube, Instagram, X, or Vimeo link..."
              aria-label="Video link URL"
              className="min-h-[48px] flex-1 rounded-xl border border-white/10 bg-[var(--bg-forest-deep)] px-4 text-sm text-[var(--fg-on-forest)] placeholder:text-[var(--fg-on-forest-muted)] outline-none transition focus:border-[var(--accent-lime)]"
            />
            <button
              type="submit"
              disabled={loading || !url.trim() || !confirmedRights}
              className="btn-lime inline-flex min-h-[48px] items-center justify-center rounded-xl px-6 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Detecting..." : "Detect link"}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fg-on-forest-muted)]">
            <div className="flex items-center gap-2">
              <span>Source:</span>
              {detectedSource ? (
                <span className="rounded-full bg-[var(--accent-lime)] px-3 py-0.5 font-semibold text-[var(--accent-lime-ink)]">
                  {detectedSource}
                </span>
              ) : (
                <span className="rounded-full bg-[var(--accent-coral)] px-3 py-0.5 font-medium text-[var(--accent-coral-ink)]">
                  Paste any video URL
                </span>
              )}
            </div>
            <span className="font-mono-tech">480p, 720p, 1080p, 1440p, 4K, MP3</span>
          </div>

          <label className="flex min-h-[44px] items-start gap-3 rounded-xl border border-white/10 px-3 py-2.5 text-xs leading-5 text-[var(--fg-on-forest-muted)]">
            <input
              type="checkbox"
              required
              checked={confirmedRights}
              onChange={(event) => setConfirmedRights(event.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent-lime)]"
            />
            <span>
              I confirm that I own or have permission to process this URL. It will be sent to the
              configured Link Studio provider for the requested metadata lookup.
            </span>
          </label>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[var(--accent-crimson)] bg-[var(--accent-crimson-solid)] px-4 py-3 text-sm text-[var(--accent-crimson-ink)]"
          >
            {error}
          </div>
        )}
      </div>

      {result && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-soft)] p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            {result.thumbnail && (
              // The thumbnail is remote content returned by the API.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={result.thumbnail}
                alt={`Thumbnail for ${result.title}`}
                className="h-28 w-48 rounded-xl border border-[var(--border-subtle)] object-cover"
              />
            )}
            <div className="flex-1 space-y-1.5">
              <span className="inline-block rounded-full bg-[var(--accent-lime)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-lime-ink)]">
                {detectedSource || result.source}
              </span>
              <h3 className="line-clamp-2 text-base font-semibold text-[var(--fg-primary)]">
                {result.title}
              </h3>
              {result.duration && (
                <p className="text-xs text-[var(--fg-muted)]">Duration: {result.duration}</p>
              )}
            </div>
          </div>

          <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Select Quality to Download
            </h4>
            <div className="flex flex-wrap gap-2.5">
              {result.formats.map((format) => (
                <a
                  key={format.id}
                  href={format.url}
                  download
                  className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-sm transition hover:border-[var(--accent-lime)] hover:-translate-y-0.5"
                >
                  <div>
                    <div className="font-semibold text-[var(--fg-primary)]">{format.label}</div>
                    <div className="text-xs text-[var(--fg-muted)]">
                      {format.type === "audio" ? "Audio Only" : "Video + Audio"}
                      {format.size ? ` | ${format.size}` : ""}
                    </div>
                  </div>
                  <span className="btn-lime ml-3 rounded-lg px-3 py-1 text-xs font-bold">
                    Download
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LinkStudioTool;
