import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: "Refund policy for SPURFRAME.",
};

export default function RefundPolicyPage() {
  return (
    <article className="studio-card space-y-6 p-7 sm:p-10">
      <h1 className="font-display text-4xl font-extrabold text-[var(--fg-primary)]">Refund Policy</h1>
      <p className="text-sm text-[var(--fg-muted)]">Effective: December 9, 2026</p>
      <section className="max-w-[75ch] space-y-3">
        <h2 className="font-display text-2xl font-bold">No paid transactions</h2>
        <p className="text-sm text-[var(--fg-muted)]">
          SPURFRAME does not currently sell subscriptions or digital products and has no checkout,
          hidden charge, or automatic renewal. There is therefore no payment to refund.
        </p>
      </section>
      <section className="max-w-[75ch] space-y-3">
        <h2 className="font-display text-2xl font-bold">Future purchases</h2>
        <p className="text-sm text-[var(--fg-muted)]">
          If paid features are introduced, the final refund window, eligible exceptions, and
          cancellation method will be presented clearly before purchase and in the revised policy.
        </p>
      </section>
    </article>
  );
}
