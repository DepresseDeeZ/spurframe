import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Unsubscribe",
  description: "Email and marketing preferences for SPURFRAME.",
};

export default function UnsubscribePage() {
  return (
    <article className="studio-card space-y-6 p-7 sm:p-10">
      <h1 className="font-display text-4xl font-extrabold text-[var(--fg-primary)]">Unsubscribe</h1>
      <p className="max-w-[75ch] text-sm text-[var(--fg-muted)]">
        SPURFRAME does not collect email addresses or operate a marketing newsletter. It sends no
        promotional email and has no account-based subscription to cancel.
      </p>
      <p className="max-w-[75ch] text-sm text-[var(--fg-muted)]">
        To remove locally saved preferences and staged files, use the data deletion control.
      </p>
      <Link
        href="/settings"
        className="btn-forest inline-flex min-h-[42px] items-center justify-center rounded-full px-5 text-sm font-semibold"
      >
        Open data controls
      </Link>
    </article>
  );
}
