"use client";

import React, { Suspense } from "react";
import dynamic from "next/dynamic";
import { DATA_TOOL_DEFINITIONS } from "@/lib/tools/data-registry";
import { DESIGN_TOOL_DEFINITIONS } from "@/lib/tools/design-registry";
import { DEVELOPER_TOOL_DEFINITIONS } from "@/lib/tools/developer-registry";
import { FILES_SECURITY_TOOL_DEFINITIONS } from "@/lib/tools/files-security-registry";
import { MEDIA_TOOL_DEFINITIONS } from "@/lib/tools/media-registry";
import { TEXT_TOOL_DEFINITIONS } from "@/lib/tools/text-registry";
import { UTILITIES_SOCIAL_TOOL_DEFINITIONS } from "@/lib/tools/utilities-social-registry";

const loadCompressImageTool = () =>
  import("@/components/tools/impl/CompressImageTool").then((m) => m.CompressImageTool);
const loadMergePdfTool = () =>
  import("@/components/tools/impl/MergePdfTool").then((m) => m.MergePdfTool);
const loadJsonFormatterTool = () =>
  import("@/components/tools/impl/JsonFormatterTool").then((m) => m.JsonFormatterTool);
const loadJwtDecoderTool = () =>
  import("@/components/tools/impl/JwtDecoderTool").then((m) => m.JwtDecoderTool);
const loadContrastCheckerTool = () =>
  import("@/components/tools/impl/ContrastCheckerTool").then((m) => m.ContrastCheckerTool);
const loadQrGeneratorTool = () =>
  import("@/components/tools/impl/QrGeneratorTool").then((m) => m.QrGeneratorTool);
const loadLinkStudioTool = () =>
  import("@/components/tools/impl/LinkStudioTool").then((m) => m.LinkStudioTool);
const loadImageResizeTool = () =>
  import("@/components/tools/impl/ImageResizeTool").then((m) => m.ImageResizeTool);
const loadCsvJsonTool = () =>
  import("@/components/tools/impl/CsvJsonTool").then((m) => m.CsvJsonTool);
const loadBase64CodecTool = () =>
  import("@/components/tools/impl/Base64CodecTool").then((m) => m.Base64CodecTool);
const loadTextStudioTool = () =>
  import("@/components/tools/impl/TextStudioTool").then((m) => m.TextStudioTool);
const loadColorConverterTool = () =>
  import("@/components/tools/impl/ColorConverterTool").then((m) => m.ColorConverterTool);
const loadFileChecksumTool = () =>
  import("@/components/tools/impl/FileChecksumTool").then((m) => m.FileChecksumTool);
const loadInvoiceMarginTool = () =>
  import("@/components/tools/impl/InvoiceMarginTool").then((m) => m.InvoiceMarginTool);
const loadUtmBuilderTool = () =>
  import("@/components/tools/impl/UtmBuilderTool").then((m) => m.UtmBuilderTool);
const loadPasswordGeneratorTool = () =>
  import("@/components/tools/impl/PasswordGeneratorTool").then((m) => m.PasswordGeneratorTool);
const loadBusinessCalculatorTool = () =>
  import("@/components/tools/impl/BusinessCalculatorTool").then((m) => m.BusinessCalculatorTool);
const loadBusinessDocumentTool = () =>
  import("@/components/tools/impl/BusinessDocumentTool").then((m) => m.BusinessDocumentTool);
const loadVCardQrTool = () =>
  import("@/components/tools/impl/BusinessSpecialTools").then((m) => m.VCardQrTool);
const loadBarcodeGeneratorTool = () =>
  import("@/components/tools/impl/BusinessSpecialTools").then((m) => m.BarcodeGeneratorTool);
const loadSignatureExtractorTool = () =>
  import("@/components/tools/impl/BusinessSpecialTools").then((m) => m.SignatureExtractorTool);
const loadDataWorkbenchTool = () =>
  import("@/components/tools/data/DataWorkbenchTool").then((m) => m.DataWorkbenchTool);
const loadDeveloperWorkbenchTool = () =>
  import("@/components/tools/developer/DeveloperWorkbenchTool").then((m) => m.DeveloperWorkbenchTool);
const loadTextWorkbenchTool = () =>
  import("@/components/tools/text/TextWorkbenchTool").then((m) => m.TextWorkbenchTool);
const loadDesignWorkbenchTool = () =>
  import("@/components/tools/design/DesignWorkbenchTool").then((m) => m.DesignWorkbenchTool);
const loadFilesSecurityWorkbenchTool = () =>
  import("@/components/tools/extra/FilesSecurityWorkbenchTool").then((m) => m.FilesSecurityWorkbenchTool);
const loadUtilitiesSocialWorkbenchTool = () =>
  import("@/components/tools/extra/UtilitiesSocialWorkbenchTool").then((m) => m.UtilitiesSocialWorkbenchTool);
const loadMediaWorkbenchTool = () =>
  import("@/components/tools/extra/MediaWorkbenchTool").then((m) => m.MediaWorkbenchTool);

// Image tools (lazy-loaded)
const loadCropImageTool = () =>
  import("@/components/tools/image/ImageCropTool").then((m) => m.ImageCropTool);
const loadRotateImageTool = () =>
  import("@/components/tools/image/ImageRotateTool").then((m) => m.ImageRotateTool);
const loadFlipImageTool = () =>
  import("@/components/tools/image/ImageFlipTool").then((m) => m.ImageFlipTool);
const loadPadImageTool = () =>
  import("@/components/tools/image/ImagePadTool").then((m) => m.ImagePadTool);
const loadRoundCornersTool = () =>
  import("@/components/tools/image/RoundCornersTool").then((m) => m.RoundCornersTool);
const loadBorderImageTool = () =>
  import("@/components/tools/image/ImageBorderTool").then((m) => m.ImageBorderTool);
const loadFitImageTool = () =>
  import("@/components/tools/image/ImageFitTool").then((m) => m.ImageFitTool);
const loadImageFilterTool = () =>
  import("@/components/tools/image/ImageFilterTool").then((m) => m.ImageFilterTool);
