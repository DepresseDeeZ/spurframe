export default function Loading() {
  return (
    <div role="status" aria-live="polite" aria-label="Opening tool" className="space-y-8">
      <span className="sr-only">Opening tool...</span>
      <div aria-hidden="true" className="animate-pulse space-y-8">
        <div className="h-48 rounded-[2.4rem] bg-[var(--bg-forest)]" />
        <div className="studio-card space-y-5 p-6 sm:p-8">
          <div className="h-10 w-48 rounded-full bg-[var(--bg-soft)]" />
          <div className="h-28 rounded-3xl bg-[var(--bg-soft)]" />
          <div className="h-11 w-36 rounded-full bg-[var(--bg-soft)]" />
        </div>
      </div>
    </div>
  );
}
