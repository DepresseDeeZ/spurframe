"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const CONSENT_KEY = "spurframe:cookie-consent";

type ConsentChoice = "essential" | "all";

export function CookieConsent() {
  const [choice, setChoice] = useState<ConsentChoice | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = window.localStorage.getItem(CONSENT_KEY);
      if (saved === "essential" || saved === "all") setChoice(saved);
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function saveConsent(next: ConsentChoice) {
    window.localStorage.setItem(CONSENT_KEY, next);
    setChoice(next);
  }

  if (!ready || choice) return null;

  return (
    <aside
      role="dialog"
      aria-label="Cookie consent"
      aria-describedby="cookie-consent-description"
      className="fixed bottom-20 left-4 right-4 z-50 mx-auto max-w-xl rounded-[1.5rem] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-modal)] md:bottom-5 md:left-auto md:right-5"
    >
      <h2 className="font-display text-lg font-bold text-[var(--fg-primary)]">Your privacy choices</h2>
      <p id="cookie-consent-description" className="mt-1 text-sm text-[var(--fg-muted)]">
        We use essential browser storage for theme and saved tools. We do not use advertising,
        analytics, or optional tracking cookies.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => saveConsent("essential")}
          className="btn-forest inline-flex min-h-[42px] items-center justify-center rounded-full px-4 text-sm font-semibold"
        >
          Use essential only
        </button>
        <button
          type="button"
          onClick={() => saveConsent("all")}
          className="btn-lime inline-flex min-h-[42px] items-center justify-center rounded-full px-4 text-sm font-semibold"
        >
          Accept
        </button>
        <Link
          href="/cookies"
          className="inline-flex min-h-[42px] items-center justify-center rounded-full px-3 text-sm font-semibold text-[var(--fg-primary)] underline underline-offset-4"
        >
          Cookie details
        </Link>
      </div>
    </aside>
  );
}