const loadConvertImageTool = () =>
  import("@/components/tools/image/ImageConvertTool").then((m) => m.ImageConvertTool);
const loadImageToBase64Tool = () =>
  import("@/components/tools/image/ImageToBase64Tool").then((m) => m.ImageToBase64Tool);
const loadSvgToPngTool = () =>
  import("@/components/tools/image/SvgToPngTool").then((m) => m.SvgToPngTool);
const loadFaviconBuilderTool = () =>
  import("@/components/tools/image/FaviconBuilderTool").then((m) => m.FaviconBuilderTool);
const loadPlaceholderTool = () =>
  import("@/components/tools/image/PlaceholderTool").then((m) => m.PlaceholderTool);
const loadTargetSizeCompressTool = () =>
  import("@/components/tools/image/TargetSizeCompressTool").then((m) => m.TargetSizeCompressTool);
const loadImageInfoTool = () =>
  import("@/components/tools/image/ImageInfoTool").then((m) => m.ImageInfoTool);
const loadPaletteExtractorTool = () =>
  import("@/components/tools/image/PaletteExtractorTool").then((m) => m.PaletteExtractorTool);
const loadWatermarkTool = () =>
  import("@/components/tools/image/WatermarkTool").then((m) => m.WatermarkTool);
const loadMemeGeneratorTool = () =>
  import("@/components/tools/image/MemeGeneratorTool").then((m) => m.MemeGeneratorTool);
const loadCollageTool = () =>
  import("@/components/tools/image/CollageTool").then((m) => m.CollageTool);

// PDF tools (lazy-loaded)
const loadSplitPdfTool = () =>
  import("@/components/tools/pdf/SplitPdfTool").then((m) => m.SplitPdfTool);
const loadCompressPdfTool = () =>
  import("@/components/tools/pdf/CompressPdfTool").then((m) => m.CompressPdfTool);
const loadImagesToPdfTool = () =>
  import("@/components/tools/pdf/ImagesToPdfTool").then((m) => m.ImagesToPdfTool);
const loadPdfToImagesTool = () =>
  import("@/components/tools/pdf/PdfToImagesTool").then((m) => m.PdfToImagesTool);
const loadPdfToTextTool = () =>
  import("@/components/tools/pdf/PdfToTextTool").then((m) => m.PdfToTextTool);
const loadPdfRedactTool = () =>
  import("@/components/tools/pdf/PdfRedactTool").then((m) => m.PdfRedactTool);
const loadPdfEditorTool = () =>
  import("@/components/tools/pdf/PdfEditorTool").then((m) => m.PdfEditorTool);
const loadPdfStudioTool = () =>
  import("@/components/tools/pdf/PdfStudioTool").then((m) => m.PdfStudioTool);
const loadPdfViewerTool = () =>
  import("@/components/tools/pdf/PdfViewerTool").then((m) => m.PdfViewerTool);
const loadPdfExtractTool = () =>
  import("@/components/tools/pdf/PdfExtractTool").then((m) => m.PdfExtractTool);
const loadPdfDeletePagesTool = () =>
  import("@/components/tools/pdf/PdfDeletePagesTool").then((m) => m.PdfDeletePagesTool);
const loadPdfReorderTool = () =>
  import("@/components/tools/pdf/PdfReorderTool").then((m) => m.PdfReorderTool);
const loadPdfRotateTool = () =>
  import("@/components/tools/pdf/PdfRotateTool").then((m) => m.PdfRotateTool);
const loadPdfDuplicateTool = () =>
  import("@/components/tools/pdf/PdfDuplicateTool").then((m) => m.PdfDuplicateTool);
const loadPdfReverseTool = () =>
  import("@/components/tools/pdf/PdfReverseTool").then((m) => m.PdfReverseTool);
const loadPdfOrganizerTool = () =>
  import("@/components/tools/pdf/PdfOrganizerTool").then((m) => m.PdfOrganizerTool);
const loadPdfAnnotateTool = () =>
  import("@/components/tools/pdf/PdfAnnotateTool").then((m) => m.PdfAnnotateTool);
const loadPdfSignTool = () =>
  import("@/components/tools/pdf/PdfSignTool").then((m) => m.PdfSignTool);
const loadPdfInspectorTool = () =>
  import("@/components/tools/pdf/PdfInspectorTool").then((m) => m.PdfInspectorTool);
const loadPdfRemoveMetadataTool = () =>
  import("@/components/tools/pdf/PdfRemoveMetadataTool").then((m) => m.PdfRemoveMetadataTool);
const loadPdfSizeAnalyzerTool = () =>
  import("@/components/tools/pdf/PdfSizeAnalyzerTool").then((m) => m.PdfSizeAnalyzerTool);
const loadPdfWatermarkTool = () =>
  import("@/components/tools/pdf/PdfWatermarkTool").then((m) => m.PdfWatermarkTool);
const loadPdfPageNumbersTool = () =>
  import("@/components/tools/pdf/PdfPageNumbersTool").then((m) => m.PdfPageNumbersTool);
const loadPdfImagesTool = () =>
  import("@/components/tools/pdf/PdfImagesTool").then((m) => m.PdfImagesTool);
const loadPdfScreenshotTool = () =>
  import("@/components/tools/pdf/PdfScreenshotTool").then((m) => m.PdfScreenshotTool);
const loadPdfDeleteBlankTool = () =>
  import("@/components/tools/pdf/PdfDeleteBlankTool").then((m) => m.PdfDeleteBlankTool);
const loadPdfCompareTool = () =>
  import("@/components/tools/pdf/PdfCompareTool").then((m) => m.PdfCompareTool);
const loadPdfHeaderFooterTool = () =>
  import("@/components/tools/pdf/PdfHeaderFooterTool").then((m) => m.PdfHeaderFooterTool);
const loadPdfAddDateTool = () =>
  import("@/components/tools/pdf/PdfAddDateTool").then((m) => m.PdfAddDateTool);
const loadPdfBatesTool = () =>
  import("@/components/tools/pdf/PdfBatesTool").then((m) => m.PdfBatesTool);
