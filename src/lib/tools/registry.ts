import type { CategoryId, ToolCategory, ToolDefinition } from "./types";
import { BUSINESS_TOOLS, BUSINESS_ALIAS_SLUGS } from "./business-registry";
import { DATA_TOOL_DEFINITIONS } from "./data-registry";
import { DESIGN_TOOL_DEFINITIONS, DESIGN_ALIAS_SLUGS } from "./design-registry";
import { DEVELOPER_TOOL_DEFINITIONS, DEVELOPER_ALIAS_SLUGS } from "./developer-registry";
import { FILES_SECURITY_TOOL_DEFINITIONS, FILES_ALIAS_SLUGS, SECURITY_ALIAS_SLUGS } from "./files-security-registry";
import { IMAGE_TOOL_DEFINITIONS } from "./image-registry";
import { MEDIA_TOOL_DEFINITIONS, MEDIA_ALIAS_SLUGS } from "./media-registry";
import { PDF_TOOL_DEFINITIONS, PDF_ALIAS_SLUGS } from "./pdf-registry";
import { TEXT_TOOL_DEFINITIONS, TEXT_ALIAS_SLUGS } from "./text-registry";
import { UTILITIES_SOCIAL_TOOL_DEFINITIONS, UTILITIES_ALIAS_SLUGS, SOCIAL_ALIAS_SLUGS } from "./utilities-social-registry";

export const CATEGORIES: ToolCategory[] = [
  {
    id: "images",
    name: "Images",
    description: "Compress, resize, crop, convert, and strip metadata without leaving your browser.",
    accent: "cobalt",
  },
  {
    id: "pdf",
    name: "PDF",
    description: "Assemble, split, rotate, and inspect PDF documents locally in memory.",
    accent: "crimson",
    additionalToolSlugs: PDF_ALIAS_SLUGS,
  },
  {
    id: "data",
    name: "Data",
    description: "Format, validate, and transform structured JSON, CSV, and YAML payloads.",
    accent: "gold",
  },
  {
    id: "developer",
    name: "Developer",
    description: "Inspect tokens, test patterns, compare diffs, and encode payloads offline.",
    accent: "cobalt",
    additionalToolSlugs: DEVELOPER_ALIAS_SLUGS,
  },
  {
    id: "text",
    name: "Text",
    description: "Count words, convert cases, clean whitespace, and preview Markdown.",
    accent: "sky",
    additionalToolSlugs: TEXT_ALIAS_SLUGS,
  },
  {
    id: "design",
    name: "Design",
    description: "Check WCAG contrast, craft color systems, and compose gradients.",
    accent: "gold",
    additionalToolSlugs: DESIGN_ALIAS_SLUGS,
  },
  {
    id: "files",
    name: "Files",
    description: "Package archives, extract bundles, and compute local cryptographic hashes.",
    accent: "cobalt",
    additionalToolSlugs: FILES_ALIAS_SLUGS,
  },
  {
    id: "utilities",
    name: "Utilities",
    description: "Generate QR matrices, convert units, and run precision timers.",
    accent: "sky",
    additionalToolSlugs: UTILITIES_ALIAS_SLUGS,
  },
  {
    id: "business",
    name: "Business",
    description: "Create local invoice PDFs and calculate operating margins cleanly.",
    accent: "gold",
    additionalToolSlugs: BUSINESS_ALIAS_SLUGS,
  },
  {
    id: "social",
    name: "Social",
    description: "Compose thumbnails and split long-form threads with exact character limits.",
    accent: "crimson",
    additionalToolSlugs: SOCIAL_ALIAS_SLUGS,
  },
  {
    id: "security",
    name: "Security",
    description: "Generate high-entropy passphrases and inspect credentials client-side.",
    accent: "crimson",
    additionalToolSlugs: SECURITY_ALIAS_SLUGS,
  },
  {
    id: "media",
    name: "Media",
    description: "Capture screens, extract video frames, and prepare clips locally.",
    accent: "cobalt",
    additionalToolSlugs: MEDIA_ALIAS_SLUGS,
  },
];

