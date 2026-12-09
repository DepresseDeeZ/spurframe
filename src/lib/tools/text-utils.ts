/**
 * Client-side transformation, extraction, and Markdown utilities for Text Studio tools.
 */

export function countDetailedText(input: string) {
  const normalized = input.replace(/\r\n/g, "\n");
  const trimmed = normalized.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const sentences = trimmed
    ? trimmed.split(/[.!?]+(?=\s|$)/).filter((s) => s.trim().length > 0).length
    : 0;
  const paragraphs = trimmed
    ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length
    : 0;
  const lines = normalized ? normalized.split("\n").length : 0;
  const nonEmptyLines = normalized
    .split("\n")
    .filter((l) => l.trim().length > 0).length;
  const readingMinutes = words ? Math.max(1, Math.ceil(words / 220)) : 0;
  const speakingMinutes = words ? Math.max(1, Math.ceil(words / 135)) : 0;
  return {
    words,
    chars: normalized.length,
    charsNoSpaces: normalized.replace(/\s/g, "").length,
    sentences,
    paragraphs,
    lines,
    nonEmptyLines,
    readingMinutes,
    speakingMinutes,
  };
}

export type ExtendedCaseMode =
  | "camel"
  | "pascal"
  | "snake"
  | "kebab"
  | "constant"
  | "dot"
  | "path"
  | "lower"
  | "upper"
  | "title"
  | "sentence"
  | "slug";

export function convertExtendedCase(input: string, mode: ExtendedCaseMode): string {
  if (mode === "lower") return input.toLowerCase();
  if (mode === "upper") return input.toUpperCase();
  if (mode === "title") {
    return input.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  }
  if (mode === "sentence") {
    return input
      .toLowerCase()
      .replace(/(^\s*\w|[.!?]\s+\w)/g, (ch) => ch.toUpperCase());
  }
  if (mode === "slug") {
    return input
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  const words = input
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase());
  if (!words.length) return "";
  if (mode === "snake") return words.join("_");
  if (mode === "kebab") return words.join("-");
  if (mode === "constant") return words.map((w) => w.toUpperCase()).join("_");
  if (mode === "dot") return words.join(".");
  if (mode === "path") return words.join("/");
  if (mode === "pascal") {
    return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("");
  }
  return words[0] + words.slice(1).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("");
}

