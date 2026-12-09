/**
 * Client-side computation utilities for Developer Studio tools.
 */

const MORSE_TABLE: Record<string, string> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....",
  I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.",
  Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-",
  Y: "-.--", Z: "--..",
  "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-",
  "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----.",
  ".": ".-.-.-", ",": "--..--", "?": "..--..", "!": "-.-.--", "/": "-..-.",
  "-": "-....-", "@": ".--.-.", " ": "/",
};

const REVERSE_MORSE: Record<string, string> = Object.fromEntries(
  Object.entries(MORSE_TABLE).map(([k, v]) => [v, k]),
);

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function encodeHex(text: string): string {
  return Array.from(new TextEncoder().encode(text))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join(" ");
}

export function decodeHex(hex: string): string {
  const clean = hex.replace(/[^0-9a-fA-F]/g, "");
  if (clean.length % 2 !== 0) throw new Error("Hex length must be even.");
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16);
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

export function encodeBinary(text: string): string {
  return Array.from(new TextEncoder().encode(text))
    .map((b) => b.toString(2).padStart(8, "0"))
    .join(" ");
}

export function decodeBinary(bin: string): string {
  const parts = bin.trim().split(/\s+/).filter(Boolean);
  const bytes = new Uint8Array(
    parts.map((p) => {
      if (!/^[01]{1,8}$/.test(p)) throw new Error(`Invalid binary byte "${p}".`);
      return parseInt(p, 2);
    }),
  );
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

export function encodeOctal(text: string): string {
  return Array.from(new TextEncoder().encode(text))
    .map((b) => b.toString(8).padStart(3, "0"))
    .join(" ");
}

export function decodeOctal(oct: string): string {
  const parts = oct.trim().split(/\s+/).filter(Boolean);
  const bytes = new Uint8Array(
    parts.map((p) => {
      if (!/^[0-7]{1,3}$/.test(p)) throw new Error(`Invalid octal byte "${p}".`);
      return parseInt(p, 8);
    }),
  );
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

export function textToAsciiCodes(text: string): string {
  return Array.from(text)
    .map((ch) => `${ch} -> ${ch.codePointAt(0) ?? 0} (0x${(ch.codePointAt(0) ?? 0).toString(16).toUpperCase()})`)
    .join("\n");
}

export function encodeUnicodeEscapes(text: string): string {
  return Array.from(text)
    .map((ch) => {
      const cp = ch.codePointAt(0) ?? 0;
      return cp <= 0xffff
        ? `\\u${cp.toString(16).padStart(4, "0")}`
        : `\\u{${cp.toString(16)}}`;
    })
    .join("");
}

export function decodeUnicodeEscapes(text: string): string {
  return text
    .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex: string) =>
      String.fromCodePoint(parseInt(hex, 16)),
    )
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex: string) =>
      String.fromCharCode(parseInt(hex, 16)),
    );
}

export function encodeHtmlEntities(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      default: return "&#39;";
    }
  });
}

export function decodeHtmlEntities(html: string): string {
  const named: Record<string, string> = {
    "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"',
    "&#39;": "'", "&apos;": "'", "&nbsp;": " ", "&copy;": "\u00A9",
    "&reg;": "\u00AE", "&trade;": "\u2122",
  };
  return html
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&[a-zA-Z0-9]+;/g, (ent) => named[ent] ?? ent);
}

export function encodeBase32(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  while (output.length % 8 !== 0) output += "=";
  return output;
}

export function decodeBase32(input: string): string {
  const clean = input.toUpperCase().replace(/=+$/, "").replace(/\s+/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) throw new Error(`Invalid Base32 character "${ch}".`);
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(out));
}

export function rot13(text: string): string {
  return text.replace(/[a-zA-Z]/g, (c) => {
    const base = c <= "Z" ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });
}

export function encodeMorse(text: string): string {
  return text
    .toUpperCase()
    .split("")
    .map((ch) => MORSE_TABLE[ch] ?? "")
    .filter(Boolean)
    .join(" ");
}

export function decodeMorse(morse: string): string {
  return morse
    .trim()
    .split(/\s+/)
    .map((tok) => (tok === "/" ? " " : REVERSE_MORSE[tok] ?? "?"))
    .join("");
}

