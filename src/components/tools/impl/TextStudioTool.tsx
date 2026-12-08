"use client";

import React, { useMemo, useState } from "react";
import { Copy, RotateCcw } from "lucide-react";
import { analyzeText, convertTextCase, type CaseTarget } from "@/lib/tools/extra-utils";

export function TextStudioTool() {
  const [text, setText] = useState(
    "SPURFRAME turns everyday browser chores into kinetic studio tools without uploading your work.",
  );
  const [copied, setCopied] = useState(false);
  const metrics = useMemo(() => analyzeText(text), [text]);

  async function handleCopy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  function applyCase(target: CaseTarget) {
    setText(convertTextCase(text, target));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["UPPERCASE", "upper"],
              ["lowercase", "lower"],
              ["Title Case", "title"],
              ["camelCase", "camel"],
              ["snake_case", "snake"],
              ["kebab-case", "kebab"],
            ] as const
          ).map(([label, mode]) => (
            <button
              key={mode}
              type="button"
              onClick={() => applyCase(mode)}
              className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold text-[var(--fg-primary)] transition-colors hover:bg-[var(--bg-forest)] hover:text-[var(--fg-on-forest)]"
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Copy size={14} />
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          <button
            type="button"
            onClick={() => setText("")}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs text-[var(--fg-muted)]"
          >
            <RotateCcw size={14} />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        placeholder="Paste or type text to count words and transform casing..."
        aria-label="Text studio input"
        className="w-full rounded-3xl bg-[var(--bg-soft)] p-5 text-sm text-[var(--fg-ink)] focus:outline-none"
      />

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          ["Words", metrics.words],
          ["Characters", metrics.chars],
          ["No spaces", metrics.charsNoSpaces],
          ["Lines", metrics.lines],
          ["Read time", `${metrics.readingMinutes}m`],
        ].map(([label, val]) => (
          <div key={String(label)} className="rounded-2xl bg-[var(--bg-soft)] p-4">
            <dt className="text-xs text-[var(--fg-muted)]">{label}</dt>
            <dd className="font-mono-tech mt-1 text-xl font-bold text-[var(--fg-primary)]">{val}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
