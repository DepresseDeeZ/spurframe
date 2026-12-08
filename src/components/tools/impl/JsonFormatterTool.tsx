"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Copy, Download, RotateCcw, Upload } from "lucide-react";
import { formatJsonInput, type JsonIndentMode } from "@/lib/tools/json-format";
import { getStagedFile } from "@/lib/storage";

const SAMPLE_JSON = JSON.stringify(
  {
    studio: "SPURFRAME",
    mode: "local-only",
    palette: { forest: "#0A291C", lime: "#C8FA46", coral: "#FF7864" },
    features: ["IndexedDB staging", "Fuzzy search", "GSAP morph motion"],
  },
  null,
  2,
);

export function JsonFormatterTool() {
  const searchParams = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [input, setInput] = useState(SAMPLE_JSON);
  const [indent, setIndent] = useState<JsonIndentMode>("2");
  const [sortKeys, setSortKeys] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const stagedId = searchParams.get("staged");
    if (!stagedId) return;
    void getStagedFile(stagedId).then(async (rec) => {
      if (rec) {
        const text = await rec.blob.text();
        setInput(text);
      }
    });
  }, [searchParams]);

  const formatted = useMemo(() => {
    try {
      return { ok: true as const, data: formatJsonInput(input, indent, sortKeys) };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : "Invalid JSON syntax.",
      };
    }
  }, [input, indent, sortKeys]);

  async function handleCopy() {
    if (!formatted.ok) return;
    await navigator.clipboard.writeText(formatted.data.output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleDownload() {
    if (!formatted.ok) return;
    const blob = new Blob([formatted.data.output], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "spurframe-formatted.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleReset() {
    setInput("");
    setIndent("2");
    setSortKeys(false);
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 rounded-full bg-[var(--bg-soft)] p-1">
          {(
            [
              { label: "2 spaces", value: "2" },
              { label: "4 spaces", value: "4" },
              { label: "Tab", value: "tab" },
              { label: "Minify", value: "minify" },
            ] as const
          ).map((mode) => (
            <button
              key={mode.value}
              type="button"
              onClick={() => setIndent(mode.value)}
              className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition-colors ${
                indent === mode.value
                  ? "tab-active-pill"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
              }`}
            >
              {mode.label}
            </button>
          ))}

          <label className="ml-1 mr-2 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--fg-primary)]">
            <input
              type="checkbox"
              checked={sortKeys}
              onChange={(e) => setSortKeys(e.target.checked)}
              className="accent-studio-control h-4 w-4"
            />
            <span>Sort A to Z</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json,.txt"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setInput(await f.text());
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--bg-soft)] px-4 text-xs font-semibold text-[var(--fg-primary)]"
          >
            <Upload size={14} />
            <span>Load file</span>
          </button>
          <button
            type="button"
            onClick={() => setInput(SAMPLE_JSON)}
            className="min-h-[38px] rounded-full bg-[var(--bg-soft)] px-4 text-xs font-semibold text-[var(--fg-primary)]"
          >
            Sample
          </button>
          <button
            type="button"
            disabled={!formatted.ok}
            onClick={() => void handleCopy()}
            className="btn-forest inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold disabled:opacity-45"
          >
            <Copy size={14} />
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          <button
            type="button"
            disabled={!formatted.ok}
            onClick={handleDownload}
            className="btn-azure inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold disabled:opacity-45"
          >
            <Download size={14} />
            <span>Download</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Input / Output Panes */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <label
            htmlFor="json-input"
            className="mb-2 block text-xs font-semibold text-[var(--fg-muted)]"
          >
            Input JSON
          </label>
          <textarea
            id="json-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={14}
            spellCheck={false}
            placeholder="Paste raw JSON here..."
            className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-5 text-sm text-[var(--fg-ink)] focus:outline-none"
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--fg-muted)]">Formatted Output</span>
            {formatted.ok ? (
              <span className="font-mono-tech font-semibold text-[var(--accent-azure)]">
                Valid ({formatted.data.keyCount} keys, {formatted.data.byteLength} B)
              </span>
            ) : (
              <span className="font-mono-tech font-semibold text-[var(--accent-crimson)]">
                Syntax error
              </span>
            )}
          </div>
          {formatted.ok ? (
            <pre className="font-mono-tech h-[338px] overflow-auto rounded-3xl bg-[var(--bg-soft)] p-5 text-sm text-[var(--fg-ink)]">
              {formatted.data.output}
            </pre>
          ) : (
            <div className="h-[338px] rounded-3xl bg-[var(--accent-crimson-solid)] p-5 text-sm text-[var(--accent-crimson-ink)]">
              {formatted.error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
