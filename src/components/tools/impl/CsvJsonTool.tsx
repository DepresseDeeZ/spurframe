"use client";

import React, { useMemo, useState } from "react";
import { Copy, Download } from "lucide-react";
import { jsonToCsv, parseCsvRows } from "@/lib/tools/extra-utils";

const SAMPLE_CSV = "name,category,local\nImage Compress,Images,yes\nPDF Merge,PDF,yes\nLink Studio,Media,yes";

export function CsvJsonTool() {
  const [direction, setDirection] = useState<"csv-to-json" | "json-to-csv">("csv-to-json");
  const [delimiter, setDelimiter] = useState(",");
  const [input, setInput] = useState(SAMPLE_CSV);
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => {
    try {
      if (direction === "csv-to-json") {
        const rows = parseCsvRows(input, delimiter);
        return { ok: true as const, output: JSON.stringify(rows, null, 2) };
      }
      return { ok: true as const, output: jsonToCsv(input, delimiter) };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : "Could not convert input.",
      };
    }
  }, [direction, delimiter, input]);

  function handleDownload() {
    if (!result.ok) return;
    const isJson = direction === "csv-to-json";
    const blob = new Blob([result.output], {
      type: isJson ? "application/json" : "text/csv",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = isJson ? "spurframe-converted.json" : "spurframe-converted.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1 rounded-full bg-[var(--bg-soft)] p-1">
            {(
              [
                ["CSV to JSON", "csv-to-json"],
                ["JSON to CSV", "json-to-csv"],
              ] as const
            ).map(([label, dir]) => (
              <button
                key={dir}
                type="button"
                onClick={() => {
                  if (result.ok) setInput(result.output);
                  setDirection(dir);
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                  direction === dir ? "tab-active-pill" : "text-[var(--fg-muted)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="CSV delimiter"
            value={delimiter}
            onChange={(e) => setDelimiter(e.target.value)}
            className="min-h-[38px] rounded-full bg-[var(--bg-soft)] px-4 text-xs font-semibold text-[var(--fg-primary)]"
          >
            <option value=",">Comma (,)</option>
            <option value=";">Semicolon (;)</option>
            <option value="\t">Tab</option>
          </select>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={!result.ok}
            onClick={async () => {
              if (!result.ok) return;
              await navigator.clipboard.writeText(result.output);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
            className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-45"
          >
            <Copy size={14} />
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          <button
            type="button"
            disabled={!result.ok}
            onClick={handleDownload}
            className="btn-azure inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-45"
          >
            <Download size={14} />
            <span>Download</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <textarea
          rows={10}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          aria-label="Structured data input"
          className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-5 text-sm text-[var(--fg-ink)]"
        />
        <pre className="font-mono-tech max-h-[280px] overflow-auto rounded-3xl bg-[var(--bg-soft)] p-5 text-sm text-[var(--fg-ink)]">
          {result.ok ? result.output : result.error}
        </pre>
      </div>
    </div>
  );
}
