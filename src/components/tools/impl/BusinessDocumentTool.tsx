"use client";

import React, { useMemo, useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";

interface DocumentItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  date: string;
}

interface DocumentPreset {
  title: string;
  fromLabel: string;
  toLabel: string;
  numberLabel: string;
  showPrices?: boolean;
}

const PRESETS: Record<string, DocumentPreset> = {
  "invoice-generator": {
    title: "INVOICE",
    fromLabel: "From",
    toLabel: "Bill to",
    numberLabel: "Invoice number",
  },
  "receipt-generator": {
    title: "PAYMENT RECEIPT",
    fromLabel: "Received by",
    toLabel: "Received from",
    numberLabel: "Receipt number",
  },
  "quote-generator": {
    title: "PRICE QUOTE",
    fromLabel: "Prepared by",
    toLabel: "Prepared for",
    numberLabel: "Quote number",
  },
  "purchase-order": {
    title: "PURCHASE ORDER",
    fromLabel: "Buyer",
    toLabel: "Vendor",
    numberLabel: "Purchase order number",
  },
  "proforma-invoice": {
    title: "PROFORMA INVOICE",
    fromLabel: "Exporter",
    toLabel: "Customer",
    numberLabel: "Proforma number",
  },
  "bill-generator": {
    title: "BILL",
    fromLabel: "Billed by",
    toLabel: "Billed to",
    numberLabel: "Bill number",
  },
  "expense-report": {
    title: "EXPENSE REPORT",
    fromLabel: "Submitted by",
    toLabel: "Department / reviewer",
    numberLabel: "Report number",
  },
  "packing-slip": {
    title: "PACKING SLIP",
    fromLabel: "Shipped by",
    toLabel: "Ship to",
    numberLabel: "Shipment number",
    showPrices: false,
  },
  "credit-note": {
    title: "CREDIT NOTE",
    fromLabel: "Issued by",
    toLabel: "Issued to",
    numberLabel: "Credit note number",
  },
};

function createItem(): DocumentItem {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    description: "",
    quantity: 1,
    unitPrice: 0,
    date: "",
  };
}

