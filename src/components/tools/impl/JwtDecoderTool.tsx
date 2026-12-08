"use client";

import React, { useMemo, useState } from "react";
import { Copy, Download, RotateCcw } from "lucide-react";
import { decodeJwtToken } from "@/lib/tools/jwt";

// Clearly non-secret documentation example JWT (HMAC-SHA256 demo payload, no real credentials)
const SAMPLE_JWT = [
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9",
  "eyJzdWIiOiJzcHVyZnJhbWUtZGVtbyIsIm5hbWUiOiJBdGVsaWVyIFVzZXIiLCJyb2xlIjoiZWRpdG9yIiwiaWF0IjoxNzAwMDAwMDAwLCJleHAiOjE5MDAwMDAwMDB9",
  "demo-signature-placeholder",
].join(".");

export function JwtDecoderTool() {
  const [token, setToken] = useState(SAMPLE_JWT);
  const [copiedKey, setCopiedKey] = useState<"header" | "payload" | null>(null);

  const decoded = useMemo(() => {
    try {
      return { ok: true as const, data: decodeJwtToken(token) };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : "Invalid JWT.",
      };
    }
  }, [token]);

  async function copyPart(part: "header" | "payload") {
    if (!decoded.ok) return;
    const text = JSON.stringify(decoded.data[part], null, 2);
    await navigator.clipboard.writeText(text);
    setCopiedKey(part);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  function handleDownload() {
    if (!decoded.ok) return;
    const content = JSON.stringify(
      { header: decoded.data.header, payload: decoded.data.payload },
      null,
      2,
    );
    const blob = new Blob([content], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "decoded-jwt.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setToken(SAMPLE_JWT)}
            className="min-h-[38px] rounded-full bg-[var(--bg-soft)] px-4 text-xs font-semibold text-[var(--fg-primary)]"
          >
            Load sample
          </button>
          <button
            type="button"
            onClick={() => setToken("")}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 text-xs text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {decoded.ok && decoded.data.isExpired !== null && (
            <span
              className={`font-mono-tech rounded-full px-3.5 py-1 text-xs font-semibold ${
                decoded.data.isExpired ? "badge-crimson" : "tab-active-pill"
              }`}
            >
              {decoded.data.isExpired ? "Expired" : "Unexpired"}
            </span>
          )}
          <button
            type="button"
            disabled={!decoded.ok}
            onClick={handleDownload}
            className="btn-forest inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold disabled:opacity-45"
          >
            <Download size={14} />
            <span>Download JSON</span>
          </button>
        </div>
      </div>

      <div>
        <label
          htmlFor="jwt-input"
          className="mb-2 block text-xs font-semibold text-[var(--fg-muted)]"
        >
          Encoded JWT
        </label>
        <textarea
          id="jwt-input"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          rows={4}
          spellCheck={false}
          placeholder="Paste header.payload.signature token..."
          className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-5 text-sm text-[var(--fg-ink)] focus:outline-none"
        />
      </div>

      {!decoded.ok ? (
        <p className="rounded-2xl bg-[var(--accent-crimson-solid)] p-4 text-sm text-[var(--accent-crimson-ink)]">
          {decoded.error}
        </p>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--fg-muted)]">Header</span>
                <button
                  type="button"
                  onClick={() => void copyPart("header")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-azure)] hover:underline"
                >
                  <Copy size={12} />
                  <span>{copiedKey === "header" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <pre className="font-mono-tech overflow-x-auto text-sm text-[var(--fg-ink)]">
                {JSON.stringify(decoded.data.header, null, 2)}
              </pre>
            </div>

            <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--fg-muted)]">Payload</span>
                <button
                  type="button"
                  onClick={() => void copyPart("payload")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-azure)] hover:underline"
                >
                  <Copy size={12} />
                  <span>{copiedKey === "payload" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <pre className="font-mono-tech overflow-x-auto text-sm text-[var(--fg-ink)]">
                {JSON.stringify(decoded.data.payload, null, 2)}
              </pre>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-3xl bg-[var(--bg-mist)] p-5 text-xs sm:grid-cols-3">
            <div>
              <span className="block text-[var(--fg-muted)]">Issued at (iat)</span>
              <span className="font-mono-tech font-semibold text-[var(--fg-primary)]">
                {decoded.data.issuedAt ?? "N/A"}
              </span>
            </div>
            <div>
              <span className="block text-[var(--fg-muted)]">Expires at (exp)</span>
              <span className="font-mono-tech font-semibold text-[var(--fg-primary)]">
                {decoded.data.expiresAt ?? "N/A"}
              </span>
            </div>
            <div>
              <span className="block text-[var(--fg-muted)]">Not before (nbf)</span>
              <span className="font-mono-tech font-semibold text-[var(--fg-primary)]">
                {decoded.data.notBefore ?? "N/A"}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
