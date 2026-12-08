"use client";

import React, { useMemo, useState } from "react";
import { Copy } from "lucide-react";
import { hexToRgbHsl } from "@/lib/tools/extra-utils";

export function ColorConverterTool() {
  const [hex, setHex] = useState("#1453AD");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const parsed = useMemo(() => hexToRgbHsl(hex), [hex]);

  async function copyVal(key: string, val: string) {
    await navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4 rounded-3xl bg-[var(--bg-soft)] p-5">
        <input
          type="color"
          aria-label="Pick swatch color"
          value={parsed?.hex ?? "#1453AD"}
          onChange={(e) => setHex(e.target.value.toUpperCase())}
          className="h-14 w-16 cursor-pointer rounded-full bg-transparent"
        />
        <div className="flex-1">
          <label htmlFor="color-hex-in" className="block text-xs font-semibold text-[var(--fg-muted)]">
            HEX Color
          </label>
          <input
            id="color-hex-in"
            type="text"
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            className="font-mono-tech mt-1 min-h-[42px] w-full max-w-xs rounded-full bg-[var(--bg-surface)] px-4 text-sm font-bold text-[var(--fg-primary)]"
          />
        </div>
      </div>

      {!parsed ? (
        <p className="rounded-2xl bg-[var(--accent-crimson-solid)] p-4 text-sm text-[var(--accent-crimson-ink)]">
          Enter a 3-digit or 6-digit hex color code.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            ["HEX", parsed.hex],
            ["RGB", `rgb(${parsed.r}, ${parsed.g}, ${parsed.b})`],
            ["HSL", `hsl(${parsed.h}, ${parsed.s}%, ${parsed.l}%)`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-3xl bg-[var(--bg-soft)] p-5">
              <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
                <span className="font-semibold">{label}</span>
                <button
                  type="button"
                  onClick={() => void copyVal(label, value)}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--accent-azure)]"
                >
                  <Copy size={12} />
                  <span>{copiedKey === label ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <p className="font-mono-tech mt-2 text-base font-bold text-[var(--fg-primary)]">
                {value}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
