import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms of use for SPURFRAME local browser utilities.",
};

export default function TermsPage() {
  return (
    <article className="studio-card space-y-7 p-7 sm:p-10">
      <h1 className="font-display text-4xl font-extrabold text-[var(--fg-primary)]">
        Terms of Use
      </h1>
      <p className="text-sm text-[var(--fg-muted)]">Effective: December 9, 2026</p>
      <section className="max-w-[75ch] space-y-3 text-sm text-[var(--fg-muted)]">
        <h2 className="font-display text-2xl font-bold text-[var(--fg-primary)]">Permitted use</h2>
        <p>Use SPURFRAME lawfully and only with files or URLs you own or have permission to process.</p>
      </section>
      <section className="max-w-[75ch] space-y-3 text-sm text-[var(--fg-muted)]">
        <h2 className="font-display text-2xl font-bold text-[var(--fg-primary)]">Availability and accuracy</h2>
        <p>
          The tools are provided as-is. Verify critical outputs such as merged PDFs, compressed
          assets, calculations, and accessibility results before professional or commercial use.
        </p>
      </section>
      <section className="max-w-[75ch] space-y-3 text-sm text-[var(--fg-muted)]">
        <h2 className="font-display text-2xl font-bold text-[var(--fg-primary)]">No fees or subscriptions</h2>
        <p>
          SPURFRAME does not currently offer paid plans, one-time purchases, recurring charges, or
          an in-app checkout. Any future charge will be shown clearly before confirmation.
        </p>
      </section>
      <section className="max-w-[75ch] space-y-3 text-sm text-[var(--fg-muted)]">
        <h2 className="font-display text-2xl font-bold text-[var(--fg-primary)]">Prohibited conduct</h2>
        <p>
          Do not use the service to infringe rights, evade access controls, distribute malware,
          harass others, or automate abusive activity.
        </p>
      </section>
      <section className="max-w-[75ch] space-y-3 text-sm text-[var(--fg-muted)]">
        <h2 className="font-display text-2xl font-bold text-[var(--fg-primary)]">Limitation of liability</h2>
        <p>
          To the extent permitted by law, the operator is not liable for indirect or consequential
          loss arising from use or inability to use the service.
        </p>
      </section>
    </article>
  );
}
