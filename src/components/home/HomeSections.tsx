"use client";

import React, { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ChevronDown, Clock, ShieldCheck, Star } from "lucide-react";
import { CategoryIcon } from "@/components/artwork/RoyalMotifs";
import { DropZone } from "@/components/home/DropZone";
import { ToolLink } from "@/components/tools/ToolLink";
import { CollageCarousel } from "@/components/motion/CollageCarousel";
import { HeroWheel } from "@/components/motion/HeroWheel";
import { MorphDeckSlider } from "@/components/motion/MorphDeckSlider";
import { RadialPill } from "@/components/motion/RadialPill";
import {
  getFavoriteToolSlugs,
  getRecentToolSlugs,
  subscribeStorageChange,
} from "@/lib/storage";
import { CATEGORIES, getCategoryCounts, getToolBySlug, TOOLS } from "@/lib/tools/registry";
import type { ToolDefinition } from "@/lib/tools/types";

gsap.registerPlugin(useGSAP, ScrollTrigger, DrawSVGPlugin);

const PRIVACY_PILLARS = [
  {
    title: "Zero uploads by design",
    detail:
      "Every image compression, PDF merge, QR render, and token decode executes inside your own browser memory and Web APIs.",
    surface: "swatch-coral",
    tilt: "-rotate-1",
  },
  {
    title: "IndexedDB & storage control",
    detail:
      "Dropped files stay exclusively in browser storage under Settings, ready to inspect or purge with one click.",
    surface: "swatch-meadow",
    tilt: "rotate-1",
  },
  {
    title: "Local Link Studio companion",
    detail:
      "Public static deployments never proxy external video URLs. Link Studio runs on your own PC via yt-dlp and ffmpeg for 4K saves.",
    surface: "swatch-teal",
    tilt: "-rotate-1",
  },
];

const FAQ_ITEMS = [
  {
    q: "Do any of my images, PDFs, or tokens leave my computer?",
    a: "Never. All Phase 1 browser tools process files inside local memory via Canvas, pdf-lib, and client-side parsers with zero upload endpoints.",
  },
  {
    q: "How does the 4K social video downloader (Link Studio) work?",
    a: "Link Studio lives inside SPURFRAME at /link-studio and connects to the yt-dlp and ffmpeg helper on your PC at 127.0.0.1:4820. Browser security can block an HTTPS page from reaching localhost; if that happens, open http://127.0.0.1:4820 directly to use the local interface.",
  },
  {
    q: "Where are my recent and favorite tools saved?",
    a: "Recents, favorites, theme mode, and dropped files live inside your browser's localStorage and IndexedDB. Nothing is synced externally.",
  },
  {
    q: "Can I use SPURFRAME cleanly on mobile and dark mode?",
    a: "Yes. Every tool, floating pill navigation dock, morph slider, and swatch palette adapts from 390px viewports to wide desktops and includes full midnight forest dark mode.",
  },
];

const EMPTY_LIST: string[] = [];

