"use client";

import React, { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import { getCategoryById, getRelatedTools } from "@/lib/tools/registry";
import type { ToolDefinition } from "@/lib/tools/types";
import { ToolLink } from "@/components/tools/ToolLink";
import {
  getFavoriteToolSlugs,
  recordRecentTool,
  subscribeStorageChange,
  toggleFavoriteTool,
} from "@/lib/storage";

interface ToolShellProps {
  tool: ToolDefinition;
  children: React.ReactNode;
}

export function ToolShell({ tool, children }: ToolShellProps) {
  const category = getCategoryById(tool.category);
  const related = getRelatedTools(tool, 3);
  const isFavorite = useSyncExternalStore(
    subscribeStorageChange,
    () => getFavoriteToolSlugs().includes(tool.slug),
    () => false,
  );

  useEffect(() => {
    recordRecentTool(tool.slug);
  }, [tool.slug]);

  function handleFavoriteToggle() {
    toggleFavoriteTool(tool.slug);
  }

  return (
    <div className="space-y-8">
      <header className="rounded-[2.4rem] bg-[var(--bg-forest)] p-6 text-[var(--fg-on-forest)] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-xs text-[var(--fg-on-forest-muted)]">
              <Link href="/" className="hover:text-[var(--accent-lime)]">
                Home
              </Link>
              <span aria-hidden="true">/</span>
              <Link href={`/category/${tool.category}`} className="hover:text-[var(--accent-lime)]">
                {category?.name ?? tool.category}
              </Link>
            </nav>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-[var(--accent-lime)] sm:text-5xl">
              {tool.name}
            </h1>
            <p className="mt-2.5 text-base text-[var(--fg-on-forest-muted)]">
              {tool.description}
            </p>
          </div>

          <button
            type="button"
            onClick={handleFavoriteToggle}
            aria-pressed={isFavorite}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
              isFavorite
                ? "bg-[var(--accent-coral)] text-[var(--accent-coral-ink)]"
                : "bg-[var(--bg-forest-deep)] text-[var(--fg-on-forest)] hover:bg-[var(--accent-lime)] hover:text-[var(--accent-lime-ink)]"
            }`}
          >
            <Star size={15} fill={isFavorite ? "currentColor" : "none"} aria-hidden="true" />
            <span>{isFavorite ? "Saved" : "Save"}</span>
          </button>
        </div>
      </header>

      <section aria-label={`${tool.name} workspace`} className="studio-card p-5 sm:p-8">
        {children}
      </section>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="pt-2">
          <h2
            id="related-heading"
            className="font-display mb-4 text-2xl font-bold text-[var(--fg-primary)]"
          >
            Related studio tools
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {related.map((item) => (
              <ToolLink
                key={item.slug}
                href={`/tools/${item.slug}`}
                className="studio-card-flat group flex flex-col justify-between p-5 transition-colors hover:bg-[var(--bg-forest)] hover:text-[var(--fg-on-forest)]"
              >
                <span className="font-display text-xl font-bold">{item.name}</span>
                <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold opacity-75">
                  <span>Open</span>
                  <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" />
                </span>
              </ToolLink>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
