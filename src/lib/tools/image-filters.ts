// Pure, DOM-free filter specifications for the Images toolbox. Each entry maps a tool
// slug to its controls and pixel pass; the engine component renders them generically.
import {
  applyBlur,
  applyBrightnessContrast,
  applyDuotone,
  applyEdgeDetect,
  applyGamma,
  applyGrain,
  applyGrayscale,
  applyHueRotate,
  applyInvert,
  applyPosterize,
  applySaturate,
  applySepia,
  applyThreshold,
  applyTint,
  applyVignette,
  clamp,
  convolve3x3,
  COOL_TINT,
  ditherToGray,
  downsampleAverage,
  embossKernel,
  grayscaleLuma,
  hexToRgb,
  sharpenKernel,
  WARM_TINT,
} from "./image-utils";

export type FilterParamValue = number | string;
export type FilterParams = Record<string, FilterParamValue>;

export interface FilterControl {
  key: string;
  label: string;
  type: "range" | "color";
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  initial: number | string;
  hint?: string;
}

export interface FilterSpec {
  slug: string;
  name: string;
  description: string;
  keywords: string[];
  controls: FilterControl[];
  /** Mutates the RGBA buffer in place. */
  apply: (data: Uint8ClampedArray, width: number, height: number, p: FilterParams) => void;
}

const num = (p: FilterParams, key: string, fallback = 0): number => {
  const v = p[key];
  return typeof v === "number" ? v : fallback;
};

const col = (p: FilterParams, key: string, fallback: string) =>
  hexToRgb(typeof p[key] === "string" ? (p[key] as string) : "") ?? hexToRgb(fallback)!;

const range = (
  key: string,
  label: string,
  min: number,
  max: number,
  initial: number,
  step = 1,
  hint?: string,
): FilterControl => ({ key, label, type: "range", min, max, step, initial, hint });

const color = (key: string, label: string, initial: string): FilterControl => ({
  key,
  label,
  type: "color",
  initial,
});

