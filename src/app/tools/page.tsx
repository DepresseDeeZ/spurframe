import React from "react";
import Link from "next/link";
import { CategoryIcon } from "@/components/artwork/RoyalMotifs";
import { ToolShowcaseCards } from "@/components/home/ToolShowcaseCards";
import { CATEGORIES, getCategoryCounts, UNIQUE_TOOLS } from "@/lib/tools/registry";

export const metadata = {
  title: "All Tools",
};

export default function AllToolsPage() {
  const counts = getCategoryCounts();

  return (
    <div className="space-y-12">
      <header className="rounded-[2.4rem] bg-[var(--bg-forest)] p-7 text-[var(--fg-on-forest)] sm:p-10">
        <h1 className="font-display text-4xl font-extrabold text-[var(--accent-lime)] sm:text-5xl">
          All tools ({UNIQUE_TOOLS.length})
        </h1>
        <p className="mt-2 max-w-[60ch] text-base text-[var(--fg-on-forest-muted)]">
          Every instrument in this catalog executes locally in your browser without server uploads or analytics.
        </p>
      </header>

      <section aria-labelledby="active-tools-heading" className="space-y-6">
        <h2
          id="active-tools-heading"
          className="font-display text-3xl font-bold text-[var(--fg-primary)]"
        >
          Interactive tools
        </h2>
        <ToolShowcaseCards />
      </section>

      <section aria-labelledby="all-cat-heading" className="space-y-4">
        <h2
          id="all-cat-heading"
          className="font-display text-3xl font-bold text-[var(--fg-primary)]"
        >
          All {CATEGORIES.length} categories
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((category) => (
            <Link
              key={category.id}
              href={`/category/${category.id}`}
              className="studio-card-flat flex items-center justify-between px-5 py-4 transition-colors hover:bg-[var(--bg-forest)] hover:text-[var(--fg-on-forest)]"
            >
              <span className="flex items-center gap-3 font-semibold">
                <CategoryIcon category={category.id} />
                <span className="text-sm">{category.name}</span>
              </span>
              <span className="font-mono-tech rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 text-xs font-bold text-[var(--fg-primary)]">
                {counts[category.id] ?? 0}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
