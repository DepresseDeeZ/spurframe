import { describe, expect, it } from "vitest";
import { TOOLS, getCategoryCounts, getToolsByCategory } from "../registry";
import {
  calculateSubnet,
  computeLineDiff,
  convertNumberBase,
  decodeHex,
  decodeMorse,
  encodeHex,
  encodeMorse,
  formatSql,
  parseCurlCommand,
  rangeToCidrs,
  stripUtmFromUrl,
} from "../developer-utils";
import {
  cleanTextLines,
  convertExtendedCase,
  countDetailedText,
  extractPatterns,
  markdownToHtmlSafe,
  normalizeFancyToPlain,
  redactSensitiveText,
  styleUnicodeText,
} from "../text-utils";
import { computeClampCss, generateHarmonyPalette, inspectSvgMarkup, optimizeSvgMarkup, simulateColorBlindHex } from "../design-utils";
import { detectFileSignature, parseDxfLines } from "../files-security-utils";
import { computeEanCheckDigit, isPrime, safeEvaluateMath, splitSocialThread, toRomanNumeral } from "../utilities-social-utils";

describe("Full JellyKit parity suites (Developer, Text, Design, Extra)", () => {
  it("keeps unique slugs across all 523+ registry tools and matches category targets", () => {
    const slugs = TOOLS.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const counts = getCategoryCounts();
    expect(counts.developer).toBeGreaterThanOrEqual(134);
    expect(counts.text).toBeGreaterThanOrEqual(68);
    expect(counts.design).toBeGreaterThanOrEqual(45);
    expect(counts.files).toBeGreaterThanOrEqual(19);
    expect(counts.security).toBeGreaterThanOrEqual(36);
    expect(counts.utilities).toBeGreaterThanOrEqual(91);
    expect(counts.social).toBeGreaterThanOrEqual(33);
    expect(counts.media).toBeGreaterThanOrEqual(41);
    expect(getToolsByCategory("developer").length).toBe(counts.developer);
  });

  it("handles developer codecs, CIDR networking, diff, SQL, and curl parsing", () => {
    expect(decodeHex(encodeHex("SPUR"))).toBe("SPUR");
    expect(decodeMorse(encodeMorse("SOS 2"))).toBe("SOS 2");
    expect(convertNumberBase("255", 10, 16)).toBe("FF");
    const sub = calculateSubnet("192.168.10.42/24");
    expect(sub.network).toBe("192.168.10.0");
    expect(sub.usableHosts).toBe(254);
    expect(rangeToCidrs("10.0.0.0", "10.0.0.3")).toEqual(["10.0.0.0/30"]);
    expect(formatSql("select * from users where id = 1")).toContain("SELECT *");
    expect(parseCurlCommand("curl -X POST https://api.test/v1 -d '{\"ok\":1}'").method).toBe("POST");
    expect(stripUtmFromUrl("https://a.dev/?id=1&utm_source=x").cleaned).toBe("https://a.dev/?id=1");
    expect(computeLineDiff("a\nb", "a\nc").some((r) => r.type === "add" && r.line === "c")).toBe(true);
  });

  it("handles text analysis, case transforms, redaction, markdown, and unicode normalization", () => {
    expect(countDetailedText("Hello world.\n\nSecond paragraph.").paragraphs).toBe(2);
    expect(convertExtendedCase("helloWorld test", "snake")).toBe("hello_world_test");
    expect(cleanTextLines(" b \n\na\nb", { trimLines: true, removeEmpty: true, dedupe: true })).toBe("b\na");
    expect(extractPatterns("mail a@b.co #tag", "emails")).toEqual(["a@b.co"]);
    expect(redactSensitiveText("Contact a@b.co", { emails: true })).toBe("Contact [REDACTED_EMAIL]");
    expect(markdownToHtmlSafe("# Title")).toContain("<h1>Title</h1>");
    const styled = styleUnicodeText("Studio", "bold");
    expect(normalizeFancyToPlain(styled)).toBe("Studio");
  });

  it("handles design color harmonies, CVD simulation, clamp, and SVG optimizer", () => {
    expect(generateHarmonyPalette("#1453AD", "triadic").length).toBe(5);
    expect(simulateColorBlindHex("#FF0000", "achromatopsia")).toBe("#4C4C4C");
    expect(computeClampCss(16, 48, 375, 1280)).toContain("clamp(");
    const opt = optimizeSvgMarkup("<svg><!-- x --><rect /></svg>");
    expect(opt.optimized).toBe("<svg><rect /></svg>");
    expect(inspectSvgMarkup("<svg viewBox='0 0 10 10'><path d='M0 0'/></svg>").paths).toBe(1);
  });

  it("handles files magic bytes, DXF parser, math, Roman numerals, and social threads", () => {
    expect(detectFileSignature(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]))).toContain("PDF");
    expect(parseDxfLines("0\nLINE\n10\n0\n20\n0\n11\n10\n21\n20\n0\nENDSEC").length).toBe(1);
    expect(safeEvaluateMath("(2 + 3) * 4")).toBe(20);
    expect(isPrime(97).prime).toBe(true);
    expect(toRomanNumeral(2026)).toBe("MMXXVI");
    expect(computeEanCheckDigit("590123412345").length).toBe(13);
    expect(splitSocialThread("one ".repeat(90), 120).length).toBeGreaterThan(2);
  });
});