const RAW_TOOLS: ToolDefinition[] = [
  ...IMAGE_TOOL_DEFINITIONS,
  ...PDF_TOOL_DEFINITIONS,
  {
    slug: "compress-image",
    name: "Image Compress",
    category: "images",
    description: "Shrink JPEG, PNG, and WebP assets via local HTML5 Canvas encoding with live byte savings.",
    keywords: ["image", "compress", "webp", "jpeg", "png", "optimize", "shrink", "photo"],
    acceptedFileTypes: ["image/jpeg", "image/png", "image/webp", ".jpg", ".jpeg", ".png", ".webp"],
    popular: true,
    instructions: [
      "Drop or choose a JPEG, PNG, or WebP image (or pass one from the Home Drop Zone).",
      "Select your target output format and quality percentage.",
      "Inspect the original vs. compressed size delta and download the result directly.",
    ],
  },
  {
    slug: "json-formatter",
    name: "JSON Formatter",
    category: "data",
    description: "Validate, pretty-print, minify, and alphabetically sort JSON keys with exact error reporting.",
    keywords: ["json", "format", "minify", "validate", "pretty", "sort", "lint", "data"],
    acceptedFileTypes: ["application/json", "text/plain", ".json", ".txt"],
    popular: true,
    instructions: [
      "Paste raw JSON or drop a .json file into the workbench.",
      "Choose indentation (2 spaces, 4 spaces, tab, or minify) and optional alphabetical key sorting.",
      "Copy the formatted payload or download it as a .json file.",
    ],
  },
  {
    slug: "jwt-decoder",
    name: "JWT Decoder",
    category: "developer",
    description: "Decode JSON Web Token headers, payloads, and expiration timestamps offline.",
    keywords: ["jwt", "token", "decode", "auth", "bearer", "header", "payload", "claims"],
    acceptedFileTypes: ["text/plain", ".txt", ".jwt"],
    popular: true,
    instructions: [
      "Paste a three-part JWT string (header.payload.signature) or load the built-in sample.",
      "Inspect the decoded JSON header, claims payload, and UTC timestamps.",
      "Check expiration status and copy either JSON section with one click.",
    ],
  },
  {
    slug: "contrast-checker",
    name: "Contrast Checker",
    category: "design",
    description: "Compute exact WCAG 2.1 luminance contrast ratios for foreground and background pairs.",
    keywords: ["contrast", "wcag", "a11y", "accessibility", "color", "luminance", "aa", "aaa"],
    acceptedFileTypes: [],
    popular: true,
    instructions: [
      "Pick or type foreground and background hex colors (or test a SPURFRAME palette pairing).",
      "Inspect the live contrast ratio against WCAG AA (4.5:1 normal, 3.0:1 large) and AAA thresholds.",
      "Swap foreground and background with one click to verify inverse surfaces.",
    ],
  },
  {
    slug: "qr-generator",
    name: "QR Generator",
    category: "utilities",
    description: "Create crisp SVG and PNG QR codes with selectable error correction and custom palette inks.",
    keywords: ["qr", "qrcode", "barcode", "link", "url", "svg", "png", "utilities"],
    acceptedFileTypes: ["text/plain", ".txt"],
    popular: true,
    instructions: [
      "Enter a URL, text snippet, or contact payload.",
      "Choose an error-correction level (L, M, Q, H), scale, and ink/paper colors.",
      "Copy the vector SVG markup or download a high-resolution PNG or SVG file.",
    ],
  },
  {
    slug: "video-downloader",
    name: "Link Studio (4K Downloader)",
    category: "media",
    description: "Detect Facebook, Reddit, TikTok, YouTube, Instagram, X, or Vimeo links and save 480p to 4K locally.",
    keywords: ["video", "download", "link", "facebook", "reddit", "tiktok", "youtube", "4k", "mp4", "mp3"],
    acceptedFileTypes: [],
    popular: true,
    instructions: [
      "Paste any video URL and click Detect link.",
      "Pick 480p, 720p, 1080p, 1440p, 4K, or MP3 to download and save locally.",
    ],
  },
  {
    slug: "image-resize",
    name: "Image Resize",
    category: "images",
    description: "Scale local images to custom pixel dimensions with optional aspect-ratio locking via Canvas.",
    keywords: ["resize", "dimensions", "scale", "image", "png", "aspect"],
    acceptedFileTypes: ["image/jpeg", "image/png", "image/webp", ".jpg", ".jpeg", ".png", ".webp"],
    popular: false,
    instructions: ["Choose an image.", "Enter target width or height.", "Export scaled PNG locally."],
  },
  {
    slug: "csv-json",
    name: "CSV ↔ JSON Converter",
    category: "data",
    description: "Convert delimited CSV tables and structured JSON arrays offline with quoted-cell support.",
    keywords: ["csv", "json", "table", "spreadsheet", "convert", "data"],
    acceptedFileTypes: ["text/csv", ".csv", "application/json", ".json"],
    popular: false,
    instructions: ["Select conversion direction and delimiter.", "Paste CSV or JSON array.", "Download converted output."],
  },
  {
    slug: "base64-codec",
    name: "Base64 & URL Encoder",
    category: "developer",
    description: "Encode and decode UTF-8 Base64 strings and percent-encoded URL components locally.",
    keywords: ["base64", "url", "encode", "decode", "utf8", "developer"],
    acceptedFileTypes: ["text/plain", ".txt"],
    popular: false,
    instructions: ["Select encode or decode mode.", "Paste text payload.", "Copy transformed output."],
  },
  {
    slug: "text-inspector",
    name: "Word & Case Studio",
    category: "text",
    description: "Count words, characters, lines, and reading time while transforming casing styles in place.",
    keywords: ["word count", "case", "camelCase", "snake_case", "kebab", "text"],
    acceptedFileTypes: ["text/plain", ".txt", ".md"],
    popular: false,
    instructions: ["Paste any text snippet.", "Read live counts or click a case transformation pill."],
  },
  {
    slug: "color-hex-rgb",
    name: "HEX ↔ RGB ↔ HSL Converter",
    category: "utilities",
    description: "Translate hex codes cleanly into RGB and HSL values with one-click CSS clipboard copy.",
    keywords: ["hex", "rgb", "hsl", "color", "swatch", "css"],
    acceptedFileTypes: [],
    popular: false,
    instructions: ["Pick a color or enter HEX.", "Copy RGB or HSL string."],
  },
  {
    slug: "file-checksum",
    name: "Hash & Checksum",
    category: "files",
    description: "Compute SHA-256, SHA-384, SHA-512, or SHA-1 file digests locally via Web Crypto API.",
    keywords: ["sha256", "sha512", "hash", "checksum", "verify", "file"],
    acceptedFileTypes: [".zip", ".pdf", ".png", ".jpg", ".txt", ".json"],
    popular: false,
    instructions: ["Select a hash algorithm and choose any local file.", "Optionally verify against an expected checksum."],
  },
  {
    slug: "invoice-margin",
    name: "Margin & Invoice Calculator",
    category: "business",
    description: "Calculate gross margin, markup, profit, tax totals, and export a CSV line summary.",
    keywords: ["margin", "markup", "profit", "tax", "invoice", "business"],
    acceptedFileTypes: [],
    popular: false,
    instructions: ["Enter cost, unit price, quantity, and tax percentage.", "Export clean CSV report."],
  },
  {
    slug: "utm-builder",
    name: "Campaign UTM Builder",
    category: "social",
    description: "Assemble trackable UTM campaign URLs cleanly without third-party shorteners.",
    keywords: ["utm", "campaign", "social", "tracking", "url", "marketing"],
    acceptedFileTypes: [],
    popular: false,
    instructions: ["Enter destination URL and UTM tags.", "Copy validated URL."],
  },
  {
    slug: "password-generator",
    name: "Password & Entropy Forge",
    category: "security",
    description: "Generate cryptographically random passwords using Web Crypto CSPRNG with entropy readout.",
    keywords: ["password", "entropy", "security", "csprng", "random", "passphrase"],
    acceptedFileTypes: [],
    popular: false,
    instructions: ["Set character pools and length.", "Regenerate and copy securely."],
  },
  ...BUSINESS_TOOLS,
  ...DATA_TOOL_DEFINITIONS,
  ...DEVELOPER_TOOL_DEFINITIONS,
  ...TEXT_TOOL_DEFINITIONS,
  ...DESIGN_TOOL_DEFINITIONS,
  ...FILES_SECURITY_TOOL_DEFINITIONS,
  ...UTILITIES_SOCIAL_TOOL_DEFINITIONS,
  ...MEDIA_TOOL_DEFINITIONS,
];

