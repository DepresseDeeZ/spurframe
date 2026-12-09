import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "SPURFRAME local-first privacy architecture.",
};

export default function PrivacyPage() {
  return (
    <article className="studio-card space-y-7 p-7 sm:p-10">
      <h1 className="font-display text-4xl font-extrabold text-[var(--fg-primary)]">
        Privacy Policy
      </h1>
      <p className="text-sm text-[var(--fg-muted)]">Effective: December 9, 2026</p>

      <section className="max-w-[75ch] space-y-3">
        <h2 className="font-display text-2xl font-bold">What we collect</h2>
        <p className="text-sm text-[var(--fg-muted)]">
          Most tools process files and text entirely in your browser. SPURFRAME does not require an
          account and does not ask for name, address, payment details, or telephone number.
        </p>
        <ul className="list-disc space-y-2 pl-5 text-sm text-[var(--fg-muted)]">
          <li>Theme, favorites, recent tools, and consent choice are stored in localStorage.</li>
          <li>Temporarily staged files may be stored in browser IndexedDB and remain under your control.</li>
          <li>Link Studio sends only the URL you submit to our server API for metadata and format lookup.</li>
        </ul>
      </section>

      <section className="max-w-[75ch] space-y-3">
        <h2 className="font-display text-2xl font-bold">Third-party services</h2>
        <p className="text-sm text-[var(--fg-muted)]">
          Link Studio uses the RapidAPI social-download provider configured by the operator. The
          submitted URL is the minimum data needed for that requested lookup. No advertising,
          behavioral analytics, or cross-site tracking SDK is installed.
        </p>
      </section>

      <section className="max-w-[75ch] space-y-3">
        <h2 className="font-display text-2xl font-bold">Retention and deletion</h2>
        <p className="text-sm text-[var(--fg-muted)]">
          Open Settings and select <strong>Clear all local data</strong> to erase favorites, recent
          tools, theme, consent choice, and staged IndexedDB files. Uploaded or processed files do
          not need to leave your browser except for the explicit Link Studio request described above.
        </p>
      </section>

      <section className="max-w-[75ch] space-y-3">
        <h2 className="font-display text-2xl font-bold">Children&apos;s privacy</h2>
        <p className="text-sm text-[var(--fg-muted)]">
          SPURFRAME is not directed to children under 16. A parent or legal guardian must supervise
          use by a minor and must not submit personal or third-party data.
        </p>
      </section>

      <section className="max-w-[75ch] space-y-3">
        <h2 className="font-display text-2xl font-bold">Your choices</h2>
        <p className="text-sm text-[var(--fg-muted)]">
          You may disable optional browser storage in your browser settings, clear local data, or
          contact the operator about privacy questions. No marketing email or subscription is created
          by this site.
        </p>
      </section>
    </article>
  );
}
