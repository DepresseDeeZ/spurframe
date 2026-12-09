"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, FileArchive, KeyRound, Lock, RefreshCw, Shield, Unlock, Upload } from "lucide-react";
import { decodeUtf8Base64, encodeUtf8Base64, generateSecurePassword } from "@/lib/tools/extra-utils";
import {
  computeTotpCode,
  decryptBytesAesGcm,
  detectFileSignature,
  encryptBytesAesGcm,
  formatHexDump,
  generateCryptoKeyPairPem,
  generatePassphrase,
  parseDxfLines,
} from "@/lib/tools/files-security-utils";

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

async function shaHex(bytes: Uint8Array, alg: "SHA-256" | "SHA-512" | "SHA-1" = "SHA-256"): Promise<string> {
  const digest = await crypto.subtle.digest(alg, bytes as BufferSource);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function FilesSecurityWorkbenchTool({ slug }: { slug: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const secondFileRef = useRef<HTMLInputElement>(null);
  const redactCanvasRef = useRef<HTMLCanvasElement>(null);

  const [status, setStatus] = useState("");
  const [textOut, setTextOut] = useState("");
  const [copied, setCopied] = useState(false);

  // Zip / Multi-file state
  const [files, setFiles] = useState<File[]>([]);
  const [zipEntries, setZipEntries] = useState<Array<{ name: string; dir: boolean; blob?: Blob }>>([]);
  const [renamePrefix, setRenamePrefix] = useState("studio_");

  // Security / Crypto state
  const [password, setPassword] = useState("spurframe-passphrase-2026");
  const [plainInput, setPlainInput] = useState("Confidential project notes crafted locally in SPURFRAME.");
  const [cipherInput, setCipherInput] = useState("");
  const [totpSecret, setTotpSecret] = useState("JBSWY3DPEHPK3PXP");
  const [totpState, setTotpState] = useState<{ code: string; remainingSec: number }>({ code: "------", remainingSec: 30 });
  const [keyPair, setKeyPair] = useState<{ publicPem: string; privatePem: string } | null>(null);
  const [passphraseList, setPassphraseList] = useState<string[]>(() =>
    Array.from({ length: 5 }, () => generatePassphrase(5, "-")),
  );
  const [randomList, setRandomList] = useState<string[]>(() =>
    Array.from({ length: 6 }, () => {
      if (slug === "pin-generator") {
        const arr = new Uint32Array(1);
        crypto.getRandomValues(arr);
        return String(arr[0] % 1_000_000).padStart(6, "0");
      }
      if (slug === "random-hex") {
        const arr = crypto.getRandomValues(new Uint8Array(16));
        return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
      }
      if (slug === "random-base64") {
        const arr = crypto.getRandomValues(new Uint8Array(24));
        return btoa(String.fromCharCode(...arr));
      }
      return generateSecurePassword({ length: 24, upper: true, lower: true, digits: true, symbols: true }).password;
    }),
  );

  // Compare & Duplicate & DXF & Image redact state
  const [fileB, setFileB] = useState<File | null>(null);
  const [dxfLines, setDxfLines] = useState<Array<{ x1: number; y1: number; x2: number; y2: number }>>([]);
  const [redactImageUrl, setRedactImageUrl] = useState<string | null>(null);
  const [redactBoxes, setRedactBoxes] = useState<Array<{ x: number; y: number; w: number; h: number }>>([]);

  useEffect(() => {
    if (slug !== "totp-generator") return;
    let active = true;
    const tick = () => {
      void computeTotpCode(totpSecret).then((res) => {
        if (active) setTotpState(res);
      });
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [slug, totpSecret]);

  useEffect(() => {
    if (slug !== "image-redact" || !redactImageUrl) return;
    const canvas = redactCanvasRef.current;
    if (!canvas) return;
    const img = new Image();
    img.src = redactImageUrl;
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      ctx.fillStyle = "#181513";
      for (const box of redactBoxes) ctx.fillRect(box.x, box.y, box.w, box.h);
    };
  }, [slug, redactImageUrl, redactBoxes]);

  async function copy(val: string) {
    await navigator.clipboard.writeText(val);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  // 1. TOTP Generator
  if (slug === "totp-generator") {
    return (
      <div className="space-y-4">
        <input value={totpSecret} onChange={(e) => setTotpSecret(e.target.value)} aria-label="Base32 TOTP secret" className="font-mono-tech w-full rounded-full bg-[var(--bg-soft)] px-5 py-3 text-sm" />
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[var(--bg-forest)] p-6 text-[var(--fg-on-forest)]">
          <div>
            <p className="font-mono-tech text-4xl font-extrabold tracking-widest text-[var(--accent-lime)]">{totpState.code}</p>
            <p className="mt-1 text-xs text-[var(--fg-on-forest-muted)]">Refreshes in {totpState.remainingSec}s (RFC 6238 SHA-1)</p>
          </div>
          <button type="button" onClick={() => void copy(totpState.code)} className="btn-lime rounded-full px-5 py-2.5 text-xs font-bold">
            {copied ? "Copied" : "Copy 6-digit code"}
          </button>
        </div>
      </div>
    );
  }

  // 2. RSA / SSH Keypair Generator
  if (slug === "key-pair-generator" || slug === "ssh-key-generator" || slug === "rsa-key-generator") {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={async () => setKeyPair(await generateCryptoKeyPairPem())}
          className="btn-forest inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold"
        >
          <KeyRound size={15} /> <span>Generate 2048-bit Web Crypto Keypair</span>
        </button>
        {keyPair && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-3xl bg-[var(--bg-soft)] p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold">Public Key (PEM)</span>
                <button type="button" onClick={() => void copy(keyPair.publicPem)} className="text-xs font-semibold underline">Copy</button>
              </div>
              <pre className="font-mono-tech overflow-auto text-[11px]">{keyPair.publicPem}</pre>
            </div>
            <div className="rounded-3xl bg-[var(--bg-soft)] p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold">Private Key (PKCS8 PEM)</span>
                <button type="button" onClick={() => void copy(keyPair.privatePem)} className="text-xs font-semibold underline">Copy</button>
              </div>
              <pre className="font-mono-tech overflow-auto text-[11px]">{keyPair.privatePem}</pre>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 3. Passphrase / Random Tokens / PIN Generators
  if (slug === "passphrase-generator" || slug === "random-hex" || slug === "random-base64" || slug === "pin-generator") {
    const active = slug === "passphrase-generator" ? passphraseList : randomList;
    const joined = active.join("\n");
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              if (slug === "passphrase-generator") {
                setPassphraseList(Array.from({ length: 5 }, () => generatePassphrase(5, "-")));
              } else {
                setRandomList(Array.from({ length: 6 }, () => {
                  if (slug === "pin-generator") {
                    const arr = new Uint32Array(1);
                    crypto.getRandomValues(arr);
                    return String(arr[0] % 1_000_000).padStart(6, "0");
                  }
                  if (slug === "random-hex") {
                    const arr = crypto.getRandomValues(new Uint8Array(16));
                    return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
                  }
                  const arr = crypto.getRandomValues(new Uint8Array(24));
                  return btoa(String.fromCharCode(...arr));
                }));
              }
            }}
            className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <RefreshCw size={14} /> <span>Generate batch</span>
          </button>
          <button type="button" onClick={() => void copy(joined)} className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
            {copied ? "Copied" : "Copy all"}
          </button>
        </div>
        <pre className="font-mono-tech rounded-3xl bg-[var(--bg-soft)] p-5 text-sm font-semibold">{joined}</pre>
      </div>
    );
  }

  // 4. Text Encrypt / Decrypt (AES-256-GCM)
  if (slug === "encrypt-text" || slug === "decrypt-text") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} aria-label="Encryption passphrase" className="min-w-[220px] flex-1 rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs" />
          <button
            type="button"
            onClick={async () => {
              try {
                if (slug === "encrypt-text") {
                  const raw = new TextEncoder().encode(plainInput);
                  const env = await encryptBytesAesGcm(raw, password);
                  setCipherInput(btoa(String.fromCharCode(...env)));
                } else {
                  const bin = atob(plainInput.trim());
                  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
                  const dec = await decryptBytesAesGcm(bytes, password);
                  setCipherInput(new TextDecoder().decode(dec));
                }
              } catch (err) {
                setCipherInput(err instanceof Error ? err.message : "Decryption failed.");
              }
            }}
            className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            {slug === "encrypt-text" ? <Lock size={14} /> : <Unlock size={14} />}
            <span>{slug === "encrypt-text" ? "Encrypt AES-256-GCM" : "Decrypt payload"}</span>
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <textarea rows={6} value={plainInput} onChange={(e) => setPlainInput(e.target.value)} aria-label="Input text" className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-4 text-xs" />
          <div className="space-y-2">
            <pre className="font-mono-tech min-h-[140px] overflow-auto break-all whitespace-pre-wrap rounded-3xl bg-[var(--bg-soft)] p-4 text-xs">{cipherInput || "Result appears here."}</pre>
            {cipherInput && (
              <button type="button" onClick={() => void copy(cipherInput)} className="rounded-full bg-[var(--bg-soft)] px-4 py-1.5 text-xs font-semibold">
                {copied ? "Copied" : "Copy output"}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 5. JWT Inspect
  if (slug === "jwt-inspect") {
    return (
      <div className="space-y-4">
        <textarea rows={3} value={plainInput} onChange={(e) => setPlainInput(e.target.value)} placeholder="Paste JWT token here…" className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-4 text-xs" />
        <button
          type="button"
          onClick={() => {
            try {
              const [h, p] = plainInput.trim().split(".");
              const dec = (s: string) => JSON.parse(decodeUtf8Base64(s.replace(/-/g, "+").replace(/_/g, "/")));
              setTextOut(JSON.stringify({ header: dec(h), payload: dec(p) }, null, 2));
            } catch {
              setTextOut("Provide a valid 3-segment JWT string.");
            }
          }}
          className="btn-forest rounded-full px-5 py-2 text-xs font-semibold"
        >
          Inspect JWT claims
        </button>
        {textOut && <pre className="font-mono-tech rounded-3xl bg-[var(--bg-soft)] p-4 text-xs">{textOut}</pre>}
      </div>
    );
  }

  // 6. File Encrypt / Decrypt (AES-GCM binary)
  if (slug === "encrypt-file" || slug === "decrypt-file") {
    return (
      <div className="space-y-4">
        <input ref={fileRef} type="file" className="sr-only" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => fileRef.current?.click()} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
            <Upload size={14} /> <span>{files[0]?.name || "Choose local file"}</span>
          </button>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} aria-label="File password" className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs" />
          <button
            type="button"
            disabled={!files[0]}
            onClick={async () => {
              const f = files[0];
              if (!f) return;
              try {
                const raw = new Uint8Array(await f.arrayBuffer());
                if (slug === "encrypt-file") {
                  const enc = await encryptBytesAesGcm(raw, password);
                  downloadBlob(new Blob([enc.buffer as ArrayBuffer]), `${f.name}.sfe`);
                  setStatus(`Encrypted ${f.name} -> ${f.name}.sfe`);
                } else {
                  const dec = await decryptBytesAesGcm(raw, password);
                  downloadBlob(new Blob([dec.buffer as ArrayBuffer]), f.name.replace(/\.sfe$/i, "") || "decrypted.bin");
                  setStatus(`Decrypted ${f.name} cleanly.`);
                }
              } catch (err) {
                setStatus(err instanceof Error ? err.message : "Wrong passphrase or corrupt file.");
              }
            }}
            className="btn-azure inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-45"
          >
            <Shield size={14} /> <span>{slug === "encrypt-file" ? "Encrypt & Download .sfe" : "Decrypt & Save"}</span>
          </button>
        </div>
        {status && <p className="rounded-2xl bg-[var(--bg-soft)] p-4 text-xs font-semibold">{status}</p>}
      </div>
    );
  }

  // 7. Image Redact Canvas
  if (slug === "image-redact") {
    return (
      <div className="space-y-4">
        <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) { setRedactBoxes([]); setRedactImageUrl(URL.createObjectURL(f)); }
        }} />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => fileRef.current?.click()} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
            <Upload size={14} /> <span>Choose image</span>
          </button>
          <button type="button" onClick={() => redactCanvasRef.current?.toBlob((b) => b && downloadBlob(b, "redacted.png"))} className="btn-azure inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
            <Download size={14} /> <span>Export redacted PNG</span>
          </button>
        </div>
        <p className="text-xs text-[var(--fg-muted)]">Click anywhere on the image canvas below to stamp solid redaction boxes.</p>
        <canvas
          ref={redactCanvasRef}
          aria-label="Interactive image redaction canvas"
          onClick={(e) => {
            const c = redactCanvasRef.current;
            if (!c) return;
            const rect = c.getBoundingClientRect();
            const scaleX = c.width / Math.max(1, rect.width);
            const scaleY = c.height / Math.max(1, rect.height);
            const x = (e.clientX - rect.left) * scaleX - 45;
            const y = (e.clientY - rect.top) * scaleY - 18;
            setRedactBoxes((prev) => [...prev, { x, y, w: 90, h: 36 }]);
          }}
          className="max-w-full cursor-crosshair rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-soft)]"
        />
      </div>
    );
  }

  // 8. Multi-file, ZIP, Hex, Magic Bytes, EXIF, DXF
  async function handleFileSelection(selected: File[]) {
    setFiles(selected);
    setStatus("");
    setTextOut("");
    if (!selected.length) return;
    const primary = selected[0];
    const buf = new Uint8Array(await primary.arrayBuffer());

    if (slug === "hex-viewer") {
      setTextOut(formatHexDump(buf, 1024));
    } else if (slug === "file-inspector" || slug === "file-type-detector" || slug === "exif-viewer" || slug === "image-metadata") {
      const hash = await shaHex(buf);
      setTextOut(
        [
          `File: ${primary.name}`,
          `Bytes: ${primary.size.toLocaleString()}`,
          `MIME reported: ${primary.type || "unknown"}`,
          `Magic Signature: ${detectFileSignature(buf, primary.name)}`,
          `SHA-256: ${hash}`,
          `Modified: ${new Date(primary.lastModified).toISOString()}`,
        ].join("\n"),
      );
    } else if (slug === "zip-tool" || slug === "zip-browser") {
      const JSZip = (await import("jszip")).default;
      const zip = await JSZip.loadAsync(buf);
      const list: Array<{ name: string; dir: boolean; blob?: Blob }> = [];
      for (const [name, entry] of Object.entries(zip.files)) {
        list.push({ name, dir: entry.dir, blob: entry.dir ? undefined : await entry.async("blob") });
      }
      setZipEntries(list);
      setStatus(`Loaded ${list.length} archive entries.`);
    } else if (slug === "duplicate-files") {
      const byHash = new Map<string, string[]>();
      for (const f of selected) {
        const h = await shaHex(new Uint8Array(await f.arrayBuffer()));
        byHash.set(h, [...(byHash.get(h) ?? []), f.name]);
      }
      const dupes = Array.from(byHash.entries()).filter(([, names]) => names.length > 1);
      setTextOut(dupes.length ? dupes.map(([h, n]) => `SHA256 ${h.slice(0, 12)}… -> ${n.join(", ")}`).join("\n") : "No identical files detected.");
    } else if (slug === "file-size-analyzer" || slug === "folder-inspector") {
      const sorted = [...selected].sort((a, b) => b.size - a.size);
      const total = sorted.reduce((s, f) => s + f.size, 0);
      setTextOut(`Total: ${(total / 1024).toFixed(1)} KB across ${sorted.length} files\n\n` + sorted.map((f) => `${f.name} — ${(f.size / 1024).toFixed(1)} KB`).join("\n"));
    } else if (slug === "dxf-viewer" || slug === "dxf-to-pdf") {
      const txt = new TextDecoder().decode(buf);
      const parsed = parseDxfLines(txt);
      setDxfLines(parsed);
      setStatus(`Parsed ${parsed.length} DXF line entities.`);
    }
  }

  return (
    <div className="space-y-4">
      <input
        ref={fileRef}
        type="file"
        multiple={["zip-create", "duplicate-files", "batch-rename", "file-size-analyzer", "folder-inspector", "batch-images", "contact-sheet"].includes(slug)}
        className="sr-only"
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []);
          void handleFileSelection(picked);
        }}
      />
      <input ref={secondFileRef} type="file" className="sr-only" onChange={(e) => setFileB(e.target.files?.[0] ?? null)} />

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => fileRef.current?.click()} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
          <Upload size={14} /> <span>Select file(s) ({files.length})</span>
        </button>

        {slug === "file-compare" && (
          <>
            <button type="button" onClick={() => secondFileRef.current?.click()} className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
              {fileB ? `Compare with: ${fileB.name}` : "Choose second file"}
            </button>
            <button
              type="button"
              disabled={!files[0] || !fileB}
              onClick={async () => {
                if (!files[0] || !fileB) return;
                const a = await shaHex(new Uint8Array(await files[0].arrayBuffer()));
                const b = await shaHex(new Uint8Array(await fileB.arrayBuffer()));
                setTextOut(`File A (${files[0].size}B): ${a}\nFile B (${fileB.size}B): ${b}\nMatch: ${a === b ? "IDENTICAL BYTE-FOR-BYTE" : "DIFFERENT"}`);
              }}
              className="btn-azure rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-45"
            >
              Compare hashes
            </button>
          </>
        )}

        {(slug === "zip-create" || slug === "batch-rename") && (
          <>
            {slug === "batch-rename" && (
              <input value={renamePrefix} onChange={(e) => setRenamePrefix(e.target.value)} aria-label="Filename prefix" className="font-mono-tech rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs" />
            )}
            <button
              type="button"
              disabled={!files.length}
              onClick={async () => {
                const JSZip = (await import("jszip")).default;
                const zip = new JSZip();
                for (const f of files) {
                  zip.file(slug === "batch-rename" ? `${renamePrefix}${f.name}` : f.name, await f.arrayBuffer());
                }
                const blob = await zip.generateAsync({ type: "blob" });
                downloadBlob(blob, `${slug}.zip`);
                setStatus(`Bundled ${files.length} files into ${slug}.zip`);
              }}
              className="btn-azure inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-45"
            >
              <FileArchive size={14} /> <span>Create & Download ZIP</span>
            </button>
          </>
        )}

        {(slug === "exif-remover" || slug === "remove-metadata") && (
          <button
            type="button"
            disabled={!files[0]}
            onClick={async () => {
              const f = files[0];
              if (!f) return;
              const img = new Image();
              img.src = URL.createObjectURL(f);
              await new Promise((r) => { img.onload = r; });
              const c = document.createElement("canvas");
              c.width = img.width;
              c.height = img.height;
              c.getContext("2d")?.drawImage(img, 0, 0);
              c.toBlob((b) => b && downloadBlob(b, `clean-${f.name.replace(/\.[^.]+$/, "")}.png`), "image/png");
              setStatus("Re-encoded pixel matrix without EXIF or GPS metadata.");
            }}
            className="btn-azure rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-45"
          >
            Strip metadata & download PNG
          </button>
        )}

        {(slug === "batch-images" || slug === "contact-sheet") && (
          <button
            type="button"
            disabled={!files.length}
            onClick={async () => {
              if (slug === "contact-sheet") {
                const cols = 3;
                const tile = 220;
                const rows = Math.ceil(files.length / cols);
                const c = document.createElement("canvas");
                c.width = cols * tile;
                c.height = rows * tile;
                const ctx = c.getContext("2d");
                if (!ctx) return;
                ctx.fillStyle = "#FFFFFF";
                ctx.fillRect(0, 0, c.width, c.height);
                for (let i = 0; i < files.length; i++) {
                  const img = new Image();
                  img.src = URL.createObjectURL(files[i]);
                  await new Promise((r) => { img.onload = r; });
                  ctx.drawImage(img, (i % cols) * tile + 8, Math.floor(i / cols) * tile + 8, tile - 16, tile - 16);
                }
                c.toBlob((b) => b && downloadBlob(b, "contact-sheet.png"), "image/png");
                return;
              }
              const JSZip = (await import("jszip")).default;
              const zip = new JSZip();
              for (const f of files) {
                const img = new Image();
                img.src = URL.createObjectURL(f);
                await new Promise((r) => { img.onload = r; });
                const c = document.createElement("canvas");
                c.width = img.width;
                c.height = img.height;
                c.getContext("2d")?.drawImage(img, 0, 0);
                const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.85));
                if (blob) zip.file(`${f.name.replace(/\.[^.]+$/, "")}.webp`, blob);
              }
              const out = await zip.generateAsync({ type: "blob" });
              downloadBlob(out, "batch-webp-images.zip");
            }}
            className="btn-azure rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-45"
          >
            {slug === "contact-sheet" ? "Render contact sheet PNG" : "Batch convert WebP ZIP"}
          </button>
        )}

        {slug === "dxf-to-pdf" && dxfLines.length > 0 && (
          <button
            type="button"
            onClick={async () => {
              const { PDFDocument } = await import("@cantoo/pdf-lib");
              const doc = await PDFDocument.create();
              const page = doc.addPage([612, 792]);
              for (const l of dxfLines.slice(0, 400)) {
                page.drawLine({ start: { x: 40 + (l.x1 % 500), y: 40 + (l.y1 % 700) }, end: { x: 40 + (l.x2 % 500), y: 40 + (l.y2 % 700) } });
              }
              const pdfBytes = await doc.save();
              downloadBlob(new Blob([new Uint8Array(pdfBytes).buffer as ArrayBuffer], { type: "application/pdf" }), "cad-drawing.pdf");
            }}
            className="btn-azure rounded-full px-4 py-2 text-xs font-semibold"
          >
            Export DXF to PDF
          </button>
        )}
      </div>

      {status && <p className="rounded-2xl bg-[var(--bg-soft)] px-4 py-2.5 text-xs font-semibold">{status}</p>}

      {dxfLines.length > 0 && (
        <svg viewBox="-100 -100 400 400" aria-label="DXF vector line drawing" className="h-64 w-full rounded-3xl bg-[var(--bg-soft)] p-4">
          {dxfLines.slice(0, 500).map((l, idx) => (
            <line key={idx} x1={l.x1} y1={-l.y1} x2={l.x2} y2={-l.y2} stroke="#0A291C" strokeWidth="1.5" />
          ))}
        </svg>
      )}

      {zipEntries.length > 0 && (
        <div className="space-y-2 rounded-3xl bg-[var(--bg-soft)] p-4">
          {zipEntries.slice(0, 40).map((e) => (
            <div key={e.name} className="flex items-center justify-between text-xs">
              <span className="font-mono-tech truncate">{e.name}</span>
              {e.blob && (
                <button type="button" onClick={() => downloadBlob(e.blob!, e.name.split("/").pop() || "file")} className="font-semibold underline">
                  Extract
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {textOut && <pre className="font-mono-tech overflow-auto whitespace-pre-wrap rounded-3xl bg-[var(--bg-soft)] p-5 text-xs">{textOut}</pre>}
      {copied && <span className="inline-flex items-center gap-1 text-xs font-semibold"><Check size={12} /> Copied</span>}
    </div>
  );
}
