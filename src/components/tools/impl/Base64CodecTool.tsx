"use client";

import React, { useMemo, useState } from "react";
import { Copy } from "lucide-react";
import { decodeUtf8Base64, encodeUtf8Base64 } from "@/lib/tools/extra-utils";

type CodecMode = "base64-encode" | "base64-decode" | "url-encode" | "url-decode";

export function Base64CodecTool() {
  const [mode, setMode] = useState<CodecMode>("base64-encode");
  const [input, setInput] = useState('{"studio":"SPURFRAME","local":true}');
  const [copied, setCopied] = useState(false);

  const output = useMemo(() => {
    try {
      if (mode === "base64-encode") return { ok: true as const, val: encodeUtf8Base64(input) };
      if (mode === "base64-decode") return { ok: true as const, val: decodeUtf8Base64(input) };
      if (mode === "url-encode") return { ok: true as const, val: encodeURIComponent(input) };
      return { ok: true as const, val: decodeURIComponent(input) };
    } catch {
      return { ok: false as const, err: "Input is malformed for the selected decoder." };
    }
  }, [input, mode]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-full bg-[var(--bg-soft)] p-1">
          {(
            [
              ["Base64 encode", "base64-encode"],
              ["Base64 decode", "base64-decode"],
              ["URL encode", "url-encode"],
              ["URL decode", "url-decode"],
            ] as const
          ).map(([label, m]) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                mode === m ? "tab-active-pill" : "text-[var(--fg-muted)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={!output.ok}
          onClick={async () => {
            if (!output.ok) return;
            await navigator.clipboard.writeText(output.val);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          }}
          className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-45"
        >
          <Copy size={14} />
          <span>{copied ? "Copied" : "Copy output"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <textarea
          rows={8}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          aria-label="Codec input"
          className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-5 text-sm text-[var(--fg-ink)]"
        />
        <pre className="font-mono-tech min-h-[210px] overflow-auto whitespace-pre-wrap break-all rounded-3xl bg-[var(--bg-soft)] p-5 text-sm text-[var(--fg-ink)]">
          {output.ok ? output.val : output.err}
        </pre>
      </div>
    </div>
  );
}
