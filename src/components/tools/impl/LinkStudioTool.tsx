"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, Link2, RefreshCw, Sparkles } from "lucide-react";

const ENGINE_URL = "http://127.0.0.1:4820";

interface TierOption {
  id: string;
  label: string;
  height: number;
  available: boolean;
  approxSizeMb: number | null;
}

interface InspectResult {
  url: string;
  title: string;
  uploader: string;
  platform: string;
  durationText: string;
  maxHeight: number;
  hasFfmpeg: boolean;
  tiers: TierOption[];
}

interface JobSnapshot {
  jobId: string;
  status: "queued" | "downloading" | "muxing" | "done" | "error";
  percent: number;
  speed: string;
  eta: string;
  filename: string | null;
  error: string | null;
}

function guessPlatform(raw: string): string {
  const s = raw.toLowerCase();
  if (!s) return "Paste any video URL";
  if (s.includes("facebook.com") || s.includes("fb.watch") || s.includes("fb.com")) return "Facebook";
  if (s.includes("reddit.com") || s.includes("redd.it")) return "Reddit";
  if (s.includes("tiktok.com")) return "TikTok";
  if (s.includes("youtube.com") || s.includes("youtu.be")) return "YouTube";
  if (s.includes("instagram.com")) return "Instagram";
  if (s.includes("x.com") || s.includes("twitter.com")) return "X / Twitter";
  if (s.includes("vimeo.com")) return "Vimeo";
  try {
    return new URL(raw).hostname.replace(/^www\./, "");
  } catch {
    return "Detecting link";
  }
}

