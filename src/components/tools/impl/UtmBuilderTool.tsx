"use client";

import React, { useMemo, useState } from "react";
import { Copy, RotateCcw } from "lucide-react";

export function UtmBuilderTool() {
  const [baseUrl, setBaseUrl] = useState("https://spurframe.local/launch");
  const [source, setSource] = useState("newsletter");
  const [medium, setMedium] = useState("email");
  const [campaign, setCampaign] = useState("spring_release");
  const [content, setContent] = useState("");
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => {
    try {
      const url = new URL(baseUrl.trim());
      if (source.trim()) url.searchParams.set("utm_source", source.trim());
      if (medium.trim()) url.searchParams.set("utm_medium", medium.trim());
      if (campaign.trim()) url.searchParams.set("utm_campaign", campaign.trim());
      if (content.trim()) url.searchParams.set("utm_content", content.trim());
      return { ok: true as const, value: url.toString() };
    } catch {
      return { ok: false as const, error: "Enter a full URL starting with https:// or http://" };
    }
  }, [baseUrl, source, medium, campaign, content]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[
          ["Destination URL", baseUrl, setBaseUrl, "utm-base"],
          ["Campaign source (utm_source)", source, setSource, "utm-src"],
          ["Campaign medium (utm_medium)", medium, setMedium, "utm-med"],
          ["Campaign name (utm_campaign)", campaign, setCampaign, "utm-cmp"],
          ["Content variant (utm_content)", content, setContent, "utm-cnt"],
        ].map(([label, val, setter, id]) => (
          <div key={String(id)} className={id === "utm-base" ? "sm:col-span-2" : ""}>
            <label htmlFor={String(id)} className="block text-xs font-semibold text-[var(--fg-muted)]">
              {String(label)}
            </label>
            <input
              id={String(id)}
              type="text"
              value={String(val)}
              onChange={(e) =>
                (setter as React.Dispatch<React.SetStateAction<string>>)(e.target.value)
              }
              className="mt-1.5 min-h-[42px] w-full rounded-full bg-[var(--bg-soft)] px-4 text-sm text-[var(--fg-primary)]"
            />
          </div>
        ))}
      </div>

      <div className="rounded-3xl bg-[var(--bg-forest)] p-6 text-[var(--fg-on-forest)]">
        <span className="text-xs text-[var(--fg-on-forest-muted)]">Generated campaign URL</span>
        <p className="font-mono-tech mt-2 break-all text-sm font-semibold text-[var(--accent-lime)]">
          {result.ok ? result.value : result.error}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!result.ok}
            onClick={async () => {
              if (!result.ok) return;
              await navigator.clipboard.writeText(result.value);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
            className="btn-lime inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold disabled:opacity-45"
          >
            <Copy size={14} />
            <span>{copied ? "Copied link" : "Copy UTM link"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setBaseUrl("https://spurframe.local/launch");
              setSource("newsletter");
              setMedium("email");
              setCampaign("spring_release");
              setContent("");
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-forest-deep)] px-4 py-2 text-xs font-semibold text-[var(--fg-on-forest)]"
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
}
