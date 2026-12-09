"use client";

import React, { useMemo, useRef, useState } from "react";
import { Check, Copy, Download, RotateCcw, Upload } from "lucide-react";
import { computeLineDiff } from "@/lib/tools/developer-utils";
import {
  cleanTextLines,
  convertExtendedCase,
  countDetailedText,
  extractMarkdownLinks,
  extractMarkdownToc,
  extractPatterns,
  findDuplicateWords,
  findRepeatedPhrases,
  htmlToMarkdown,
  markdownToHtmlSafe,
  normalizeFancyToPlain,
  redactSensitiveText,
  styleUnicodeText,
  type ExtendedCaseMode,
  type FancyStyle,
} from "@/lib/tools/text-utils";

const SAMPLE_MD = `# SPURFRAME Studio Guide

Everything runs **locally in memory** with *zero server uploads*.

## Core Capabilities
- Instant Markdown formatting and HTML export
- Automatic table-of-contents extraction
- Inspect links cleanly via [SPURFRAME Tools](https://spurframe.dev/tools)

\`\`\`ts
export const localOnly = true;
\`\`\``;

const SAMPLE_PROSE = [
  "SPURFRAME turns everyday browser chores into kinetic studio instruments.",
  "Reach us at hello@spurframe.dev or test #design-systems with @studio_lead.",
  "Call +1 (555) 234-8910 or visit https://spurframe.dev/data for offline tables.",
  "Repeated words and clean lines: browser chores, studio instruments, browser chores.",
].join("\n");

