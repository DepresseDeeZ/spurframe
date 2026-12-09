"use client";

import React, { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Trash2 } from "lucide-react";
import { ToolLink } from "@/components/tools/ToolLink";
import { getToolBySlug } from "@/lib/tools/registry";
import { getRecentToolSlugs, subscribeStorageChange } from "@/lib/storage";
import type { ToolDefinition } from "@/lib/tools/types";

const EMPTY: string[] = [];

export default function RecentPage() {
  const recentSlugs = useSyncExternalStore(
    subscribeStorageChange,
    getRecentToolSlugs,
    () => EMPTY,
  );

  const tools = recentSlugs
    .map(getToolBySlug)
    .filter((t): t is ToolDefinition => Boolean(t));

  function clearRecent() {
    window.localStorage.removeItem("spurframe:recent-tools");
    window.dispatchEvent(new CustomEvent("spurframe:storage-change"));
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-[2.4rem] bg-[var(--bg-forest)] p-7 text-[var(--fg-on-forest)] sm:p-9">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-lime)] text-[var(--accent-lime-ink)]">
            <Clock size={20} />
          </span>
          <div>
            <h1 className="font-display text-4xl font-extrabold text-[var(--accent-lime)]">
              Recent tools
            </h1>
            <p className="text-sm text-[var(--fg-on-forest-muted)]">
              Stored locally in your browser via localStorage.
            </p>
          </div>
        </div>
        {tools.length > 0 && (
          <button
            type="button"
            onClick={clearRecent}
            className="btn-crimson-outline inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold"
          >
            <Trash2 size={14} />
            <span>Clear history</span>
          </button>
        )}
      </header>

      {tools.length === 0 ? (
        <div className="studio-card p-8 text-sm text-[var(--fg-muted)]">
          No tools have been opened yet.{" "}
          <Link href="/tools" className="font-semibold text-[var(--accent-azure)] hover:underline">
            Explore active tools
          </Link>
          .
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {tools.map((tool) => (
            <ToolLink
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              className="studio-card-flat group flex items-center justify-between p-6 transition-colors hover:bg-[var(--bg-forest)] hover:text-[var(--fg-on-forest)]"
            >
              <div>
                <h2 className="font-display text-2xl font-bold">{tool.name}</h2>
                <p className="mt-1 text-sm opacity-80">{tool.description}</p>
              </div>
              <ArrowRight
                size={16}
                className="shrink-0 transition-transform group-hover:translate-x-1"
              />
            </ToolLink>
          ))}
        </div>
      )}
    </div>
  );
}
