"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeftRight, CheckCircle2, Copy, Download, RotateCcw, XCircle } from "lucide-react";
import { computeContrast, normalizeHex } from "@/lib/tools/contrast";

const PRESETS = [
  { label: "Lime on Forest", fg: "#C8FA46", bg: "#0A291C" },
  { label: "Espresso on Coral", fg: "#181513", bg: "#FF7864" },
  { label: "Ivory on Teal", fg: "#FCFAF6", bg: "#146B74" },
  { label: "Forest on Studio", fg: "#0D2419", bg: "#FCFCFA" },
  { label: "Forest on Meadow", fg: "#0A291C", bg: "#86DC54" },
];

export function ContrastCheckerTool() {
  const [fgInput, setFgInput] = useState("#C8FA46");
  const [bgInput, setBgInput] = useState("#0A291C");
  const [copied, setCopied] = useState(false);

  const normalizedFg = normalizeHex(fgInput);
  const normalizedBg = normalizeHex(bgInput);

  const result = useMemo(() => {
    if (!normalizedFg || !normalizedBg) return null;
    return computeContrast(normalizedFg, normalizedBg);
  }, [normalizedFg, normalizedBg]);

  function handleSwap() {
    setFgInput(bgInput);
    setBgInput(fgInput);
  }

  function handleReset() {
    setFgInput("#C8FA46");
    setBgInput("#0A291C");
  }

  async function handleCopy() {
    if (!result || !normalizedFg || !normalizedBg) return;
    const summary = `Foreground: ${normalizedFg}\nBackground: ${normalizedBg}\nContrast: ${result.ratioLabel}\nAA Normal: ${result.aaNormal ? "PASS" : "FAIL"}\nAA Large: ${result.aaLarge ? "PASS" : "FAIL"}\nAAA Normal: ${result.aaaNormal ? "PASS" : "FAIL"}`;
    await navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleDownload() {
    if (!result || !normalizedFg || !normalizedBg) return;
    const payload = JSON.stringify(
      { foreground: normalizedFg, background: normalizedBg, ...result },
      null,
      2,
    );
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "wcag-contrast-report.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Presets + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setFgInput(preset.fg);
                setBgInput(preset.bg);
              }}
              className="rounded-full bg-[var(--bg-soft)] px-4 py-1.5 text-xs font-semibold text-[var(--fg-primary)] transition-colors hover:bg-[var(--bg-forest)] hover:text-[var(--fg-on-forest)]"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSwap}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--bg-soft)] px-4 text-xs font-semibold text-[var(--fg-primary)]"
          >
            <ArrowLeftRight size={14} />
            <span>Swap</span>
          </button>
          <button
            type="button"
            disabled={!result}
            onClick={() => void handleCopy()}
            className="btn-forest inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold disabled:opacity-45"
          >
            <Copy size={14} />
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          <button
            type="button"
            disabled={!result}
            onClick={handleDownload}
            className="btn-azure inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold disabled:opacity-45"
          >
            <Download size={14} />
            <span>Export</span>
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.4fr]">
        {/* Color Inputs */}
        <div className="space-y-4">
          <ColorField
            id="fg-color"
            label="Foreground (text)"
            value={fgInput}
            normalized={normalizedFg}
            onChange={setFgInput}
          />
          <ColorField
            id="bg-color"
            label="Background (surface)"
            value={bgInput}
            normalized={normalizedBg}
            onChange={setBgInput}
          />
        </div>

        {/* Live Preview & WCAG Scorecard */}
        <div className="space-y-4">
          {!result || !normalizedFg || !normalizedBg ? (
            <p className="rounded-2xl bg-[var(--accent-crimson-solid)] p-4 text-sm text-[var(--accent-crimson-ink)]">
              Enter valid 3-digit or 6-digit hex colors (for example, #0A291C and #C8FA46).
            </p>
          ) : (
            <>
              <div
                style={{ backgroundColor: normalizedBg, color: normalizedFg }}
                className="rounded-3xl p-7"
              >
                <p className="font-display text-3xl font-extrabold">
                  Tools with precision. Creativity without limits.
                </p>
                <p className="mt-2 text-sm">
                  Standard 14 to 16 px body copy checked under WCAG 2.1 relative luminance rules.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                <div className="col-span-2 rounded-2xl bg-[var(--bg-soft)] p-3.5 sm:col-span-2">
                  <span className="block text-xs text-[var(--fg-muted)]">Ratio</span>
                  <span className="font-mono-tech text-xl font-bold text-[var(--fg-primary)]">
                    {result.ratioLabel}
                  </span>
                </div>
                <ComplianceTile label="AA Normal" threshold="≥ 4.5:1" pass={result.aaNormal} />
                <ComplianceTile label="AA Large" threshold="≥ 3.0:1" pass={result.aaLarge} />
                <ComplianceTile label="AAA Normal" threshold="≥ 7.0:1" pass={result.aaaNormal} />
                <ComplianceTile label="AAA Large" threshold="≥ 4.5:1" pass={result.aaaLarge} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function ColorField({
  id,
  label,
  value,
  normalized,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  normalized: string | null;
  onChange: (next: string) => void;
}) {
  return (
    <div className="rounded-3xl bg-[var(--bg-soft)] p-4">
      <label htmlFor={id} className="block text-sm font-semibold text-[var(--fg-primary)]">
        {label}
      </label>
      <div className="mt-2 flex items-center gap-3">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={normalized ?? "#000000"}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-10 w-12 cursor-pointer rounded-full bg-transparent p-0.5"
        />
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          className="font-mono-tech min-h-[40px] w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm text-[var(--fg-ink)]"
        />
      </div>
    </div>
  );
}

function ComplianceTile({
  label,
  threshold,
  pass,
}: {
  label: string;
  threshold: string;
  pass: boolean;
}) {
  return (
    <div className="rounded-2xl bg-[var(--bg-soft)] p-3">
      <span className="block text-xs font-semibold text-[var(--fg-muted)]">{label}</span>
      <span className="font-mono-tech block text-[11px] text-[var(--fg-muted)]">{threshold}</span>
      <span
        className={`mt-1.5 inline-flex items-center gap-1 font-mono-tech text-xs font-semibold ${
          pass ? "text-[var(--accent-azure)]" : "text-[var(--accent-crimson)]"
        }`}
      >
        {pass ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
        <span>{pass ? "PASS" : "FAIL"}</span>
      </span>
    </div>
  );
}
