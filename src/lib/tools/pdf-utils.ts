// Pure, DOM-free PDF utilities for the PDF toolbox.
// All tools run entirely in-browser via pdf-lib.

import { PDFDocument, PDFPage, StandardFonts, rgb, degrees } from "pdf-lib";

/** Shared: load a PDF from a File and return the document + page count. */
export async function loadPdf(file: File): Promise<{ doc: PDFDocument; pageCount: number }> {
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
  return { doc, pageCount: doc.getPageCount() };
}

/** Shared: save a PDFDocument to a Blob and return the blob + object URL. */
export async function savePdf(doc: PDFDocument): Promise<{ blob: Blob; url: string }> {
  const bytes = await doc.save();
  const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  return { blob, url };
}

/** Copy pages from source into target in the given order (0-based indices). */
export async function copyPages(
  target: PDFDocument,
  source: PDFDocument,
  indices: number[]
): Promise<void> {
  const copied = await target.copyPages(source, indices);
  for (const page of copied) target.addPage(page);
}

/** Draw a centered text stamp on a page (used by watermark, page numbers, sign, etc.). */
export async function drawCenteredText(
  page: PDFPage,
  text: string,
  opts: {
    fontSize?: number;
    color?: ReturnType<typeof rgb>;
    opacity?: number;
    yOffset?: number;
    rotateDeg?: number;
  } = {}
): Promise<void> {
  const {
    fontSize = 24,
    color = rgb(0, 0, 0),
    opacity = 0.3,
    yOffset = 0,
    rotateDeg = 0,
  } = opts;

  const font = await page.doc.embedFont(StandardFonts.Helvetica);
  const { width, height } = page.getSize();
  const textWidth = font.widthOfTextAtSize(text, fontSize);
  const x = (width - textWidth) / 2;
  const y = (height - fontSize) / 2 + yOffset;

  page.drawText(text, {
    x,
    y,
    size: fontSize,
    font,
    color,
    opacity,
    rotate: rotateDeg ? degrees(rotateDeg) : undefined,
  });
}

/** Draw a diagonal watermark across all pages. */
export async function drawDiagonalWatermark(
  doc: PDFDocument,
  text: string,
  opts: { color?: ReturnType<typeof rgb>; opacity?: number; fontSize?: number } = {}
): Promise<void> {
  const { color = rgb(0.5, 0.5, 0.5), opacity = 0.15, fontSize = 48 } = opts;
  for (const page of doc.getPages()) {
    await drawCenteredText(page, text, { fontSize, color, opacity, rotateDeg: -45 });
  }
}

/** Stamp sequential page numbers on all pages. */
export async function addPageNumbers(
  doc: PDFDocument,
  optsOrStart:
    | number
    | {
        start?: number;
        position?: "bottom-center" | "bottom-right" | "bottom-left" | "top-center";
        format?: string;
        fontSize?: number;
        margin?: number;
      } = 1,
): Promise<void> {
  const opts =
    typeof optsOrStart === "number"
      ? { start: optsOrStart }
      : optsOrStart;
  const start = opts.start ?? 1;
  const position = opts.position ?? "bottom-center";
  const format = opts.format ?? "{page} / {total}";
  const fontSize = opts.fontSize ?? 12;
  const margin = opts.margin ?? 16;

  const font = await doc.embedFont(StandardFonts.Helvetica);
  const total = doc.getPageCount();
  let n = start;
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const text = format
      .replace(/\{page\}/g, String(n))
      .replace(/\{total\}/g, String(total));
    const textWidth = font.widthOfTextAtSize(text, fontSize);
    let x = (width - textWidth) / 2;
    let y = margin;
    if (position === "bottom-right") x = Math.max(margin, width - textWidth - margin);
    else if (position === "bottom-left") x = margin;
    else if (position === "top-center") y = Math.max(margin, height - fontSize - margin);

    page.drawText(text, { x, y, size: fontSize, font, color: rgb(0, 0, 0) });
    n++;
  }
}

