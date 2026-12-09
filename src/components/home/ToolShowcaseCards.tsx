"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import { CategoryIcon } from "@/components/artwork/RoyalMotifs";
import { ToolLink } from "@/components/tools/ToolLink";
import { TOOLS } from "@/lib/tools/registry";

const SWATCHES = [
  "swatch-coral",
  "swatch-meadow",
  "swatch-teal",
  "swatch-azure",
  "swatch-mist",
  "swatch-espresso",
];

export function ToolShowcaseCards() {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {TOOLS.map((tool, index) => (
        <ToolLink
          key={tool.slug}
          href={`/tools/${tool.slug}`}
          className={`group flex flex-col justify-between rounded-[2.2rem] p-6 transition-transform duration-300 hover:-translate-y-1 hover:rotate-0 ${
            index % 2 === 0 ? "-rotate-1" : "rotate-1"
          } ${SWATCHES[index % SWATCHES.length]}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/15">
              <CategoryIcon category={tool.category} />
            </span>
            <ArrowRight
              size={16}
              aria-hidden="true"
              className="transition-transform group-hover:translate-x-1"
            />
          </div>

          <div className="mt-6">
            <h3 className="font-display text-2xl font-bold">{tool.name}</h3>
            <p className="mt-2 text-sm leading-relaxed opacity-90">{tool.description}</p>
          </div>
        </ToolLink>
      ))}
    </div>
  );
}