const loadPdfFlattenTool = () =>
  import("@/components/tools/pdf/PdfFlattenTool").then((m) => m.PdfFlattenTool);
const loadPdfStructureTool = () =>
  import("@/components/tools/pdf/PdfStructureTool").then((m) => m.PdfStructureTool);
const loadPdfPageCounterTool = () =>
  import("@/components/tools/pdf/PdfPageCounterTool").then((m) => m.PdfPageCounterTool);
const loadPdfPageDimensionsTool = () =>
  import("@/components/tools/pdf/PdfPageDimensionsTool").then((m) => m.PdfPageDimensionsTool);
const loadPdfVersionTool = () =>
  import("@/components/tools/pdf/PdfVersionTool").then((m) => m.PdfVersionTool);
const loadPdfFontsTool = () =>
  import("@/components/tools/pdf/PdfFontsTool").then((m) => m.PdfFontsTool);
const loadPdfAttachmentsTool = () =>
  import("@/components/tools/pdf/PdfAttachmentsTool").then((m) => m.PdfAttachmentsTool);
const loadPdfColorSpaceTool = () =>
  import("@/components/tools/pdf/PdfColorSpaceTool").then((m) => m.PdfColorSpaceTool);
const loadTextToPdfTool = () =>
  import("@/components/tools/pdf/TextToPdfTool").then((m) => m.TextToPdfTool);
const loadMarkdownToPdfTool = () =>
  import("@/components/tools/pdf/MarkdownToPdfTool").then((m) => m.MarkdownToPdfTool);
const loadDocxToPdfTool = () =>
  import("@/components/tools/pdf/DocxToPdfTool").then((m) => m.DocxToPdfTool);
const loadPptxToPdfTool = () =>
  import("@/components/tools/pdf/PptxToPdfTool").then((m) => m.PptxToPdfTool);
const loadHtmlToPdfTool = () =>
  import("@/components/tools/pdf/HtmlToPdfTool").then((m) => m.HtmlToPdfTool);
const loadPdfWordCounterTool = () =>
  import("@/components/tools/pdf/PdfWordCounterTool").then((m) => m.PdfWordCounterTool);
const loadPdfToHtmlTool = () =>
  import("@/components/tools/pdf/PdfToHtmlTool").then((m) => m.PdfToHtmlTool);
const loadPdfPresentationTool = () =>
  import("@/components/tools/pdf/PdfPresentationTool").then((m) => m.PdfPresentationTool);
const loadPdfToWebpTool = () =>
  import("@/components/tools/pdf/PdfToWebpTool").then((m) => m.PdfToWebpTool);
const loadPdfToJpgTool = () =>
  import("@/components/tools/pdf/PdfToJpgTool").then((m) => m.PdfToJpgTool);
const loadPdfToPngTool = () =>
  import("@/components/tools/pdf/PdfToPngTool").then((m) => m.PdfToPngTool);
const loadPdfExtractOddEvenTool = () =>
  import("@/components/tools/pdf/PdfExtractOddEvenTool").then((m) => m.PdfExtractOddEvenTool);
const loadPdfUnlockTool = () =>
  import("@/components/tools/pdf/PdfUnlockTool").then((m) => m.PdfUnlockTool);
const loadPdfProtectTool = () =>
  import("@/components/tools/pdf/PdfProtectTool").then((m) => m.PdfProtectTool);
const loadPdfChangePasswordTool = () =>
  import("@/components/tools/pdf/PdfChangePasswordTool").then((m) => m.PdfChangePasswordTool);
const loadPdfRestrictTool = () =>
  import("@/components/tools/pdf/PdfRestrictTool").then((m) => m.PdfRestrictTool);
const loadPdfNUpTool = () =>
  import("@/components/tools/pdf/PdfNUpTool").then((m) => m.PdfNUpTool);
const loadPdfBookletTool = () =>
  import("@/components/tools/pdf/PdfBookletTool").then((m) => m.PdfBookletTool);
const loadPdfCropTool = () =>
  import("@/components/tools/pdf/PdfCropTool").then((m) => m.PdfCropTool);
const loadPdfResizeTool = () =>
  import("@/components/tools/pdf/PdfResizeTool").then((m) => m.PdfResizeTool);
const loadPdfMarginsTool = () =>
  import("@/components/tools/pdf/PdfMarginsTool").then((m) => m.PdfMarginsTool);
const loadPdfInterleaveTool = () =>
  import("@/components/tools/pdf/PdfInterleaveTool").then((m) => m.PdfInterleaveTool);

const CompressImageTool = dynamic(loadCompressImageTool, { ssr: false });
const MergePdfTool = dynamic(loadMergePdfTool, { ssr: false });
const JsonFormatterTool = dynamic(loadJsonFormatterTool, { ssr: false });
const JwtDecoderTool = dynamic(loadJwtDecoderTool, { ssr: false });
const ContrastCheckerTool = dynamic(loadContrastCheckerTool, { ssr: false });
const QrGeneratorTool = dynamic(loadQrGeneratorTool, { ssr: false });
const LinkStudioTool = dynamic(loadLinkStudioTool, { ssr: false });
const ImageResizeTool = dynamic(loadImageResizeTool, { ssr: false });
const CsvJsonTool = dynamic(loadCsvJsonTool, { ssr: false });
const Base64CodecTool = dynamic(loadBase64CodecTool, { ssr: false });
const TextStudioTool = dynamic(loadTextStudioTool, { ssr: false });
const ColorConverterTool = dynamic(loadColorConverterTool, { ssr: false });
const FileChecksumTool = dynamic(loadFileChecksumTool, { ssr: false });
const InvoiceMarginTool = dynamic(loadInvoiceMarginTool, { ssr: false });
const UtmBuilderTool = dynamic(loadUtmBuilderTool, { ssr: false });
const PasswordGeneratorTool = dynamic(loadPasswordGeneratorTool, { ssr: false });
const BusinessCalculatorTool = dynamic(loadBusinessCalculatorTool, { ssr: false }) as React.ComponentType<{ slug: string }>;
const BusinessDocumentTool = dynamic(loadBusinessDocumentTool, { ssr: false }) as React.ComponentType<{ slug: string }>;
const VCardQrTool = dynamic(loadVCardQrTool, { ssr: false });
const BarcodeGeneratorTool = dynamic(loadBarcodeGeneratorTool, { ssr: false });
const SignatureExtractorTool = dynamic(loadSignatureExtractorTool, { ssr: false });

