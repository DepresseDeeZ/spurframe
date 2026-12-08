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
        SPURFRAME runs as a local-first static web workbench alongside the optional Link Studio
        desktop companion in the project folder. Check README for architecture and launch details.
      </p>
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