export function TextWorkbenchTool({ slug }: { slug: string }) {
  const [input, setInput] = useState(() => {
    if (slug.startsWith("markdown-")) return SAMPLE_MD;
    if (slug === "html-to-markdown") return "<h1>SPURFRAME</h1><p>Build <strong>private</strong> local tools.</p><ul><li>Zero upload</li></ul>";
    if (slug === "strip-html-tags") return "<article><h2>Clean Text</h2><p>Strip <em>all</em> tags cleanly.</p></article>";
    return SAMPLE_PROSE;
  });
  const [secondary, setSecondary] = useState(() =>
    slug === "markdown-diff" || slug === "text-diff"
      ? `${SAMPLE_PROSE}\nExtra verified line inside diff comparison.`
      : slug === "find-replace"
        ? "browser"
        : "",
  );
  const [replaceWith, setReplaceWith] = useState("local");
  const [useRegex, setUseRegex] = useState(false);
  const [copied, setCopied] = useState(false);

  // Cleaner & case & lorem options
  const [caseMode, setCaseMode] = useState<ExtendedCaseMode>(() => {
    if (slug === "camel-case") return "camel";
    if (slug === "pascal-case") return "pascal";
    if (slug === "snake-case") return "snake";
    if (slug === "kebab-case") return "kebab";
    if (slug === "constant-case") return "constant";
    if (slug === "dot-case") return "dot";
    if (slug === "path-case") return "path";
    if (slug === "lowercase") return "lower";
    if (slug === "uppercase") return "upper";
    if (slug === "title-case") return "title";
    if (slug === "sentence-case") return "sentence";
    if (slug === "slug-generator") return "slug";
    return "camel";
  });
  const [fancyStyle, setFancyStyle] = useState<FancyStyle>(() => {
    if (slug === "bold-text-generator") return "bold";
    if (slug === "italic-text-generator") return "italic";
    if (slug === "cursive-text-generator") return "cursive";
    if (slug === "strikethrough-text") return "strikethrough";
    if (slug === "upside-down-text") return "upside-down";
    if (slug === "small-caps-text") return "small-caps";
    if (slug === "bubble-text") return "bubble";
    return "bold";
  });

  // Image to ASCII state
  const asciiInputRef = useRef<HTMLInputElement>(null);
  const [asciiArt, setAsciiArt] = useState("");
  const [asciiWidth, setAsciiWidth] = useState(72);

  const metrics = useMemo(() => countDetailedText(input), [input]);

  const output = useMemo(() => {
    if (slug === "case-converter" || slug === "camel-case" || slug === "pascal-case" || slug === "snake-case" || slug === "kebab-case" || slug === "constant-case" || slug === "dot-case" || slug === "path-case" || slug === "lowercase" || slug === "uppercase" || slug === "title-case" || slug === "sentence-case" || slug === "slug-generator") {
      return convertExtendedCase(input, caseMode);
    }
    if (slug === "text-cleaner") {
      return cleanTextLines(input, { trimLines: true, collapseSpaces: true, removeEmpty: true, dedupe: true });
    }
    if (slug === "remove-duplicate-lines") return cleanTextLines(input, { dedupe: true });
    if (slug === "sort-lines") return cleanTextLines(input, { sort: "asc" });
    if (slug === "reverse-lines") return cleanTextLines(input, { reverse: true });
    if (slug === "remove-empty-lines") return cleanTextLines(input, { removeEmpty: true });
    if (slug === "shuffle-lines") return cleanTextLines(input, { shuffle: true });
    if (slug === "trim-whitespace") return cleanTextLines(input, { trimLines: true });
    if (slug === "remove-extra-spaces") return cleanTextLines(input, { collapseSpaces: true });
    if (slug === "line-numbers") return cleanTextLines(input, { numberLines: true });
    if (slug === "strip-html-tags") return cleanTextLines(input, { stripHtml: true });
    if (slug === "smart-quotes") return cleanTextLines(input, { smartQuotes: "to-curly" });
    if (slug === "whitespace-visualizer") {
      return input.replace(/ /g, "·").replace(/\t/g, "→   ").replace(/\n/g, "↵\n");
    }
    if (slug === "find-replace") {
      try {
        if (!secondary) return input;
        const re = useRegex ? new RegExp(secondary, "g") : new RegExp(secondary.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
        return input.replace(re, replaceWith);
      } catch {
        return "Invalid regex pattern.";
      }
    }
    if (slug === "extract-urls") return extractPatterns(input, "urls").join("\n") || "No URLs found.";
    if (slug === "extract-emails") return extractPatterns(input, "emails").join("\n") || "No emails found.";
    if (slug === "extract-hashtags") return extractPatterns(input, "hashtags").join("\n") || "No hashtags found.";
    if (slug === "extract-mentions") return extractPatterns(input, "mentions").join("\n") || "No @mentions found.";
    if (slug === "extract-numbers") return extractPatterns(input, "numbers").join("\n") || "No numbers found.";
    if (slug === "extract-phone-numbers") return extractPatterns(input, "phones").join("\n") || "No phone numbers found.";
    if (slug === "duplicate-word-finder") {
      const list = findDuplicateWords(input);
      return list.length ? list.map((d) => `${d.token}: ${d.count}x`).join("\n") : "No repeated words.";
    }
    if (slug === "repeated-phrase-finder") {
      const list = findRepeatedPhrases(input, 2);
      return list.length ? list.map((p) => `${p.phrase}: ${p.count}x`).join("\n") : "No repeated 2-word phrases.";
    }
    if (slug === "text-redactor") {
      return redactSensitiveText(input, { emails: true, phones: true, ips: true, cards: true });
    }
    if (slug === "markdown-to-html") return markdownToHtmlSafe(input);
    if (slug === "html-to-markdown") return htmlToMarkdown(input);
    if (slug === "markdown-toc") return extractMarkdownToc(input) || "No headings found.";
    if (slug === "markdown-link-extractor") {
      const links = extractMarkdownLinks(input);
      return links.length ? links.map((l) => `${l.text} -> ${l.url}`).join("\n") : "No Markdown links found.";
    }
    if (slug === "markdown-formatter") {
      return input.replace(/\r\n/g, "\n").replace(/^(#{1,6})([^\s#])/gm, "$1 $2").replace(/\n{3,}/g, "\n\n").trim();
    }
    if (slug === "fancy-text-generator" || slug === "bold-text-generator" || slug === "italic-text-generator" || slug === "cursive-text-generator" || slug === "strikethrough-text" || slug === "upside-down-text" || slug === "small-caps-text" || slug === "bubble-text") {
      return styleUnicodeText(input, fancyStyle);
    }
    if (slug === "fancy-to-plain-text") return normalizeFancyToPlain(input);
    return input;
  }, [slug, input, secondary, replaceWith, useRegex, caseMode, fancyStyle]);

  async function copyOutput(text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function downloadTxt(text: string, ext = "txt") {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Dedicated: Image to ASCII
  if (slug === "image-to-ascii") {
    async function convertImageFile(file: File) {
      const ramp = "@%#*+=-:. ";
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.src = url;
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
      const w = asciiWidth;
      const h = Math.max(12, Math.round((img.height / Math.max(1, img.width)) * w * 0.5));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, w, h);
      const { data } = ctx.getImageData(0, 0, w, h);
      const lines: string[] = [];
      for (let y = 0; y < h; y++) {
        let row = "";
        for (let x = 0; x < w; x++) {
          const idx = (y * w + x) * 4;
          const lum = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255;
          row += ramp[Math.min(ramp.length - 1, Math.floor((1 - lum) * (ramp.length - 1)))];
        }
        lines.push(row);
      }
      URL.revokeObjectURL(url);
      setAsciiArt(lines.join("\n"));
    }

    return (
      <div className="space-y-4">
        <input ref={asciiInputRef} type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void convertImageFile(f); }} />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => asciiInputRef.current?.click()} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
            <Upload size={14} /> <span>Choose image</span>
          </button>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <span>Width ({asciiWidth} chars)</span>
            <input type="range" min={36} max={120} value={asciiWidth} onChange={(e) => setAsciiWidth(Number(e.target.value))} />
          </label>
          {asciiArt && (
            <button type="button" onClick={() => void copyOutput(asciiArt)} className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
              {copied ? "Copied" : "Copy ASCII"}
            </button>
          )}
        </div>
        <pre className="font-mono-tech overflow-auto rounded-3xl bg-[var(--bg-soft)] p-5 text-[10px] leading-[1.15]">
          {asciiArt || "Upload a PNG, JPEG, or WebP image to generate crisp monochrome ASCII art locally."}
        </pre>
      </div>
    );
  }

  // Dedicated: Text / Markdown Diff
  if (slug === "text-diff" || slug === "markdown-diff") {
    const diff = computeLineDiff(input, secondary);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <textarea rows={7} value={input} onChange={(e) => setInput(e.target.value)} aria-label="Original document" className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-4 text-xs" />
          <textarea rows={7} value={secondary} onChange={(e) => setSecondary(e.target.value)} aria-label="Updated document" className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-4 text-xs" />
        </div>
        <div className="rounded-3xl bg-[var(--bg-soft)] p-4 font-mono-tech text-xs">
          {diff.map((row, idx) => (
            <div key={idx} className={`rounded px-3 py-1 ${row.type === "add" ? "bg-emerald-500/20" : row.type === "remove" ? "bg-rose-500/20" : ""}`}>
              {row.type === "add" ? "+ " : row.type === "remove" ? "- " : "  "}
              {row.line}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Dedicated: Live Markdown Editor / Preview
  if (slug === "markdown-editor" || slug === "markdown-preview") {
    const html = markdownToHtmlSafe(input);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={() => void copyOutput(html)} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
            {copied ? <Check size={14} /> : <Copy size={14} />} <span>{copied ? "Copied HTML" : "Copy HTML"}</span>
          </button>
          <button type="button" onClick={() => downloadTxt(input, "md")} className="rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
            Download .md
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <textarea rows={11} value={input} onChange={(e) => setInput(e.target.value)} aria-label="Markdown source" className="font-mono-tech w-full rounded-3xl bg-[var(--bg-soft)] p-5 text-xs" />
          <div className="prose prose-sm max-w-none rounded-3xl bg-[var(--bg-soft)] p-5 text-sm text-[var(--fg-ink)]" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </div>
    );
  }

  // Counters / Analyzers
  const isAnalyzer = ["text-analyzer", "word-counter", "character-counter", "sentence-counter", "paragraph-counter", "line-counter", "reading-time"].includes(slug);
  const showCasePills = slug === "case-converter" || ["camel-case", "pascal-case", "snake-case", "kebab-case", "constant-case", "dot-case", "path-case", "lowercase", "uppercase", "title-case", "sentence-case", "slug-generator"].includes(slug);
  const showFancyPills = ["fancy-text-generator", "bold-text-generator", "italic-text-generator", "cursive-text-generator", "strikethrough-text", "upside-down-text", "small-caps-text", "bubble-text"].includes(slug);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {showCasePills &&
            (["camel", "pascal", "snake", "kebab", "constant", "dot", "path", "lower", "upper", "title", "sentence", "slug"] as ExtendedCaseMode[]).map((m) => (
              <button key={m} type="button" onClick={() => setCaseMode(m)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${caseMode === m ? "tab-active-pill" : "bg-[var(--bg-soft)]"}`}>
                {m}
              </button>
            ))}
          {showFancyPills &&
            (["bold", "italic", "cursive", "double-struck", "bubble", "small-caps", "strikethrough", "upside-down"] as FancyStyle[]).map((st) => (
              <button key={st} type="button" onClick={() => setFancyStyle(st)} className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${fancyStyle === st ? "tab-active-pill" : "bg-[var(--bg-soft)]"}`}>
                {st}
              </button>
            ))}
          {!showCasePills && !showFancyPills && (
            <button type="button" onClick={() => setInput("")} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs">
              <RotateCcw size={13} /> <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => void copyOutput(isAnalyzer ? input : output)} className="btn-forest inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
            {copied ? <Check size={14} /> : <Copy size={14} />} <span>{copied ? "Copied" : "Copy output"}</span>
          </button>
          <button type="button" onClick={() => downloadTxt(isAnalyzer ? input : output)} className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs font-semibold">
            <Download size={14} /> <span>Download</span>
          </button>
        </div>
      </div>

      {slug === "find-replace" && (
        <div className="flex flex-wrap items-center gap-2">
          <input value={secondary} onChange={(e) => setSecondary(e.target.value)} placeholder="Find…" aria-label="Search query" className="min-w-[160px] flex-1 rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs" />
          <input value={replaceWith} onChange={(e) => setReplaceWith(e.target.value)} placeholder="Replace with…" aria-label="Replacement text" className="min-w-[160px] flex-1 rounded-full bg-[var(--bg-soft)] px-4 py-2 text-xs" />
          <label className="flex items-center gap-1.5 text-xs font-semibold">
            <input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} className="accent-studio-control" />
            <span>Regex</span>
          </label>
        </div>
      )}

      {isAnalyzer ? (
        <>
          <textarea rows={7} value={input} onChange={(e) => setInput(e.target.value)} aria-label="Text analyzer input" className="w-full rounded-3xl bg-[var(--bg-soft)] p-5 text-sm text-[var(--fg-ink)]" />
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {[
              ["Words", metrics.words],
              ["Chars", metrics.chars],
              ["No spaces", metrics.charsNoSpaces],
              ["Sentences", metrics.sentences],
              ["Paragraphs", metrics.paragraphs],
              ["Lines", metrics.lines],
              ["Read min", `${metrics.readingMinutes}m`],
              ["Speak min", `${metrics.speakingMinutes}m`],
            ].map(([label, val]) => (
              <div key={String(label)} className="rounded-2xl bg-[var(--bg-soft)] p-3.5">
                <dt className="text-[11px] text-[var(--fg-muted)]">{label}</dt>
                <dd className="font-mono-tech mt-1 text-lg font-bold text-[var(--fg-primary)]">{val}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <textarea rows={8} value={input} onChange={(e) => setInput(e.target.value)} aria-label="Text input" className="w-full rounded-3xl bg-[var(--bg-soft)] p-5 text-sm text-[var(--fg-ink)]" />
          <pre className="font-mono-tech min-h-[210px] overflow-auto whitespace-pre-wrap break-words rounded-3xl bg-[var(--bg-soft)] p-5 text-xs text-[var(--fg-ink)]">
            {output}
          </pre>
        </div>
      )}
    </div>
  );
}
