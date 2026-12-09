"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Lock, Shield } from "lucide-react";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { formatBytes } from "@/lib/tools/pdf-utils";
import { PDFDocument } from "@cantoo/pdf-lib";

export function PdfProtectTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [userPassword, setUserPassword] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [permissions, setPermissions] = useState({
    printing: true,
    modifying: false,
    copying: false,
    annotating: false,
    fillingForms: false,
    contentAccessibility: true,
    documentAssembly: false,
  });
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleProtect() {
    if (!file || !userPassword) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: false });
      doc.encrypt({
        userPassword,
        ownerPassword: ownerPassword || userPassword,
        permissions: {
          printing: permissions.printing ? "highResolution" : false,
          modifying: permissions.modifying,
          copying: permissions.copying,
          annotating: permissions.annotating,
          fillingForms: permissions.fillingForms,
          contentAccessibility: permissions.contentAccessibility,
          documentAssembly: permissions.documentAssembly,
        },
      });
      const pdfBytes = await doc.save();

      const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResult({ blob, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to protect PDF.");
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `protected-${file!.name}`;
    a.click();
  }

  return (
    <div className="space-y-6">
      <PdfToolbar
        file={file}
        onOpen={() => document.querySelector<HTMLInputElement>(`input[type="file"]`)?.click()}
        onReset={reset}
        onDownload={handleDownload}
        disabledDownload={!result || processing}
      />
      <input {...inputProps} accept="application/pdf,.pdf" />
      <PdfStatus error={error} processing={processing} />

      <div className="rounded-3xl bg-[var(--bg-soft)] p-4 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
            User password (required to open)
          </label>
          <input
            type="password"
            value={userPassword}
            onChange={(e) => setUserPassword(e.target.value)}
            placeholder="Enter password"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)]"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
            Owner password (optional, for permissions)
          </label>
          <input
            type="password"
            value={ownerPassword}
            onChange={(e) => setOwnerPassword(e.target.value)}
            placeholder="Leave empty to use user password"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)]"
          />
        </div>
        <div className="border-t border-[var(--border-subtle)] pt-4">
          <p className="font-semibold text-sm text-[var(--fg-primary)] mb-3">Permissions (when opened with owner password)</p>
          <div className="space-y-2">
            {Object.entries(permissions).map(([key, value]) => (
              <label key={key} className="flex items-center gap-2 text-sm text-[var(--fg-secondary)]">
                <input
                  type="checkbox"
                  checked={value}
                  onChange={(e) => setPermissions({ ...permissions, [key]: e.target.checked })}
                  className="w-4 h-4 accent-studio-control"
                />
                {key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, " $1")}
              </label>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={handleProtect}
          disabled={processing || !userPassword}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Shield size={15} />
          <span>{processing ? "Protecting..." : "Protect & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            PDF password protected ({pageCount} page{pageCount !== 1 ? "s" : ""})
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download protected PDF</span>
          </button>
        </div>
      ) : file ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-mono-tech text-sm text-[var(--fg-muted)]">
            {file.name}, {pageCount} page{pageCount !== 1 ? "s" : ""}, {formatBytes(file.size)}
          </p>
        </div>
      ) : (
        <PdfEmptyState
          title="Choose a PDF"
          description="Adds password protection with granular permissions control."
        />
      )}
    </div>
  );
}