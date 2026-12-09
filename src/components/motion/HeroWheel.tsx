"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { ToolLink } from "@/components/tools/ToolLink";
import { RadialPill } from "./RadialPill";

gsap.registerPlugin(useGSAP);

interface WheelCard {
  id: string;
  label: string;
  metric: string;
  href: string;
  surfaceClass: string;
  tiltDeg: number;
  kind: "ascii" | "compress" | "pdf" | "contrast" | "jwt" | "qr";
}

const WHEEL_CARDS: WheelCard[] = [
  {
    id: "ascii",
    label: "Live Signal Field",
    metric: "120 FPS canvas",
    href: "/tools/json-formatter",
    surfaceClass: "swatch-espresso",
    tiltDeg: -7,
    kind: "ascii",
  },
  {
    id: "compress",
    label: "Image Compress",
    metric: "WebP / JPEG / PNG",
    href: "/tools/compress-image",
    surfaceClass: "swatch-coral",
    tiltDeg: 5,
    kind: "compress",
  },
  {
    id: "pdf",
    label: "PDF Merge Deck",
    metric: "Drag & reorder",
    href: "/tools/merge-pdf",
    surfaceClass: "swatch-meadow",
    tiltDeg: -4,
    kind: "pdf",
  },
  {
    id: "contrast",
    label: "Contrast Prism",
    metric: "WCAG AA / AAA",
    href: "/tools/contrast-checker",
    surfaceClass: "swatch-azure",
    tiltDeg: 6,
    kind: "contrast",
  },
  {
    id: "jwt",
    label: "JWT & JSON",
    metric: "Zero telemetry",
    href: "/tools/jwt-decoder",
    surfaceClass: "swatch-teal",
    tiltDeg: -6,
    kind: "jwt",
  },
  {
    id: "qr",
    label: "Link Studio 4K",
    metric: "480p to 4K MP4",
    href: "/link-studio",
    surfaceClass: "swatch-mist",
    tiltDeg: 4,
    kind: "qr",
  },
];

function LiveAsciiGrid() {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setFrame((f) => (f + 1) % 1000);
    }, 110);
    return () => window.clearInterval(id);
  }, []);

  const rows = 7;
  const cols = 16;
  const palette = " .:-=+*#%@";
  const lines: string[] = [];

  for (let r = 0; r < rows; r++) {
    let rowStr = "";
    for (let c = 0; c < cols; c++) {
      const wave =
        Math.sin(c * 0.52 + frame * 0.28) + Math.cos(r * 0.72 - frame * 0.22);
      const idx = Math.max(
        0,
        Math.min(palette.length - 1, Math.floor(((wave + 2) / 4) * palette.length)),
      );
      rowStr += palette[idx];
    }
    lines.push(rowStr);
  }

  return (
    <pre
      aria-hidden="true"
      className="font-mono-tech select-none text-[10px] leading-[1.15] text-[var(--accent-lime)]"
    >
      {lines.join("\n")}
    </pre>
  );
}

function WheelVisual({ kind }: { kind: WheelCard["kind"] }) {
  switch (kind) {
    case "ascii":
      return <LiveAsciiGrid />;
    case "compress":
      return (
        <div className="flex items-end gap-1.5" aria-hidden="true">
          <span className="h-9 w-5 rounded-full bg-[var(--accent-coral-ink)]/25" />
          <span className="h-6 w-5 rounded-full bg-[var(--accent-coral-ink)]/55" />
          <span className="h-4 w-5 rounded-full bg-[var(--accent-coral-ink)]" />
        </div>
      );
    case "pdf":
      return (
        <div className="relative h-11 w-16" aria-hidden="true">
          <span className="absolute left-0 top-2 h-8 w-8 -rotate-6 rounded-xl bg-[var(--accent-meadow-ink)]/25" />
          <span className="absolute left-3 top-1 h-8 w-8 rotate-3 rounded-xl bg-[var(--accent-meadow-ink)]/60" />
          <span className="absolute left-6 top-0 h-8 w-8 rotate-6 rounded-xl bg-[var(--accent-meadow-ink)]" />
        </div>
      );
    case "contrast":
      return (
        <div className="flex items-center -space-x-2" aria-hidden="true">
          <span className="h-8 w-8 rounded-full bg-[var(--accent-lime)]" />
          <span className="h-8 w-8 rounded-full bg-[var(--accent-coral)]" />
          <span className="h-8 w-8 rounded-full bg-[var(--bg-forest)]" />
        </div>
      );
    case "jwt":
      return (
        <div className="font-mono-tech space-y-1 text-[10px]" aria-hidden="true">
          <div className="rounded-full bg-[var(--bg-forest-deep)] px-2.5 py-0.5 text-[var(--accent-lime)]">
            hdr.alg=HS256
          </div>
          <div className="rounded-full bg-[var(--bg-forest-deep)] px-2.5 py-0.5 text-[var(--fg-on-forest)]">
            exp.verified
          </div>
        </div>
      );
    case "qr":
      return (
        <div className="grid grid-cols-4 gap-1" aria-hidden="true">
          {[1, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1].map((cell, i) => (
            <span
              key={i}
              className={`h-2.5 w-2.5 rounded-sm ${
                cell ? "bg-[var(--fg-primary)]" : "bg-[var(--fg-primary)]/20"
              }`}
            />
          ))}
        </div>
      );
  }
}

