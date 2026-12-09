import { describe, expect, it } from "vitest";
import { computeContrast, normalizeHex } from "@/lib/tools/contrast";
import { decodeJwtToken } from "@/lib/tools/jwt";
import { formatJsonInput } from "@/lib/tools/json-format";
import {
  CATEGORIES,
  getCategoryCounts,
  getToolBySlug,
  matchToolsForFile,
  TOOLS,
} from "@/lib/tools/registry";
import { searchTools } from "@/lib/search";
import {
  analyzeText,
  convertTextCase,
  decodeUtf8Base64,
  encodeUtf8Base64,
  generateSecurePassword,
  hexToRgbHsl,
  jsonToCsv,
  parseCsvRows,
} from "@/lib/tools/extra-utils";
import {
  getFavoriteToolSlugs,
  getRecentToolSlugs,
  recordRecentTool,
  toggleFavoriteTool,
} from "@/lib/storage";

describe("SPURFRAME Phase 1 registry and search", () => {
  it("contains 12 categories and all functional tools with zero empty categories", () => {
    expect(CATEGORIES).toHaveLength(12);
    expect(TOOLS.length).toBeGreaterThanOrEqual(46);
    const slugs = new Set(TOOLS.map((t) => t.slug));
    expect(slugs.size).toBe(TOOLS.length);

    const counts = getCategoryCounts();
    for (const cat of CATEGORIES) {
      expect(counts[cat.id]).toBeGreaterThanOrEqual(1);
    }
    const totalCount = Object.values(counts).reduce((sum, n) => sum + n, 0);
    const aliasCount = CATEGORIES.reduce((sum, cat) => sum + (cat.additionalToolSlugs?.length ?? 0), 0);
    expect(totalCount).toBe(TOOLS.length + aliasCount);
  });

  it("matches dropped files to compatible tools", () => {
    expect(matchToolsForFile("photo.webp", "image/webp").map((t) => t.slug)).toContain(
      "compress-image",
    );
    expect(matchToolsForFile("deck.pdf", "application/pdf").map((t) => t.slug)).toContain(
      "merge-pdf",
    );
    expect(matchToolsForFile("data.json", "application/json").map((t) => t.slug)).toContain(
      "json-formatter",
    );
    expect(matchToolsForFile("unknown.bin", "application/octet-stream")).toEqual([]);
  });

  it("fuzzy searches tools by name and keywords", () => {
    expect(searchTools("jwt")[0]?.slug).toBe("jwt-decoder");
    expect(searchTools("wcag").map((t) => t.slug)).toContain("contrast-checker");
    expect(searchTools("")).toHaveLength(TOOLS.length);
    expect(getToolBySlug("qr-generator")?.category).toBe("utilities");
  });
});

describe("Contrast Checker math", () => {
  it("normalizes short and long hex values", () => {
    expect(normalizeHex("#abc")).toBe("#AABBCC");
    expect(normalizeHex("1749c9")).toBe("#1749C9");
    expect(normalizeHex("not-a-color")).toBeNull();
  });

  it("computes accurate WCAG ratios for SPURFRAME palette", () => {
    const blackOnWhite = computeContrast("#000000", "#FFFFFF");
    expect(blackOnWhite.ratio).toBeCloseTo(21, 2);
    expect(blackOnWhite.aaaNormal).toBe(true);

    const cobaltOnIvory = computeContrast("#1749C9", "#F7F1E5");
    expect(cobaltOnIvory.ratio).toBeGreaterThan(6.5);
    expect(cobaltOnIvory.aaNormal).toBe(true);

    const crimsonOnIvory = computeContrast("#C83E36", "#F7F1E5");
    expect(crimsonOnIvory.aaNormal).toBe(false);
    expect(crimsonOnIvory.aaLarge).toBe(true);
  });
});

describe("JWT Decoder", () => {
  it("decodes header, payload, and expiry state", () => {
    const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }))
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
    const payload = btoa(JSON.stringify({ sub: "user-1", exp: 1800000000, iat: 1700000000 }))
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");

    const decoded = decodeJwtToken(`${header}.${payload}.sig`, 1750000000 * 1000);
    expect(decoded.header.alg).toBe("HS256");
    expect(decoded.payload.sub).toBe("user-1");
    expect(decoded.isExpired).toBe(false);

    const expired = decodeJwtToken(`${header}.${payload}.sig`, 1900000000 * 1000);
    expect(expired.isExpired).toBe(true);
  });

  it("rejects malformed JWTs", () => {
    expect(() => decodeJwtToken("only.two")).toThrow();
    expect(() => decodeJwtToken("")).toThrow();
  });
});

describe("JSON Formatter", () => {
  it("formats, sorts keys, and minifies JSON cleanly", () => {
    const res = formatJsonInput('{"b":1,"a":{"d":4,"c":3}}', "2", true);
    expect(res.output).toBe('{\n  "a": {\n    "c": 3,\n    "d": 4\n  },\n  "b": 1\n}');
    expect(res.keyCount).toBe(4);

    const min = formatJsonInput('{"b": 1, "a": 2}', "minify", true);
    expect(min.output).toBe('{"a":2,"b":1}');
  });

  it("throws on invalid JSON", () => {
    expect(() => formatJsonInput("{bad json")).toThrow();
  });
});

describe("Local storage useSyncExternalStore snapshots", () => {
  it("returns referentially stable arrays across repeated reads", () => {
    window.localStorage.clear();
    expect(getRecentToolSlugs()).toBe(getRecentToolSlugs());
    expect(getFavoriteToolSlugs()).toBe(getFavoriteToolSlugs());

    recordRecentTool("json-formatter");
    const firstRecent = getRecentToolSlugs();
    expect(firstRecent).toEqual(["json-formatter"]);
    expect(getRecentToolSlugs()).toBe(firstRecent);

    toggleFavoriteTool("contrast-checker");
    const firstFav = getFavoriteToolSlugs();
    expect(firstFav).toEqual(["contrast-checker"]);
    expect(getFavoriteToolSlugs()).toBe(firstFav);
  });
});

describe("Expanded studio tool utilities", () => {
  it("analyzes text metrics and transforms casing", () => {
    const metrics = analyzeText("Hello Spurframe\nStudio tools");
    expect(metrics.words).toBe(4);
    expect(metrics.lines).toBe(2);
    expect(convertTextCase("hello spurframe studio", "camel")).toBe("helloSpurframeStudio");
    expect(convertTextCase("helloSpurframeStudio", "kebab")).toBe("hello-spurframe-studio");
  });

  it("roundtrips UTF-8 Base64 and converts CSV <-> JSON", () => {
    const encoded = encodeUtf8Base64("Spurframe 4K ✓");
    expect(decodeUtf8Base64(encoded)).toBe("Spurframe 4K ✓");
    const rows = parseCsvRows('name,note\nAlice,"Hi, world"');
    expect(rows).toEqual([{ name: "Alice", note: "Hi, world" }]);
    expect(jsonToCsv(JSON.stringify(rows))).toContain('"Hi, world"');
  });

  it("generates CSPRNG passwords with entropy and converts HEX colors", () => {
    const pw = generateSecurePassword({
      length: 24,
      upper: true,
      lower: true,
      digits: true,
      symbols: false,
    });
    expect(pw.password).toHaveLength(24);
    expect(pw.entropyBits).toBeGreaterThan(120);
    expect(hexToRgbHsl("#0A291C")).toEqual({
      hex: "#0A291C",
      r: 10,
      g: 41,
      b: 28,
      h: 155,
      s: 61,
      l: 10,
    });
  });
});
