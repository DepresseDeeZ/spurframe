import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms of use for SPURFRAME local browser utilities.",
};

export default function TermsPage() {
  return (
    <article className="studio-card space-y-5 p-7 sm:p-10">
      <h1 className="font-display text-4xl font-extrabold text-[var(--fg-primary)]">
        Terms of Use
      </h1>
      <p className="max-w-[70ch] text-base text-[var(--fg-muted)]">
        SPURFRAME tools run locally inside your browser. Verify critical outputs (such as merged
        PDFs, compressed assets, or WCAG contrast checks) before production distribution.
      </p>
      <p className="max-w-[70ch] text-sm text-[var(--fg-muted)]">
        Tools are provided as-is for lawful personal and professional creative workflows.
      </p>
    </article>
  );
}
