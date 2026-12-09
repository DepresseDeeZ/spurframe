"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, FileText, Link2, RefreshCw, Sparkles, UserRound } from "lucide-react";

const DEFAULT_ENGINE_URL = process.env.NEXT_PUBLIC_LINK_STUDIO_URL || "http://127.0.0.1:4820";
const ENGINE_STORAGE_KEY = "spurframe:link-studio:engine-url";
const ENGINE_BUNDLE_URL =
  process.env.NEXT_PUBLIC_LINK_STUDIO_BUNDLE_URL ||
  "https://depressedeez.github.io/spurframe/downloads/link-studio-engine.zip";

function getStoredEngineUrl(): string {
  if (typeof window === "undefined") return DEFAULT_ENGINE_URL;
  try {
    const saved = window.localStorage.getItem(ENGINE_STORAGE_KEY);
    if (saved && /^https?:\/\//i.test(saved.trim())) return saved.trim().replace(/\/+$/, "");
  } catch {
    // ignore storage errors
  }
  return DEFAULT_ENGINE_URL;
}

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
  cookieNote?: string;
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

type CookieMode = "none" | "browser" | "file";

const COOKIE_BROWSERS = [
  { id: "chrome", label: "Chrome" },
  { id: "firefox", label: "Firefox" },
  { id: "edge", label: "Edge" },
  { id: "brave", label: "Brave" },
  { id: "opera", label: "Opera" },
  { id: "vivaldi", label: "Vivaldi" },
  { id: "safari", label: "Safari" },
  { id: "chromium", label: "Chromium" },
];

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

/** Explains why the browser could not reach the local engine, with the fix. */
function fetchFailureHint(): string {
  if (typeof window === "undefined") {
    return "Local engine unreachable. Launch link-studio/start-link-studio.bat, then click Recheck engine.";
  }
  const isHttps = window.location.protocol === "https:";
  const isLocalHost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  if (isHttps && !isLocalHost) {
    return (
      "Could not reach the local engine from this HTTPS page. Make sure Link Studio is running on this " +
      "computer and allow local-network access if your browser asks. If your browser blocks the " +
      "connection, open the local Link Studio page below and download from there."
    );
  }
  return "Local engine offline. Launch link-studio/start-link-studio.bat, then click Recheck engine.";
}

function getLocalEnginePageUrl(engineBase: string): string | null {
  try {
    const url = new URL(engineBase);
    if (!["localhost", "127.0.0.1"].includes(url.hostname)) return null;
    url.pathname = "/";
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

export function LinkStudioTool() {
  const [urlInput, setUrlInput] = useState("");
  const [engineUrl, setEngineUrl] = useState<string>(DEFAULT_ENGINE_URL);
  const [engineInput, setEngineInput] = useState<string>(DEFAULT_ENGINE_URL);
  const [showEngineConfig, setShowEngineConfig] = useState(false);
  const [engineReady, setEngineReady] = useState<boolean | null>(null);
  const [hasFfmpeg, setHasFfmpeg] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const [inspected, setInspected] = useState<InspectResult | null>(null);
  const [job, setJob] = useState<JobSnapshot | null>(null);
  const [selectedLabel, setSelectedLabel] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [cookieMode, setCookieMode] = useState<CookieMode>("none");
  const [cookieBrowser, setCookieBrowser] = useState("chrome");
  const [cookieProfile, setCookieProfile] = useState("");
  const [cookieFileText, setCookieFileText] = useState("");
  const [showCookies, setShowCookies] = useState(false);

  const pollRef = useRef<number | null>(null);
  const autoSavedJobRef = useRef<string | null>(null);

  function triggerBrowserSave(targetUrl: string, filename: string | null) {
    const a = document.createElement("a");
    a.href = targetUrl;
    if (filename) a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function cookiePayload(): Record<string, unknown> {
    if (cookieMode === "browser") {
      return {
        cookieMode,
        cookieBrowser,
        cookieProfile: cookieProfile.trim() || undefined,
      };
    }
    if (cookieMode === "file") {
      return { cookieMode, cookieFileText };
    }
    return { cookieMode: "none" };
  }

  async function checkHealth(targetBase = engineUrl) {
    try {
      const res = await fetch(`${targetBase}/api/health`, { cache: "no-store", mode: "cors" });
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
    const initial = getStoredEngineUrl();
    fetch(`${initial}/api/health`, { cache: "no-store", mode: "cors" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("offline"))))
      .then((data: { ok?: boolean; ffmpegAvailable?: boolean }) => {
        if (!active) return;
        setEngineUrl(initial);
        setEngineInput(initial);
        setEngineReady(Boolean(data.ok));
        setHasFfmpeg(Boolean(data.ffmpegAvailable));
      })
      .catch(() => {
        if (!active) return;
        setEngineUrl(initial);
        setEngineInput(initial);
        setEngineReady(false);
        setHasFfmpeg(false);
      });
    return () => {
      active = false;
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, []);

  function applyEngineEndpoint(nextRaw: string) {
    const clean = nextRaw.trim().replace(/\/+$/, "");
    if (!/^https?:\/\//i.test(clean)) {
      setError("Engine URL must start with http:// or https://");
      return;
    }
    setError(null);
    setEngineUrl(clean);
    setEngineInput(clean);
    try {
      window.localStorage.setItem(ENGINE_STORAGE_KEY, clean);
    } catch {
      // ignore storage errors
    }
    void checkHealth(clean);
  }

  async function handleInspect(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    setInspecting(true);
    setJob(null);

    try {
      const res = await fetch(`${engineUrl}/api/inspect`, {
        method: "POST",
        mode: "cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed, ...cookiePayload() }),
      });
      const data = (await res.json()) as InspectResult & { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not inspect source link.");
      setInspected(data);
    } catch (err) {
      if (err instanceof TypeError) {
        setError(fetchFailureHint());
      } else {
        setError(err instanceof Error ? err.message : "Could not inspect source link.");
      }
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
      const res = await fetch(`${engineUrl}/api/download`, {
        method: "POST",
        mode: "cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: inspected.url, qualityId: tier.id, ...cookiePayload() }),
      });
      const data = (await res.json()) as JobSnapshot & { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to start download.");
      setJob(data);

      pollRef.current = window.setInterval(async () => {
        try {
          const pollRes = await fetch(`${engineUrl}/api/status/${data.jobId}`, {
            cache: "no-store",
            mode: "cors",
          });
          const snap = (await pollRes.json()) as JobSnapshot;
          setJob(snap);
          if (snap.status === "done" || snap.status === "error") {
            if (pollRef.current) window.clearInterval(pollRef.current);
            pollRef.current = null;
            if (snap.status === "error") {
              setError(snap.error || "Download failed.");
            } else if (autoSavedJobRef.current !== snap.jobId) {
              autoSavedJobRef.current = snap.jobId;
              triggerBrowserSave(`${engineUrl}/api/file/${snap.jobId}`, snap.filename);
            }
          }
        } catch {
          if (pollRef.current) window.clearInterval(pollRef.current);
          pollRef.current = null;
          setError(
            "Lost connection while checking this download. It may still be running; reconnect to the engine and check its local page before retrying.",
          );
        }
      }, 600);
    } catch (err) {
      if (err instanceof TypeError) {
        setError(fetchFailureHint());
      } else {
        setError(err instanceof Error ? err.message : "Could not start download.");
      }
    }
  }

  const detectedSource = inspected?.platform ?? guessPlatform(urlInput);
  const localEnginePageUrl = getLocalEnginePageUrl(engineUrl);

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
                  ? `Engine ready (yt-dlp + ffmpeg at ${engineUrl})`
                  : `Engine ready (yt-dlp without ffmpeg at ${engineUrl})`
                : `Engine offline at ${engineUrl}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowEngineConfig((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
          >
            <span>Engine URL</span>
          </button>
          <button
            type="button"
            onClick={() => void checkHealth()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--fg-primary)]"
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>Recheck engine</span>
          </button>
        </div>
      </div>

      {showEngineConfig && (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5 space-y-3 text-xs text-[var(--fg-muted)]">
          <p className="font-semibold text-[var(--fg-primary)]">
            Engine endpoint (loopback 127.0.0.1:4820 or your custom HTTPS tunnel)
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="url"
              value={engineInput}
              onChange={(e) => setEngineInput(e.target.value)}
              placeholder="http://127.0.0.1:4820"
              aria-label="Link Studio Engine URL"
              className="min-h-[40px] flex-1 min-w-[220px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 font-mono-tech text-xs text-[var(--fg-primary)]"
            />
            <button
              type="button"
              onClick={() => applyEngineEndpoint(engineInput)}
              className="btn-forest min-h-[40px] rounded-full px-4 text-xs font-semibold"
            >
              Connect
            </button>
            <button
              type="button"
              onClick={() => applyEngineEndpoint(DEFAULT_ENGINE_URL)}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--fg-primary)]"
            >
              Reset
            </button>
          </div>
          <p>
            Running on HTTPS in Firefox or Safari where local HTTP loopback is blocked?{" "}
            <a
              href="http://127.0.0.1:4820/"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[var(--accent-azure)] underline"
            >
              Open local Link Studio directly (127.0.0.1:4820)
            </a>
            .
          </p>
        </div>
      )}

      {engineReady === false && (
        <div className="rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-soft)] p-5 text-sm text-[var(--fg-muted)]">
          <p className="font-display text-base font-bold text-[var(--fg-primary)]">
            Downloads run on your computer, not on the website server
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>
              Download and extract the local engine package, then double-click{" "}
              <code className="font-mono-tech rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[var(--fg-primary)]">
                start-link-studio.bat
              </code>{" "}
              (Windows). Python 3 and an internet connection are required for first-time setup.
            </li>
            <li>The engine binds to 127.0.0.1:4820 on this machine only; nothing is uploaded anywhere.</li>
            <li>Return here and click &ldquo;Recheck engine&rdquo;.</li>
          </ol>
          <a
            href={ENGINE_BUNDLE_URL}
            download="link-studio-engine.zip"
            className="mt-3 inline-flex rounded-full bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--fg-primary)] underline"
          >
            Download Windows local engine (ZIP)
          </a>
          <p className="mt-2 text-xs">
            Visiting from a phone or another computer? Start the engine on that device, or run the site
            locally with <code className="font-mono-tech">npm run dev</code>.
          </p>
          {localEnginePageUrl && (
            <p className="mt-3 text-xs">
              If this HTTPS page cannot connect to localhost,{" "}
              <a
                href={localEnginePageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--accent-azure)] underline"
              >
                open local Link Studio directly
              </a>{" "}
              to use its same-origin connection.
            </p>
          )}
        </div>
      )}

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

      {/* Cookie options for age-gated / login-walled sources */}
      <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
        <button
          type="button"
          onClick={() => setShowCookies((v) => !v)}
          aria-expanded={showCookies}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <span className="flex items-center gap-2 text-sm font-semibold text-[var(--fg-primary)]">
            <UserRound size={15} aria-hidden="true" />
            <span>Login &amp; cookies (for age-gated or members-only videos)</span>
          </span>
          <span className="font-mono-tech text-xs text-[var(--fg-muted)]">{showCookies ? "Hide −" : "Show +"}</span>
        </button>

        {showCookies && (
          <div className="mt-4 space-y-4">
            <p className="text-xs text-[var(--fg-muted)]">
              Cookies stay on this machine — the engine reads them locally and never uploads them.
              For YouTube CAPTCHA or private videos, pick your browser, or export a cookies.txt with
              an extension like &ldquo;Get cookies.txt LOCALLY&rdquo; and paste it below.
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "none", label: "No cookies", icon: null },
                  { id: "browser", label: "From my browser", icon: <UserRound size={13} /> },
                  { id: "file", label: "Paste cookies.txt", icon: <FileText size={13} /> },
                ] as Array<{ id: CookieMode; label: string; icon: React.ReactNode }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCookieMode(opt.id)}
                  aria-pressed={cookieMode === opt.id}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-transform ${
                    cookieMode === opt.id
                      ? "btn-forest"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>

            {cookieMode === "browser" && (
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-[var(--fg-primary)]" htmlFor="cookie-browser">
                  Browser profile source
                </label>
                <select
                  id="cookie-browser"
                  value={cookieBrowser}
                  onChange={(e) => setCookieBrowser(e.target.value)}
                  className="min-h-[44px] w-full max-w-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--fg-primary)]"
                >
                  {COOKIE_BROWSERS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </select>
                <label className="block text-xs font-semibold text-[var(--fg-primary)]" htmlFor="cookie-profile">
                  Optional profile / keyring (e.g. &ldquo;Profile 1&rdquo;)
                </label>
                <input
                  id="cookie-profile"
                  type="text"
                  value={cookieProfile}
                  onChange={(e) => setCookieProfile(e.target.value)}
                  placeholder="Leave empty for the default profile"
                  className="min-h-[44px] w-full max-w-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--fg-primary)]"
                />
                <p className="text-xs text-[var(--fg-muted)]">
                  Chrome/Edge must be fully closed while extracting cookies on Windows.
                </p>
              </div>
            )}

            {cookieMode === "file" && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[var(--fg-primary)]" htmlFor="cookie-file-text">
                  Netscape cookies.txt content
                </label>
                <textarea
                  id="cookie-file-text"
                  value={cookieFileText}
                  onChange={(e) => setCookieFileText(e.target.value)}
                  rows={6}
                  placeholder={"# Netscape HTTP Cookie File\n.youtube.com\tTRUE\t/\tTRUE\t0\tKEY\tvalue"}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 font-mono-tech text-xs text-[var(--fg-primary)]"
                />
                <p className="text-xs text-[var(--fg-muted)]">
                  Treat cookies like passwords — never paste them into sites you don&rsquo;t trust.
                  They are saved only inside this engine&rsquo;s local folder.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-[var(--accent-crimson-solid)] px-4 py-3 text-sm font-medium text-[var(--accent-crimson-ink)]"
        >
          <p>{error}</p>
          {localEnginePageUrl && (
            <a
              href={localEnginePageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block font-bold underline"
            >
              Open local Link Studio directly
            </a>
          )}
        </div>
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

          {inspected.cookieNote && (
            <p className="font-mono-tech rounded-2xl bg-[var(--bg-surface)] px-4 py-2.5 text-xs text-[var(--fg-primary)]">
              {inspected.cookieNote}
            </p>
          )}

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
              href={`${engineUrl}/api/file/${job.jobId}`}
              download={job.filename ?? undefined}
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
