"use client";

import React, { useSyncExternalStore } from "react";
import { ArrowRight, Star } from "lucide-react";
import { getToolBySlug } from "@/lib/tools/registry";
import { ToolLink } from "@/components/tools/ToolLink";
import {
  getFavoriteToolSlugs,
  subscribeStorageChange,
  toggleFavoriteTool,
} from "@/lib/storage";
import type { ToolDefinition } from "@/lib/tools/types";

const EMPTY: string[] = [];

export default function FavoritesPage() {
  const favSlugs = useSyncExternalStore(
    subscribeStorageChange,
    getFavoriteToolSlugs,
    () => EMPTY,
  );

  const tools = favSlugs
    .map(getToolBySlug)
    .filter((t): t is ToolDefinition => Boolean(t));

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-4 rounded-[2.4rem] bg-[var(--bg-forest)] p-7 text-[var(--fg-on-forest)] sm:p-9">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-coral)] text-[var(--accent-coral-ink)]">
          <Star size={20} fill="currentColor" />
        </span>
        <div>
          <h1 className="font-display text-4xl font-extrabold text-[var(--accent-lime)]">
            Favorites
          </h1>
          <p className="text-sm text-[var(--fg-on-forest-muted)]">
            Pinned instruments kept on your device for immediate access.
          </p>
        </div>
      </header>

      {tools.length === 0 ? (
        <div className="studio-card p-8 text-sm text-[var(--fg-muted)]">
          No favorites saved yet. Open any tool and click Save to pin it here.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {tools.map((tool) => (
            <div
              key={tool.slug}
              className="studio-card flex items-center justify-between gap-4 p-6"
            >
              <ToolLink href={`/tools/${tool.slug}`} className="min-w-0 flex-1">
                <h2 className="font-display text-2xl font-bold text-[var(--fg-primary)] hover:text-[var(--accent-azure)]">
                  {tool.name}
                </h2>
                <p className="mt-1 text-sm text-[var(--fg-muted)]">{tool.description}</p>
              </ToolLink>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleFavoriteTool(tool.slug)}
                  aria-label={`Remove ${tool.name} from favorites`}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-coral)] text-[var(--accent-coral-ink)]"
                >
                  <Star size={15} fill="currentColor" />
                </button>
                <ToolLink
                  href={`/tools/${tool.slug}`}
                  aria-label={`Open ${tool.name}`}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-forest)] text-[var(--fg-on-forest)]"
                >
                  <ArrowRight size={15} />
                </ToolLink>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