export const IMAGE_FILTERS: FilterSpec[] = [
  {
    slug: "grayscale-image",
    name: "Grayscale Image",
    description: "Desaturate any photo to luminance-accurate grey with one click, locally.",
    keywords: ["grayscale", "greyscale", "black", "white", "mono", "desaturate", "image"],
    controls: [],
    apply: (d) => applyGrayscale(d),
  },
  {
    slug: "sepia-image",
    name: "Sepia Tone",
    description: "Warm vintage sepia wash computed from classic film tone matrices.",
    keywords: ["sepia", "vintage", "retro", "warm", "filter", "image"],
    controls: [],
    apply: (d) => applySepia(d),
  },
  {
    slug: "invert-image",
    name: "Invert Colors",
    description: "Negative-invert RGB channels while preserving alpha, entirely in memory.",
    keywords: ["invert", "negative", "reverse", "colors", "filter", "image"],
    controls: [],
    apply: (d) => applyInvert(d),
  },
  {
    slug: "threshold-image",
    name: "Threshold",
    description: "Crush an image to pure black and white at a movable luminance cut.",
    keywords: ["threshold", "binary", "bitonal", "contrast", "outline", "image"],
    controls: [range("level", "Cut-off", 0, 255, 128)],
    apply: (d, _w, _h, p) => applyThreshold(d, num(p, "level", 128)),
  },
  {
    slug: "posterize-image",
    name: "Posterize",
    description: "Reduce each channel to a fixed number of tones for a bold print look.",
    keywords: ["posterize", "tones", "levels", "pop", "art", "image"],
    controls: [range("levels", "Tone levels", 2, 16, 4)],
    apply: (d, _w, _h, p) => applyPosterize(d, num(p, "levels", 4)),
  },
  {
    slug: "pixelate-image",
    name: "Pixelate",
    description: "Mosaic block averaging at any block size — great for censoring regions.",
    keywords: ["pixelate", "mosaic", "block", "blur", "censor", "8-bit", "image"],
    controls: [range("block", "Block size", 2, 64, 12, 1)],
    apply: (d, w, h, p) => d.set(downsampleAverage(d, w, h, num(p, "block", 12))),
  },
  {
    slug: "blur-image",
    name: "Gaussian-style Blur",
    description: "Separable box blur that stays crisp on edges of the radius window.",
    keywords: ["blur", "soft", "bokeh", "defocus", "smooth", "image"],
    controls: [range("radius", "Radius", 1, 40, 6, 1)],
    apply: (d, w, h, p) => applyBlur(d, w, h, num(p, "radius", 6)),
  },
  {
    slug: "sharpen-image",
    name: "Sharpen",
    description: "Unsharp-style 3×3 convolution that pulls micro-detail forward.",
    keywords: ["sharpen", "detail", "crisp", "convolve", "filter", "image"],
    controls: [range("amount", "Strength", 1, 100, 60, 1, "Blends the sharpened pass back over the original.")],
    apply: (d, w, h, p) => {
      const amount = clamp(num(p, "amount", 60), 0, 100) / 100;
      const sharp = convolve3x3(d, w, h, sharpenKernel());
      for (let i = 0; i < d.length; i += 4) {
        d[i] = d[i] * (1 - amount) + sharp[i] * amount;
        d[i + 1] = d[i + 1] * (1 - amount) + sharp[i + 1] * amount;
        d[i + 2] = d[i + 2] * (1 - amount) + sharp[i + 2] * amount;
      }
    },
  },
  {
    slug: "emboss-image",
    name: "Emboss",
    description: "Directional relief kernel for a stamped, engraved metal look.",
    keywords: ["emboss", "engrave", "relief", "metal", "filter", "image"],
    controls: [],
    apply: (d, w, h) => d.set(convolve3x3(d, w, h, embossKernel(), { divisor: 1, bias: 128 })),
  },
  {
    slug: "edge-detect",
    name: "Edge Detect",
    description: "Sobel gradient magnitude per channel to trace outlines and contours.",
    keywords: ["edge", "sobel", "outline", "contour", "detect", "image"],
    controls: [],
    apply: (d, w, h) => d.set(applyEdgeDetect(d, w, h)),
  },
  {
    slug: "duotone-image",
    name: "Duotone",
    description: "Map shadows and highlights to any two colors for an editorial poster tone.",
    keywords: ["duotone", "two", "tone", "colors", "editorial", "image"],
    controls: [color("shadows", "Shadows", "#0A291C"), color("highlights", "Highlights", "#C8FA46")],
    apply: (d, _w, _h, p) => applyDuotone(d, col(p, "shadows", "#0A291C"), col(p, "highlights", "#C8FA46")),
  },
  {
    slug: "vignette-image",
    name: "Vignette",
    description: "Radial falloff darkening toward the frame corners, adjustable strength.",
    keywords: ["vignette", "dark", "corners", "radial", "lens", "image"],
    controls: [range("strength", "Strength", 0, 100, 55, 1)],
    apply: (d, w, h, p) => applyVignette(d, w, h, clamp(num(p, "strength", 55), 0, 100) / 100),
  },
  {
    slug: "grain-image",
    name: "Film Grain",
    description: "Deterministic per-pixel luminance noise that mimics analog film stock.",
    keywords: ["grain", "noise", "film", "analog", "texture", "image"],
    controls: [range("amount", "Grain", 0, 120, 40, 1), range("seed", "Seed", 1, 999, 7, 1)],
    apply: (d, w, _h, p) => applyGrain(d, w, num(p, "amount", 40), num(p, "seed", 7)),
  },
  {
    slug: "dither-image",
    name: "Bayer-style Dither",
    description: "Floyd–Steinberg error diffusion to a small grey palette for retro output.",
    keywords: ["dither", "floyd", "steinberg", "1-bit", "retro", "image"],
    controls: [range("levels", "Palette levels", 2, 8, 4, 1)],
    apply: (d, w, h, p) => {
      const levels = Math.max(2, Math.round(num(p, "levels", 4)));
      const palette: number[] = [];
      for (let i = 0; i < levels; i++) palette.push(Math.round((i * 255) / (levels - 1)));
      const luma = grayscaleLuma(d);
      const out = ditherToGray(palette, w, h, luma);
      for (let i = 0, px = 0; px < out.length; i += 4, px++) {
        d[i] = d[i + 1] = d[i + 2] = out[px];
      }
    },
  },
  {
    slug: "warm-filter",
    name: "Warm Filter",
    description: "Golden-hour tint blend that lifts reds and gently pulls down blues.",
    keywords: ["warm", "golden", "sunset", "amber", "tint", "image"],
    controls: [range("strength", "Warmth", 0, 100, 45, 1)],
    apply: (d, _w, _h, p) => applyTint(d, WARM_TINT, num(p, "strength", 45)),
  },
  {
    slug: "cool-filter",
    name: "Cool Filter",
    description: "Blue-hour tint blend for clean, clinical, moonlit color casts.",
    keywords: ["cool", "blue", "cyan", "tint", "moonlight", "image"],
    controls: [range("strength", "Coolness", 0, 100, 45, 1)],
    apply: (d, _w, _h, p) => applyTint(d, COOL_TINT, num(p, "strength", 45)),
  },
  {
    slug: "saturate-image",
    name: "Saturation Boost",
    description: "Push or drain color around each pixel's own luminance, no clipping mush.",
    keywords: ["saturate", "vibrance", "color", "boost", "mute", "image"],
    controls: [range("amount", "Amount", -100, 200, 60, 1)],
    apply: (d, _w, _h, p) => applySaturate(d, num(p, "amount", 60)),
  },
  {
    slug: "hue-rotate-image",
    name: "Hue Rotate",
    description: "Spin the entire color wheel by an exact degree amount, alpha untouched.",
    keywords: ["hue", "rotate", "color", "shift", "spectrum", "image"],
    controls: [range("degrees", "Rotation", 0, 360, 90, 1, "degrees")],
    apply: (d, _w, _h, p) => applyHueRotate(d, num(p, "degrees", 90)),
  },
  {
    slug: "brightness-contrast",
    name: "Brightness & Contrast",
    description: "Independent exposure and contrast sliders with a true linear midpoint.",
    keywords: ["brightness", "contrast", "exposure", "levels", "image"],
    controls: [range("brightness", "Brightness", -100, 100, 10, 1), range("contrast", "Contrast", -100, 100, 15, 1)],
    apply: (d, _w, _h, p) => applyBrightnessContrast(d, num(p, "brightness", 10), num(p, "contrast", 15)),
  },
  {
    slug: "gamma-image",
    name: "Gamma Correct",
    description: "Lookup-table gamma lift for images shot too dark or too flat.",
    keywords: ["gamma", "tone", "curve", "lift", "exposure", "image"],
    controls: [range("gamma", "Gamma", 0.2, 3, 1.2, 0.05)],
    apply: (d, _w, _h, p) => applyGamma(d, num(p, "gamma", 1.2)),
  },
];

export function getFilterSpec(slug: string): FilterSpec | undefined {
  return IMAGE_FILTERS.find((f) => f.slug === slug);
}

export function filterDefaults(spec: FilterSpec): FilterParams {
  const p: FilterParams = {};
  for (const c of spec.controls) p[c.key] = c.initial;
  return p;
}
