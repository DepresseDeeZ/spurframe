/**
 * Pure utility logic for expanded client-side SPURFRAME tools.
 */

export interface TextMetrics {
  chars: number;
  charsNoSpaces: number;
  words: number;
  lines: number;
  readingMinutes: number;
}

export function analyzeText(input: string): TextMetrics {
  const normalized = input.replace(/\r\n/g, "\n");
  const trimmed = normalized.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const lines = normalized ? normalized.split("\n").length : 0;
  return {
    chars: normalized.length,
    charsNoSpaces: normalized.replace(/\s/g, "").length,
    words,
    lines,
    readingMinutes: words ? Math.max(1, Math.ceil(words / 220)) : 0,
  };
}

export type CaseTarget = "upper" | "lower" | "title" | "camel" | "snake" | "kebab";

export function convertTextCase(input: string, target: CaseTarget): string {
  if (target === "upper") return input.toUpperCase();
  if (target === "lower") return input.toLowerCase();
  if (target === "title") {
    return input.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  }
  const tokens = input
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((t) => t.toLowerCase());
  if (!tokens.length) return "";
  if (target === "snake") return tokens.join("_");
  if (target === "kebab") return tokens.join("-");
  return tokens[0] + tokens.slice(1).map((t) => t.charAt(0).toUpperCase() + t.slice(1)).join("");
}

export function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

export function decodeUtf8Base64(b64: string): string {
  const binary = atob(b64.trim());
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

export function parseCsvRows(csv: string, delimiter = ","): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  const text = csv.replace(/\r\n/g, "\n").trim();
  if (!text) return [];

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  rows.push(row);

  if (rows.length < 2) return [];
  const headers = rows[0].map((h, i) => h.trim() || `column_${i + 1}`);
  return rows.slice(1).map((r) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = (r[idx] ?? "").trim();
    });
    return obj;
  });
}

export function jsonToCsv(jsonInput: string, delimiter = ","): string {
  const parsed: unknown = JSON.parse(jsonInput);
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error("Input must be a non-empty JSON array of objects.");
  }
  const headers = Array.from(
    new Set(
      parsed.flatMap((item) =>
        item && typeof item === "object" ? Object.keys(item as Record<string, unknown>) : [],
      ),
    ),
  );
  if (headers.length === 0) throw new Error("JSON array items must contain keys.");

  const escapeCell = (val: unknown) => {
    const str = val === null || val === undefined ? "" : String(val);
    if (str.includes(delimiter) || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCell).join(delimiter),
    ...parsed.map((item) => {
      const rec = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
      return headers.map((h) => escapeCell(rec[h])).join(delimiter);
    }),
  ];
  return lines.join("\n");
}

export function generateSecurePassword(opts: {
  length: number;
  upper: boolean;
  lower: boolean;
  digits: boolean;
  symbols: boolean;
}): { password: string; entropyBits: number } {
  let pool = "";
  if (opts.upper) pool += "ABCDEFGHJKLMNPQRSTUVWXYZ";
  if (opts.lower) pool += "abcdefghijkmnopqrstuvwxyz";
  if (opts.digits) pool += "23456789";
  if (opts.symbols) pool += "!@#$%^&*-_=+?";
  if (!pool) pool = "abcdefghijkmnopqrstuvwxyz23456789";

  const len = Math.max(8, Math.min(64, opts.length));
  const randoms = new Uint32Array(len);
  crypto.getRandomValues(randoms);
  let out = "";
  for (let i = 0; i < len; i++) {
    out += pool[randoms[i] % pool.length];
  }
  const entropyBits = Math.round(len * Math.log2(pool.length));
  return { password: out, entropyBits };
}

export function hexToRgbHsl(hexInput: string): {
  hex: string;
  r: number;
  g: number;
  b: number;
  h: number;
  s: number;
  l: number;
} | null {
  const clean = hexInput.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);

  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
    }
    h /= 6;
  }

  return {
    hex: `#${full.toUpperCase()}`,
    r,
    g,
    b,
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}
