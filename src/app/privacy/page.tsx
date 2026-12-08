import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "SPURFRAME local-first privacy architecture.",
};

export default function PrivacyPage() {
  return (
    <article className="studio-card space-y-5 p-7 sm:p-10">
      <h1 className="font-display text-4xl font-extrabold text-[var(--fg-primary)]">
        Privacy Policy
      </h1>
      <p className="max-w-[70ch] text-base text-[var(--fg-muted)]">
        SPURFRAME executes browser utilities directly on your device using Web APIs, Canvas, Web
        Workers, and IndexedDB.
      </p>
      <ul className="max-w-[70ch] list-disc space-y-2.5 pl-5 text-sm text-[var(--fg-muted)]">
        <li>Zero server uploads for browser tool processing.</li>
        <li>Zero third-party analytics or tracking scripts.</li>
        <li>
          Local preferences (theme, favorites, recent tools) stay in your browser&apos;s
          localStorage and IndexedDB and can be cleared anytime from Settings.
        </li>
      </ul>
    </article>
  );
}
