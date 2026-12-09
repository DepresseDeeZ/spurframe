import type { ToolDefinition } from "./types";

const DOCUMENT_TOOLS: Array<Pick<ToolDefinition, "slug" | "name" | "description">> = [
  {
    slug: "invoice-generator",
    name: "Invoice Generator",
    description: "Create an itemized invoice and export a clean, printable PDF.",
  },
  {
    slug: "receipt-generator",
    name: "Receipt Generator",
    description: "Prepare a payment receipt with purchaser, items, tax, and payment details.",
  },
  {
    slug: "quote-generator",
    name: "Quote Generator",
    description: "Draft an itemized quote with optional discounts, tax, and expiry notes.",
  },
  {
    slug: "purchase-order",
    name: "Purchase Order",
    description: "Prepare a vendor purchase order with quantities, unit prices, and delivery terms.",
  },
  {
    slug: "proforma-invoice",
    name: "Proforma Invoice",
    description: "Create a preliminary invoice showing shipment items and estimated charges.",
  },
  {
    slug: "bill-generator",
    name: "Bill Generator",
    description: "Build a printable bill with customer details, line items, and tax.",
  },
  {
    slug: "expense-report",
    name: "Expense Report",
    description: "Summarize business expenses by item, date, and tax for local PDF export.",
  },
  {
    slug: "packing-slip",
    name: "Packing Slip",
    description: "Prepare a shipment checklist with recipient details and package contents.",
  },
  {
    slug: "credit-note",
    name: "Credit Note",
    description: "Issue a credit note for returned items, adjustments, and tax.",
  },
];

const CALCULATOR_TOOLS: Array<Pick<ToolDefinition, "slug" | "name" | "description">> = [
  {
    slug: "profit-margin",
    name: "Profit Margin",
    description: "Calculate revenue, gross profit, and gross margin from price and cost.",
  },
  {
    slug: "break-even-calculator",
    name: "Break-even Calculator",
    description: "Estimate the units and revenue needed to cover fixed and variable costs.",
  },
  {
    slug: "roi-calculator",
    name: "ROI Calculator",
    description: "Compare an investment's initial and final values to measure return.",
  },
  {
    slug: "roas-calculator",
    name: "ROAS Calculator",
    description: "Measure advertising revenue against campaign spend.",
  },
  {
    slug: "vat-calculator",
    name: "VAT Calculator",
    description: "Apply a discount and VAT rate to a unit price and quantity.",
  },
  {
    slug: "salary-calculator",
    name: "Salary Calculator",
    description: "Convert annual salary into weekly, monthly, daily, and hourly estimates.",
  },
  {
    slug: "freelance-rate-calculator",
    name: "Freelance Rate Calculator",
    description: "Estimate an hourly freelance rate from annual income and billable time.",
  },
  {
    slug: "mortgage-calculator",
    name: "Mortgage Calculator",
    description: "Estimate monthly principal-and-interest payments and total interest.",
  },
  {
    slug: "markup-calculator",
    name: "Markup Calculator",
    description: "Find markup percentage, gross margin, and profit from cost and price.",
  },
  {
    slug: "revenue-calculator",
    name: "Revenue Calculator",
    description: "Estimate total sales revenue, costs, and gross profit from unit sales.",
  },
  {
    slug: "commission-calculator",
    name: "Commission Calculator",
    description: "Calculate commission per sale and total payout for a sales volume.",
  },
  {
    slug: "invoice-hours",
    name: "Invoice Hours",
    description: "Calculate the hourly billing rate needed to reach an income target.",
  },
  {
    slug: "conversion-rate",
    name: "Conversion Rate",
    description: "Measure conversion percentage and optional cost per conversion.",
  },
  {
    slug: "ctr-calculator",
    name: "CTR Calculator",
    description: "Calculate click-through rate from ad clicks and impressions.",
  },
  {
    slug: "cpm-calculator",
    name: "CPM Calculator",
    description: "Calculate cost per thousand impressions from spend and reach.",
  },
  {
    slug: "cpc-calculator",
    name: "CPC Calculator",
    description: "Calculate the average cost of each advertising click.",
  },
  {
    slug: "simple-interest",
    name: "Interest Calculator",
    description: "Compare simple and annually compounded interest over time.",
  },
  {
    slug: "amount-in-words",
    name: "Amount in Words",
    description: "Convert a numeric amount into English words with dollars and cents.",
  },
];

const SPECIAL_TOOLS: Array<Pick<ToolDefinition, "slug" | "name" | "description">> = [
  {
    slug: "vcard-qr",
    name: "vCard QR",
    description: "Turn contact details into a QR code that can be saved as SVG or PNG.",
  },
  {
    slug: "barcode-generator",
    name: "Barcode Generator",
    description: "Create a Code 39 barcode from supported letters, digits, and symbols.",
  },
  {
    slug: "signature-extractor",
    name: "Signature Extractor",
    description: "Remove a sampled image background and export the signature as transparent PNG.",
  },
];

function defineTools(
  definitions: Array<Pick<ToolDefinition, "slug" | "name" | "description">>,
  kind: "document" | "calculator" | "generator",
): ToolDefinition[] {
  return definitions.map((tool) => ({
    ...tool,
    category: "business",
    keywords: [...tool.slug.split("-"), "business", kind],
    acceptedFileTypes: kind === "generator" && tool.slug === "signature-extractor"
      ? ["image/jpeg", "image/png", "image/webp", ".jpg", ".jpeg", ".png", ".webp"]
      : [],
    popular: false,
    instructions:
      kind === "document"
        ? ["Enter the document details and line items.", "Export a PDF directly in your browser."]
        : kind === "calculator"
          ? ["Enter the requested values.", "Review the live results and copy or export them."]
          : ["Enter or select the required content.", "Generate and download the result locally."],
  }));
}

export const BUSINESS_TOOLS: ToolDefinition[] = [
  ...defineTools(DOCUMENT_TOOLS, "document"),
  ...defineTools(CALCULATOR_TOOLS, "calculator"),
  ...defineTools(SPECIAL_TOOLS, "generator"),
];

export const BUSINESS_ALIAS_SLUGS = ["qr-generator", "utm-builder"];
