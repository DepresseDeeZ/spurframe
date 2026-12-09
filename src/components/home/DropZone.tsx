"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowRight, CheckCircle2, ClipboardPaste, Upload } from "lucide-react";
import { stageFileInIndexedDb } from "@/lib/storage";
import { matchToolsForFile } from "@/lib/tools/registry";
import { preloadTool } from "@/components/tools/ToolWorkbench";
import type { ToolDefinition } from "@/lib/tools/types";
import { RadialPill } from "@/components/motion/RadialPill";
import { LinkStudioTool } from "@/components/tools/impl/LinkStudioTool";
import { ToolWorkbench } from "@/components/tools/ToolWorkbench";

type InputMode = "file" | "paste";

interface StagedResult {
  stagedId: string;
  fileName: string;
  sizeBytes: number;
  matches: ToolDefinition[];
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DropZone() {
  const stageRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputMode, setInputMode] = useState<InputMode>("file");
  const [isDragging, setIsDragging] = useState(false);
  const [staging, setStaging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [staged, setStaged] = useState<StagedResult | null>(null);
  const [activeUrl, setActiveUrl] = useState("");
  const [activeTool, setActiveTool] = useState<{ slug: string; stagedId: string } | null>(null);

  function handleUrl(value: string) {
    const trimmed = value.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      setActiveUrl(trimmed);
      requestAnimationFrame(() => {
        document.getElementById("inline-link-studio")?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      });
    }
  }

  useEffect(() => {
    const el = stageRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.to(el, {
      scale: isDragging ? 1.015 : 1,
      duration: 0.25,
      ease: "power2.out",
    });
  }, [isDragging]);

