"use client";

import React, { useState } from "react";
import { Download, FilePlus2, RotateCcw, Key, Lock } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { usePdfSingle, PdfToolbar, PdfEmptyState, PdfStatus } from "./kit";
import { formatBytes } from "@/lib/tools/pdf-utils";

export function PdfChangePasswordTool() {
  const studio = usePdfSingle();
  const { file, pageCount, error, setError, inputProps, loadFile, reset } = studio;
  const [processing, setProcessing] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newOwnerPassword, setNewOwnerPassword] = useState("");
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);

  async function handleChange() {
    if (!file || !newUserPassword) return;
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const doc = await PDFDocument.load(await file.arrayBuffer(), {
        password: currentPassword || undefined,
        ignoreEncryption: false,
      });

      doc.encrypt({
        userPassword: newUserPassword,
        ownerPassword: newOwnerPassword || newUserPassword,
        permissions: {
          printing: "highResolution",
          modifying: true,
          copying: true,
          annotating: true,
          fillingForms: true,
          contentAccessibility: true,
          documentAssembly: true,
        },
      });

      const pdfBytes = await doc.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResult({ blob, url });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("password") || msg.includes("encrypt")) {
        setError("Incorrect current password.");
      } else {
        setError(msg || "Failed to change password.");
      }
    } finally {
      setProcessing(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = `repassworded-${file!.name}`;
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
            Current password (if protected)
          </label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Leave empty if unprotected"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)]"
          />
        </div>
        <div className="border-t border-[var(--border-subtle)] pt-4">
          <p className="font-semibold text-sm text-[var(--fg-primary)] mb-3">New passwords</p>
          <div>
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              New user password (required)
            </label>
            <input
              type="password"
              value={newUserPassword}
              onChange={(e) => setNewUserPassword(e.target.value)}
              placeholder="New password to open"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)]"
            />
          </div>
          <div className="mt-3">
            <label className="block text-sm font-semibold text-[var(--fg-primary)] mb-2">
              New owner password (optional)
            </label>
            <input
              type="password"
              value={newOwnerPassword}
              onChange={(e) => setNewOwnerPassword(e.target.value)}
              placeholder="Leave empty to use user password"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--fg-primary)]"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={handleChange}
          disabled={processing || !newUserPassword}
          className="btn-forest w-full sm:w-auto inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-45"
        >
          <Key size={15} />
          <span>{processing ? "Changing..." : "Change Password & Download"}</span>
        </button>
      </div>

      {result ? (
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <p className="font-display text-lg font-bold text-[var(--fg-primary)]">
            Password changed ({pageCount} page{pageCount !== 1 ? "s" : ""})
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-forest mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <Download size={15} />
            <span>Download PDF</span>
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
          description="Changes or sets new password protection."
        />
      )}
    </div>
  );
}