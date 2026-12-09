import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact",
  description: "SPURFRAME project documentation and feedback.",
};

export default function ContactPage() {
  return (
    <article className="studio-card space-y-5 p-7 sm:p-10">
      <h1 className="font-display text-4xl font-extrabold text-[var(--fg-primary)]">Contact</h1>
      <p className="max-w-[70ch] text-base text-[var(--fg-muted)]">
        Operator: SPURFRAME, an independent software project. For privacy requests, policy
        questions, rights requests, or reporting an issue, use the project&apos;s public support
        channel or repository rather than sending sensitive files or credentials.
      </p>
      <dl className="grid max-w-[70ch] gap-3 text-sm text-[var(--fg-muted)] sm:grid-cols-2">
        <div className="rounded-2xl bg-[var(--bg-soft)] p-4">
          <dt className="font-semibold text-[var(--fg-primary)]">Privacy and deletion</dt>
          <dd className="mt-1">Self-service controls are available in Settings.</dd>
        </div>
        <div className="rounded-2xl bg-[var(--bg-soft)] p-4">
          <dt className="font-semibold text-[var(--fg-primary)]">Business terms</dt>
          <dd className="mt-1">The service is currently free and has no checkout or hidden fees.</dd>
        </div>
      </dl>
      <Link
        href="/tools"
        className="btn-forest inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
      >
        <span>Return to active tools</span>
        <ArrowRight size={15} />
      </Link>
    </article>
  );
}