export function cleanTextLines(
  input: string,
  opts: {
    trimLines?: boolean;
    collapseSpaces?: boolean;
    removeEmpty?: boolean;
    dedupe?: boolean;
    caseInsensitiveDedupe?: boolean;
    sort?: "none" | "asc" | "desc" | "length";
    reverse?: boolean;
    shuffle?: boolean;
    numberLines?: boolean;
    stripHtml?: boolean;
    smartQuotes?: "to-curly" | "to-straight" | "none";
  },
): string {
  let txt = input.replace(/\r\n/g, "\n");
  if (opts.stripHtml) txt = txt.replace(/<[^>]+>/g, "");
  if (opts.smartQuotes === "to-curly") {
    txt = txt
      .replace(/(^|[-\u2014\s(\["])'/g, "$1\u2018")
      .replace(/'/g, "\u2019")
      .replace(/(^|[-\u2014\s(\[‘])"/g, "$1\u201C")
      .replace(/"/g, "\u201D");
  } else if (opts.smartQuotes === "to-straight") {
    txt = txt.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"');
  }

  let lines = txt.split("\n");
  if (opts.trimLines) lines = lines.map((l) => l.trim());
  if (opts.collapseSpaces) lines = lines.map((l) => l.replace(/[ \t]{2,}/g, " "));
  if (opts.removeEmpty) lines = lines.filter((l) => l.trim().length > 0);
  if (opts.dedupe) {
    const seen = new Set<string>();
    lines = lines.filter((l) => {
      const k = opts.caseInsensitiveDedupe ? l.toLowerCase() : l;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  if (opts.sort === "asc") lines = [...lines].sort((a, b) => a.localeCompare(b));
  if (opts.sort === "desc") lines = [...lines].sort((a, b) => b.localeCompare(a));
  if (opts.sort === "length") lines = [...lines].sort((a, b) => a.length - b.length);
  if (opts.reverse) lines = [...lines].reverse();
  if (opts.shuffle) {
    const copy = [...lines];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    lines = copy;
  }
  if (opts.numberLines) lines = lines.map((l, idx) => `${idx + 1}. ${l}`);
  return lines.join("\n");
}

export function extractPatterns(
  input: string,
  kind: "urls" | "emails" | "hashtags" | "mentions" | "numbers" | "phones",
): string[] {
  const regexMap: Record<typeof kind, RegExp> = {
    urls: /https?:\/\/[^\s"'<>]+/gi,
    emails: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    hashtags: /#[A-Za-z0-9_]+/g,
    mentions: /@[A-Za-z0-9_.]+/g,
    numbers: /-?\d+(?:\.\d+)?/g,
    phones: /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]?\d{3,4}[\s.-]?\d{3,4}/g,
  };
  return Array.from(new Set(input.match(regexMap[kind]) ?? []));
}

export function findDuplicateWords(input: string, minLength = 3): Array<{ token: string; count: number }> {
  const words = (input.toLowerCase().match(/[a-z0-9']+/g) ?? []).filter((w) => w.length >= minLength);
  const counts = new Map<string, number>();
  for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
  return Array.from(counts.entries())
    .filter(([, c]) => c > 1)
    .sort((a, b) => b[1] - a[1])
    .map(([token, count]) => ({ token, count }));
}

export function findRepeatedPhrases(input: string, ngram = 2): Array<{ phrase: string; count: number }> {
  const words = input.toLowerCase().match(/[a-z0-9']+/g) ?? [];
  const counts = new Map<string, number>();
  for (let i = 0; i <= words.length - ngram; i++) {
    const phrase = words.slice(i, i + ngram).join(" ");
    counts.set(phrase, (counts.get(phrase) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .filter(([, c]) => c > 1)
    .sort((a, b) => b[1] - a[1])
    .map(([phrase, count]) => ({ phrase, count }));
}

export function redactSensitiveText(
  input: string,
  opts: { emails?: boolean; phones?: boolean; ips?: boolean; cards?: boolean },
): string {
  let out = input;
  if (opts.emails) {
    out = out.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[REDACTED_EMAIL]");
  }
  if (opts.phones) {
    out = out.replace(/(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]?\d{3,4}[\s.-]?\d{3,4}/g, "[REDACTED_PHONE]");
  }
  if (opts.ips) {
    out = out.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, "[REDACTED_IP]");
  }
  if (opts.cards) {
    out = out.replace(/\b(?:\d[ -]*?){13,16}\b/g, "[REDACTED_CARD]");
  }
  return out;
}

export function markdownToHtmlSafe(md: string): string {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let inCode = false;
  let inList = false;

  const inline = (s: string) =>
    esc(s)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      if (inList) {
        out.push("</ul>");
        inList = false;
      }
      out.push(inCode ? "</code></pre>" : "<pre><code>");
      inCode = !inCode;
      continue;
    }
    if (inCode) {
      out.push(esc(line));
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      if (inList) {
        out.push("</ul>");
        inList = false;
      }
      const lvl = h[1].length;
      out.push(`<h${lvl}>${inline(h[2])}</h${lvl}>`);
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      if (!inList) {
        out.push("<ul>");
        inList = true;
      }
      out.push(`<li>${inline(line.replace(/^[-*]\s+/, ""))}</li>`);
      continue;
    }
    if (inList) {
      out.push("</ul>");
      inList = false;
    }
    if (line.startsWith("> ")) {
      out.push(`<blockquote>${inline(line.slice(2))}</blockquote>`);
    } else if (/^---+$/.test(line.trim())) {
      out.push("<hr />");
    } else if (line.trim()) {
      out.push(`<p>${inline(line)}</p>`);
    }
  }
  if (inList) out.push("</ul>");
  if (inCode) out.push("</code></pre>");
  return out.join("\n");
}

export function htmlToMarkdown(html: string): string {
  return html
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, "# $1\n\n")
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, "## $1\n\n")
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "### $1\n\n")
    .replace(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, "**$1**")
    .replace(/<(?:em|i)[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, "*$1*")
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, "`$1`")
    .replace(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, "[$2]($1)")
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "- $1\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, "$1\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function extractMarkdownToc(md: string): string {
  const headings = md.replace(/\r\n/g, "\n").split("\n")
    .map((line) => line.match(/^(#{1,6})\s+(.*)$/))
    .filter((m): m is RegExpMatchArray => Boolean(m));
  return headings
    .map((m) => {
      const level = m[1].length;
      const text = m[2].trim();
      const slug = convertExtendedCase(text, "slug");
      return `${"  ".repeat(level - 1)}- [${text}](#${slug})`;
    })
    .join("\n");
}

export function extractMarkdownLinks(md: string): Array<{ text: string; url: string }> {
  const out: Array<{ text: string; url: string }> = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(md)) !== null) {
    out.push({ text: m[1], url: m[2] });
  }
  return out;
}

const SMALL_CAPS_MAP: Record<string, string> = {
  a: "ᴀ", b: "ʙ", c: "ᴄ", d: "ᴅ", e: "ᴇ", f: "ꜰ", g: "ɢ", h: "ʜ", i: "ɪ",
  j: "ᴊ", k: "ᴋ", l: "ʟ", m: "ᴍ", n: "ɴ", o: "ᴏ", p: "ᴘ", q: "ǫ", r: "ʀ",
  s: "s", t: "ᴛ", u: "ᴜ", v: "ᴠ", w: "ᴡ", x: "x", y: "ʏ", z: "ᴢ",
};

const UPSIDE_DOWN_MAP: Record<string, string> = {
  a: "ɐ", b: "q", c: "ɔ", d: "p", e: "ǝ", f: "ɟ", g: "ƃ", h: "ɥ", i: "ᴉ",
  j: "ɾ", k: "ʞ", l: "l", m: "ɯ", n: "u", o: "o", p: "d", q: "b", r: "ɹ",
  s: "s", t: "ʇ", u: "n", v: "ʌ", w: "ʍ", x: "x", y: "ʎ", z: "z",
  A: "∀", B: "𐐒", C: "Ɔ", D: "ᗡ", E: "Ǝ", F: "Ⅎ", G: "פ", H: "H", I: "I",
  J: "ſ", K: "ʞ", L: "˥", M: "W", N: "N", O: "O", P: "Ԁ", Q: "Ό", R: "ᴚ",
  S: "S", T: "┴", U: "∩", V: "Λ", W: "M", X: "X", Y: "⅄", Z: "Z",
  "?": "¿", "!": "¡", ".": "˙", ",": "'", "(": ")", ")": "(",
};

function mapAsciiOffset(input: string, upperStart: number, lowerStart: number): string {
  return Array.from(input)
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCodePoint(upperStart + (code - 65));
      if (code >= 97 && code <= 122) return String.fromCodePoint(lowerStart + (code - 97));
      return ch;
    })
    .join("");
}

export type FancyStyle =
  | "bold"
  | "italic"
  | "cursive"
  | "strikethrough"
  | "upside-down"
  | "small-caps"
  | "bubble"
  | "double-struck";

export function styleUnicodeText(input: string, style: FancyStyle): string {
  if (style === "bold") return mapAsciiOffset(input, 0x1d400, 0x1d41a);
  if (style === "italic") return mapAsciiOffset(input, 0x1d434, 0x1d44e);
  if (style === "cursive") return mapAsciiOffset(input, 0x1d4d0, 0x1d4ea);
  if (style === "double-struck") return mapAsciiOffset(input, 0x1d538, 0x1d552);
  if (style === "bubble") {
    return Array.from(input)
      .map((ch) => {
        const c = ch.charCodeAt(0);
        if (c >= 65 && c <= 90) return String.fromCodePoint(0x24b6 + (c - 65));
        if (c >= 97 && c <= 122) return String.fromCodePoint(0x24d0 + (c - 97));
        if (c >= 49 && c <= 57) return String.fromCodePoint(0x2460 + (c - 49));
        return ch;
      })
      .join("");
  }
  if (style === "strikethrough") {
    return Array.from(input)
      .map((ch) => (ch === "\n" ? ch : `${ch}\u0336`))
      .join("");
  }
  if (style === "small-caps") {
    return Array.from(input.toLowerCase())
      .map((ch) => SMALL_CAPS_MAP[ch] ?? ch)
      .join("");
  }
  return Array.from(input)
    .reverse()
    .map((ch) => UPSIDE_DOWN_MAP[ch] ?? ch)
    .join("");
}

export function normalizeFancyToPlain(input: string): string {
  const nfkd = input.normalize("NFKD").replace(/[\u0300-\u036f\u0336]/g, "");
  const reverseSmall = Object.fromEntries(
    Object.entries(SMALL_CAPS_MAP).map(([k, v]) => [v, k]),
  );
  return Array.from(nfkd)
    .map((ch) => reverseSmall[ch] ?? ch)
    .join("");
}
