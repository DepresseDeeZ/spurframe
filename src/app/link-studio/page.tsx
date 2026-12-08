import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LinkStudioTool } from "@/components/tools/impl/LinkStudioTool";

export const metadata = {
  title: "Link Studio (4K Video Downloader)",
  description:
    "Detect Facebook, Reddit, TikTok, YouTube, Instagram, X, and Vimeo links and download from 480p to 4K locally.",
};

export default function LinkStudioPage() {
  return (
    <div className="space-y-8">
      <header className="rounded-[2.4rem] bg-[var(--bg-forest)] p-7 text-[var(--fg-on-forest)] sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-extrabold text-[var(--accent-lime)]">
              Link Studio
            </h1>
            <p className="mt-2 max-w-[60ch] text-base text-[var(--fg-on-forest-muted)]">
              Paste any video link from Facebook, Reddit, TikTok, YouTube, X, Instagram, or Vimeo
              and download 480p, 720p, 1080p, 1440p, 4K, or MP3 via your local engine.
            </p>
          </div>
          <Link
            href="/tools"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-forest-deep)] px-5 py-2.5 text-sm font-semibold hover:bg-[var(--accent-lime)] hover:text-[var(--accent-lime-ink)]"
          >
            <ArrowLeft size={15} />
            <span>All tools</span>
          </Link>
        </div>
      </header>

      <section className="studio-card p-6 sm:p-8">
        <LinkStudioTool />
      </section>
    </div>
  );
}
