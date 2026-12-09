/**
 * Pure design-system, CSS synthesis, color harmony, and SVG/ICO helpers.
 */
import { hexToRgbHsl } from "./extra-utils";

export function hslToHex(h: number, s: number, l: number): string {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let rn = 0;
  let gn = 0;
  let bn = 0;
  if (hn < 60) [rn, gn, bn] = [c, x, 0];
  else if (hn < 120) [rn, gn, bn] = [x, c, 0];
  else if (hn < 180) [rn, gn, bn] = [0, c, x];
  else if (hn < 240) [rn, gn, bn] = [0, x, c];
  else if (hn < 300) [rn, gn, bn] = [x, 0, c];
  else [rn, gn, bn] = [c, 0, x];
  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toHex(rn)}${toHex(gn)}${toHex(bn)}`;
}

export type HarmonyMode = "analogous" | "complementary" | "triadic" | "split" | "tetradic" | "monochrome";

export function generateHarmonyPalette(baseHex: string, mode: HarmonyMode): string[] {
  const parsed = hexToRgbHsl(baseHex) ?? { hex: "#1453AD", r: 20, g: 83, b: 173, h: 215, s: 79, l: 38 };
  const { h, s, l } = parsed;
  if (mode === "complementary") {
    return [hslToHex(h, s, l), hslToHex(h, s, Math.min(88, l + 24)), hslToHex(h + 180, s, l), hslToHex(h + 180, s, Math.max(16, l - 18)), hslToHex(h, Math.max(12, s - 45), 93)];
  }
  if (mode === "analogous") {
    return [hslToHex(h - 36, s, l), hslToHex(h - 18, s, l), hslToHex(h, s, l), hslToHex(h + 18, s, l), hslToHex(h + 36, s, l)];
  }
  if (mode === "triadic") {
    return [hslToHex(h, s, l), hslToHex(h, s, Math.min(84, l + 22)), hslToHex(h + 120, s, l), hslToHex(h + 240, s, l), hslToHex(h + 240, Math.max(20, s - 25), 92)];
  }
  if (mode === "split") {
    return [hslToHex(h, s, l), hslToHex(h + 150, s, l), hslToHex(h + 210, s, l), hslToHex(h, s, Math.max(14, l - 22)), hslToHex(h, Math.max(12, s - 40), 92)];
  }
  if (mode === "tetradic") {
    return [hslToHex(h, s, l), hslToHex(h + 90, s, l), hslToHex(h + 180, s, l), hslToHex(h + 270, s, l), hslToHex(h, Math.max(10, s - 50), 94)];
  }
  return [92, 76, 56, 38, 22].map((lum) => hslToHex(h, s, lum));
}

export type VisionType = "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia";

const CVD_MATRICES: Record<VisionType, number[]> = {
  protanopia: [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758],
  deuteranopia: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7],
  tritanopia: [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525],
  achromatopsia: [0.299, 0.587, 0.114, 0.299, 0.587, 0.114, 0.299, 0.587, 0.114],
};

export function simulateColorBlindRgb(r: number, g: number, b: number, type: VisionType): [number, number, number] {
  const m = CVD_MATRICES[type];
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return [
    clamp(r * m[0] + g * m[1] + b * m[2]),
    clamp(r * m[3] + g * m[4] + b * m[5]),
    clamp(r * m[6] + g * m[7] + b * m[8]),
  ];
}

export function simulateColorBlindHex(hex: string, type: VisionType): string {
  const parsed = hexToRgbHsl(hex);
  if (!parsed) return hex;
  const [r, g, b] = simulateColorBlindRgb(parsed.r, parsed.g, parsed.b, type);
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

export function computeClampCss(
  minPx: number,
  maxPx: number,
  minVw: number,
  maxVw: number,
  rootPx = 16,
): string {
  const slope = (maxPx - minPx) / Math.max(1, maxVw - minVw);
  const yIntercept = minPx - slope * minVw;
  const minRem = (minPx / rootPx).toFixed(3);
  const maxRem = (maxPx / rootPx).toFixed(3);
  const remPart = (yIntercept / rootPx).toFixed(3);
  const vwPart = (slope * 100).toFixed(3);
  return `clamp(${minRem}rem, ${remPart}rem + ${vwPart}vw, ${maxRem}rem)`;
}

export function computeTypeScale(basePx: number, ratio: number, steps = 7) {
  const labels = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl"];
  return Array.from({ length: steps }, (_, i) => {
    const exp = i - 2;
    const px = Number((basePx * ratio ** exp).toFixed(2));
    return { token: labels[i] ?? `step-${i}`, px, rem: Number((px / 16).toFixed(3)) };
  });
}

export function optimizeSvgMarkup(svg: string): { optimized: string; beforeBytes: number; afterBytes: number } {
  const beforeBytes = new TextEncoder().encode(svg).length;
  const optimized = svg
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\?xml[\s\S]*?\?>/gi, "")
    .replace(/<!DOCTYPE[\s\S]*?>/gi, "")
    .replace(/\s+(data-name|id-unused)="[^"]*"/g, "")
    .replace(/>\s+</g, "><")
    .replace(/\s{2,}/g, " ")
    .trim();
  const afterBytes = new TextEncoder().encode(optimized).length;
  return { optimized, beforeBytes, afterBytes };
}

export function inspectSvgMarkup(svg: string) {
  const viewBox = svg.match(/viewBox=["']([^"']+)["']/i)?.[1] ?? "none";
  const width = svg.match(/\bwidth=["']([^"']+)["']/i)?.[1] ?? "auto";
  const height = svg.match(/\bheight=["']([^"']+)["']/i)?.[1] ?? "auto";
  const paths = (svg.match(/<path\b/gi) ?? []).length;
  const shapes = (svg.match(/<(circle|rect|ellipse|polygon|polyline|line)\b/gi) ?? []).length;
  const fills = Array.from(new Set(Array.from(svg.matchAll(/fill=["'](#[0-9a-fA-F]{3,8})["']/g)).map((m) => m[1])));
  return { viewBox, width, height, paths, shapes, fills };
}

export function buildBlobSvg(points = 8, randomness = 0.28, seed = 7, fill = "#C8FA46"): string {
  const n = Math.max(5, Math.min(16, points));
  const coords: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2;
    const jitter = Math.sin(seed * 3.1 + i * 2.37) * randomness;
    const radius = 78 * (1 + jitter);
    coords.push([120 + Math.cos(angle) * radius, 120 + Math.sin(angle) * radius]);
  }
  let d = `M ${((coords[0][0] + coords[n - 1][0]) / 2).toFixed(1)} ${((coords[0][1] + coords[n - 1][1]) / 2).toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p1 = coords[i];
    const p2 = coords[(i + 1) % n];
    const midX = ((p1[0] + p2[0]) / 2).toFixed(1);
    const midY = ((p1[1] + p2[1]) / 2).toFixed(1);
    d += ` Q ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} ${midX} ${midY}`;
  }
  d += " Z";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><path d="${d}" fill="${fill}" /></svg>`;
}

export function buildIcoFromPngs(pngEntries: Array<{ size: number; bytes: Uint8Array }>): Uint8Array {
  const count = pngEntries.length;
  const headerSize = 6 + count * 16;
  const totalSize = headerSize + pngEntries.reduce((sum, e) => sum + e.bytes.length, 0);
  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, count, true);
  let offset = headerSize;
  pngEntries.forEach((entry, idx) => {
    const base = 6 + idx * 16;
    out[base] = entry.size >= 256 ? 0 : entry.size;
    out[base + 1] = entry.size >= 256 ? 0 : entry.size;
    out[base + 2] = 0;
    out[base + 3] = 0;
    view.setUint16(base + 4, 1, true);
    view.setUint16(base + 6, 32, true);
    view.setUint32(base + 8, entry.bytes.length, true);
    view.setUint32(base + 12, offset, true);
    out.set(entry.bytes, offset);
    offset += entry.bytes.length;
  });
  return out;
}
