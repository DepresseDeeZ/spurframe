"use client";

import React, { useMemo, useState } from "react";
import {
  amountInWords,
  BUSINESS_CALCULATOR_FIELDS,
  calculateBusinessTool,
} from "@/lib/tools/business-calculations";

export function BusinessCalculatorTool({ slug }: { slug: string }) {
  const fields = BUSINESS_CALCULATOR_FIELDS[slug] ?? [];
  const [values, setValues] = useState<Record<string, number>>(() =>
    Object.fromEntries(fields.map((field) => [field.key, field.initial])),
  );
  const metrics = useMemo(() => calculateBusinessTool(slug, values), [slug, values]);
  const writtenAmount = slug === "amount-in-words" ? amountInWords(values.amount ?? 0) : null;

  function updateValue(key: string, rawValue: string) {
    const parsed = Number(rawValue);
    setValues((current) => ({
      ...current,
      [key]: Number.isFinite(parsed) ? Math.max(0, parsed) : 0,
    }));
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <label
            key={field.key}
            htmlFor={`${slug}-${field.key}`}
            className="rounded-3xl bg-[var(--bg-soft)] p-4 text-sm font-semibold text-[var(--fg-primary)]"
          >
            {field.label}
            <input
              id={`${slug}-${field.key}`}
              type="number"
              min={field.min ?? 0}
              step={field.step ?? "any"}
              value={values[field.key] ?? field.initial}
              onChange={(event) => updateValue(field.key, event.currentTarget.value)}
              className="font-mono-tech mt-2 min-h-[42px] w-full rounded-full bg-[var(--bg-surface)] px-4 text-sm"
            />
          </label>
        ))}
      </div>

      {slug === "amount-in-words" ? (
        <div className="rounded-3xl bg-[var(--bg-forest)] p-6 text-[var(--fg-on-forest)]">
          <h2 className="text-xs font-semibold text-[var(--fg-on-forest-muted)]">
            Written amount
          </h2>
          <p aria-live="polite" className="font-display mt-2 text-2xl font-bold capitalize">
            {writtenAmount ?? "Enter a non-negative amount within the supported range."}
          </p>
        </div>
      ) : (
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {metrics.map((result) => (
            <div key={result.label} className="rounded-3xl bg-[var(--bg-soft)] p-5">
              <dt className="text-xs font-semibold text-[var(--fg-muted)]">{result.label}</dt>
              <dd className="font-mono-tech mt-1 text-2xl font-bold text-[var(--fg-primary)]">
                {typeof result.value === "number"
                  ? result.value.toLocaleString(undefined, { maximumFractionDigits: 2 })
                  : result.value}
                {result.suffix ? ` ${result.suffix}` : ""}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <p className="text-xs text-[var(--fg-muted)]">
        Estimates are calculated in your browser and are not tax, lending, or investment advice.
      </p>
    </div>
  );
}
