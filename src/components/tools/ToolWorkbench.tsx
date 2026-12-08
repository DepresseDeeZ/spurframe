"use client";

import React, { Suspense } from "react";
import dynamic from "next/dynamic";

const CompressImageTool = dynamic(
  () => import("@/components/tools/impl/CompressImageTool").then((m) => m.CompressImageTool),
  { ssr: false },
);
const MergePdfTool = dynamic(
  () => import("@/components/tools/impl/MergePdfTool").then((m) => m.MergePdfTool),
  { ssr: false },
);
const JsonFormatterTool = dynamic(
  () => import("@/components/tools/impl/JsonFormatterTool").then((m) => m.JsonFormatterTool),
  { ssr: false },
);
const JwtDecoderTool = dynamic(
  () => import("@/components/tools/impl/JwtDecoderTool").then((m) => m.JwtDecoderTool),
  { ssr: false },
);
const ContrastCheckerTool = dynamic(
  () => import("@/components/tools/impl/ContrastCheckerTool").then((m) => m.ContrastCheckerTool),
  { ssr: false },
);
const QrGeneratorTool = dynamic(
  () => import("@/components/tools/impl/QrGeneratorTool").then((m) => m.QrGeneratorTool),
  { ssr: false },
);
const LinkStudioTool = dynamic(
  () => import("@/components/tools/impl/LinkStudioTool").then((m) => m.LinkStudioTool),
  { ssr: false },
);
const ImageResizeTool = dynamic(
  () => import("@/components/tools/impl/ImageResizeTool").then((m) => m.ImageResizeTool),
  { ssr: false },
);
const CsvJsonTool = dynamic(
  () => import("@/components/tools/impl/CsvJsonTool").then((m) => m.CsvJsonTool),
  { ssr: false },
);
const Base64CodecTool = dynamic(
  () => import("@/components/tools/impl/Base64CodecTool").then((m) => m.Base64CodecTool),
  { ssr: false },
);
const TextStudioTool = dynamic(
  () => import("@/components/tools/impl/TextStudioTool").then((m) => m.TextStudioTool),
  { ssr: false },
);
const ColorConverterTool = dynamic(
  () => import("@/components/tools/impl/ColorConverterTool").then((m) => m.ColorConverterTool),
  { ssr: false },
);
const FileChecksumTool = dynamic(
  () => import("@/components/tools/impl/FileChecksumTool").then((m) => m.FileChecksumTool),
  { ssr: false },
);
const InvoiceMarginTool = dynamic(
  () => import("@/components/tools/impl/InvoiceMarginTool").then((m) => m.InvoiceMarginTool),
  { ssr: false },
);
const UtmBuilderTool = dynamic(
  () => import("@/components/tools/impl/UtmBuilderTool").then((m) => m.UtmBuilderTool),
  { ssr: false },
);
const PasswordGeneratorTool = dynamic(
  () => import("@/components/tools/impl/PasswordGeneratorTool").then((m) => m.PasswordGeneratorTool),
  { ssr: false },
);

const TOOL_COMPONENT_MAP: Record<string, React.ComponentType> = {
  "compress-image": CompressImageTool,
  "merge-pdf": MergePdfTool,
  "json-formatter": JsonFormatterTool,
  "jwt-decoder": JwtDecoderTool,
  "contrast-checker": ContrastCheckerTool,
  "qr-generator": QrGeneratorTool,
  "video-downloader": LinkStudioTool,
  "image-resize": ImageResizeTool,
  "csv-json": CsvJsonTool,
  "base64-codec": Base64CodecTool,
  "text-inspector": TextStudioTool,
  "color-hex-rgb": ColorConverterTool,
  "file-checksum": FileChecksumTool,
  "invoice-margin": InvoiceMarginTool,
  "utm-builder": UtmBuilderTool,
  "password-generator": PasswordGeneratorTool,
};

export function ToolWorkbench({ slug }: { slug: string }) {
  const Component = TOOL_COMPONENT_MAP[slug];
  if (!Component) {
    return (
      <div className="rounded-3xl bg-[var(--bg-soft)] p-6 text-sm text-[var(--accent-crimson)]">
        Tool implementation not found for &ldquo;{slug}&rdquo;.
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="rounded-3xl bg-[var(--bg-soft)] p-8 text-sm text-[var(--fg-muted)]">
          Loading local workbench...
        </div>
      }
    >
      <Component />
    </Suspense>
  );
}
