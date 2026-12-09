// Pure, dependency-free image helpers for the Images toolbox.
// Canvas-backed helpers accept a canvas size / source so they stay unit-testable.

export type Rgb = { r: number; g: number; b: number };

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

const HEX_RE = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function hexToRgb(hex: string): Rgb | null {
  const m = HEX_RE.exec(hex.trim());
  if (!m) return null;
  let body = m[1];
  if (body.length === 3) {
    body = body
      .split("")
      .map((c) => c + c)
      .join("");
  }
  const num = parseInt(body, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const h = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`.toUpperCase();
}

export function luminance({ r, g, b }: Rgb): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

// Deterministic PRNG so generated noise/textures are reproducible for a given seed.
export function makeRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

export function applyGrayscale(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    const g = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    data[i] = data[i + 1] = data[i + 2] = g;
  }
}

export function applySepia(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    data[i] = clamp(0.393 * r + 0.769 * g + 0.189 * b, 0, 255);
    data[i + 1] = clamp(0.349 * r + 0.686 * g + 0.168 * b, 0, 255);
    data[i + 2] = clamp(0.272 * r + 0.534 * g + 0.131 * b, 0, 255);
  }
}

export function applyInvert(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255 - data[i];
    data[i + 1] = 255 - data[i + 1];
    data[i + 2] = 255 - data[i + 2];
  }
}

export function applyThreshold(data: Uint8ClampedArray, level = 128): void {
  for (let i = 0; i < data.length; i += 4) {
    const v = luminance({ r: data[i], g: data[i + 1], b: data[i + 2] }) >= level ? 255 : 0;
    data[i] = data[i + 1] = data[i + 2] = v;
  }
}

export function applyPosterize(data: Uint8ClampedArray, levels: number): void {
  const step = 255 / Math.max(2, Math.round(levels));
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.round(Math.round(data[i] / step) * step);
    data[i + 1] = Math.round(Math.round(data[i + 1] / step) * step);
    data[i + 2] = Math.round(Math.round(data[i + 2] / step) * step);
  }
}

export function applyDuotone(data: Uint8ClampedArray, dark: Rgb, light: Rgb): void {
  for (let i = 0; i < data.length; i += 4) {
    const t = luminance({ r: data[i], g: data[i + 1], b: data[i + 2] }) / 255;
    data[i] = dark.r + (light.r - dark.r) * t;
    data[i + 1] = dark.g + (light.g - dark.g) * t;
    data[i + 2] = dark.b + (light.b - dark.b) * t;
  }
}

// Radial darkening toward the edges, computed in normalized canvas space.
export function applyVignette(data: Uint8ClampedArray, width: number, height: number, strength: number): void {
  const cx = width / 2;
  const cy = height / 2;
  const maxD = Math.hypot(cx, cy) || 1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const d = Math.hypot(x - cx, y - cy) / maxD;
      const factor = clamp(1 - strength * Math.pow(d, 2.2), 0, 1);
      data[i] *= factor;
      data[i + 1] *= factor;
      data[i + 2] *= factor;
    }
  }
}

// Reproducible per-pixel luminance noise.
export function applyGrain(data: Uint8ClampedArray, width: number, amount: number, seed = 7): void {
  const rng = makeRng(seed);
  for (let y = 0; y < height_(width, data); y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const noise = (rng() - 0.5) * amount;
      data[i] = clamp(data[i] + noise, 0, 255);
      data[i + 1] = clamp(data[i + 1] + noise, 0, 255);
      data[i + 2] = clamp(data[i + 2] + noise, 0, 255);
    }
  }
}

function height_(width: number, data: Uint8ClampedArray): number {
  return Math.floor(data.length / 4 / width);
}

// Floyd–Steinberg error diffusion to a palette of grayscale levels.
export function ditherToGray(levels: number[], width: number, height: number, src: ArrayLike<number>): Float64Array {
  const out = new Float64Array(width * height);
  const sorted = [...levels].sort((a, b) => a - b);
  const get = (x: number, y: number) => out[y * width + x];
  const add = (x: number, y: number, e: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    out[y * width + x] += e;
  };
  for (let i = 0; i < out.length; i++) out[i] = src[i];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const old = clamp(get(x, y), 0, 255);
      let near = sorted[0];
      for (const l of sorted) if (Math.abs(l - old) < Math.abs(near - old)) near = l;
      const err = old - near;
      out[y * width + x] = near;
      add(x + 1, y, err * 0.4375);
      add(x - 1, y + 1, err * 0.0625);
      add(x, y + 1, err * 0.3125);
      add(x + 1, y + 1, err * 0.1875);
    }
  }
  return out;
}

// Separable box blur: two O(n) passes, so cost stays flat as radius grows.
export function applyBlur(data: Uint8ClampedArray, width: number, height: number, radius: number): void {
  const r = Math.max(0, Math.floor(radius));
  if (r === 0) return;
  const copy = Uint8ClampedArray.from(data);
  const win = r * 2 + 1;

  // Horizontal pass: read copy, write data.
  for (let y = 0; y < height; y++) {
    const row = y * width * 4;
    for (let x = 0; x < width; x++) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sa = 0;
      for (let k = -r; k <= r; k++) {
        const i = row + clamp(x + k, 0, width - 1) * 4;
        sr += copy[i];
        sg += copy[i + 1];
        sb += copy[i + 2];
        sa += copy[i + 3];
      }
      const o = row + x * 4;
      data[o] = sr / win;
      data[o + 1] = sg / win;
      data[o + 2] = sb / win;
      data[o + 3] = sa / win;
    }
  }

  // Vertical pass: read data, write copy.
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sa = 0;
      for (let k = -r; k <= r; k++) {
        const i = ((clamp(y + k, 0, height - 1) * width) + x) * 4;
        sr += data[i];
        sg += data[i + 1];
        sb += data[i + 2];
        sa += data[i + 3];
      }
      const o = (y * width + x) * 4;
      copy[o] = sr / win;
      copy[o + 1] = sg / win;
      copy[o + 2] = sb / win;
      copy[o + 3] = sa / win;
    }
  }
  data.set(copy);
}

export function convolve3x3(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  kernel: number[],
  opts?: { divisor?: number; bias?: number },
): Uint8ClampedArray {
  const divisor = opts?.divisor ?? (kernel.reduce((a, b) => a + b, 0) || 1);
  const bias = opts?.bias ?? 0;
  const out = new Uint8ClampedArray(src.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let ky = 0; ky < 3; ky++) {
        for (let kx = 0; kx < 3; kx++) {
          const sx = clamp(x + kx - 1, 0, width - 1);
          const sy = clamp(y + ky - 1, 0, height - 1);
          const i = (sy * width + sx) * 4;
          const w = kernel[ky * 3 + kx];
          r += src[i] * w;
          g += src[i + 1] * w;
          b += src[i + 2] * w;
        }
      }
      const o = (y * width + x) * 4;
      out[o] = clamp(r / divisor + bias, 0, 255);
      out[o + 1] = clamp(g / divisor + bias, 0, 255);
      out[o + 2] = clamp(b / divisor + bias, 0, 255);
      out[o + 3] = src[o + 3];
    }
  }
  return out;
}

export function downsampleAverage(data: Uint8ClampedArray, width: number, height: number, block: number): Uint8ClampedArray {
  const b = Math.max(1, Math.floor(block));
  const out = new Uint8ClampedArray(data.length);
  for (let by = 0; by < height; by += b) {
    for (let bx = 0; bx < width; bx += b) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sa = 0;
      let cnt = 0;
      for (let y = by; y < Math.min(by + b, height); y++) {
        for (let x = bx; x < Math.min(bx + b, width); x++) {
          const i = (y * width + x) * 4;
          sr += data[i];
          sg += data[i + 1];
          sb += data[i + 2];
          sa += data[i + 3];
          cnt++;
        }
      }
      const r = sr / cnt;
      const g = sg / cnt;
      const bl = sb / cnt;
      const a = sa / cnt;
      for (let y = by; y < Math.min(by + b, height); y++) {
        for (let x = bx; x < Math.min(bx + b, width); x++) {
          const i = (y * width + x) * 4;
          out[i] = r;
          out[i + 1] = g;
          out[i + 2] = bl;
          out[i + 3] = a;
        }
      }
    }
  }
  return out;
}

// Median-cut dominant-colour extraction over sampled RGB triples.
export function extractPalette(rgb: ArrayLike<number>, count: number): string[] {
  const pts: Rgb[] = [];
  for (let i = 0; i + 2 < rgb.length; i += 3) {
    pts.push({ r: rgb[i], g: rgb[i + 1], b: rgb[i + 2] });
  }
  if (pts.length === 0) return [];
  const boxes: Rgb[][] = [pts];
  while (boxes.length < count) {
    let idx = -1;
    let biggest = -1;
    for (let i = 0; i < boxes.length; i++) {
      if (boxes[i].length < 2) continue;
      const range = boxRange(boxes[i]);
      if (range > biggest) {
        biggest = range;
        idx = i;
      }
    }
    if (idx < 0) break;
    const [a, b] = medianSplit(boxes[idx]);
    boxes.splice(idx, 1, a, b);
  }
  return boxes
    .filter((box) => box.length > 0)
    .slice(0, count)
    .map((box) => rgbToHex(averageColor(box)));
}

function boxRange(box: Rgb[]): number {
  let rMin = 255;
  let rMax = 0;
  let gMin = 255;
  let gMax = 0;
  let bMin = 255;
  let bMax = 0;
  for (const p of box) {
    rMin = Math.min(rMin, p.r);
    rMax = Math.max(rMax, p.r);
    gMin = Math.min(gMin, p.g);
    gMax = Math.max(gMax, p.g);
    bMin = Math.min(bMin, p.b);
    bMax = Math.max(bMax, p.b);
  }
  return Math.max(rMax - rMin, gMax - gMin, bMax - bMin);
}

function medianSplit(box: Rgb[]): [Rgb[], Rgb[]] {
  let channel: keyof Rgb = "r";
  let rMin = 255;
  let rMax = 0;
  let gMin = 255;
  let gMax = 0;
  let bMin = 255;
  let bMax = 0;
  for (const p of box) {
    rMin = Math.min(rMin, p.r);
    rMax = Math.max(rMax, p.r);
    gMin = Math.min(gMin, p.g);
    gMax = Math.max(gMax, p.g);
    bMin = Math.min(bMin, p.b);
    bMax = Math.max(bMax, p.b);
  }
  if (gMax - gMin >= rMax - rMin && gMax - gMin >= bMax - bMin) channel = "g";
  else if (bMax - bMin >= rMax - rMin && bMax - bMin >= gMax - gMin) channel = "b";
  const sorted = [...box].sort((a, b) => a[channel] - b[channel]);
  const mid = Math.floor(sorted.length / 2);
  return [sorted.slice(0, mid), sorted.slice(mid)];
}

function averageColor(box: Rgb[]): Rgb {
  let r = 0;
  let g = 0;
  let b = 0;
  for (const p of box) {
    r += p.r;
    g += p.g;
    b += p.b;
  }
  const n = box.length || 1;
  return { r: r / n, g: g / n, b: b / n };
}

// Minimal EXIF/APP1 reader: returns tag values for a JPEG segment buffer.
const EXIF_TAGS: Record<number, string> = {
  0x010e: "ImageDescription",
  0x010f: "Make",
  0x0110: "Model",
  0x0112: "Orientation",
  0x0131: "Software",
  0x0132: "DateTime",
  0x829a: "ExposureTime",
  0x829d: "FNumber",
  0x8827: "ISO",
  0x9003: "DateTimeOriginal",
  0x920a: "FocalLength",
  0x9000: "ExifVersion",
  0xa002: "PixelXDimension",
  0xa003: "PixelYDimension",
};

const TYPE_SIZE: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8 };

function ascii(buf: DataView, start: number, len: number): string {
  let s = "";
  for (let i = 0; i < len; i++) {
    const c = buf.getUint8(start + i);
    if (c === 0) break;
    s += String.fromCharCode(c);
  }
  return s;
}

export function readExifFromSegment(buf: ArrayBuffer): Record<string, string> {
  const result: Record<string, string> = {};
  try {
    const dv = new DataView(buf);
    let little = true;
    const u16 = (o: number) => dv.getUint16(o, little);
    const u32 = (o: number) => dv.getUint32(o, little);
    if (u16(0) !== 0x4949 && u16(0) !== 0x4d4d) return result;
    little = u16(0) === 0x4949;
    if (u16(2) !== 0x002a) return result;
    const parseIfd = (ifdOffset: number, tagPrefix?: string) => {
      const entries = u16(ifdOffset);
      for (let i = 0; i < entries; i++) {
        const entry = ifdOffset + 2 + i * 12;
        if (entry + 12 > dv.byteLength) break;
        const tag = u16(entry);
        const type = u16(entry + 2);
        const count = u32(entry + 4);
        const size = TYPE_SIZE[type] ?? 0;
        if (size === 0) continue;
        const total = size * count;
        const valueOffset = total <= 4 ? entry + 8 : u32(entry + 8);
        if (valueOffset < 0 || valueOffset + Math.min(total, 256) > dv.byteLength) continue;
        const name = EXIF_TAGS[tag];
        if (!name) continue;
        let value = "";
        if (type === 2) {
          value = ascii(dv, valueOffset, count);
        } else if (type === 3 || type === 4) {
          const parts: number[] = [];
          for (let k = 0; k < Math.min(count, 8); k++) {
            parts.push(type === 3 ? u16(valueOffset + k * 2) : u32(valueOffset + k * 4));
          }
          value = parts.join(", ");
        } else if (type === 5 || type === 10) {
          const num = type === 5 ? u32(valueOffset) : i32(dv, valueOffset, little);
          const den = type === 5 ? u32(valueOffset + 4) : i32(dv, valueOffset + 4, little);
          value = den === 0 ? "0" : (num / den).toString();
        }
        if (value) result[tagPrefix ? `${tagPrefix}.${name}` : name] = value;
      }
    };
    const tiffStart = 0;
    const ifd0 = tiffStart + u32(4);
    parseIfd(ifd0);
    // Follow the ExifIFD pointer (0x8769) if present.
    const exifPtr = findPointer(dv, ifd0, 0x8769, little);
    if (exifPtr !== null) parseIfd(tiffStart + exifPtr, "Exif");
  } catch {
    return result;
  }
  return result;
}

function i32(dv: DataView, o: number, little: boolean): number {
  return dv.getInt32(o, little);
}

function findPointer(dv: DataView, ifdOffset: number, tag: number, little: boolean): number | null {
  const entries = dv.getUint16(ifdOffset, little);
  for (let i = 0; i < entries; i++) {
    const entry = ifdOffset + 2 + i * 12;
    if (dv.getUint16(entry, little) === tag) {
      return dv.getUint32(entry + 8, little);
    }
  }
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function stripExtension(name: string): string {
  return name.replace(/\.[^.]+$/, "") || name;
}

/** -100..100 brightness and contrast, expressed as a percentage delta. */
export function applyBrightnessContrast(data: Uint8ClampedArray, brightness: number, contrast: number): void {
  const b = brightness * 2.55;
  const c = (contrast * 2.55 || 1) / 255;
  const factor = (259 * (c * 255 + 255)) / (255 * (259 - c * 255));
  for (let i = 0; i < data.length; i += 4) {
    data[i] = clamp(factor * (data[i] - 128) + 128 + b, 0, 255);
    data[i + 1] = clamp(factor * (data[i + 1] - 128) + 128 + b, 0, 255);
    data[i + 2] = clamp(factor * (data[i + 2] - 128) + 128 + b, 0, 255);
  }
}

/** -100..100 saturation delta around the pixel's own luminance. */
export function applySaturate(data: Uint8ClampedArray, amount: number): void {
  const s = 1 + amount / 100;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    data[i] = clamp(lum + s * (r - lum), 0, 255);
    data[i + 1] = clamp(lum + s * (g - lum), 0, 255);
    data[i + 2] = clamp(lum + s * (b - lum), 0, 255);
  }
}

// Precomputed cosine pair for a hue rotation in degrees.
export function applyHueRotate(data: Uint8ClampedArray, degrees: number): void {
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const m = [
    0.213 + cos * 0.787 - sin * 0.213,
    0.715 - cos * 0.715 - sin * 0.715,
    0.072 - cos * 0.072 + sin * 0.928,
    0.213 - cos * 0.213 + sin * 0.143,
    0.715 + cos * 0.285 + sin * 0.14,
    0.072 - cos * 0.072 - sin * 0.283,
    0.213 - cos * 0.213 - sin * 0.787,
    0.715 - cos * 0.715 + sin * 0.715,
    0.072 + cos * 0.928 + sin * 0.072,
  ];
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    data[i] = clamp(r * m[0] + g * m[1] + b * m[2], 0, 255);
    data[i + 1] = clamp(r * m[3] + g * m[4] + b * m[5], 0, 255);
    data[i + 2] = clamp(r * m[6] + g * m[7] + b * m[8], 0, 255);
  }
}

/** gamma 0.1..3 — 1 is identity. Applied through a 256-entry LUT. */
export function applyGamma(data: Uint8ClampedArray, gamma: number): void {
  const g = 1 / Math.max(0.05, gamma);
  const lut = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) lut[i] = clamp(Math.pow(i / 255, g) * 255, 0, 255);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = lut[data[i]];
    data[i + 1] = lut[data[i + 1]];
    data[i + 2] = lut[data[i + 2]];
  }
}

export const WARM_TINT: Rgb = { r: 255, g: 176, b: 96 };
export const COOL_TINT: Rgb = { r: 96, g: 176, b: 255 };

/** Blend a tint over the image at 0..100 strength using a soft-light-ish mix. */
export function applyTint(data: Uint8ClampedArray, tint: Rgb, strength: number): void {
  const a = clamp(strength, 0, 100) / 100;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = clamp(data[i] * (1 - a) + (data[i] * tint.r) / 255 * a * 1.05, 0, 255);
    data[i + 1] = clamp(data[i + 1] * (1 - a) + (data[i + 1] * tint.g) / 255 * a, 0, 255);
    data[i + 2] = clamp(data[i + 2] * (1 - a) + (data[i + 2] * tint.b) / 255 * a, 0, 255);
  }
}

export function sharpenKernel(): number[] {
  return [0, -1, 0, -1, 5, -1, 0, -1, 0];
}

export function embossKernel(): number[] {
  return [-2, -1, 0, -1, 1, 1, 0, 1, 2];
}

export function sobelHorizontal(): number[] {
  return [-1, 0, 1, -2, 0, 2, -1, 0, 1];
}

// Sobel magnitude, computed per channel so coloured edges survive.
export function applyEdgeDetect(src: Uint8ClampedArray, width: number, height: number): Uint8ClampedArray {
  const gx = sobelHorizontal();
  const gy = [-1, -2, -1, 0, 0, 0, 1, 2, 1];
  const out = new Uint8ClampedArray(src.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let rx = 0;
      let ry = 0;
      let gxv = 0;
      let gyv = 0;
      let bx = 0;
      let by = 0;
      for (let ky = 0; ky < 3; ky++) {
        for (let kx = 0; kx < 3; kx++) {
          const sx = clamp(x + kx - 1, 0, width - 1);
          const sy = clamp(y + ky - 1, 0, height - 1);
          const i = (sy * width + sx) * 4;
          const w = ky * 3 + kx;
          rx += src[i] * gx[w];
          ry += src[i] * gy[w];
          gxv += src[i + 1] * gx[w];
          gyv += src[i + 1] * gy[w];
          bx += src[i + 2] * gx[w];
          by += src[i + 2] * gy[w];
        }
      }
      const o = (y * width + x) * 4;
      out[o] = clamp(Math.hypot(rx, ry), 0, 255);
      out[o + 1] = clamp(Math.hypot(gxv, gyv), 0, 255);
      out[o + 2] = clamp(Math.hypot(bx, by), 0, 255);
      out[o + 3] = src[o + 3];
    }
  }
  return out;
}

export function grayscaleLuma(src: Uint8ClampedArray): Float64Array {
  const out = new Float64Array(Math.floor(src.length / 4));
  for (let i = 0, p = 0; p < out.length; i += 4, p++) {
    out[p] = luminance({ r: src[i], g: src[i + 1], b: src[i + 2] });
  }
  return out;
}

export function histogramFromData(data: Uint8ClampedArray): { r: number[]; g: number[]; b: number[]; lum: number[] } {
  const r = new Array(256).fill(0);
  const g = new Array(256).fill(0);
  const b = new Array(256).fill(0);
  const lum = new Array(256).fill(0);
  for (let i = 0; i < data.length; i += 4) {
    r[data[i]]++;
    g[data[i + 1]]++;
    b[data[i + 2]]++;
    lum[Math.round(luminance({ r: data[i], g: data[i + 1], b: data[i + 2] }))]++;
  }
  return { r, g, b, lum };
}

export function sampleRgb(data: Uint8ClampedArray, step = 4): number[] {
  const out: number[] = [];
  const stride = Math.max(1, Math.round(step));
  for (let i = 0; i < data.length; i += 4 * stride) {
    out.push(data[i], data[i + 1], data[i + 2]);
  }
  return out;
}

/** CSS filter string, used when the browser supports ctx.filter. */
export function supportsCanvasFilter(ctx: CanvasRenderingContext2D): boolean {
  ctx.filter = "blur(1px)";
  const ok = ctx.filter === "blur(1px)";
  ctx.filter = "none";
  return ok;
}

export function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function fitInside(srcW: number, srcH: number, maxW: number, maxH: number): { w: number; h: number } {
  if (srcW <= 0 || srcH <= 0) return { w: 1, h: 1 };
  const scale = Math.min(maxW / srcW, maxH / srcH, 1);
  return { w: Math.max(1, Math.round(srcW * scale)), h: Math.max(1, Math.round(srcH * scale)) };
}

export function fitCover(srcW: number, srcH: number, boxW: number, boxH: number): { w: number; h: number } {
  if (srcW <= 0 || srcH <= 0) return { w: boxW, h: boxH };
  const scale = Math.max(boxW / srcW, boxH / srcH);
  return { w: Math.round(srcW * scale), h: Math.round(srcH * scale) };
}

export function buildDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(blob);
  });
}

/** Encode an SVG string as a data-URL image source (no network, no CSP hole). */
export function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

export function loadImageFromSrc(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Could not decode image."));
    el.src = src;
  });
}

export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