export function LinkStudioTool() {
  const [urlInput, setUrlInput] = useState("");
  const [engineReady, setEngineReady] = useState<boolean | null>(null);
  const [hasFfmpeg, setHasFfmpeg] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const [inspected, setInspected] = useState<InspectResult | null>(null);
  const [job, setJob] = useState<JobSnapshot | null>(null);
  const [selectedLabel, setSelectedLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<number | null>(null);

  async function checkHealth() {
    try {
      const res = await fetch(`${ENGINE_URL}/api/health`, { cache: "no-store" });
      if (!res.ok) throw new Error("offline");
      const data = (await res.json()) as { ok?: boolean; ffmpegAvailable?: boolean };
      setEngineReady(Boolean(data.ok));
      setHasFfmpeg(Boolean(data.ffmpegAvailable));
    } catch {
      setEngineReady(false);
      setHasFfmpeg(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch(`${ENGINE_URL}/api/health`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("offline"))))
      .then((data: { ok?: boolean; ffmpegAvailable?: boolean }) => {
        if (!active) return;
        setEngineReady(Boolean(data.ok));
        setHasFfmpeg(Boolean(data.ffmpegAvailable));
      })
      .catch(() => {
        if (!active) return;
        setEngineReady(false);
        setHasFfmpeg(false);
      });
    return () => {
      active = false;
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, []);

  async function handleInspect(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    setInspecting(true);
    setJob(null);

    try {
      const res = await fetch(`${ENGINE_URL}/api/inspect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = (await res.json()) as InspectResult & { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not inspect source link.");
      setInspected(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Local Link Studio engine is offline. Start link-studio/start-link-studio.bat.",
      );
    } finally {
      setInspecting(false);
    }
  }

  async function handleDownload(tier: TierOption) {
    if (!inspected) return;
    setError(null);
    setSelectedLabel(tier.label);
    if (pollRef.current) window.clearInterval(pollRef.current);

    try {
      const res = await fetch(`${ENGINE_URL}/api/download`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: inspected.url, qualityId: tier.id }),
      });
      const data = (await res.json()) as JobSnapshot & { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to start download.");
      setJob(data);

      pollRef.current = window.setInterval(async () => {
        try {
          const pollRes = await fetch(`${ENGINE_URL}/api/status/${data.jobId}`, {
            cache: "no-store",
          });
          const snap = (await pollRes.json()) as JobSnapshot;
          setJob(snap);
          if (snap.status === "done" || snap.status === "error") {
            if (pollRef.current) window.clearInterval(pollRef.current);
            pollRef.current = null;
            if (snap.status === "error") setError(snap.error || "Download failed.");
          }
        } catch {
          if (pollRef.current) window.clearInterval(pollRef.current);
          pollRef.current = null;
        }
      }, 600);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start download.");
    }
  }

  const detectedSource = inspected?.platform ?? guessPlatform(urlInput);

  return (
    <div className="space-y-6">
      {/* Local Engine Status Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-[var(--bg-soft)] px-5 py-3.5">
        <div className="flex items-center gap-2.5 text-xs font-semibold text-[var(--fg-primary)]">
          <Sparkles size={15} className="text-[var(--accent-azure)]" aria-hidden="true" />
          <span className="font-mono-tech">
            {engineReady === null
              ? "Checking local yt-dlp engine..."
              : engineReady
                ? hasFfmpeg
                  ? "Local engine ready (yt-dlp + ffmpeg on 127.0.0.1:4820)"
                  : "Local engine ready (yt-dlp without ffmpeg)"
                : "Local engine offline — launch link-studio/start-link-studio.bat"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => void checkHealth()}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--fg-primary)]"
        >
          <RefreshCw size={13} aria-hidden="true" />
          <span>Recheck engine</span>
        </button>
      </div>

      {/* URL Stage */}
      <div className="rounded-3xl bg-[var(--bg-forest)] p-6 text-[var(--fg-on-forest)] sm:p-8">
        <form onSubmit={(e) => void handleInspect(e)} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Link2
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--fg-on-forest-muted)]"
            />
            <input
              type="url"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Paste Facebook, Reddit, TikTok, YouTube, Instagram, X, or Vimeo link..."
              aria-label="Video link URL"
              className="min-h-[48px] w-full rounded-full bg-[var(--bg-forest-deep)] pl-11 pr-4 text-sm text-[var(--fg-on-forest)] placeholder:text-[var(--fg-on-forest-muted)] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={inspecting || !urlInput.trim()}
            className="btn-lime min-h-[48px] shrink-0 rounded-full px-6 text-sm font-bold transition-transform hover:scale-105 disabled:opacity-50"
          >
            {inspecting ? "Detecting..." : "Detect link"}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fg-on-forest-muted)]">
          <span>
            Source:{" "}
            <span className="rounded-full bg-[var(--accent-coral)] px-3 py-0.5 font-bold text-[var(--accent-coral-ink)]">
              {detectedSource}
            </span>
          </span>
          <span className="font-mono-tech">480p, 720p, 1080p, 1440p, 4K, MP3</span>
        </div>
      </div>

      {error && (
        <p className="rounded-2xl bg-[var(--accent-crimson-solid)] px-4 py-3 text-sm font-medium text-[var(--accent-crimson-ink)]">
          {error}
        </p>
      )}

      {inspected && (
        <div className="space-y-5 rounded-3xl bg-[var(--bg-soft)] p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-[var(--fg-primary)]">
                {inspected.title}
              </h2>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">
                {inspected.uploader} | Duration: {inspected.durationText} | Max:{" "}
                {inspected.maxHeight ? `${inspected.maxHeight}p` : "Auto"}
              </p>
            </div>
            <span className="rounded-full bg-[var(--bg-forest)] px-3.5 py-1 text-xs font-semibold text-[var(--accent-lime)]">
              {inspected.platform}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {inspected.tiers.map((tier) => (
              <button
                key={tier.id}
                type="button"
                disabled={!tier.available}
                onClick={() => void handleDownload(tier)}
                className="rounded-2xl bg-[var(--bg-surface)] p-4 text-left text-[var(--fg-primary)] transition-transform hover:-translate-y-0.5 hover:bg-[var(--bg-forest)] hover:text-[var(--fg-on-forest)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="font-display block text-lg font-extrabold">{tier.label}</span>
                <span className="font-mono-tech mt-1 block text-[11px] opacity-80">
                  {tier.approxSizeMb
                    ? `~${tier.approxSizeMb} MB`
                    : tier.available
                      ? "Ready"
                      : "Unavailable"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {job && (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--fg-primary)]">
            <span>
              {job.status === "done"
                ? `Completed: ${job.filename ?? selectedLabel}`
                : job.status === "muxing"
                  ? `Muxing ${selectedLabel} with ffmpeg...`
                  : `Downloading ${selectedLabel}...`}
            </span>
            <span className="font-mono-tech">
              {job.percent.toFixed(1)}%{job.speed ? ` | ${job.speed}` : ""}
              {job.eta ? ` | ETA ${job.eta}` : ""}
            </span>
          </div>
          <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-[var(--border-subtle)]">
            <div
              style={{
                transform: `scaleX(${Math.max(0, Math.min(1, job.percent / 100))})`,
              }}
              className="h-full origin-left bg-[var(--bg-forest)] transition-transform duration-200"
            />
          </div>
          {job.status === "done" && (
            <a
              href={`${ENGINE_URL}/api/file/${job.jobId}`}
              className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
            >
              <Download size={14} aria-hidden="true" />
              <span>Save {selectedLabel} file</span>
            </a>
          )}
        </div>
      )}
    </div>
  );
}
