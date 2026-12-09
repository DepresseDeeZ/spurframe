"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowRight, ChevronLeft, ChevronRight, MoveHorizontal } from "lucide-react";
import { ToolLink } from "@/components/tools/ToolLink";

gsap.registerPlugin(useGSAP);

export function CollageCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [splitPct, setSplitPct] = useState(54);
  const [sheetSpread, setSheetSpread] = useState(65);
  const [contrastPreset, setContrastPreset] = useState(0);

  const contrastCombos = [
    { name: "Forest + Lime", bg: "#0A291C", fg: "#C8FA46", ratio: "12.8:1" },
    { name: "Coral + Espresso", bg: "#FF7864", fg: "#181513", ratio: "7.0:1" },
    { name: "Teal + Studio Ivory", bg: "#146B74", fg: "#FCFAF6", ratio: "5.95:1" },
  ];
  const combo = contrastCombos[contrastPreset];

  function scrollCarousel(direction: number) {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * 360, behavior: "smooth" });
  }

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".collage-card", {
          y: 26,
          autoAlpha: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform",
        });
      });
    },
    { scope: trackRef },
  );

  return (
    <section
      aria-labelledby="collage-heading"
      className="relative overflow-hidden bg-[var(--bg-soft)] py-20 sm:py-24"
    >
      {/* Top Organic Wave entering from canvas */}
      <svg
        viewBox="0 0 1440 60"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-px h-8 w-full sm:h-14"
      >
        <path d="M0,0 L1440,0 L1440,28 Q720,64 0,28 Z" fill="var(--bg-canvas)" />
      </svg>

      <div className="mx-auto max-w-6xl px-5 pt-4 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="collage-heading"
              className="font-display text-4xl font-bold text-[var(--fg-primary)] sm:text-5xl"
            >
              Interactive visual workflows
            </h2>
            <p className="mt-2 max-w-[56ch] text-base text-[var(--fg-muted)]">
              Scrub sliders, switch live swatches, or slide through tactile tool cards before you open a workbench.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollCarousel(-1)}
              aria-label="Scroll workflow collage left"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-sm transition-transform hover:scale-105"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel(1)}
              aria-label="Scroll workflow collage right"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--bg-forest)] text-[var(--fg-on-forest)] shadow-sm transition-transform hover:scale-105"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Overlapping tilted kinetic collage strip */}
        <div
          ref={trackRef}
          className="flex snap-x snap-mandatory gap-6 overflow-x-auto pb-6 pt-3 [-ms-overflow-style:none] [scrollbar-width:none]"
        >
          {/* Collage Card 1: Before / After Image Split Slider */}
          <article className="collage-card swatch-espresso flex w-[320px] shrink-0 snap-start -rotate-1 flex-col justify-between rounded-[2.2rem] p-6 transition-transform duration-300 hover:rotate-0 sm:w-[360px]">
            <div>
              <div className="flex items-center justify-between text-xs opacity-80">
                <span>Split comparator</span>
                <span className="font-mono-tech text-[var(--accent-lime)]">{splitPct}%</span>
              </div>
              <h3 className="font-display mt-2 text-2xl font-bold">Image compress slider</h3>
            </div>

            {/* Interactive SVG vector artboard split preview (no static still photo) */}
            <div className="relative my-5 h-40 overflow-hidden rounded-3xl bg-[var(--bg-forest)]">
              {/* Compressed crisp layer */}
              <svg viewBox="0 0 300 160" className="h-full w-full" aria-hidden="true">
                <rect width="300" height="160" fill="#146B74" />
                <circle cx="96" cy="76" r="46" fill="#C8FA46" />
                <circle cx="204" cy="96" r="56" fill="#FF7864" />
              </svg>
              {/* Raw comparison half clipped to slider */}
              <div
                style={{ width: `${splitPct}%` }}
                className="absolute inset-y-0 left-0 overflow-hidden border-r-2 border-[var(--accent-lime)]"
              >
                <svg viewBox="0 0 300 160" className="h-full w-[312px] max-w-none" aria-hidden="true">
                  <rect width="300" height="160" fill="#0A291C" />
                  <circle cx="96" cy="76" r="46" fill="#86DC54" />
                  <circle cx="204" cy="96" r="56" fill="#1B66CA" />
                </svg>
              </div>
              <div
                style={{ left: `${splitPct}%` }}
                className="pointer-events-none absolute top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--accent-lime)] text-[var(--accent-lime-ink)]"
              >
                <MoveHorizontal size={14} />
              </div>
            </div>

            <div className="space-y-3">
              <input
                type="range"
                min={10}
                max={90}
                value={splitPct}
                onChange={(e) => setSplitPct(Number(e.target.value))}
                aria-label="Comparison split percentage"
                className="morph-range w-full"
              />
              <ToolLink
                href="/tools/compress-image"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-lime)] hover:underline"
              >
                <span>Open Image Compress</span>
                <ArrowRight size={14} aria-hidden="true" />
              </ToolLink>
            </div>
          </article>

          {/* Collage Card 2: Interactive Swatch Contrast Preview */}
          <article className="collage-card studio-card flex w-[320px] shrink-0 snap-start rotate-1 flex-col justify-between p-6 transition-transform duration-300 hover:rotate-0 sm:w-[350px]">
            <div>
              <span className="text-xs font-medium text-[var(--fg-muted)]">Live ratio preview</span>
              <h3 className="font-display mt-2 text-2xl font-bold text-[var(--fg-primary)]">
                Palette & WCAG Audit
              </h3>
            </div>

            <div
              style={{ backgroundColor: combo.bg, color: combo.fg }}
              className="my-5 rounded-3xl p-5 transition-colors duration-300"
            >
              <span className="font-mono-tech text-xs opacity-90">{combo.name}</span>
              <p className="font-display mt-2 text-4xl font-extrabold">{combo.ratio}</p>
              <p className="mt-1 text-xs opacity-90">AAA normal readability verified</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {contrastCombos.map((preset, i) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => setContrastPreset(i)}
                    aria-label={`Preview ${preset.name}`}
                    style={{ backgroundColor: preset.bg }}
                    className={`h-7 w-7 rounded-full border-2 ${
                      i === contrastPreset ? "border-[var(--accent-azure)] scale-110" : "border-transparent"
                    }`}
                  />
                ))}
              </div>
              <ToolLink
                href="/tools/contrast-checker"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent-azure)] hover:underline"
              >
                <span>Test colors</span>
                <ArrowRight size={14} aria-hidden="true" />
              </ToolLink>
            </div>
          </article>

          {/* Collage Card 3: Fanned PDF Layer Slider */}
          <article className="collage-card swatch-meadow flex w-[320px] shrink-0 snap-start -rotate-1 flex-col justify-between rounded-[2.2rem] p-6 transition-transform duration-300 hover:rotate-0 sm:w-[350px]">
            <div>
              <div className="flex items-center justify-between text-xs opacity-80">
                <span>Layer spread</span>
                <span className="font-mono-tech">{sheetSpread}%</span>
              </div>
              <h3 className="font-display mt-2 text-2xl font-bold">PDF sheet stacker</h3>
            </div>

            <div className="relative my-5 flex h-40 items-center justify-center" aria-hidden="true">
              {[0, 1, 2].map((sheet) => (
                <div
                  key={sheet}
                  style={{
                    transform: `translateX(${(sheet - 1) * (sheetSpread * 0.36)}px) rotate(${
                      (sheet - 1) * (sheetSpread * 0.14)
                    }deg)`,
                  }}
                  className="absolute flex h-28 w-24 items-end rounded-2xl bg-[var(--bg-surface)] p-3 text-[var(--fg-primary)] shadow-md transition-transform duration-150"
                >
                  <span className="font-mono-tech text-[11px] font-bold">0{sheet + 1}.pdf</span>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <input
                type="range"
                min={15}
                max={100}
                value={sheetSpread}
                onChange={(e) => setSheetSpread(Number(e.target.value))}
                aria-label="Adjust PDF sheet fan spread"
                className="morph-range w-full"
              />
              <ToolLink
                href="/tools/merge-pdf"
                className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
              >
                <span>Open PDF Merge</span>
                <ArrowRight size={14} aria-hidden="true" />
              </ToolLink>
            </div>
          </article>

          {/* Collage Card 4: Video & 4K Local Link Companion */}
          <article className="collage-card swatch-teal flex w-[320px] shrink-0 snap-start rotate-1 flex-col justify-between rounded-[2.2rem] p-6 transition-transform duration-300 hover:rotate-0 sm:w-[350px]">
            <div>
              <span className="text-xs font-semibold">Media + Local Companion</span>
              <h3 className="font-display mt-2 text-2xl font-bold">Video & 4K Link Studio</h3>
            </div>

            <div className="my-5 flex flex-wrap gap-2">
              {["480p", "720p", "1080p", "1440p", "4K UHD", "MP3"].map((res) => (
                <span
                  key={res}
                  className="font-mono-tech rounded-full bg-[var(--bg-forest-deep)] px-3 py-1 text-xs font-medium text-[var(--accent-lime)]"
                >
                  {res}
                </span>
              ))}
            </div>

            <div className="space-y-3">
              <p className="text-xs leading-relaxed">
                Inspect MP4/MKV metadata right in your browser, or run Link Studio locally for Facebook, Reddit, TikTok, and 4K streams.
              </p>
              <ToolLink
                href="/link-studio"
                className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
              >
                <span>Open Link Studio 4K</span>
                <ArrowRight size={14} aria-hidden="true" />
              </ToolLink>
            </div>
          </article>
        </div>
      </div>

      {/* Bottom Curved Wave returning to canvas */}
      <svg
        viewBox="0 0 1440 60"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-px h-8 w-full sm:h-14"
      >
        <path d="M0,26 Q720,-8 1440,26 L1440,60 L0,60 Z" fill="var(--bg-canvas)" />
      </svg>
    </section>
  );
}