export function convertNumberBase(value: string, fromBase: number, toBase: number): string {
  const parsed = parseInt(value.trim(), fromBase);
  if (Number.isNaN(parsed)) throw new Error(`Invalid base-${fromBase} number.`);
  return parsed.toString(toBase).toUpperCase();
}

export function formatSql(sql: string, minify = false): string {
  const collapsed = sql.replace(/--[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").trim();
  if (minify) return collapsed;
  const keywords = [
    "SELECT", "FROM", "WHERE", "INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "FULL JOIN", "JOIN",
    "ON", "GROUP BY", "HAVING", "ORDER BY", "LIMIT", "OFFSET", "INSERT INTO", "VALUES",
    "UPDATE", "SET", "DELETE FROM", "AND", "OR",
  ];
  let out = collapsed;
  for (const kw of keywords) {
    const re = new RegExp(`\\b${kw}\\b`, "gi");
    out = out.replace(re, `\n${kw}`);
  }
  return out
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => (/^(AND|OR|ON)\b/i.test(l) ? `  ${l}` : l))
    .join("\n");
}

export function formatXml(xml: string): { formatted: string; valid: boolean; error?: string } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, "application/xml");
  const errNode = doc.querySelector("parsererror");
  if (errNode) {
    return { formatted: xml, valid: false, error: errNode.textContent?.trim() || "Invalid XML syntax." };
  }
  const tokens = xml.replace(/>\s+</g, "><").replace(/(>)(<)(\/*)/g, "$1\n$2$3").split("\n");
  let indent = 0;
  const lines = tokens.map((line) => {
    const trimmed = line.trim();
    if (/^<\/\w/.test(trimmed)) indent = Math.max(0, indent - 1);
    const pad = "  ".repeat(indent);
    if (/^<\w[^>]*[^/]>.*$/.test(trimmed) && !/<\/\w[^>]*>$/.test(trimmed) && !trimmed.startsWith("<?")) {
      indent += 1;
    }
    return `${pad}${trimmed}`;
  });
  return { formatted: lines.join("\n"), valid: true };
}

export function formatHtml(html: string, minify = false): string {
  if (minify) {
    return html.replace(/<!--[\s\S]*?-->/g, "").replace(/>\s+</g, "><").replace(/\s{2,}/g, " ").trim();
  }
  const tokens = html.replace(/>\s+</g, "><").replace(/(>)(<)/g, "$1\n$2").split("\n");
  let indent = 0;
  const voidTags = /^<(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)\b/i;
  return tokens
    .map((raw) => {
      const line = raw.trim();
      if (/^<\/\w/.test(line)) indent = Math.max(0, indent - 1);
      const out = `${"  ".repeat(indent)}${line}`;
      if (/^<\w[^>]*>$/.test(line) && !/\/>$/.test(line) && !voidTags.test(line) && !/^<!/.test(line)) {
        indent += 1;
      }
      return out;
    })
    .join("\n");
}

export function formatCss(css: string, minify = false): string {
  if (minify) {
    return css
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\s+/g, " ")
      .replace(/\s*([{}:;,])\s*/g, "$1")
      .replace(/;}/g, "}")
      .trim();
  }
  return css
    .replace(/\s+/g, " ")
    .replace(/\s*{\s*/g, " {\n  ")
    .replace(/\s*;\s*/g, ";\n  ")
    .replace(/\s*}\s*/g, "\n}\n\n")
    .replace(/\n\s+\n}/g, "\n}")
    .trim();
}

export interface DiffRow {
  type: "same" | "add" | "remove";
  line: string;
}

export function computeLineDiff(left: string, right: string): DiffRow[] {
  const a = left.replace(/\r\n/g, "\n").split("\n");
  const b = right.replace(/\r\n/g, "\n").split("\n");
  const n = a.length;
  const m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const rows: DiffRow[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      rows.push({ type: "same", line: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      rows.push({ type: "remove", line: a[i] });
      i++;
    } else {
      rows.push({ type: "add", line: b[j] });
      j++;
    }
  }
  while (i < n) rows.push({ type: "remove", line: a[i++] });
  while (j < m) rows.push({ type: "add", line: b[j++] });
  return rows;
}

export function ipToInt(ip: string): number {
  const octets = ip.trim().split(".");
  if (octets.length !== 4) throw new Error("Invalid IPv4 address.");
  let out = 0;
  for (const part of octets) {
    if (!/^\d+$/.test(part)) throw new Error(`Invalid octet "${part}".`);
    const n = Number(part);
    if (n < 0 || n > 255) throw new Error(`Octet out of range: ${n}`);
    out = ((out << 8) | n) >>> 0;
  }
  return out;
}

export function intToIp(num: number): string {
  return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255].join(".");
}

