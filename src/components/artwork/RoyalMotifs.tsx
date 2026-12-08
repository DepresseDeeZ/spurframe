"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Camera,
  Code2,
  Compass,
  FileText,
  Film,
  FolderArchive,
  Palette,
  Receipt,
  Share2,
  ShieldCheck,
  Table2,
  Type,
} from "lucide-react";
import type { CategoryId } from "@/lib/tools/types";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function SpurframeLogo({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="20" cy="20" r="18" fill="var(--bg-forest)" />
      <path
        d="M20 7C22.4 14.2 25.8 17.6 33 20C25.8 22.4 22.4 25.8 20 33C17.6 25.8 14.2 22.4 7 20C14.2 17.6 17.6 14.2 20 7Z"
        fill="var(--accent-lime)"
      />
      <circle cx="20" cy="20" r="3.4" fill="var(--accent-coral)" />
    </svg>
  );
}

export function GoldenDivider({ label }: { label?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".divider-wave", {
          scaleX: 0.4,
          autoAlpha: 0,
          duration: 0.7,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ref.current,
            start: "top 90%",
            once: true,
          },
        });
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className="my-12 flex items-center gap-4" role="separator" aria-hidden={!label}>
      <div className="divider-wave h-px flex-1 bg-[var(--border-subtle)]" />
      {label ? (
        <span className="rounded-full bg-[var(--bg-soft)] px-4 py-1 text-xs font-semibold text-[var(--fg-muted)]">
          {label}
        </span>
      ) : (
        <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-coral)]" />
      )}
      <div className="divider-wave h-px flex-1 bg-[var(--border-subtle)]" />
    </div>
  );
}

export function CategoryIcon({ category }: { category: CategoryId }) {
  const props = { size: 17, strokeWidth: 1.8, "aria-hidden": true as const };
  switch (category) {
    case "images":
      return <Camera {...props} />;
    case "pdf":
      return <FileText {...props} />;
    case "data":
      return <Table2 {...props} />;
    case "developer":
      return <Code2 {...props} />;
    case "text":
      return <Type {...props} />;
    case "design":
      return <Palette {...props} />;
    case "files":
      return <FolderArchive {...props} />;
    case "utilities":
      return <Compass {...props} />;
    case "business":
      return <Receipt {...props} />;
    case "social":
      return <Share2 {...props} />;
    case "security":
      return <ShieldCheck {...props} />;
    case "media":
      return <Film {...props} />;
  }
}
