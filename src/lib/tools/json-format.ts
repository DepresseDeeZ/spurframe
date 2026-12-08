export type JsonIndentMode = "2" | "4" | "tab" | "minify";

export interface JsonFormatResult {
  output: string;
  keyCount: number;
  byteLength: number;
}

function sortObjectKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortObjectKeys);
  }
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
      a.localeCompare(b),
    );
    return Object.fromEntries(entries.map(([k, v]) => [k, sortObjectKeys(v)]));
  }
  return value;
}

function countKeys(value: unknown): number {
  if (Array.isArray(value)) {
    return value.reduce((sum, item) => sum + countKeys(item), 0);
  }
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    return entries.reduce((sum, [, v]) => sum + 1 + countKeys(v), 0);
  }
  return 0;
}

export function formatJsonInput(
  raw: string,
  indent: JsonIndentMode = "2",
  sortKeys: boolean = false,
): JsonFormatResult {
  if (!raw.trim()) {
    throw new Error("Enter or drop a JSON document to format.");
  }

  const parsed = JSON.parse(raw);
  const normalized = sortKeys ? sortObjectKeys(parsed) : parsed;
  const space = indent === "minify" ? undefined : indent === "tab" ? "\t" : Number(indent);
  const output = JSON.stringify(normalized, null, space);

  return {
    output,
    keyCount: countKeys(normalized),
    byteLength: new TextEncoder().encode(output).length,
  };
}