export function calculateSubnet(cidr: string) {
  const [ipPart, prefixPart] = cidr.trim().split("/");
  const prefix = prefixPart === undefined ? 24 : Number(prefixPart);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    throw new Error("CIDR prefix must be between 0 and 32.");
  }
  const ipInt = ipToInt(ipPart);
  const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
  const wildcard = (~mask) >>> 0;
  const network = (ipInt & mask) >>> 0;
  const broadcast = (network | wildcard) >>> 0;
  const totalAddresses = 2 ** (32 - prefix);
  const usableHosts = prefix >= 31 ? totalAddresses : Math.max(0, totalAddresses - 2);
  const firstHost = prefix >= 31 ? network : (network + 1) >>> 0;
  const lastHost = prefix >= 31 ? broadcast : (broadcast - 1) >>> 0;
  return {
    cidr: `${intToIp(network)}/${prefix}`,
    netmask: intToIp(mask),
    wildcard: intToIp(wildcard),
    network: intToIp(network),
    broadcast: intToIp(broadcast),
    firstHost: intToIp(firstHost),
    lastHost: intToIp(lastHost),
    totalAddresses,
    usableHosts,
  };
}

export function splitCidr(cidr: string, newPrefix: number): string[] {
  const info = calculateSubnet(cidr);
  const oldPrefix = Number(info.cidr.split("/")[1]);
  if (newPrefix < oldPrefix || newPrefix > 32) {
    throw new Error(`Target prefix /${newPrefix} must be between /${oldPrefix} and /32.`);
  }
  const count = Math.min(256, 2 ** (newPrefix - oldPrefix));
  const step = 2 ** (32 - newPrefix);
  const start = ipToInt(info.network);
  const list: string[] = [];
  for (let i = 0; i < count; i++) {
    list.push(`${intToIp((start + i * step) >>> 0)}/${newPrefix}`);
  }
  return list;
}

export function rangeToCidrs(startIp: string, endIp: string): string[] {
  let start = ipToInt(startIp);
  const end = ipToInt(endIp);
  if (start > end) throw new Error("Start IP must be less than or equal to End IP.");
  const cidrs: string[] = [];
  while (start <= end && cidrs.length < 128) {
    let maxSize = 32;
    while (maxSize > 0) {
      const mask = (~0 << (32 - (maxSize - 1))) >>> 0;
      if ((start & mask) !== start) break;
      const span = 2 ** (32 - (maxSize - 1));
      if (start + span - 1 > end) break;
      maxSize--;
    }
    cidrs.push(`${intToIp(start)}/${maxSize}`);
    start += 2 ** (32 - maxSize);
    if (start > 0xffffffff) break;
  }
  return cidrs;
}

export function expandIpv6(ip6: string): string {
  const clean = ip6.trim().split("/")[0].toLowerCase();
  const halves = clean.split("::");
  if (halves.length > 2) throw new Error("Invalid IPv6 compression.");
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves[1] ? halves[1].split(":") : [];
  const fillCount = halves.length === 2 ? 8 - (left.length + right.length) : 0;
  if (fillCount < 0 || (halves.length === 1 && left.length !== 8)) {
    throw new Error("IPv6 must resolve to 8 hextets.");
  }
  const all = [...left, ...Array(fillCount).fill("0"), ...right];
  return all.map((h) => h.padStart(4, "0")).join(":");
}