// Image tool components
const CropImageTool = dynamic(loadCropImageTool, { ssr: false });
const RotateImageTool = dynamic(loadRotateImageTool, { ssr: false });
const FlipImageTool = dynamic(loadFlipImageTool, { ssr: false });
const PadImageTool = dynamic(loadPadImageTool, { ssr: false });
const RoundCornersTool = dynamic(loadRoundCornersTool, { ssr: false }) as React.ComponentType<{ slug?: string }>;
const BorderImageTool = dynamic(loadBorderImageTool, { ssr: false });
const FitImageTool = dynamic(loadFitImageTool, { ssr: false });
const ImageFilterTool = dynamic(loadImageFilterTool, { ssr: false }) as React.ComponentType<{ slug: string }>;
const ConvertImageTool = dynamic(loadConvertImageTool, { ssr: false });
const ImageToBase64Tool = dynamic(loadImageToBase64Tool, { ssr: false });
const SvgToPngTool = dynamic(loadSvgToPngTool, { ssr: false });
const FaviconBuilderTool = dynamic(loadFaviconBuilderTool, { ssr: false });
const PlaceholderTool = dynamic(loadPlaceholderTool, { ssr: false });
const TargetSizeCompressTool = dynamic(loadTargetSizeCompressTool, { ssr: false });
const ImageInfoTool = dynamic(loadImageInfoTool, { ssr: false });
const PaletteExtractorTool = dynamic(loadPaletteExtractorTool, { ssr: false });
const WatermarkTool = dynamic(loadWatermarkTool, { ssr: false });
const MemeGeneratorTool = dynamic(loadMemeGeneratorTool, { ssr: false });
const CollageTool = dynamic(loadCollageTool, { ssr: false });

// PDF tool components
const SplitPdfTool = dynamic(loadSplitPdfTool, { ssr: false });
const CompressPdfTool = dynamic(loadCompressPdfTool, { ssr: false });
const ImagesToPdfTool = dynamic(loadImagesToPdfTool, { ssr: false });
const PdfToImagesTool = dynamic(loadPdfToImagesTool, { ssr: false });
const PdfToTextTool = dynamic(loadPdfToTextTool, { ssr: false });
const PdfRedactTool = dynamic(loadPdfRedactTool, { ssr: false });
const PdfEditorTool = dynamic(loadPdfEditorTool, { ssr: false });
const PdfStudioTool = dynamic(loadPdfStudioTool, { ssr: false });
const PdfViewerTool = dynamic(loadPdfViewerTool, { ssr: false });
const PdfExtractTool = dynamic(loadPdfExtractTool, { ssr: false });
const PdfDeletePagesTool = dynamic(loadPdfDeletePagesTool, { ssr: false });
const PdfReorderTool = dynamic(loadPdfReorderTool, { ssr: false });
const PdfRotateTool = dynamic(loadPdfRotateTool, { ssr: false });
const PdfDuplicateTool = dynamic(loadPdfDuplicateTool, { ssr: false });
const PdfReverseTool = dynamic(loadPdfReverseTool, { ssr: false });
const PdfOrganizerTool = dynamic(loadPdfOrganizerTool, { ssr: false });
const PdfAnnotateTool = dynamic(loadPdfAnnotateTool, { ssr: false });
const PdfSignTool = dynamic(loadPdfSignTool, { ssr: false });
const PdfInspectorTool = dynamic(loadPdfInspectorTool, { ssr: false });
const PdfRemoveMetadataTool = dynamic(loadPdfRemoveMetadataTool, { ssr: false });
const PdfSizeAnalyzerTool = dynamic(loadPdfSizeAnalyzerTool, { ssr: false });
const PdfWatermarkTool = dynamic(loadPdfWatermarkTool, { ssr: false });
const PdfPageNumbersTool = dynamic(loadPdfPageNumbersTool, { ssr: false });
const PdfImagesTool = dynamic(loadPdfImagesTool, { ssr: false });
const PdfScreenshotTool = dynamic(loadPdfScreenshotTool, { ssr: false });
const PdfDeleteBlankTool = dynamic(loadPdfDeleteBlankTool, { ssr: false });
const PdfCompareTool = dynamic(loadPdfCompareTool, { ssr: false });
const PdfHeaderFooterTool = dynamic(loadPdfHeaderFooterTool, { ssr: false });
const PdfAddDateTool = dynamic(loadPdfAddDateTool, { ssr: false });
const PdfBatesTool = dynamic(loadPdfBatesTool, { ssr: false });
const PdfFlattenTool = dynamic(loadPdfFlattenTool, { ssr: false });
const PdfStructureTool = dynamic(loadPdfStructureTool, { ssr: false });
const PdfPageCounterTool = dynamic(loadPdfPageCounterTool, { ssr: false });
const PdfPageDimensionsTool = dynamic(loadPdfPageDimensionsTool, { ssr: false });
const PdfVersionTool = dynamic(loadPdfVersionTool, { ssr: false });
const PdfFontsTool = dynamic(loadPdfFontsTool, { ssr: false });
const PdfAttachmentsTool = dynamic(loadPdfAttachmentsTool, { ssr: false });
const PdfColorSpaceTool = dynamic(loadPdfColorSpaceTool, { ssr: false });
const TextToPdfTool = dynamic(loadTextToPdfTool, { ssr: false });
const MarkdownToPdfTool = dynamic(loadMarkdownToPdfTool, { ssr: false });
const DocxToPdfTool = dynamic(loadDocxToPdfTool, { ssr: false });
const PptxToPdfTool = dynamic(loadPptxToPdfTool, { ssr: false });
const HtmlToPdfTool = dynamic(loadHtmlToPdfTool, { ssr: false });
const PdfWordCounterTool = dynamic(loadPdfWordCounterTool, { ssr: false });
const PdfToHtmlTool = dynamic(loadPdfToHtmlTool, { ssr: false });
const PdfPresentationTool = dynamic(loadPdfPresentationTool, { ssr: false });
const PdfToWebpTool = dynamic(loadPdfToWebpTool, { ssr: false });
const PdfToJpgTool = dynamic(loadPdfToJpgTool, { ssr: false });
const PdfToPngTool = dynamic(loadPdfToPngTool, { ssr: false });
const PdfExtractOddEvenTool = dynamic(loadPdfExtractOddEvenTool, { ssr: false });
const PdfUnlockTool = dynamic(loadPdfUnlockTool, { ssr: false });
const PdfProtectTool = dynamic(loadPdfProtectTool, { ssr: false });
const PdfChangePasswordTool = dynamic(loadPdfChangePasswordTool, { ssr: false });
const PdfRestrictTool = dynamic(loadPdfRestrictTool, { ssr: false });
const PdfNUpTool = dynamic(loadPdfNUpTool, { ssr: false });
const PdfBookletTool = dynamic(loadPdfBookletTool, { ssr: false });
const PdfCropTool = dynamic(loadPdfCropTool, { ssr: false });
const PdfResizeTool = dynamic(loadPdfResizeTool, { ssr: false });
const PdfMarginsTool = dynamic(loadPdfMarginsTool, { ssr: false });
const PdfInterleaveTool = dynamic(loadPdfInterleaveTool, { ssr: false });
const DataWorkbenchTool = dynamic(loadDataWorkbenchTool, { ssr: false });
const DeveloperWorkbenchTool = dynamic(loadDeveloperWorkbenchTool, { ssr: false });
const TextWorkbenchTool = dynamic(loadTextWorkbenchTool, { ssr: false });
const DesignWorkbenchTool = dynamic(loadDesignWorkbenchTool, { ssr: false });
const FilesSecurityWorkbenchTool = dynamic(loadFilesSecurityWorkbenchTool, { ssr: false });
const UtilitiesSocialWorkbenchTool = dynamic(loadUtilitiesSocialWorkbenchTool, { ssr: false });
const MediaWorkbenchTool = dynamic(loadMediaWorkbenchTool, { ssr: false });

