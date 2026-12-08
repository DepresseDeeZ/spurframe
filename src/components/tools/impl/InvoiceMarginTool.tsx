"use client";

import React, { useMemo, useState } from "react";
import { Download } from "lucide-react";

export function InvoiceMarginTool() {
  const [cost, setCost] = useState(120);
  const [price, setPrice] = useState(250);
  const [taxPct, setTaxPct] = useState(19);
  const [qty, setQty] = useState(4);

  const calc = useMemo(() => {
    const subtotal = price * qty;
    const totalCost = cost * qty;
    const profit = subtotal - totalCost;
    const marginPct = subtotal > 0 ? (profit / subtotal) * 100 : 0;
    const markupPct = totalCost > 0 ? (profit / totalCost) * 100 : 0;
    const taxAmount = subtotal * (taxPct / 100);
    const grandTotal = subtotal + taxAmount;
    return { subtotal, profit, marginPct, markupPct, taxAmount, grandTotal };
  }, [cost, price, taxPct, qty]);

  function downloadCsv() {
    const rows = [
      "metric,value",
      `Unit cost,${cost.toFixed(2)}`,
      `Unit price,${price.toFixed(2)}`,
      `Quantity,${qty}`,
      `Subtotal,${calc.subtotal.toFixed(2)}`,
      `Profit,${calc.profit.toFixed(2)}`,
      `Gross margin %,${calc.marginPct.toFixed(2)}`,
      `Tax (${taxPct}%),${calc.taxAmount.toFixed(2)}`,
      `Invoice total,${calc.grandTotal.toFixed(2)}`,
    ].join("\n");
    const blob = new Blob([rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "spurframe-margin-invoice.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ["Unit cost", cost, setCost, "inv-cost"],
          ["Unit price", price, setPrice, "inv-price"],
          ["Quantity", qty, setQty, "inv-qty"],
          ["Tax rate (%)", taxPct, setTaxPct, "inv-tax"],
        ].map(([label, val, setter, id]) => (
          <div key={String(id)} className="rounded-3xl bg-[var(--bg-soft)] p-4">
            <label htmlFor={String(id)} className="block text-xs font-semibold text-[var(--fg-muted)]">
              {String(label)}
            </label>
            <input
              id={String(id)}
              type="number"
              min={0}
              step="any"
              value={Number(val)}
              onChange={(e) =>
                (setter as React.Dispatch<React.SetStateAction<number>>)(Number(e.target.value) || 0)
              }
              className="font-mono-tech mt-2 min-h-[40px] w-full rounded-full bg-[var(--bg-surface)] px-4 text-sm font-bold text-[var(--fg-primary)]"
            />
          </div>
        ))}
      </div>

      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-3xl bg-[var(--bg-forest)] p-5 text-[var(--fg-on-forest)]">
          <dt className="text-xs text-[var(--fg-on-forest-muted)]">Gross margin</dt>
          <dd className="font-mono-tech mt-1 text-2xl font-extrabold text-[var(--accent-lime)]">
            {calc.marginPct.toFixed(1)}%
          </dd>
        </div>
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <dt className="text-xs text-[var(--fg-muted)]">Markup</dt>
          <dd className="font-mono-tech mt-1 text-2xl font-bold text-[var(--fg-primary)]">
            {calc.markupPct.toFixed(1)}%
          </dd>
        </div>
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <dt className="text-xs text-[var(--fg-muted)]">Net profit</dt>
          <dd className="font-mono-tech mt-1 text-2xl font-bold text-[var(--fg-primary)]">
            {calc.profit.toFixed(2)}
          </dd>
        </div>
        <div className="rounded-3xl bg-[var(--bg-soft)] p-5">
          <dt className="text-xs text-[var(--fg-muted)]">Grand total (incl. tax)</dt>
          <dd className="font-mono-tech mt-1 text-2xl font-bold text-[var(--fg-primary)]">
            {calc.grandTotal.toFixed(2)}
          </dd>
        </div>
      </dl>

      <button
        type="button"
        onClick={downloadCsv}
        className="btn-forest inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold"
      >
        <Download size={14} />
        <span>Export CSV summary</span>
      </button>
    </div>
  );
}
