"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, X } from "lucide-react";
import { CategoryIcon } from "@/components/artwork/RoyalMotifs";
import { preloadTool } from "@/components/tools/ToolWorkbench";
import { searchTools } from "@/lib/search";
import { getCategoryById } from "@/lib/tools/registry";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [rawSelectedIndex, setSelectedIndex] = useState(0);

  const results = useMemo(() => searchTools(query), [query]);
  const selectedIndex =
    results.length === 0 ? 0 : Math.min(rawSelectedIndex, results.length - 1);

  useEffect(() => {
    if (!open) return;
    const slug = results[selectedIndex]?.slug;
    if (!slug) return;
    preloadTool(slug);
  }, [open, results, selectedIndex]);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function navigateTo(slug: string) {
    preloadTool(slug);
    onClose();
    setQuery("");
    setSelectedIndex(0);
    router.push(`/tools/${slug}`);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        results.length ? (prev - 1 + results.length) % results.length : 0,
      );
    } else if (e.key === "Enter" && results[selectedIndex]) {
      e.preventDefault();
      navigateTo(results[selectedIndex].slug);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[var(--overlay-scrim)] px-4 pt-[12vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Search tools"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="studio-modal w-full max-w-xl overflow-hidden">
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
          <Search size={18} className="shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search tools by task, format, or keyword..."
            aria-label="Search tools"
            className="command-palette-input w-full bg-transparent text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-soft)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
          >
            <X size={16} />
          </button>
        </div>

        <ul className="max-h-[54vh] space-y-1 overflow-y-auto p-3" role="listbox">
          {results.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-[var(--fg-muted)]">
              No matching tools found. Try compress, pdf, json, jwt, contrast, or qr.
            </li>
          ) : (
            results.map((tool, index) => {
              const isSelected = index === selectedIndex;
              const category = getCategoryById(tool.category);
              return (
                <li key={tool.slug}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setSelectedIndex(index)}
                    onClick={() => navigateTo(tool.slug)}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-colors ${
                      isSelected
                        ? "tab-active-pill"
                        : "text-[var(--fg-primary)] hover:bg-[var(--bg-soft)]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <CategoryIcon category={tool.category} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{tool.name}</span>
                        <span
                          className={`block truncate text-xs ${
                            isSelected ? "opacity-85" : "text-[var(--fg-muted)]"
                          }`}
                        >
                          {category?.name ?? tool.category} | {tool.description}
                        </span>
                      </span>
                    </span>
                    <ArrowRight size={15} className="shrink-0 opacity-75" aria-hidden="true" />
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-soft)] px-5 py-2.5 text-xs text-[var(--fg-muted)]">
          <span>Use Up/Down arrows and Enter to launch</span>
          <span className="font-mono-tech">Esc to close</span>
        </div>
      </div>
    </div>
  );
}
