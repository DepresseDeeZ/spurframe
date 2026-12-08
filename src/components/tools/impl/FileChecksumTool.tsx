"use client";

import React, { useRef, useState } from "react";
import { CheckCircle2, Copy, ShieldAlert, Upload } from "lucide-react";

type HashAlgo = "SHA-256" | "SHA-384" | "SHA-512" | "SHA-1";

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function FileChecksumTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [algo, setAlgo] = useState<HashAlgo>("SHA-256");
  const [fileName, setFileName] = useState<string | null>(null);
  const [digest, setDigest] = useState<string>("");
  const [expected, setExpected] = useState("");
  const [copied, setCopied] = useState(false);

  async function computeBuffer(buf: ArrayBuffer, label: string, selectedAlgo: HashAlgo) {
    const hashBuf = await crypto.subtle.digest(selectedAlgo, buf);
    setFileName(label);
    setDigest(toHex(hashBuf));
  }

  async function handleFile(file: File, nextAlgo = algo) {
    const buf = await file.arrayBuffer();
    await computeBuffer(buf, file.name, nextAlgo);
  }

  async function handleTextSample() {
    const enc = new TextEncoder().encode("SPURFRAME local verification payload");
    await computeBuffer(enc.buffer, "sample-payload.txt", algo);
  }

  const normalizedExpected = expected.trim().toLowerCase();
  const isMatch = Boolean(digest && normalizedExpected && digest === normalizedExpected);
  const isMismatch = Boolean(digest && normalizedExpected && digest !== normalizedExpected);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 rounded-full bg-[var(--bg-soft)] p-1">
          {(["SHA-256", "SHA-384", "SHA-512", "SHA-1"] as const).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => {
                setAlgo(a);
                setDigest("");
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                algo === a ? "tab-active-pill" : "text-[var(--fg-muted)]"
              }`}
            >
              {a}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="btn-forest inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold"
          >
            <Upload size={14} />
            <span>Select file</span>
          </button>
          <button
            type="button"
            onClick={() => void handleTextSample()}
            className="rounded-full bg-[var(--bg-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--fg-primary)]"
          >
            Hash sample
          </button>
        </div>
      </div>

      <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--fg-muted)]">
          <span>{fileName ? `${algo} for ${fileName}` : `Waiting for file (${algo})`}</span>
          {digest && (
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(digest);
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              }}
              className="inline-flex items-center gap-1 font-semibold text-[var(--accent-azure)]"
            >
              <Copy size={13} />
              <span>{copied ? "Copied" : "Copy digest"}</span>
            </button>
          )}
        </div>
        <p className="font-mono-tech mt-2 break-all text-sm font-semibold text-[var(--fg-primary)]">
          {digest || "Drop or choose any local file to compute cryptographic checksums offline."}
        </p>
      </div>

      <div>
        <label htmlFor="expected-hash" className="block text-xs font-semibold text-[var(--fg-muted)]">
          Verify against expected checksum (optional)
        </label>
        <input
          id="expected-hash"
          type="text"
          value={expected}
          onChange={(e) => setExpected(e.target.value)}
          placeholder="Paste published SHA hash to compare..."
          className="font-mono-tech mt-2 min-h-[44px] w-full rounded-full bg-[var(--bg-soft)] px-4 text-sm text-[var(--fg-primary)]"
        />
        {isMatch && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-azure)]">
            <CheckCircle2 size={14} />
            <span>Checksums match identically.</span>
          </p>
        )}
        {isMismatch && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-crimson)]">
            <ShieldAlert size={14} />
            <span>Mismatch detected. Do not trust this file integrity.</span>
          </p>
        )}
      </div>
    </div>
  );
}