export function HomeSections() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const recentSlugs = useSyncExternalStore(
    subscribeStorageChange,
    getRecentToolSlugs,
    () => EMPTY_LIST,
  );
  const favSlugs = useSyncExternalStore(
    subscribeStorageChange,
    getFavoriteToolSlugs,
    () => EMPTY_LIST,
  );

  const recentTools = recentSlugs
    .map(getToolBySlug)
    .filter((t): t is ToolDefinition => Boolean(t));
  const favoriteTools = favSlugs
    .map(getToolBySlug)
    .filter((t): t is ToolDefinition => Boolean(t));
  const categoryCounts = getCategoryCounts();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Pepite DrawSVG undulating routine path
        gsap.from(".wavy-route-line", {
          drawSVG: 0,
          duration: 1.2,
          ease: "power2.out",
          scrollTrigger: {
            trigger: ".privacy-wave-section",
            start: "top 82%",
            once: true,
          },
        });

        // Kind-50 pill tags staggered lift (kept visible at rest so ScrollSmoother jumps never hide cards)
        const pills = gsap.utils.toArray<HTMLElement>(".category-pill-tag", rootRef.current);
        gsap.from(pills, {
          y: 12,
          duration: 0.4,
          stagger: 0.025,
          ease: "power2.out",
          immediateRender: false,
          clearProps: "transform",
          scrollTrigger: {
            trigger: "#categories-grid",
            start: "top 95%",
            once: true,
          },
        });
      });
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef}>
      {/* A. Deep Forest Hero with Curved Interleaved Rotary Collage & CTA */}
      <HeroWheel />

      {/* B. Floating Drop & Paste Studio Capsule */}
      <DropZone />

      {/* C. Pepite-style Sticky Morph Studio Slider + Fanned Tilted Deck */}
      <MorphDeckSlider />

      {/* D. Interactive Visual Workflow Collage Carousel (Sliders & Swatches, Zero Still Photos) */}
      <CollageCarousel />

      {/* E. Kind-50 Numbered 4-Column Category Pill Directory */}
      <section
        aria-labelledby="categories-heading"
        className="mx-auto my-20 max-w-6xl px-5 sm:my-24 sm:px-8"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="categories-heading"
              className="font-display text-4xl font-bold text-[var(--fg-primary)] sm:text-5xl"
            >
              Browse every discipline
            </h2>
            <p className="mt-2 max-w-[54ch] text-base text-[var(--fg-muted)]">
              All {CATEGORIES.length} studio disciplines mapped directly to the live Phase 1 index ({TOOLS.length} active tools).
            </p>
          </div>
          <RadialPill href="/tools" variant="outline">
            <span>View full index</span>
            <ArrowRight size={15} aria-hidden="true" />
          </RadialPill>
        </div>

        <div id="categories-grid" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((category, idx) => {
            const count = categoryCounts[category.id] ?? 0;
            const num = String(idx + 1).padStart(2, "0");
            return (
              <Link
                key={category.id}
                href={`/category/${category.id}`}
                className="category-pill-tag group flex items-center justify-between gap-3 rounded-full bg-[var(--bg-surface)] px-4 py-3 text-[var(--fg-primary)] shadow-sm transition-colors duration-200 hover:-translate-y-0.5 hover:bg-[var(--bg-forest)] hover:text-[var(--fg-on-forest)]"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="font-mono-tech flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg-soft)] text-xs font-bold text-[var(--fg-primary)] transition-colors group-hover:bg-[var(--accent-lime)] group-hover:text-[var(--accent-lime-ink)]">
                    {num}
                  </span>
                  <span className="truncate text-sm font-semibold">{category.name}</span>
                </span>

                <span className="flex shrink-0 items-center gap-1.5 text-xs opacity-75">
                  <CategoryIcon category={category.id} />
                  <span className="font-mono-tech font-bold">{count}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* F. Recent & Favorites Quick Pill Strip */}
      {(recentTools.length > 0 || favoriteTools.length > 0) && (
        <section aria-labelledby="recent-fav-heading" className="mx-auto my-14 max-w-6xl px-5 sm:px-8">
          <div className="rounded-[2.4rem] bg-[var(--bg-soft)] p-6 sm:p-8">
            <h2
              id="recent-fav-heading"
              className="font-display text-2xl font-bold text-[var(--fg-primary)]"
            >
              Your recent & saved instruments
            </h2>
            <div className="mt-4 flex flex-wrap gap-3">
              {recentTools.slice(0, 6).map((t) => (
                <ToolLink
                  key={`rec-${t.slug}`}
                  href={`/tools/${t.slug}`}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--fg-primary)] transition-colors hover:bg-[var(--bg-forest)] hover:text-[var(--fg-on-forest)]"
                >
                  <Clock size={13} aria-hidden="true" />
                  <span>{t.name}</span>
                </ToolLink>
              ))}
              {favoriteTools.slice(0, 6).map((t) => (
                <ToolLink
                  key={`fav-${t.slug}`}
                  href={`/tools/${t.slug}`}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-coral)] px-4 py-2 text-xs font-semibold text-[var(--accent-coral-ink)] transition-transform hover:scale-105"
                >
                  <Star size={13} aria-hidden="true" />
                  <span>{t.name}</span>
                </ToolLink>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* G. Pepite Wavy Scroll Path & Three Tilted Architecture Pillars */}
      <section
        aria-labelledby="privacy-heading"
        className="privacy-wave-section mx-auto my-20 max-w-6xl px-5 sm:my-24 sm:px-8"
      >
        <div className="mb-8 max-w-2xl">
          <h2
            id="privacy-heading"
            className="font-display text-4xl font-bold text-[var(--fg-primary)] sm:text-5xl"
          >
            Built for local privacy from the first line
          </h2>
          <p className="mt-3 text-base text-[var(--fg-muted)]">
            No hidden upload queues, no third-party analytics tracking what you convert, and clear separation between public web tools and your local Link Studio app.
          </p>
        </div>

        {/* Undulating Dotted + Solid Scroll-Drawn Wave (Pepite routine detail) */}
        <div className="mb-8 hidden sm:block" aria-hidden="true">
          <svg viewBox="0 0 1100 68" className="h-14 w-full" fill="none">
            <path
              d="M12,34 Q190,4 370,34 T730,34 T1088,34"
              stroke="var(--border-strong)"
              strokeWidth="2"
              strokeDasharray="6 8"
            />
            <path
              className="wavy-route-line"
              d="M12,34 Q190,4 370,34 T730,34 T1088,34"
              stroke="var(--accent-teal)"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {PRIVACY_PILLARS.map((item) => (
            <div
              key={item.title}
              className={`rounded-[2.2rem] p-7 transition-transform duration-300 hover:rotate-0 ${item.surface} ${item.tilt}`}
            >
              <div className="flex items-center justify-between">
                <ShieldCheck size={20} aria-hidden="true" />
              </div>
              <h3 className="font-display mt-4 text-2xl font-bold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* H. Sculptural FAQ */}
      <section aria-labelledby="faq-heading" className="mx-auto my-20 max-w-4xl px-5 sm:px-8">
        <h2
          id="faq-heading"
          className="font-display mb-8 text-center text-4xl font-bold text-[var(--fg-primary)] sm:text-5xl"
        >
          Frequently asked questions
        </h2>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="studio-card overflow-hidden transition-colors">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                >
                  <span className="text-base font-semibold text-[var(--fg-primary)]">
                    {item.q}
                  </span>
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--bg-soft)] transition-transform duration-200 ${
                      isOpen ? "rotate-180 bg-[var(--accent-lime)] text-[var(--accent-lime-ink)]" : ""
                    }`}
                  >
                    <ChevronDown size={16} aria-hidden="true" />
                  </span>
                </button>
                {isOpen && (
                  <p className="px-6 pb-5 text-sm leading-relaxed text-[var(--fg-muted)]">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* I. Curved Forest Dome Footer (Kind-50 curved finish) */}
      <footer className="relative mt-24 bg-[var(--bg-forest)] pb-24 pt-20 text-[var(--fg-on-forest)] md:pb-14">
        <svg
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-px h-10 w-full sm:h-16"
        >
          <path d="M0,0 L1440,0 L1440,42 Q720,86 0,42 Z" fill="var(--bg-canvas)" />
        </svg>

        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-8 border-b border-[var(--border-forest-subtle)] pb-12 md:flex-row md:items-end">
            <div>
              <p className="font-display text-5xl font-extrabold tracking-tight text-[var(--accent-lime)] sm:text-7xl">
                SPURFRAME
              </p>
              <p className="mt-3 max-w-md text-sm text-[var(--fg-on-forest-muted)]">
                Tools without friction. Client-side web workbench plus local Link Studio companion.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/tools"
                className="rounded-full bg-[var(--bg-forest-deep)] px-4 py-2 text-xs font-semibold hover:bg-[var(--accent-lime)] hover:text-[var(--accent-lime-ink)]"
              >
                All tools
              </Link>
              <Link
                href="/video-studio"
                className="rounded-full bg-[var(--bg-forest-deep)] px-4 py-2 text-xs font-semibold hover:bg-[var(--accent-lime)] hover:text-[var(--accent-lime-ink)]"
              >
                Video Studio
              </Link>
              <Link
                href="/privacy"
                className="rounded-full bg-[var(--bg-forest-deep)] px-4 py-2 text-xs font-semibold hover:bg-[var(--accent-lime)] hover:text-[var(--accent-lime-ink)]"
              >
                Privacy
              </Link>
              <Link
                href="/terms"
                className="rounded-full bg-[var(--bg-forest-deep)] px-4 py-2 text-xs font-semibold hover:bg-[var(--accent-lime)] hover:text-[var(--accent-lime-ink)]"
              >
                Terms
              </Link>
              <Link
                href="/contact"
                className="rounded-full bg-[var(--bg-forest-deep)] px-4 py-2 text-xs font-semibold hover:bg-[var(--accent-lime)] hover:text-[var(--accent-lime-ink)]"
              >
                Contact
              </Link>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--fg-on-forest-muted)]">
            <span>{TOOLS.length} live studio instruments + built-in 4K Link Studio</span>
            <span className="font-mono-tech">Local-first architecture</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