const seenSlugs = new Set<string>();
export const UNIQUE_TOOLS = RAW_TOOLS.filter((tool) => {
  if (seenSlugs.has(tool.slug)) return false;
  seenSlugs.add(tool.slug);
  return true;
});
export const TOOLS = UNIQUE_TOOLS;

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOLS.find((tool) => tool.slug === slug);
}

export function getCategoryById(id: string): ToolCategory | undefined {
  return CATEGORIES.find((category) => category.id === id);
}

export function getToolsByCategory(categoryId: CategoryId): ToolDefinition[] {
  const category = getCategoryById(categoryId);
  const additionalSlugs = new Set(category?.additionalToolSlugs ?? []);
  return TOOLS.filter((tool) => tool.category === categoryId || additionalSlugs.has(tool.slug));
}

export function getCategoryCounts(): Record<CategoryId, number> {
  const counts = Object.fromEntries(CATEGORIES.map((cat) => [cat.id, 0])) as Record<
    CategoryId,
    number
  >;
  for (const tool of TOOLS) {
    counts[tool.category] += 1;
  }
  for (const category of CATEGORIES) {
    counts[category.id] += category.additionalToolSlugs?.length ?? 0;
  }
  return counts;
}

export function getRelatedTools(tool: ToolDefinition, limit: number = 3): ToolDefinition[] {
  const sameCategory = TOOLS.filter(
    (candidate) => candidate.slug !== tool.slug && candidate.category === tool.category,
  );
  const others = TOOLS.filter(
    (candidate) => candidate.slug !== tool.slug && candidate.category !== tool.category,
  );
  return [...sameCategory, ...others].slice(0, limit);
}

export function matchToolsForFile(fileName: string, mimeType: string): ToolDefinition[] {
  const lowerName = fileName.toLowerCase();
  const lowerMime = mimeType.toLowerCase();

  return TOOLS.filter((tool) => {
    if (tool.acceptedFileTypes.length === 0) return false;
    return tool.acceptedFileTypes.some((accepted) => {
      const rule = accepted.toLowerCase();
      if (rule.startsWith(".")) {
        return lowerName.endsWith(rule);
      }
      if (rule.endsWith("/*")) {
        return lowerMime.startsWith(rule.slice(0, -1));
      }
      return lowerMime === rule;
    });
  });
}
