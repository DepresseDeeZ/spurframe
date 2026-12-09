"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import {
  Clock,
  Film,
  Home,
  Moon,
  Search,
  Settings,
  Sparkles,
  Star,
  Sun,
  Wrench,
} from "lucide-react";
import { SpurframeLogo } from "@/components/artwork/RoyalMotifs";
import { CommandPalette } from "@/components/search/CommandPalette";
import { SignalTrailCanvas } from "@/components/motion/SignalTrailCanvas";
import { CookieConsent } from "@/components/privacy/CookieConsent";
import {
  getStoredTheme,
  setStoredTheme,
  subscribeStorageChange,
  type ThemePreference,
} from "@/lib/storage";

gsap.registerPlugin(useGSAP, ScrollTrigger, ScrollSmoother);

const TOP_LINKS = [
  { href: "/tools", label: "Tools" },
  { href: "/link-studio", label: "Link Studio" },
  { href: "/video-studio", label: "Video Studio" },
  { href: "/recent", label: "Recent" },
  { href: "/favorites", label: "Favorites" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const wrapperRef = useRef<HTMLDivElement>(null);
  const smootherRef = useRef<ScrollSmoother | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [trailActive, setTrailActive] = useState(false);

  const theme = useSyncExternalStore<ThemePreference>(
    subscribeStorageChange,
    getStoredTheme,
    () => "dark",
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const smoother = ScrollSmoother.create({
          wrapper: "#smooth-wrapper",
          content: "#smooth-content",
          smooth: 1.05,
          effects: true,
          smoothTouch: 0.1,
        });
        smootherRef.current = smoother;
        const timer = window.setTimeout(() => ScrollTrigger.refresh(true), 120);
        return () => {
          window.clearTimeout(timer);
          smootherRef.current = null;
          smoother.kill();
        };
      });
    },
    { scope: wrapperRef },
  );

  useEffect(() => {
    const smoother = smootherRef.current;
    if (smoother) {
      smoother.scrollTo(0, false);
    } else {
      window.scrollTo(0, 0);
    }
    const rafId = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(rafId);
  }, [pathname]);

  useEffect(() => {
    function onHashAnchorClick(e: MouseEvent) {
      const target = (e.target as HTMLElement | null)?.closest("a[href^='#']") as HTMLAnchorElement | null;
      if (!target) return;
      const hash = target.getAttribute("href");
      if (!hash || hash === "#") return;
      const dest = document.querySelector(hash);
      if (!dest) return;
      e.preventDefault();
      if (window.location.hash !== hash) {
        window.history.pushState(null, "", hash);
      }

      const smoother = ScrollSmoother.get();
      if (smoother) {
        smoother.scrollTo(dest, true, "top 92px");
      } else {
        const top = dest.getBoundingClientRect().top + window.scrollY - 92;
        window.scrollTo({
          top: Math.max(0, top),
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        });
      }
    }
    document.addEventListener("click", onHashAnchorClick, true);
    return () => document.removeEventListener("click", onHashAnchorClick, true);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function toggleTheme() {
    const next: ThemePreference = theme === "dark" ? "light" : "dark";
    setStoredTheme(next);
  }

  const isHome = pathname === "/";

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--fg-ink)]">
      <SignalTrailCanvas active={trailActive} />

      {/* Floating Pill Header (Pepite-inspired centered navigation island) */}
      <header className="pointer-events-none fixed inset-x-0 top-4 z-40 px-4">
        <div className="studio-pill-nav pointer-events-auto mx-auto flex max-w-5xl items-center justify-between gap-3 px-3 py-2 sm:px-4">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 rounded-full py-1 pl-1 pr-3 transition-colors hover:bg-[var(--bg-soft)]"
          >
            <SpurframeLogo size={30} />
            <span className="font-display text-lg font-extrabold tracking-tight text-[var(--fg-primary)]">
              SPURFRAME
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {TOP_LINKS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "tab-active-pill"
                      : "text-[var(--fg-muted)] hover:bg-[var(--bg-soft)] hover:text-[var(--fg-primary)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTrailActive((prev) => !prev)}
              aria-pressed={trailActive}
              aria-label="Toggle cursor signal trail"
              title="Toggle cursor signal trail"
              className={`hidden h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors sm:inline-flex ${
                trailActive
                  ? "bg-[var(--accent-coral)] text-[var(--accent-coral-ink)]"
                  : "bg-[var(--bg-soft)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
              }`}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>Trail</span>
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search tools (Ctrl+K)"
              className="inline-flex h-9 items-center gap-2 rounded-full bg-[var(--bg-forest)] px-3.5 text-xs font-semibold text-[var(--fg-on-forest)] transition-transform hover:scale-[1.03]"
            >
              <Search size={14} aria-hidden="true" />
              <span>Search</span>
              <kbd className="font-mono-tech hidden whitespace-nowrap rounded-full bg-white/15 px-2 py-0.5 text-[10px] tracking-tight sm:inline">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-soft)] text-[var(--fg-primary)] transition-colors hover:bg-[var(--accent-lime)] hover:text-[var(--accent-lime-ink)]"
            >
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content wrapped in GSAP ScrollSmoother */}
      <div id="smooth-wrapper" ref={wrapperRef}>
        <div id="smooth-content">
          <main id="main-content" className="min-w-0">
            {isHome ? (
              children
            ) : (
              <div className="mx-auto max-w-5xl px-4 pb-24 pt-24 sm:px-8 sm:pb-16 sm:pt-28">
                {children}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Floating Pill Bottom Dock */}
      <nav
        aria-label="Mobile quick navigation"
        className="pointer-events-none fixed inset-x-0 bottom-3 z-30 px-4 md:hidden"
      >
        <div className="studio-pill-nav pointer-events-auto mx-auto grid max-w-md grid-cols-5 items-center px-2 py-1.5 text-[11px] font-semibold">
          <Link
            href="/"
            className={`flex flex-col items-center gap-0.5 rounded-full py-1.5 ${
              pathname === "/" ? "tab-active-pill" : "text-[var(--fg-muted)]"
            }`}
          >
            <Home size={16} />
            <span>Home</span>
          </Link>
          <Link
            href="/tools"
            className={`flex flex-col items-center gap-0.5 rounded-full py-1.5 ${
              pathname.startsWith("/tools") || pathname.startsWith("/category")
                ? "tab-active-pill"
                : "text-[var(--fg-muted)]"
            }`}
          >
            <Wrench size={16} />
            <span>Tools</span>
          </Link>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex flex-col items-center gap-0.5 rounded-full py-1.5 text-[var(--fg-primary)]"
          >
            <Search size={16} />
            <span>Search</span>
          </button>
          <Link
            href="/recent"
            className={`flex flex-col items-center gap-0.5 rounded-full py-1.5 ${
              pathname === "/recent" ? "tab-active-pill" : "text-[var(--fg-muted)]"
            }`}
          >
            <Clock size={16} />
            <span>Recent</span>
          </Link>
          <Link
            href="/favorites"
            className={`flex flex-col items-center gap-0.5 rounded-full py-1.5 ${
              pathname === "/favorites" ? "tab-active-pill" : "text-[var(--fg-muted)]"
            }`}
          >
            <Star size={16} />
            <span>Saved</span>
          </Link>
        </div>
      </nav>

      {/* Subtle shortcut indicator for Settings/Video on tiny viewports if needed */}
      <span className="sr-only">
        <Film size={12} /> <Settings size={12} />
      </span>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] pb-24 md:pb-0">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-5 py-7 text-xs text-[var(--fg-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>SPURFRAME - browser-local tools for lawful creative work.</p>
          <nav aria-label="Legal and privacy" className="flex flex-wrap gap-x-4 gap-y-2">
            <Link href="/privacy" className="font-semibold hover:text-[var(--fg-primary)]">Privacy</Link>
            <Link href="/terms" className="font-semibold hover:text-[var(--fg-primary)]">Terms</Link>
            <Link href="/refunds" className="font-semibold hover:text-[var(--fg-primary)]">Refunds</Link>
            <Link href="/cookies" className="font-semibold hover:text-[var(--fg-primary)]">Cookies</Link>
            <Link href="/unsubscribe" className="font-semibold hover:text-[var(--fg-primary)]">Unsubscribe</Link>
            <Link href="/contact" className="font-semibold hover:text-[var(--fg-primary)]">Contact</Link>
          </nav>
        </div>
      </footer>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <CookieConsent />
    </div>
  );
}
