import Fuse from "fuse.js";
import { TOOLS } from "./tools/registry";
import type { ToolDefinition } from "./tools/types";

const fuse = new Fuse(TOOLS, {
  keys: [
    { name: "name", weight: 0.45 },
    { name: "keywords", weight: 0.3 },
    { name: "description", weight: 0.15 },
    { name: "category", weight: 0.1 },
  ],
  threshold: 0.38,
  ignoreLocation: true,
});

export function searchTools(query: string): ToolDefinition[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return TOOLS;
  }
  return fuse.search(trimmed).map((hit) => hit.item);
}