export function describeCron(expr: string): { summary: string; nextRuns: string[] } {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) throw new Error("Cron expression must have 5 fields (min hour dom mon dow).");
  const [min, hour, dom, mon, dow] = parts;
  const summary = `Minute [${min}], Hour [${hour}], Day-of-month [${dom}], Month [${mon}], Day-of-week [${dow}]`;

  const matchField = (field: string, val: number): boolean => {
    return field.split(",").some((part) => {
      if (part === "*") return true;
      if (part.startsWith("*/")) {
        const step = Number(part.slice(2));
        return step > 0 && val % step === 0;
      }
      if (part.includes("-")) {
        const [s, e] = part.split("-").map(Number);
        return val >= s && val <= e;
      }
      return Number(part) === val;
    });
  };

  const runs: string[] = [];
  const cursor = new Date();
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);
  for (let steps = 0; steps < 60 * 24 * 14 && runs.length < 5; steps++) {
    if (
      matchField(min, cursor.getMinutes()) &&
      matchField(hour, cursor.getHours()) &&
      matchField(dom, cursor.getDate()) &&
      matchField(mon, cursor.getMonth() + 1) &&
      matchField(dow, cursor.getDay())
    ) {
      runs.push(cursor.toISOString().replace("T", " ").slice(0, 16) + " UTC");
    }
    cursor.setMinutes(cursor.getMinutes() + 1);
  }
  return { summary, nextRuns: runs };
}

export function parseCurlCommand(cmd: string) {
  const normalized = cmd.replace(/\\\r?\n/g, " ").trim();
  const urlMatch = normalized.match(/https?:\/\/[^\s'"]+/);
  const url = urlMatch ? urlMatch[0] : "https://api.example.com/v1/resource";
  const methodMatch = normalized.match(/(?:-X|--request)\s+['"]?([A-Za-z]+)['"]?/i);
  const headers: Record<string, string> = {};
  const headerRe = /(?:-H|--header)\s+['"]([^'"]+)['"]/g;
  let m: RegExpExecArray | null;
  while ((m = headerRe.exec(normalized)) !== null) {
    const idx = m[1].indexOf(":");
    if (idx > 0) headers[m[1].slice(0, idx).trim()] = m[1].slice(idx + 1).trim();
  }
  const dataMatch = normalized.match(/(?:-d|--data|--data-raw)\s+['"]([^'"]*)['"]/);
  const body = dataMatch ? dataMatch[1] : "";
  const method = (methodMatch?.[1] ?? (body ? "POST" : "GET")).toUpperCase();
  return { url, method, headers, body };
}

export async function signJwtHs256(
  headerObj: Record<string, unknown>,
  payloadObj: Record<string, unknown>,
  secret: string,
): Promise<string> {
  const toB64Url = (bytes: Uint8Array) => {
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };
  const enc = new TextEncoder();
  const h = toB64Url(enc.encode(JSON.stringify(headerObj)));
  const p = toB64Url(enc.encode(JSON.stringify(payloadObj)));
  const unsigned = `${h}.${p}`;
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret || "spurframe-secret"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(unsigned));
  return `${unsigned}.${toB64Url(new Uint8Array(sig))}`;
}

export function generateUuidList(count: number): string[] {
  const safeCount = Math.max(1, Math.min(100, count));
  return Array.from({ length: safeCount }, () => crypto.randomUUID());
}

export function generateNanoIds(count: number, size = 21): string[] {
  const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-";
  const safeCount = Math.max(1, Math.min(100, count));
  const safeSize = Math.max(6, Math.min(64, size));
  return Array.from({ length: safeCount }, () => {
    const arr = new Uint32Array(safeSize);
    crypto.getRandomValues(arr);
    return Array.from(arr, (n) => alphabet[n % alphabet.length]).join("");
  });
}

export function stripUtmFromUrl(rawUrl: string): { cleaned: string; removed: string[] } {
  const u = new URL(rawUrl);
  const trackingPrefixes = ["utm_", "fbclid", "gclid", "mc_cid", "mc_eid", "ref_src"];
  const removed: string[] = [];
  for (const key of Array.from(u.searchParams.keys())) {
    if (trackingPrefixes.some((p) => key.toLowerCase().startsWith(p))) {
      removed.push(key);
      u.searchParams.delete(key);
    }
  }
  return { cleaned: u.toString(), removed };
}

export function parseSemver(ver: string) {
  const m = ver.trim().replace(/^v/, "").match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/);
  if (!m) throw new Error("Invalid SemVer string (expected major.minor.patch).");
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease: m[4] ?? "",
    build: m[5] ?? "",
  };
}
