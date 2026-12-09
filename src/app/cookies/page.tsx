import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "How SPURFRAME uses browser storage and consent.",
};

export default function CookiePolicyPage() {
  return (
    <article className="studio-card space-y-6 p-7 sm:p-10">
      <h1 className="font-display text-4xl font-extrabold text-[var(--fg-primary)]">Cookie Policy</h1>
      <p className="text-sm text-[var(--fg-muted)]">Effective: December 9, 2026</p>
      <section className="max-w-[75ch] space-y-3">
        <h2 className="font-display text-2xl font-bold">Essential storage</h2>
        <p className="text-sm text-[var(--fg-muted)]">
          We use localStorage for appearance, recent tools, favorites, and your consent choice.
          IndexedDB is used for optional staged files. These browser stores are needed for the
          local-first functionality and can be erased in Settings.
        </p>
      </section>
      <section className="max-w-[75ch] space-y-3">
        <h2 className="font-display text-2xl font-bold">No optional tracking</h2>
        <p className="text-sm text-[var(--fg-muted)]">
          SPURFRAME does not set analytics, advertising, retargeting, or social-tracking cookies.
          The consent banner records a preference locally; it does not enable a tracking SDK.
        </p>
      </section>
      <section className="max-w-[75ch] space-y-3">
        <h2 className="font-display text-2xl font-bold">Browser controls</h2>
        <p className="text-sm text-[var(--fg-muted)]">
          Use browser settings to block or delete storage. This may remove saved preferences and
          staged files. Clearing data does not send a deletion request to a remote account because
          SPURFRAME has no account system.
        </p>
      </section>
    </article>
  );
}