const BUSINESS_CALCULATOR_SLUGS = [
  "profit-margin",
  "break-even-calculator",
  "roi-calculator",
  "roas-calculator",
  "vat-calculator",
  "salary-calculator",
  "freelance-rate-calculator",
  "mortgage-calculator",
  "markup-calculator",
  "revenue-calculator",
  "commission-calculator",
  "invoice-hours",
  "conversion-rate",
  "ctr-calculator",
  "cpm-calculator",
  "cpc-calculator",
  "simple-interest",
  "amount-in-words",
];
const BUSINESS_DOCUMENT_SLUGS = [
  "invoice-generator",
  "receipt-generator",
  "quote-generator",
  "purchase-order",
  "proforma-invoice",
  "bill-generator",
  "expense-report",
  "packing-slip",
  "credit-note",
];

type SluggedToolComponent = React.ComponentType<{ slug: string }>;
const VCardQrBusinessTool: SluggedToolComponent = ({ slug }) => <VCardQrTool key={slug} />;
const BarcodeBusinessTool: SluggedToolComponent = ({ slug }) => <BarcodeGeneratorTool key={slug} />;
const SignatureBusinessTool: SluggedToolComponent = ({ slug }) => <SignatureExtractorTool key={slug} />;
const BUSINESS_COMPONENT_MAP: Record<string, SluggedToolComponent> = {};
for (const slug of BUSINESS_CALCULATOR_SLUGS) {
  BUSINESS_COMPONENT_MAP[slug] = BusinessCalculatorTool;
}
for (const slug of BUSINESS_DOCUMENT_SLUGS) {
  BUSINESS_COMPONENT_MAP[slug] = BusinessDocumentTool;
}
for (const tool of DATA_TOOL_DEFINITIONS) {
  BUSINESS_COMPONENT_MAP[tool.slug] = DataWorkbenchTool;
}
for (const tool of DEVELOPER_TOOL_DEFINITIONS) {
  BUSINESS_COMPONENT_MAP[tool.slug] = DeveloperWorkbenchTool;
}
for (const tool of TEXT_TOOL_DEFINITIONS) {
  BUSINESS_COMPONENT_MAP[tool.slug] = TextWorkbenchTool;
}
for (const tool of DESIGN_TOOL_DEFINITIONS) {
  BUSINESS_COMPONENT_MAP[tool.slug] = DesignWorkbenchTool;
}
for (const tool of FILES_SECURITY_TOOL_DEFINITIONS) {
  BUSINESS_COMPONENT_MAP[tool.slug] = FilesSecurityWorkbenchTool;
}
for (const tool of UTILITIES_SOCIAL_TOOL_DEFINITIONS) {
  BUSINESS_COMPONENT_MAP[tool.slug] = UtilitiesSocialWorkbenchTool;
}
for (const tool of MEDIA_TOOL_DEFINITIONS) {
  BUSINESS_COMPONENT_MAP[tool.slug] = MediaWorkbenchTool;
}
BUSINESS_COMPONENT_MAP["vcard-qr"] = VCardQrBusinessTool;
BUSINESS_COMPONENT_MAP["barcode-generator"] = BarcodeBusinessTool;
BUSINESS_COMPONENT_MAP["signature-extractor"] = SignatureBusinessTool;

