import Fuse from "fuse.js";
import { UNIQUE_TOOLS } from "./tools/registry";
import type { ToolDefinition } from "./tools/types";

const fuse = new Fuse(UNIQUE_TOOLS, {
  keys: [
    { name: "name", weight: 0.45 },
    { name: "keywords", weight: 0.3 },
    { name: "description", weight: 0.15 },
    { name: "category", weight: 0.1 },
  ],
  threshold: 0.38,
  ignoreLocation: true,
  includeScore: true,
});

export function searchTools(query: string): ToolDefinition[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return UNIQUE_TOOLS;
  }
  return fuse
    .search(trimmed)
    .sort((a, b) => {
      const scoreA = (a.score ?? 1) - (a.item.popular ? 0.08 : 0);
      const scoreB = (b.score ?? 1) - (b.item.popular ? 0.08 : 0);
      return scoreA - scoreB;
    })
    .map((hit) => hit.item);
}