  async function processFile(file: File) {
    setError(null);
    setStaging(true);
    try {
      const record = await stageFileInIndexedDb(file);
      const matches = matchToolsForFile(file.name, file.type);
      setStaged({
        stagedId: record.id,
        fileName: record.name,
        sizeBytes: record.size,
        matches,
      });
    } catch {
      setError("Could not stage file in browser IndexedDB storage.");
    } finally {
      setStaging(false);
    }
  }

  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.kind === "file") {
          const pastedFile = item.getAsFile();
          if (pastedFile) {
            e.preventDefault();
            void processFile(pastedFile);
            return;
          }
        }
      }

      const text = e.clipboardData?.getData("text/plain")?.trim();
      if (text) {
        if (/^https?:\/\//i.test(text)) {
          e.preventDefault();
          handleUrl(text);
          return;
        }
        const isJson = text.startsWith("{") || text.startsWith("[");
        const isJwt = text.split(".").length === 3 && !text.includes(" ");
        const fileName = isJson ? "pasted.json" : isJwt ? "pasted-token.txt" : "pasted-note.txt";
        const file = new File([text], fileName, {
          type: isJson ? "application/json" : "text/plain",
        });
        e.preventDefault();
        void processFile(file);
      }
    }

    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  async function handlePasteClick() {
    setError(null);
    if (!navigator.clipboard?.readText) {
      setError("Clipboard API unavailable. Press Ctrl+V anywhere on this page.");
      return;
    }
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (!text) {
        setError("Clipboard is empty. Copy JSON, JWT text, or paste an image with Ctrl+V.");
        return;
      }
      if (/^https?:\/\//i.test(text)) {
        handleUrl(text);
        return;
      }
      const isJson = text.startsWith("{") || text.startsWith("[");
      const file = new File([text], isJson ? "clipboard.json" : "clipboard.txt", {
        type: isJson ? "application/json" : "text/plain",
      });
      await processFile(file);
    } catch {
      setError("Press Ctrl+V to paste directly from your clipboard.");
    }
  }

  return (
    <section
      id="drop-stage"
      aria-labelledby="drop-zone-heading"
      className="mx-auto my-12 max-w-6xl px-5 sm:px-8"
    >
      <div
        ref={stageRef}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const droppedFile = e.dataTransfer.files?.[0];
          if (droppedFile) void processFile(droppedFile);
        }}
        className={`relative overflow-hidden rounded-[2.6rem] bg-[var(--bg-forest)] p-7 text-[var(--fg-on-forest)] transition-transform duration-300 sm:p-10 ${
          isDragging ? "ring-4 ring-[var(--accent-lime)]" : ""
        }`}
      >
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-3">
            {/* aeski-inspired sliding pill mode switcher */}
            <div className="inline-flex rounded-full bg-[var(--bg-forest-deep)] p-1">
              <button
                type="button"
                onClick={() => setInputMode("file")}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  inputMode === "file"
                    ? "bg-[var(--accent-lime)] text-[var(--accent-lime-ink)]"
                    : "text-[var(--fg-on-forest-muted)] hover:text-[var(--fg-on-forest)]"
                }`}
              >
                Drop or pick file
              </button>
              <button
                type="button"
                onClick={() => setInputMode("paste")}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  inputMode === "paste"
                    ? "bg-[var(--accent-lime)] text-[var(--accent-lime-ink)]"
                    : "text-[var(--fg-on-forest-muted)] hover:text-[var(--fg-on-forest)]"
                }`}
              >
                Paste Ctrl+V
              </button>
            </div>

            <h2 id="drop-zone-heading" className="font-display text-3xl font-bold sm:text-4xl">
              Drop anything to open it locally
            </h2>
            <p className="max-w-[54ch] text-sm leading-relaxed text-[var(--fg-on-forest-muted)]">
              Stage images, PDFs, or JSON/JWT text straight in IndexedDB and jump into the matching instrument without uploading a byte.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <input
              ref={inputRef}
              type="file"
              aria-label="Choose a local file to route to a tool"
              className="sr-only"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                if (picked) void processFile(picked);
              }}
            />

            {inputMode === "file" ? (
              <RadialPill
                variant="lime"
                disabled={staging}
                onClick={() => inputRef.current?.click()}
              >
                <Upload size={16} aria-hidden="true" />
                <span>{staging ? "Staging locally..." : "Choose file"}</span>
              </RadialPill>
            ) : (
              <RadialPill variant="coral" disabled={staging} onClick={handlePasteClick}>
                <ClipboardPaste size={16} aria-hidden="true" />
                <span>Read clipboard</span>
              </RadialPill>
            )}
          </div>
        </div>

        {error && (
          <p className="mt-5 rounded-full bg-[var(--accent-crimson-solid)] px-4 py-2 text-xs font-medium text-[var(--accent-crimson-ink)]">
            {error}
          </p>
        )}

        {staged && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[var(--bg-forest-deep)] px-5 py-4">
            <div className="flex items-center gap-3 text-sm">
              <CheckCircle2 size={18} className="text-[var(--accent-lime)]" aria-hidden="true" />
              <div>
                <span className="font-semibold">{staged.fileName}</span>
                <span className="font-mono-tech ml-2 text-xs text-[var(--fg-on-forest-muted)]">
                  {formatBytes(staged.sizeBytes)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {staged.matches.map((tool) => (
                <button
                  key={tool.slug}
                  type="button"
                  onClick={() => {
                    preloadTool(tool.slug);
                    window.history.replaceState(
                      null,
                      "",
                      `?staged=${encodeURIComponent(staged.stagedId)}#inline-tool-workbench`,
                    );
                    setActiveTool({ slug: tool.slug, stagedId: staged.stagedId });
                    requestAnimationFrame(() => {
                      document
                        .getElementById("inline-tool-workbench")
                        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-lime)] px-4 py-2 text-xs font-bold text-[var(--accent-lime-ink)] transition-transform hover:scale-105"
                >
                  <span>Open in {tool.name}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {activeUrl && (
        <div id="inline-link-studio" className="scroll-mt-24 px-5 pt-5 sm:px-8">
          <LinkStudioTool key={activeUrl} initialUrl={activeUrl} />
        </div>
      )}
      {activeTool && (
        <div id="inline-tool-workbench" className="scroll-mt-24 px-5 pt-5 sm:px-8">
          <ToolWorkbench slug={activeTool.slug} />
        </div>
      )}
    </section>
  );
}
