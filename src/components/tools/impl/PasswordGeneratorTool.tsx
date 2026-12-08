"use client";

import React, { useMemo, useState } from "react";
import { Copy, RefreshCw } from "lucide-react";
import { generateSecurePassword } from "@/lib/tools/extra-utils";

export function PasswordGeneratorTool() {
  const [length, setLength] = useState(20);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [seedTick, setSeedTick] = useState(0);
  const [copied, setCopied] = useState(false);

  const generated = useMemo(() => {
    void seedTick;
    return generateSecurePassword({ length, upper, lower, digits, symbols });
  }, [length, upper, lower, digits, symbols, seedTick]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[var(--bg-forest)] p-6 text-[var(--fg-on-forest)]">
        <div className="min-w-0 flex-1">
          <span className="font-mono-tech text-xs text-[var(--accent-lime)]">
            {generated.entropyBits} bits entropy (Web Crypto CSPRNG)
          </span>
          <p className="font-mono-tech mt-2 break-all text-xl font-bold sm:text-2xl">
            {generated.password}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => setSeedTick((s) => s + 1)}
            aria-label="Regenerate password"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--bg-forest-deep)] text-[var(--accent-lime)]"
          >
            <RefreshCw size={16} />
          </button>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(generated.password);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
            className="btn-lime inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold"
          >
            <Copy size={14} />
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 rounded-3xl bg-[var(--bg-soft)] p-6 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between text-sm font-semibold">
            <label htmlFor="pw-len">Length</label>
            <span className="font-mono-tech">{length} chars</span>
          </div>
          <input
            id="pw-len"
            type="range"
            min={8}
            max={64}
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
            className="accent-studio-control mt-3 w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {[
            ["Uppercase", upper, setUpper],
            ["Lowercase", lower, setLower],
            ["Numbers", digits, setDigits],
            ["Symbols", symbols, setSymbols],
          ].map(([label, val, setter]) => (
            <label
              key={String(label)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--fg-primary)]"
            >
              <input
                type="checkbox"
                checked={Boolean(val)}
                onChange={(e) =>
                  (setter as React.Dispatch<React.SetStateAction<boolean>>)(e.target.checked)
                }
                className="accent-studio-control h-4 w-4"
              />
              <span>{String(label)}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