export function HeroWheel() {
  const heroRef = useRef<HTMLElement>(null);
  const wheelOrbitRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const activeCard = WHEEL_CARDS[activeIndex];

  useGSAP(
    (_, contextSafe) => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".kind-hero-line", {
          y: 34,
          autoAlpha: 0,
          duration: 0.78,
          stagger: 0.1,
          ease: "power3.out",
          clearProps: "transform",
        });

        gsap.from(".wheel-card-item", {
          scale: 0.88,
          autoAlpha: 0,
          duration: 0.72,
          stagger: 0.06,
          ease: "back.out(1.4)",
          clearProps: "transform",
        });

        const container = heroRef.current;
        const orbit = wheelOrbitRef.current;
        if (!container || !orbit || !contextSafe) return;

        const tiltX = gsap.quickTo(orbit, "x", { duration: 0.55, ease: "power3.out" });
        const tiltY = gsap.quickTo(orbit, "y", { duration: 0.55, ease: "power3.out" });

        const onPointerMove = contextSafe((e: PointerEvent) => {
          const rect = container.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          tiltX(nx * 24);
          tiltY(ny * 16);
        });

        const onPointerLeave = contextSafe(() => {
          tiltX(0);
          tiltY(0);
        });

        container.addEventListener("pointermove", onPointerMove);
        container.addEventListener("pointerleave", onPointerLeave);
        return () => {
          container.removeEventListener("pointermove", onPointerMove);
          container.removeEventListener("pointerleave", onPointerLeave);
        };
      });
    },
    { scope: heroRef },
  );

  function cycleWheel(delta: number) {
    setActiveIndex((prev) => (prev + delta + WHEEL_CARDS.length) % WHEEL_CARDS.length);
  }

  return (
    <section
      ref={heroRef}
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-[var(--bg-forest)] pt-28 pb-20 text-[var(--fg-on-forest)] sm:pt-36 sm:pb-28"
    >
      {/* Hidden curved arc clip-path inspired by GoFundMe Kind 50 cards */}
      <svg className="sr-only" aria-hidden="true" width="0" height="0">
        <defs>
          <clipPath id="spur-wheel-card-arc" clipPathUnits="objectBoundingBox">
            <path d="M 0.06,0.02 Q 0.5,-0.02 0.94,0.02 Q 0.99,0.5 0.94,0.98 Q 0.5,1.02 0.06,0.98 Q 0.01,0.5 0.06,0.02 Z" />
          </clipPath>
        </defs>
      </svg>

      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="relative z-10 text-center">
          <h1
            id="hero-heading"
            className="font-display mx-auto max-w-4xl text-4xl font-extrabold leading-[1.02] tracking-tight text-[var(--accent-lime)] sm:text-5xl lg:text-[54px]"
          >
            <span className="kind-hero-line block">Tools built</span>
            <span className="kind-hero-line mt-1 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <span>to morph</span>
              {/* Inline tilted animated studio pill embedded directly in display line */}
              <span
                aria-hidden="true"
                className="inline-flex h-11 -rotate-3 items-center gap-2 rounded-3xl bg-[var(--accent-coral)] px-4 text-base font-bold tracking-normal text-[var(--accent-coral-ink)] shadow-lg sm:h-13 sm:px-5 sm:text-lg"
              >
                <Sparkles size={18} />
                <span>0% upload</span>
              </span>
              <span>your work.</span>
            </span>
          </h1>

          <p className="kind-hero-line mx-auto mt-6 max-w-[54ch] text-base leading-relaxed text-[var(--fg-on-forest-muted)] sm:text-lg">
            A fluid creative toolbox inspired by tactile motion. Compress, merge PDFs, decode
            tokens, inspect WCAG palettes, or download 4K video locally with zero server transfers.
          </p>

          <div className="kind-hero-line mt-8 flex flex-wrap items-center justify-center gap-4">
            <RadialPill href="#studio-section" variant="lime">
              <span>Explore the studio</span>
              <ArrowDown size={16} aria-hidden="true" />
            </RadialPill>
            <RadialPill href="#drop-stage" variant="outline-light">
              <span>Drop or paste any file</span>
              <ArrowRight size={16} aria-hidden="true" />
            </RadialPill>
          </div>
        </div>

        {/* Interleaved Curved Rotary Showcase Wheel (photo-free kinetic cards) */}
        <div ref={wheelOrbitRef} className="relative mt-12 will-change-transform sm:mt-14">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6 lg:gap-4">
            {WHEEL_CARDS.map((card, index) => {
              const isSelected = index === activeIndex;
              const arcDrop = [18, 6, 0, 0, 6, 18][index] ?? 0;
              return (
                <ToolLink
                  key={card.id}
                  href={card.href}
                  onMouseEnter={() => setActiveIndex(index)}
                  onFocus={() => setActiveIndex(index)}
                  style={{
                    transform: isSelected
                      ? "translateY(-10px) scale(1.04) rotate(0deg)"
                      : `translateY(${arcDrop}px) rotate(${card.tiltDeg}deg)`,
                    clipPath: "url(#spur-wheel-card-arc)",
                  }}
                  aria-current={isSelected ? "true" : undefined}
                  className={`wheel-card-item flex h-44 w-full cursor-pointer flex-col justify-between p-4 text-left transition-transform duration-300 ${card.surfaceClass} ${
                    isSelected ? "ring-4 ring-[var(--accent-lime)]" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[11px] font-semibold">
                      0{index + 1}
                    </span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </div>

                  <div className="my-auto flex items-center justify-center py-2">
                    <WheelVisual kind={card.kind} />
                  </div>

                  <div>
                    <p className="font-display text-base font-bold leading-tight">{card.label}</p>
                    <p className="mt-0.5 text-[11px] font-medium">{card.metric}</p>
                  </div>
                </ToolLink>
              );
            })}
          </div>

          {/* Focused card readout + Prev / Next wheel controls */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => cycleWheel(-1)}
              aria-label="Previous featured card"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-forest-subtle)] text-[var(--fg-on-forest)] transition-colors hover:bg-[var(--accent-lime)] hover:text-[var(--accent-lime-ink)]"
            >
              <ChevronLeft size={18} />
            </button>

            <Link
              href={activeCard.href}
              className="inline-flex min-h-[44px] items-center gap-3 rounded-full bg-[var(--bg-forest-deep)] px-5 py-2 text-sm font-medium text-[var(--fg-on-forest)] transition-colors hover:bg-[var(--accent-lime)] hover:text-[var(--accent-lime-ink)]"
            >
              <span>Open {activeCard.label}</span>
              <span className="font-mono-tech text-xs text-[var(--fg-on-forest-muted)]">
                {activeCard.metric}
              </span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={() => cycleWheel(1)}
              aria-label="Next featured card"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-forest-subtle)] text-[var(--fg-on-forest)] transition-colors hover:bg-[var(--accent-lime)] hover:text-[var(--accent-lime-ink)]"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Organic curved dome SVG transition into light studio canvas */}
      <svg
        viewBox="0 0 1440 84"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-px h-12 w-full sm:h-20"
      >
        <path d="M0,18 Q720,96 1440,18 L1440,84 L0,84 Z" fill="var(--bg-canvas)" />
      </svg>
    </section>
  );
}
