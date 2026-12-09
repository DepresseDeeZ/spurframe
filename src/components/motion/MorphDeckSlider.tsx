"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { ToolLink } from "@/components/tools/ToolLink";
import { TOOLS } from "@/lib/tools/registry";
import { RadialPill } from "./RadialPill";

gsap.registerPlugin(useGSAP, ScrollTrigger, MorphSVGPlugin);

const SWATCH_CLASSES = [
  "swatch-coral",
  "swatch-meadow",
  "swatch-teal",
  "swatch-azure",
  "swatch-mist",
  "swatch-espresso",
];

const TILTS = [-1.4, 1.2, -1.1, 1.4, -0.9, 1.1];

// 6 distinct SVG silhouettes smoothly morphed via GSAP MorphSVGPlugin
const MORPH_PATHS = [
  // Organic 4-petal shutter (Image Compress)
  "M120,24 C155,24 196,65 196,120 C196,175 155,216 120,216 C85,216 44,175 44,120 C44,65 85,24 120,24 Z",
  // Fanned ribbon card (PDF Merge)
  "M46,56 C76,34 164,34 194,56 C210,88 210,152 194,184 C164,206 76,206 46,184 C30,152 30,88 46,56 Z",
  // Starburst crest (JSON Formatter)
  "M120,20 L148,72 L206,68 L174,118 L212,164 L152,174 L120,220 L88,174 L28,164 L66,118 L34,68 L92,72 Z",
  // Shield facet (JWT Decoder)
  "M120,26 L200,58 C202,126 174,184 120,214 C66,184 38,126 40,58 Z",
  // Smooth infinity wave / pebble (Contrast Checker)
  "M36,120 C36,64 78,36 120,62 C162,88 204,58 204,120 C204,176 162,204 120,178 C78,152 36,182 36,120 Z",
  // Soft rounded matrix diamond (QR Generator)
  "M120,24 L216,120 L120,216 L24,120 Z",
];

const MORPH_ACCENTS = [
  "var(--accent-coral)",
  "var(--accent-meadow)",
  "var(--accent-lime)",
  "var(--accent-azure)",
  "var(--accent-coral)",
  "var(--accent-lime)",
];

const FEATURED_SLUGS = [
  "video-downloader",
  "compress-image",
  "merge-pdf",
  "contrast-checker",
  "json-formatter",
  "password-generator",
];

const DECK_TOOLS = FEATURED_SLUGS.map((slug) => TOOLS.find((t) => t.slug === slug)).filter(
  (t): t is (typeof TOOLS)[number] => Boolean(t),
);