const TOOL_PRELOADERS: Record<string, () => Promise<unknown>> = {
  "compress-image": loadCompressImageTool,
  "merge-pdf": loadMergePdfTool,
  "json-formatter": loadJsonFormatterTool,
  "jwt-decoder": loadJwtDecoderTool,
  "contrast-checker": loadContrastCheckerTool,
  "qr-generator": loadQrGeneratorTool,
  "video-downloader": loadLinkStudioTool,
  "image-resize": loadImageResizeTool,
  "csv-json": loadCsvJsonTool,
  "base64-codec": loadBase64CodecTool,
  "text-inspector": loadTextStudioTool,
  "color-hex-rgb": loadColorConverterTool,
  "file-checksum": loadFileChecksumTool,
  "invoice-margin": loadInvoiceMarginTool,
  "utm-builder": loadUtmBuilderTool,
  "password-generator": loadPasswordGeneratorTool,
};
for (const slug of BUSINESS_CALCULATOR_SLUGS) {
  TOOL_PRELOADERS[slug] = loadBusinessCalculatorTool;
}
for (const slug of BUSINESS_DOCUMENT_SLUGS) {
  TOOL_PRELOADERS[slug] = loadBusinessDocumentTool;
}
TOOL_PRELOADERS["vcard-qr"] = loadVCardQrTool;
TOOL_PRELOADERS["barcode-generator"] = loadBarcodeGeneratorTool;
TOOL_PRELOADERS["signature-extractor"] = loadSignatureExtractorTool;
for (const tool of DATA_TOOL_DEFINITIONS) {
  TOOL_PRELOADERS[tool.slug] = loadDataWorkbenchTool;
}
for (const tool of DEVELOPER_TOOL_DEFINITIONS) {
  TOOL_PRELOADERS[tool.slug] = loadDeveloperWorkbenchTool;
}
for (const tool of TEXT_TOOL_DEFINITIONS) {
  TOOL_PRELOADERS[tool.slug] = loadTextWorkbenchTool;
}
for (const tool of DESIGN_TOOL_DEFINITIONS) {
  TOOL_PRELOADERS[tool.slug] = loadDesignWorkbenchTool;
}
for (const tool of FILES_SECURITY_TOOL_DEFINITIONS) {
  TOOL_PRELOADERS[tool.slug] = loadFilesSecurityWorkbenchTool;
}
for (const tool of UTILITIES_SOCIAL_TOOL_DEFINITIONS) {
  TOOL_PRELOADERS[tool.slug] = loadUtilitiesSocialWorkbenchTool;
}
for (const tool of MEDIA_TOOL_DEFINITIONS) {
  TOOL_PRELOADERS[tool.slug] = loadMediaWorkbenchTool;
}

// Image tool preloaders
TOOL_PRELOADERS["crop-image"] = loadCropImageTool;
TOOL_PRELOADERS["rotate-image"] = loadRotateImageTool;
TOOL_PRELOADERS["flip-image"] = loadFlipImageTool;
TOOL_PRELOADERS["pad-image"] = loadPadImageTool;
TOOL_PRELOADERS["round-corners"] = loadRoundCornersTool;
TOOL_PRELOADERS["circle-avatar"] = loadRoundCornersTool;
TOOL_PRELOADERS["border-image"] = loadBorderImageTool;
TOOL_PRELOADERS["fit-image"] = loadFitImageTool;
TOOL_PRELOADERS["grayscale-image"] = loadImageFilterTool;
TOOL_PRELOADERS["sepia-image"] = loadImageFilterTool;
TOOL_PRELOADERS["invert-image"] = loadImageFilterTool;
TOOL_PRELOADERS["threshold-image"] = loadImageFilterTool;
TOOL_PRELOADERS["posterize-image"] = loadImageFilterTool;
TOOL_PRELOADERS["pixelate-image"] = loadImageFilterTool;
TOOL_PRELOADERS["blur-image"] = loadImageFilterTool;
TOOL_PRELOADERS["sharpen-image"] = loadImageFilterTool;
TOOL_PRELOADERS["emboss-image"] = loadImageFilterTool;
TOOL_PRELOADERS["edge-detect"] = loadImageFilterTool;
TOOL_PRELOADERS["duotone-image"] = loadImageFilterTool;
TOOL_PRELOADERS["vignette-image"] = loadImageFilterTool;
TOOL_PRELOADERS["grain-image"] = loadImageFilterTool;
TOOL_PRELOADERS["dither-image"] = loadImageFilterTool;
TOOL_PRELOADERS["warm-filter"] = loadImageFilterTool;
TOOL_PRELOADERS["cool-filter"] = loadImageFilterTool;
TOOL_PRELOADERS["saturate-image"] = loadImageFilterTool;
TOOL_PRELOADERS["hue-rotate-image"] = loadImageFilterTool;
TOOL_PRELOADERS["brightness-contrast"] = loadImageFilterTool;
TOOL_PRELOADERS["gamma-image"] = loadImageFilterTool;
TOOL_PRELOADERS["convert-image"] = loadConvertImageTool;
TOOL_PRELOADERS["image-to-base64"] = loadImageToBase64Tool;
TOOL_PRELOADERS["svg-to-png"] = loadSvgToPngTool;
TOOL_PRELOADERS["favicon-builder"] = loadFaviconBuilderTool;
TOOL_PRELOADERS["placeholder-image"] = loadPlaceholderTool;
TOOL_PRELOADERS["compress-target-size"] = loadTargetSizeCompressTool;
TOOL_PRELOADERS["image-info"] = loadImageInfoTool;
TOOL_PRELOADERS["palette-extractor"] = loadPaletteExtractorTool;
TOOL_PRELOADERS["watermark-image"] = loadWatermarkTool;
TOOL_PRELOADERS["meme-generator"] = loadMemeGeneratorTool;
TOOL_PRELOADERS["collage-maker"] = loadCollageTool;

