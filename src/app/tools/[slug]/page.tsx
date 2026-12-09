import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getToolBySlug, UNIQUE_TOOLS } from "@/lib/tools/registry";
import { ToolShell } from "@/components/tools/ToolShell";
import { ToolWorkbench } from "@/components/tools/ToolWorkbench";

export function generateStaticParams() {
  return UNIQUE_TOOLS.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) {
    return { title: "Tool Not Found" };
  }
  return {
    title: tool.name,
    description: tool.description,
    keywords: tool.keywords,
  };
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) {
    notFound();
  }

  return (
    <ToolShell tool={tool}>
      <ToolWorkbench slug={tool.slug} />
    </ToolShell>
  );
}