/** Add header/footer text to all pages. */
export async function addHeaderFooter(
  doc: PDFDocument,
  headerOrOpts:
    | string
    | {
        header?: string;
        footer?: string;
        fontSize?: number;
        margin?: number;
        date?: string;
      },
  footerArg = "",
  extraOpts: { date?: string; fontSize?: number; margin?: number } = {},
): Promise<void> {
  const cfg =
    typeof headerOrOpts === "string"
      ? {
          header: headerOrOpts,
          footer: footerArg,
          fontSize: extraOpts.fontSize ?? 10,
          margin: extraOpts.margin ?? 16,
          date: extraOpts.date,
        }
      : {
          header: headerOrOpts.header ?? "",
          footer: headerOrOpts.footer ?? "",
          fontSize: headerOrOpts.fontSize ?? 10,
          margin: headerOrOpts.margin ?? 16,
          date: headerOrOpts.date,
        };

  const font = await doc.embedFont(StandardFonts.Helvetica);
  const total = doc.getPageCount();
  const dateStr = cfg.date ?? new Date().toLocaleDateString();

  doc.getPages().forEach((page, idx) => {
    const { width, height } = page.getSize();
    const resolveTokens = (raw: string) =>
      raw
        .replace(/\{page\}/g, String(idx + 1))
        .replace(/\{total\}/g, String(total))
        .replace(/\{date\}/g, dateStr);

    if (cfg.header) {
      const hText = resolveTokens(cfg.header);
      const tw = font.widthOfTextAtSize(hText, cfg.fontSize);
      page.drawText(hText, {
        x: (width - tw) / 2,
        y: height - cfg.fontSize - cfg.margin,
        size: cfg.fontSize,
        font,
        color: rgb(0, 0, 0),
      });
    }
    if (cfg.footer || cfg.date) {
      const rawFooter = cfg.footer
        ? `${cfg.footer}${cfg.date ? `: ${cfg.date}` : ""}`
        : cfg.date!;
      const fText = resolveTokens(rawFooter);
      const tw = font.widthOfTextAtSize(fText, cfg.fontSize);
      page.drawText(fText, {
        x: (width - tw) / 2,
        y: cfg.margin,
        size: cfg.fontSize,
        font,
        color: rgb(0, 0, 0),
      });
    }
  });
}

/** Add Bates numbering prefix + sequential number. */
export async function addBatesNumbering(
  doc: PDFDocument,
  prefixOrOpts:
    | string
    | {
        prefix?: string;
        startNumber?: number;
        digits?: number;
        fontSize?: number;
        margin?: number;
        position?: "bottom-center" | "bottom-right" | "bottom-left";
      },
  startArg = 1,
): Promise<void> {
  const cfg =
    typeof prefixOrOpts === "string"
      ? { prefix: prefixOrOpts, startNumber: startArg, digits: 6, fontSize: 10, margin: 16, position: "bottom-left" as const }
      : {
          prefix: prefixOrOpts.prefix ?? "DOC",
          startNumber: prefixOrOpts.startNumber ?? 1,
          digits: prefixOrOpts.digits ?? 6,
          fontSize: prefixOrOpts.fontSize ?? 10,
          margin: prefixOrOpts.margin ?? 16,
          position: prefixOrOpts.position ?? ("bottom-center" as const),
        };

  const font = await doc.embedFont(StandardFonts.Helvetica);
  let n = cfg.startNumber;
  for (const page of doc.getPages()) {
    const text = `${cfg.prefix}${String(n).padStart(cfg.digits, "0")}`;
    const { width } = page.getSize();
    const tw = font.widthOfTextAtSize(text, cfg.fontSize);
    let x = cfg.margin;
    if (cfg.position === "bottom-center") x = (width - tw) / 2;
    else if (cfg.position === "bottom-right") x = Math.max(cfg.margin, width - tw - cfg.margin);
    page.drawText(text, { x, y: cfg.margin, size: cfg.fontSize, font, color: rgb(0, 0, 0) });
    n++;
  }
}

/** Set all page sizes to the given dimensions (points). */
export async function setPageSize(doc: PDFDocument, width: number, height: number): Promise<void> {
  for (const page of doc.getPages()) {
    page.setSize(width, height);
  }
}

/** Add margin padding to all pages. */
export async function addMargins(
  doc: PDFDocument,
  marginOrSides: number | { top: number; right: number; bottom: number; left: number },
): Promise<void> {
  const sides =
    typeof marginOrSides === "number"
      ? { top: marginOrSides, right: marginOrSides, bottom: marginOrSides, left: marginOrSides }
      : marginOrSides;

  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    page.setSize(width + sides.left + sides.right, height + sides.top + sides.bottom);
    page.translateContent(sides.left, sides.bottom);
  }
}

/** Interleave pages from two PDFs (A1, B1, A2, B2...). */
export async function interleavePdfs(docA: PDFDocument, docB: PDFDocument): Promise<PDFDocument> {
  const out = await PDFDocument.create();
  const pagesA = docA.getPageCount();
  const pagesB = docB.getPageCount();
  const max = Math.max(pagesA, pagesB);

  for (let i = 0; i < max; i++) {
    if (i < pagesA) {
      const [page] = await out.copyPages(docA, [i]);
      out.addPage(page);
    }
    if (i < pagesB) {
      const [page] = await out.copyPages(docB, [i]);
      out.addPage(page);
    }
  }
  return out;
}

/** Extract text from a PDF page (best-effort note). */
export async function extractPageText(_doc: PDFDocument, pageIndex: number): Promise<string> {
  return `[Page ${pageIndex + 1}] Text extraction uses pdfjs-dist.`;
}

/** Format bytes for display. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}