// PDF tool preloaders
TOOL_PRELOADERS["split-pdf"] = loadSplitPdfTool;
TOOL_PRELOADERS["compress-pdf"] = loadCompressPdfTool;
TOOL_PRELOADERS["images-to-pdf"] = loadImagesToPdfTool;
TOOL_PRELOADERS["pdf-to-images"] = loadPdfToImagesTool;
TOOL_PRELOADERS["pdf-to-text"] = loadPdfToTextTool;
TOOL_PRELOADERS["pdf-redact"] = loadPdfRedactTool;
TOOL_PRELOADERS["pdf-editor"] = loadPdfEditorTool;
TOOL_PRELOADERS["pdf-studio"] = loadPdfStudioTool;
TOOL_PRELOADERS["pdf-viewer"] = loadPdfViewerTool;
TOOL_PRELOADERS["pdf-extract"] = loadPdfExtractTool;
TOOL_PRELOADERS["pdf-delete-pages"] = loadPdfDeletePagesTool;
TOOL_PRELOADERS["pdf-reorder"] = loadPdfReorderTool;
TOOL_PRELOADERS["pdf-rotate"] = loadPdfRotateTool;
TOOL_PRELOADERS["pdf-duplicate"] = loadPdfDuplicateTool;
TOOL_PRELOADERS["pdf-reverse"] = loadPdfReverseTool;
TOOL_PRELOADERS["pdf-organizer"] = loadPdfOrganizerTool;
TOOL_PRELOADERS["pdf-annotate"] = loadPdfAnnotateTool;
TOOL_PRELOADERS["pdf-sign"] = loadPdfSignTool;
TOOL_PRELOADERS["pdf-inspector"] = loadPdfInspectorTool;
TOOL_PRELOADERS["pdf-remove-metadata"] = loadPdfRemoveMetadataTool;
TOOL_PRELOADERS["pdf-size-analyzer"] = loadPdfSizeAnalyzerTool;
TOOL_PRELOADERS["pdf-watermark"] = loadPdfWatermarkTool;
TOOL_PRELOADERS["pdf-page-numbers"] = loadPdfPageNumbersTool;
TOOL_PRELOADERS["pdf-images"] = loadPdfImagesTool;
TOOL_PRELOADERS["pdf-screenshot"] = loadPdfScreenshotTool;
TOOL_PRELOADERS["pdf-delete-blank"] = loadPdfDeleteBlankTool;
TOOL_PRELOADERS["pdf-compare"] = loadPdfCompareTool;
TOOL_PRELOADERS["pdf-header-footer"] = loadPdfHeaderFooterTool;
TOOL_PRELOADERS["pdf-add-date"] = loadPdfAddDateTool;
TOOL_PRELOADERS["pdf-bates"] = loadPdfBatesTool;
TOOL_PRELOADERS["pdf-flatten"] = loadPdfFlattenTool;
TOOL_PRELOADERS["pdf-structure"] = loadPdfStructureTool;
TOOL_PRELOADERS["pdf-page-counter"] = loadPdfPageCounterTool;
TOOL_PRELOADERS["pdf-page-dimensions"] = loadPdfPageDimensionsTool;
TOOL_PRELOADERS["pdf-version"] = loadPdfVersionTool;
TOOL_PRELOADERS["pdf-fonts"] = loadPdfFontsTool;
TOOL_PRELOADERS["pdf-attachments"] = loadPdfAttachmentsTool;
TOOL_PRELOADERS["pdf-color-space"] = loadPdfColorSpaceTool;
TOOL_PRELOADERS["text-to-pdf"] = loadTextToPdfTool;
TOOL_PRELOADERS["markdown-to-pdf"] = loadMarkdownToPdfTool;
TOOL_PRELOADERS["docx-to-pdf"] = loadDocxToPdfTool;
TOOL_PRELOADERS["pptx-to-pdf"] = loadPptxToPdfTool;
TOOL_PRELOADERS["html-to-pdf"] = loadHtmlToPdfTool;
TOOL_PRELOADERS["pdf-word-counter"] = loadPdfWordCounterTool;
TOOL_PRELOADERS["pdf-to-html"] = loadPdfToHtmlTool;
TOOL_PRELOADERS["pdf-presentation"] = loadPdfPresentationTool;
TOOL_PRELOADERS["pdf-to-webp"] = loadPdfToWebpTool;
TOOL_PRELOADERS["pdf-to-jpg"] = loadPdfToJpgTool;
TOOL_PRELOADERS["pdf-to-png"] = loadPdfToPngTool;
TOOL_PRELOADERS["pdf-extract-odd-even"] = loadPdfExtractOddEvenTool;
TOOL_PRELOADERS["pdf-unlock"] = loadPdfUnlockTool;
TOOL_PRELOADERS["pdf-protect"] = loadPdfProtectTool;
TOOL_PRELOADERS["pdf-change-password"] = loadPdfChangePasswordTool;
TOOL_PRELOADERS["pdf-restrict"] = loadPdfRestrictTool;
TOOL_PRELOADERS["pdf-n-up"] = loadPdfNUpTool;
TOOL_PRELOADERS["pdf-booklet"] = loadPdfBookletTool;
TOOL_PRELOADERS["pdf-crop"] = loadPdfCropTool;
TOOL_PRELOADERS["pdf-resize"] = loadPdfResizeTool;
TOOL_PRELOADERS["pdf-margins"] = loadPdfMarginsTool;
TOOL_PRELOADERS["pdf-interleave"] = loadPdfInterleaveTool;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TOOL_COMPONENT_MAP: Record<string, React.ComponentType<any>> = {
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

  // Image tools
  "crop-image": CropImageTool,
  "rotate-image": RotateImageTool,
  "flip-image": FlipImageTool,
  "pad-image": PadImageTool,
  "round-corners": RoundCornersTool,
  "circle-avatar": RoundCornersTool,
  "border-image": BorderImageTool,
  "fit-image": FitImageTool,
  "grayscale-image": ImageFilterTool,
  "sepia-image": ImageFilterTool,
  "invert-image": ImageFilterTool,
  "threshold-image": ImageFilterTool,
  "posterize-image": ImageFilterTool,
  "pixelate-image": ImageFilterTool,
  "blur-image": ImageFilterTool,
  "sharpen-image": ImageFilterTool,
  "emboss-image": ImageFilterTool,
  "edge-detect": ImageFilterTool,
  "duotone-image": ImageFilterTool,
  "vignette-image": ImageFilterTool,
  "grain-image": ImageFilterTool,
  "dither-image": ImageFilterTool,
  "warm-filter": ImageFilterTool,
  "cool-filter": ImageFilterTool,
  "saturate-image": ImageFilterTool,
  "hue-rotate-image": ImageFilterTool,
  "brightness-contrast": ImageFilterTool,
  "gamma-image": ImageFilterTool,
  "convert-image": ConvertImageTool,
  "image-to-base64": ImageToBase64Tool,
  "svg-to-png": SvgToPngTool,
  "favicon-builder": FaviconBuilderTool,
  "placeholder-image": PlaceholderTool,
  "compress-target-size": TargetSizeCompressTool,
  "image-info": ImageInfoTool,
  "palette-extractor": PaletteExtractorTool,
  "watermark-image": WatermarkTool,
  "meme-generator": MemeGeneratorTool,
  "collage-maker": CollageTool,

  // PDF tools
  "split-pdf": SplitPdfTool,
  "compress-pdf": CompressPdfTool,
  "images-to-pdf": ImagesToPdfTool,
  "pdf-to-images": PdfToImagesTool,
  "pdf-to-text": PdfToTextTool,
  "pdf-redact": PdfRedactTool,
  "pdf-editor": PdfEditorTool,
  "pdf-studio": PdfStudioTool,
  "pdf-viewer": PdfViewerTool,
  "pdf-extract": PdfExtractTool,
  "pdf-delete-pages": PdfDeletePagesTool,
  "pdf-reorder": PdfReorderTool,
  "pdf-rotate": PdfRotateTool,
  "pdf-duplicate": PdfDuplicateTool,
  "pdf-reverse": PdfReverseTool,
  "pdf-organizer": PdfOrganizerTool,
  "pdf-annotate": PdfAnnotateTool,
  "pdf-sign": PdfSignTool,
  "pdf-inspector": PdfInspectorTool,
  "pdf-remove-metadata": PdfRemoveMetadataTool,
  "pdf-size-analyzer": PdfSizeAnalyzerTool,
  "pdf-watermark": PdfWatermarkTool,
  "pdf-page-numbers": PdfPageNumbersTool,
  "pdf-images": PdfImagesTool,
  "pdf-screenshot": PdfScreenshotTool,
  "pdf-delete-blank": PdfDeleteBlankTool,
  "pdf-compare": PdfCompareTool,
  "pdf-header-footer": PdfHeaderFooterTool,
  "pdf-add-date": PdfAddDateTool,
  "pdf-bates": PdfBatesTool,
  "pdf-flatten": PdfFlattenTool,
  "pdf-structure": PdfStructureTool,
  "pdf-page-counter": PdfPageCounterTool,
  "pdf-page-dimensions": PdfPageDimensionsTool,
  "pdf-version": PdfVersionTool,
  "pdf-fonts": PdfFontsTool,
  "pdf-attachments": PdfAttachmentsTool,
  "pdf-color-space": PdfColorSpaceTool,
  "text-to-pdf": TextToPdfTool,
  "markdown-to-pdf": MarkdownToPdfTool,
  "docx-to-pdf": DocxToPdfTool,
  "pptx-to-pdf": PptxToPdfTool,
  "html-to-pdf": HtmlToPdfTool,
  "pdf-word-counter": PdfWordCounterTool,
  "pdf-to-html": PdfToHtmlTool,
  "pdf-presentation": PdfPresentationTool,
  "pdf-to-webp": PdfToWebpTool,
  "pdf-to-jpg": PdfToJpgTool,
  "pdf-to-png": PdfToPngTool,
  "pdf-extract-odd-even": PdfExtractOddEvenTool,
  "pdf-unlock": PdfUnlockTool,
  "pdf-protect": PdfProtectTool,
  "pdf-change-password": PdfChangePasswordTool,
  "pdf-restrict": PdfRestrictTool,
  "pdf-n-up": PdfNUpTool,
  "pdf-booklet": PdfBookletTool,
  "pdf-crop": PdfCropTool,
  "pdf-resize": PdfResizeTool,
  "pdf-margins": PdfMarginsTool,
  "pdf-interleave": PdfInterleaveTool,
};