function wrapText(
  text: string,
  maxWidth: number,
  font: { widthOfTextAtSize: (value: string, size: number) => number },
  fontSize: number,
): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && font.widthOfTextAtSize(candidate, fontSize) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function BusinessDocumentTool({ slug }: { slug: string }) {
  const preset = PRESETS[slug] ?? PRESETS["invoice-generator"];
  const isExpenseReport = slug === "expense-report";
  const [businessName, setBusinessName] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [documentNumber, setDocumentNumber] = useState("");
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [taxPct, setTaxPct] = useState(0);
  const [discountPct, setDiscountPct] = useState(0);
  const [shipping, setShipping] = useState(0);
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<DocumentItem[]>([createItem()]);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totals = useMemo(() => {
    const subtotal = items.reduce(
      (sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.unitPrice),
      0,
    );
    const discount = subtotal * (Math.min(100, Math.max(0, discountPct)) / 100);
    const taxable = Math.max(0, subtotal - discount);
    const tax = taxable * (Math.max(0, taxPct) / 100);
    return {
      subtotal,
      discount,
      tax,
      shipping: Math.max(0, shipping),
      total: taxable + tax + Math.max(0, shipping),
    };
  }, [items, discountPct, taxPct, shipping]);

  function updateItem(id: string, changes: Partial<DocumentItem>) {
    setItems((current) => current.map((item) => item.id === id ? { ...item, ...changes } : item));
  }

  async function exportPdf() {
    setExporting(true);
    setError(null);
    try {
      const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
      const pdf = await PDFDocument.create();
      const regular = await pdf.embedFont(StandardFonts.Helvetica);
      const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
      const pageSize: [number, number] = [595.28, 841.89];
      let page = pdf.addPage(pageSize);
      const margin = 48;
      const width = pageSize[0] - margin * 2;
      let y = pageSize[1] - margin;
      const ink = rgb(0.08, 0.16, 0.12);
      const muted = rgb(0.36, 0.42, 0.39);
      const accent = rgb(0.78, 0.98, 0.27);

      function ensureSpace(height: number) {
        if (y - height < margin) {
          page = pdf.addPage(pageSize);
          y = pageSize[1] - margin;
        }
      }

      function drawLine(text: string, options: { size?: number; font?: typeof regular; color?: typeof ink; gap?: number } = {}) {
        const size = options.size ?? 10;
        const font = options.font ?? regular;
        ensureSpace(size + (options.gap ?? 6));
        page.drawText(text, { x: margin, y, size, font, color: options.color ?? ink, maxWidth: width });
        y -= size + (options.gap ?? 6);
      }

      function drawParagraph(text: string, options: { size?: number; font?: typeof regular; color?: typeof ink } = {}) {
        const size = options.size ?? 10;
        const font = options.font ?? regular;
        for (const line of wrapText(text, width, font, size)) {
          drawLine(line, { ...options, size, font, gap: 4 });
        }
      }

      page.drawRectangle({
        x: 0,
        y: pageSize[1] - 112,
        width: pageSize[0],
        height: 112,
        color: ink,
      });
      page.drawText(preset.title, {
        x: margin,
        y: pageSize[1] - 67,
        size: 23,
        font: bold,
        color: accent,
      });
      page.drawText(businessName.trim() || "Business name", {
        x: margin,
        y: pageSize[1] - 91,
        size: 11,
        font: regular,
        color: rgb(1, 1, 1),
      });
      y = pageSize[1] - 145;

      drawLine(`${preset.numberLabel}: ${documentNumber.trim() || "—"}`, { font: bold });
      drawLine(`Issue date: ${issueDate || "—"}${dueDate ? `    Due date: ${dueDate}` : ""}`, {
        color: muted,
      });
      y -= 8;
      drawLine(`${preset.toLabel}: ${recipientName.trim() || "—"}`, { font: bold });
      drawLine(`${preset.fromLabel}: ${businessName.trim() || "—"}`, { color: muted });
      y -= 12;

      const columns = preset.showPrices === false
        ? [{ label: "ITEM / DESCRIPTION", x: margin }, { label: "QTY", x: margin + width - 58 }]
        : isExpenseReport
          ? [
              { label: "DATE", x: margin },
              { label: "EXPENSE", x: margin + 62 },
              { label: "QTY", x: margin + width - 155 },
              { label: "RATE", x: margin + width - 105 },
              { label: "AMOUNT", x: margin + width - 48 },
            ]
        : [
            { label: "ITEM / DESCRIPTION", x: margin },
            { label: "QTY", x: margin + width - 155 },
            { label: "RATE", x: margin + width - 105 },
            { label: "AMOUNT", x: margin + width - 48 },
          ];
      ensureSpace(28);
      page.drawRectangle({ x: margin, y: y - 5, width, height: 24, color: accent });
      for (const column of columns) {
        page.drawText(column.label, { x: column.x, y: y + 2, size: 8, font: bold, color: ink });
      }
      y -= 28;

      for (const item of items) {
        const description = item.description.trim() || "Item";
        const descriptionX = margin + (isExpenseReport ? 62 : 0);
        const lines = wrapText(
          description,
          preset.showPrices === false ? width - 70 : width - (isExpenseReport ? 237 : 175),
          regular,
          9,
        );
        ensureSpace(Math.max(24, lines.length * 13 + 8));
        for (const [index, line] of lines.entries()) {
          page.drawText(line, { x: descriptionX, y: y - index * 12, size: 9, font: regular, color: ink });
        }
        const rowY = y;
        if (preset.showPrices === false) {
          page.drawText(String(item.quantity), {
            x: margin + width - 58,
            y: rowY,
            size: 9,
            font: regular,
            color: ink,
          });
        } else {
          if (isExpenseReport) {
            page.drawText(item.date || "—", { x: margin, y: rowY, size: 8, font: regular, color: ink });
          }
          page.drawText(String(item.quantity), { x: margin + width - 155, y: rowY, size: 9, font: regular, color: ink });
          page.drawText(`${currency} ${item.unitPrice.toFixed(2)}`, { x: margin + width - 105, y: rowY, size: 8, font: regular, color: ink });
          page.drawText(`${currency} ${(item.quantity * item.unitPrice).toFixed(2)}`, { x: margin + width - 48, y: rowY, size: 8, font: regular, color: ink });
        }
        y -= Math.max(24, lines.length * 13 + 8);
      }

      if (preset.showPrices !== false) {
        y -= 8;
        for (const [label, amount] of [
          ["Subtotal", totals.subtotal],
          ["Discount", -totals.discount],
          [`Tax (${Math.max(0, taxPct).toFixed(2)}%)`, totals.tax],
          ["Shipping / other charges", totals.shipping],
          ["TOTAL", totals.total],
        ] as const) {
          drawLine(`${label}: ${currency} ${amount.toFixed(2)}`, {
            font: label === "TOTAL" ? bold : regular,
            size: label === "TOTAL" ? 12 : 9,
          });
        }
      }

      if (notes.trim()) {
        y -= 12;
        drawLine("Notes / terms", { font: bold });
        drawParagraph(notes.trim(), { color: muted });
      }

      const bytes = await pdf.save();
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${slug}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create the PDF document.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold text-[var(--fg-primary)]">
          Business / sender
          <input value={businessName} onChange={(event) => setBusinessName(event.target.value)} className="mt-2 min-h-11 w-full rounded-2xl bg-[var(--bg-soft)] px-4" />
        </label>
        <label className="text-sm font-semibold text-[var(--fg-primary)]">
          {preset.toLabel}
          <input value={recipientName} onChange={(event) => setRecipientName(event.target.value)} className="mt-2 min-h-11 w-full rounded-2xl bg-[var(--bg-soft)] px-4" />
        </label>
        <label className="text-sm font-semibold text-[var(--fg-primary)]">
          {preset.numberLabel}
          <input value={documentNumber} onChange={(event) => setDocumentNumber(event.target.value)} className="mt-2 min-h-11 w-full rounded-2xl bg-[var(--bg-soft)] px-4" />
        </label>
        <label className="text-sm font-semibold text-[var(--fg-primary)]">
          Currency code
          <input value={currency} maxLength={8} onChange={(event) => setCurrency(event.target.value.toUpperCase())} className="mt-2 min-h-11 w-full rounded-2xl bg-[var(--bg-soft)] px-4" />
        </label>
        <label className="text-sm font-semibold text-[var(--fg-primary)]">
          Issue date
          <input type="date" value={issueDate} onChange={(event) => setIssueDate(event.target.value)} className="mt-2 min-h-11 w-full rounded-2xl bg-[var(--bg-soft)] px-4" />
        </label>
        <label className="text-sm font-semibold text-[var(--fg-primary)]">
          Due / delivery date
          <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="mt-2 min-h-11 w-full rounded-2xl bg-[var(--bg-soft)] px-4" />
        </label>
      </div>

      <section aria-labelledby="document-items-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="document-items-heading" className="font-display text-xl font-bold text-[var(--fg-primary)]">
            Items
          </h2>
          <button type="button" onClick={() => setItems((current) => [...current, createItem()])} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--bg-soft)] px-4 text-xs font-semibold text-[var(--fg-primary)]">
            <Plus size={14} /> Add item
          </button>
        </div>
        {items.map((item, index) => (
          <div key={item.id} className={`grid grid-cols-1 items-end gap-3 rounded-3xl bg-[var(--bg-soft)] p-4 ${isExpenseReport ? "sm:grid-cols-[130px_minmax(0,1fr)_90px_120px_44px]" : "sm:grid-cols-[minmax(0,1fr)_100px_130px_44px]"}`}>
            {isExpenseReport && (
              <label className="text-xs font-semibold text-[var(--fg-muted)]">
                Date
                <input type="date" value={item.date} onChange={(event) => updateItem(item.id, { date: event.target.value })} className="mt-1.5 min-h-10 w-full rounded-xl bg-[var(--bg-surface)] px-2 text-sm text-[var(--fg-primary)]" />
              </label>
            )}
            <label className="text-xs font-semibold text-[var(--fg-muted)]">
              {isExpenseReport ? "Expense" : `Description ${index + 1}`}
              <input value={item.description} onChange={(event) => updateItem(item.id, { description: event.target.value })} className="mt-1.5 min-h-10 w-full rounded-xl bg-[var(--bg-surface)] px-3 text-sm text-[var(--fg-primary)]" />
            </label>
            <label className="text-xs font-semibold text-[var(--fg-muted)]">
              Quantity
              <input type="number" min={0} step="any" value={item.quantity} onChange={(event) => updateItem(item.id, { quantity: Math.max(0, Number(event.target.value) || 0) })} className="mt-1.5 min-h-10 w-full rounded-xl bg-[var(--bg-surface)] px-3 text-sm text-[var(--fg-primary)]" />
            </label>
            <label className="text-xs font-semibold text-[var(--fg-muted)]">
              Unit price / cost
              <input type="number" min={0} step="any" disabled={preset.showPrices === false} value={item.unitPrice} onChange={(event) => updateItem(item.id, { unitPrice: Math.max(0, Number(event.target.value) || 0) })} className="mt-1.5 min-h-10 w-full rounded-xl bg-[var(--bg-surface)] px-3 text-sm text-[var(--fg-primary)] disabled:opacity-50" />
            </label>
            <button type="button" disabled={items.length === 1} onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))} aria-label={`Remove item ${index + 1}`} className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--accent-crimson)] disabled:opacity-40">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </section>

      {preset.showPrices !== false && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="text-sm font-semibold text-[var(--fg-primary)]">
            Discount (%)
            <input type="number" min={0} max={100} value={discountPct} onChange={(event) => setDiscountPct(Number(event.target.value) || 0)} className="mt-2 min-h-11 w-full rounded-2xl bg-[var(--bg-soft)] px-4" />
          </label>
          <label className="text-sm font-semibold text-[var(--fg-primary)]">
            Tax (%)
            <input type="number" min={0} value={taxPct} onChange={(event) => setTaxPct(Number(event.target.value) || 0)} className="mt-2 min-h-11 w-full rounded-2xl bg-[var(--bg-soft)] px-4" />
          </label>
          <label className="text-sm font-semibold text-[var(--fg-primary)]">
            Shipping / other charges
            <input type="number" min={0} value={shipping} onChange={(event) => setShipping(Number(event.target.value) || 0)} className="mt-2 min-h-11 w-full rounded-2xl bg-[var(--bg-soft)] px-4" />
          </label>
        </div>
      )}

      {preset.showPrices !== false && (
        <dl className="flex flex-wrap gap-4 rounded-3xl bg-[var(--bg-forest)] p-5 text-[var(--fg-on-forest)]">
          <div><dt className="text-xs text-[var(--fg-on-forest-muted)]">Subtotal</dt><dd className="font-mono-tech mt-1 font-bold">{currency} {totals.subtotal.toFixed(2)}</dd></div>
          <div><dt className="text-xs text-[var(--fg-on-forest-muted)]">Tax</dt><dd className="font-mono-tech mt-1 font-bold">{currency} {totals.tax.toFixed(2)}</dd></div>
          <div><dt className="text-xs text-[var(--fg-on-forest-muted)]">Total</dt><dd className="font-mono-tech mt-1 text-xl font-extrabold text-[var(--accent-lime)]">{currency} {totals.total.toFixed(2)}</dd></div>
        </dl>
      )}

      <label className="block text-sm font-semibold text-[var(--fg-primary)]">
        Notes / terms
        <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} className="mt-2 w-full rounded-3xl bg-[var(--bg-soft)] p-4" />
      </label>

      {error && <p role="alert" className="rounded-2xl bg-[var(--accent-crimson-solid)] p-3 text-sm text-[var(--accent-crimson-ink)]">{error}</p>}
      <button type="button" disabled={exporting} onClick={() => void exportPdf()} className="btn-forest inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold disabled:opacity-50">
        <Download size={15} />
        {exporting ? "Creating PDF..." : `Download ${preset.title.toLowerCase()} PDF`}
      </button>
    </div>
  );
}