export function MorphDeckSlider() {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const domeRef = useRef<HTMLDivElement>(null);
  const cardsColRef = useRef<HTMLDivElement>(null);
  const morphShapeRef = useRef<SVGPathElement>(null);
  const [sliderValue, setSliderValue] = useState(0);
  const [activeIdx, setActiveIdx] = useState(0);

  const activeTool = DECK_TOOLS[activeIdx] ?? DECK_TOOLS[0];

  function selectStage(index: number) {
    const safeIdx = ((index % DECK_TOOLS.length) + DECK_TOOLS.length) % DECK_TOOLS.length;
    setActiveIdx(safeIdx);
    setSliderValue(Math.round((safeIdx / (DECK_TOOLS.length - 1)) * 100));
  }

  function handleSliderChange(raw: number) {
    setSliderValue(raw);
    const mapped = Math.min(
      DECK_TOOLS.length - 1,
      Math.max(0, Math.round((raw / 100) * (DECK_TOOLS.length - 1))),
    );
    if (mapped !== activeIdx) {
      setActiveIdx(mapped);
    }
  }

  // Smooth MorphSVG transition whenever activeIdx changes
  useGSAP(
    () => {
      const pathEl = morphShapeRef.current;
      if (!pathEl) return;
      const targetShape = MORPH_PATHS[activeIdx % MORPH_PATHS.length];
      const targetFill = MORPH_ACCENTS[activeIdx % MORPH_ACCENTS.length];
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (reduced) {
        gsap.set(pathEl, { attr: { d: targetShape }, fill: targetFill });
        return;
      }

      gsap.to(pathEl, {
        duration: 0.65,
        ease: "power3.inOut",
        morphSVG: { shape: targetShape, type: "rotational" },
        fill: targetFill,
      });
    },
    { dependencies: [activeIdx], scope: sectionRef },
  );

  // Scroll-triggered entrance + desktop scrubbed card/slider sync
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const deckCards = gsap.utils.toArray<HTMLElement>(".pepite-deck-card", sectionRef.current);
        gsap.set(deckCards, { y: 28, autoAlpha: 0 });
        ScrollTrigger.batch(deckCards, {
          start: "top 88%",
          once: true,
          onEnter: (batch) => {
            gsap.to(batch, {
              y: 0,
              autoAlpha: 1,
              duration: 0.62,
              stagger: 0.08,
              ease: "power3.out",
            });
          },
        });
      });

      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const gridEl = gridRef.current;
        const domeEl = domeRef.current;
        const cardsCol = cardsColRef.current;
        if (!cardsCol) return;

        if (gridEl && domeEl) {
          ScrollTrigger.create({
            trigger: gridEl,
            start: "top 96px",
            end: () => `+=${Math.max(0, gridEl.offsetHeight - domeEl.offsetHeight)}`,
            pin: domeEl,
            pinSpacing: false,
            invalidateOnRefresh: true,
          });
        }

        ScrollTrigger.create({
          trigger: cardsCol,
          start: "top 68%",
          end: "bottom 42%",
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const pct = Math.round(self.progress * 100);
            const nextIdx = Math.min(
              DECK_TOOLS.length - 1,
              Math.max(0, Math.round(self.progress * (DECK_TOOLS.length - 1))),
            );
            setSliderValue(pct);
            setActiveIdx((prev) => (prev === nextIdx ? prev : nextIdx));
          },
        });

        const refreshId = window.setTimeout(() => ScrollTrigger.refresh(true), 180);
        return () => window.clearTimeout(refreshId);
      });
    },
    { scope: sectionRef },
  );

  // Sync active card & slider cleanly even on programmatic scroll or ticker inside ScrollSmoother
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    let rafId = 0;
    let lastTop = Number.NaN;

    const syncFromViewport = () => {
      rafId = 0;
      if (!mq.matches || !cardsColRef.current) return;
      const rect = cardsColRef.current.getBoundingClientRect();
      if (!Number.isNaN(lastTop) && Math.abs(rect.top - lastTop) < 2) return;
      lastTop = rect.top;
      const vh = window.innerHeight || 800;
      const startY = vh * 0.68;
      const endY = vh * 0.42;
      const travel = Math.max(1, rect.height + (startY - endY));
      const elapsed = startY - rect.top;
      if (elapsed < 0 || elapsed > travel) return;
      const p = Math.min(1, Math.max(0, elapsed / travel));
      const pct = Math.round(p * 100);
      const nextIdx = Math.min(
        DECK_TOOLS.length - 1,
        Math.max(0, Math.round(p * (DECK_TOOLS.length - 1))),
      );
      setSliderValue((prev) => (prev === pct ? prev : pct));
      setActiveIdx((prev) => (prev === nextIdx ? prev : nextIdx));
    };

    const scheduleSync = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncFromViewport);
    };

    window.addEventListener("scroll", scheduleSync, { passive: true });
    gsap.ticker.add(scheduleSync);
    return () => {
      window.removeEventListener("scroll", scheduleSync);
      gsap.ticker.remove(scheduleSync);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      id="studio-section"
      data-studio-section
      ref={sectionRef}
      aria-labelledby="morph-studio-heading"
      className="mx-auto my-20 max-w-6xl px-5 sm:my-24 sm:px-8"
    >
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2
            id="morph-studio-heading"
            className="font-display text-4xl font-bold text-[var(--fg-primary)] sm:text-5xl"
          >
            {TOOLS.length} live studio tools
          </h2>
          <p className="mt-2 max-w-[58ch] text-base text-[var(--fg-muted)]">
            Drag the morph slider across featured instruments, including built-in 4K Link Studio, or open all {TOOLS.length} tools across every category.
          </p>
        </div>

        <RadialPill href="/tools" variant="outline">
          <span>Browse all {TOOLS.length} tools</span>
          <ArrowRight size={15} aria-hidden="true" />
        </RadialPill>
      </div>

      <div ref={gridRef} className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
        {/* Sticky / Pinned Left Espresso Morph Dome (Pepite signature showcase) */}
        <div
          ref={domeRef}
          className="rounded-[2.4rem] bg-[var(--bg-espresso)] p-6 text-[var(--fg-on-espresso)] sm:p-8"
        >
          <div className="flex items-center justify-between gap-4">
            <span className="font-mono-tech text-xs font-semibold text-[var(--accent-lime)]">
              Instrument 0{activeIdx + 1} / 0{DECK_TOOLS.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => selectStage(activeIdx - 1)}
                aria-label="Previous tool instrument"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-forest-subtle)] transition-colors hover:bg-[var(--accent-lime)] hover:text-[var(--accent-lime-ink)]"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => selectStage(activeIdx + 1)}
                aria-label="Next tool instrument"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-forest-subtle)] transition-colors hover:bg-[var(--accent-lime)] hover:text-[var(--accent-lime-ink)]"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Live MorphSVG Canvas */}
          <div className="my-6 flex items-center justify-center rounded-[2rem] bg-[var(--bg-forest-deep)] py-6">
            <svg
              viewBox="0 0 240 240"
              className="h-44 w-44 sm:h-52 sm:w-52"
              aria-hidden="true"
            >
              <circle
                cx="120"
                cy="120"
                r="102"
                fill="none"
                stroke="var(--border-forest-subtle)"
                strokeDasharray="4 8"
                strokeWidth="1"
              />
              <path ref={morphShapeRef} d={MORPH_PATHS[0]} fill={MORPH_ACCENTS[0]} />
            </svg>
          </div>

          {/* Tactile Morph Range Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--fg-on-forest-muted)]">
              <label htmlFor="morph-instrument-slider" className="font-medium">
                Morph slider
              </label>
              <span className="font-mono-tech text-[var(--accent-lime)]">{sliderValue}%</span>
            </div>
            <input
              id="morph-instrument-slider"
              type="range"
              min={0}
              max={100}
              value={sliderValue}
              onChange={(e) => handleSliderChange(Number(e.target.value))}
              className="morph-range w-full"
            />
          </div>

          <div className="mt-6">
            <h3 className="font-display text-3xl font-bold">{activeTool.name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--fg-on-forest-muted)]">
              {activeTool.description}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <RadialPill href={`/tools/${activeTool.slug}`} variant="lime">
                <span>Launch {activeTool.name}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </RadialPill>
            </div>
          </div>
        </div>

        {/* Right Column: Pepite-style Staggered Tilted Color Cards */}
        <div ref={cardsColRef} className="space-y-5">
          {DECK_TOOLS.map((tool, i) => {
            const swatch = SWATCH_CLASSES[i % SWATCH_CLASSES.length];
            const tilt = TILTS[i % TILTS.length];
            const isActive = i === activeIdx;

            return (
              <div
                key={tool.slug}
                onMouseEnter={() => selectStage(i)}
                style={{ transform: `rotate(${isActive ? 0 : tilt}deg)` }}
                className={`pepite-deck-card cursor-pointer rounded-[2.2rem] p-6 transition-transform duration-300 hover:rotate-0 hover:scale-[1.015] sm:p-7 ${swatch} ${
                  isActive ? "ring-4 ring-[var(--accent-lime)]" : ""
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => selectStage(i)}
                    className="flex-1 text-left"
                  >
                    <h3 className="font-display text-2xl font-bold sm:text-3xl">
                      {tool.name}
                    </h3>
                    <p className="mt-2 max-w-[46ch] text-sm leading-relaxed">
                      {tool.description}
                    </p>
                  </button>

                  <ToolLink
                    href={`/tools/${tool.slug}`}
                    className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--bg-forest)] px-4 py-2 text-xs font-semibold text-[var(--fg-on-forest)] transition-transform hover:scale-105"
                  >
                    <span>Open</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </ToolLink>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