export function preloadTool(slug: string): void {
  const preload = TOOL_PRELOADERS[slug];
  if (!preload) return;
  void preload().catch((error: unknown) => {
    console.error(`Unable to preload tool "${slug}".`, error);
  });
}

export function ToolWorkbench({ slug }: { slug: string }) {
  const Component = TOOL_COMPONENT_MAP[slug];
  const BusinessComponent = BUSINESS_COMPONENT_MAP[slug];
  if (BusinessComponent) {
    return (
      <Suspense
        fallback={
          <div className="rounded-3xl bg-[var(--bg-soft)] p-8 text-sm text-[var(--fg-muted)]">
            Loading local workbench...
          </div>
        }
      >
        <BusinessComponent key={slug} slug={slug} />
      </Suspense>
    );
  }
  if (!Component) {
    return (
      <div className="rounded-3xl bg-[var(--bg-soft)] p-6 text-sm text-[var(--accent-crimson)]">
        Tool implementation not found for &ldquo;{slug}&rdquo;.
      </div>
    );
  }

  // Components that require a slug prop
  const sluggedSlugs = [
    "grayscale-image",
    "sepia-image",
    "invert-image",
    "threshold-image",
    "posterize-image",
    "pixelate-image",
    "blur-image",
    "sharpen-image",
    "emboss-image",
    "edge-detect",
    "duotone-image",
    "vignette-image",
    "grain-image",
    "dither-image",
    "warm-filter",
    "cool-filter",
    "saturate-image",
    "hue-rotate-image",
    "brightness-contrast",
    "gamma-image",
    "round-corners",
    "circle-avatar",
  ];
  const needsSlug = sluggedSlugs.includes(slug);

  return (
    <Suspense
      fallback={
        <div className="rounded-3xl bg-[var(--bg-soft)] p-8 text-sm text-[var(--fg-muted)]">
          Loading local workbench...
        </div>
      }
    >
      {needsSlug ? <Component key={slug} slug={slug} /> : <Component key={slug} />}
    </Suspense>
  );
}
