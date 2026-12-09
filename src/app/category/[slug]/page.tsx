import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { CATEGORIES, getCategoryById, getToolsByCategory } from "@/lib/tools/registry";
import { CategoryIcon } from "@/components/artwork/RoyalMotifs";
import { ToolLink } from "@/components/tools/ToolLink";

export function generateStaticParams() {
  return CATEGORIES.map((cat) => ({ slug: cat.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategoryById(slug);
  if (!category) return { title: "Category Not Found" };
  return {
    title: `${category.name} Tools`,
    description: category.description,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = getCategoryById(slug);
  if (!category) {
    notFound();
  }

  const tools = getToolsByCategory(category.id);

  return (
    <div className="space-y-8">
      <header className="rounded-[2.4rem] bg-[var(--bg-forest)] p-7 text-[var(--fg-on-forest)] sm:p-10">
        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-xs text-[var(--fg-on-forest-muted)]">
          <Link href="/" className="hover:text-[var(--accent-lime)]">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium">{category.name}</span>
        </nav>

        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--accent-lime)] text-[var(--accent-lime-ink)]">
            <CategoryIcon category={category.id} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-4xl font-extrabold text-[var(--accent-lime)]">
                {category.name}
              </h1>
              <span className="font-mono-tech rounded-full bg-[var(--bg-forest-deep)] px-3 py-1 text-xs">
                {tools.length} {tools.length === 1 ? "tool" : "tools"}
              </span>
            </div>
            <p className="mt-2 max-w-[65ch] text-base text-[var(--fg-on-forest-muted)]">
              {category.description}
            </p>
          </div>
        </div>
      </header>

      {tools.length === 0 ? (
        <div className="studio-card p-8">
          <h2 className="font-display text-2xl font-bold text-[var(--fg-primary)]">
            Scheduled for Phase 2
          </h2>
          <p className="mt-2 max-w-[65ch] text-sm text-[var(--fg-muted)]">
            SPURFRAME displays only live, verified tools. {category.name} utilities are queued for
            Phase 2 once Phase 1 is approved.
          </p>
          <Link
            href="/tools"
            className="btn-forest mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <span>Browse active tools</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {tools.map((tool) => (
            <ToolLink
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              className="studio-card group flex flex-col justify-between p-7 transition-transform duration-200 hover:-translate-y-1"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-2xl font-bold text-[var(--fg-primary)] group-hover:text-[var(--accent-azure)]">
                    {tool.name}
                  </h2>
                  <ArrowRight size={16} className="text-[var(--fg-muted)]" />
                </div>
                <p className="mt-2 text-sm text-[var(--fg-muted)]">{tool.description}</p>
              </div>
            </ToolLink>
          ))}
        </div>
      )}
    </div>
  );
}
