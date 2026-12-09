"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ToolLink } from "@/components/tools/ToolLink";

type PillVariant = "lime" | "forest" | "outline" | "outline-light" | "coral";

interface RadialPillProps {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: PillVariant;
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

const VARIANT_CLASSES: Record<PillVariant, { base: string; fill: string }> = {
  lime: {
    base: "bg-[var(--accent-lime)] text-[var(--accent-lime-ink)] hover:text-[var(--fg-on-forest)]",
    fill: "bg-[var(--accent-azure)]",
  },
  forest: {
    base: "bg-[var(--bg-forest)] text-[var(--fg-on-forest)] hover:text-[var(--accent-lime-ink)]",
    fill: "bg-[var(--accent-lime)]",
  },
  outline: {
    base: "border border-[var(--border-strong)] bg-transparent text-[var(--fg-primary)] hover:border-transparent hover:text-[var(--fg-on-forest)]",
    fill: "bg-[var(--bg-forest)]",
  },
  "outline-light": {
    base: "border border-[var(--border-forest-subtle)] bg-transparent text-[var(--fg-on-forest)] hover:border-transparent hover:text-[var(--accent-lime-ink)]",
    fill: "bg-[var(--accent-lime)]",
  },
  coral: {
    base: "bg-[var(--accent-coral)] text-[var(--accent-coral-ink)] hover:text-[var(--fg-on-forest)]",
    fill: "bg-[var(--bg-forest)]",
  },
};

export function RadialPill({
  children,
  href,
  onClick,
  type = "button",
  variant = "lime",
  className = "",
  ariaLabel,
  disabled,
}: RadialPillProps) {
  const blobRef = useRef<HTMLSpanElement>(null);

  function updateOrigin(e: React.MouseEvent<HTMLElement>) {
    const blob = blobRef.current;
    if (!blob) return;
    const rect = e.currentTarget.getBoundingClientRect();
    blob.style.left = `${e.clientX - rect.left}px`;
    blob.style.top = `${e.clientY - rect.top}px`;
  }

  const styles = VARIANT_CLASSES[variant];
  const sharedClass = `radial-pill inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold transition-colors duration-300 ${styles.base} ${className}`;

  const inner = (
    <>
      <span ref={blobRef} aria-hidden="true" className={`radial-pill-blob ${styles.fill}`} />
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </>
  );

  if (href) {
    if (href.startsWith("#")) {
      return (
        <a
          href={href}
          onMouseEnter={updateOrigin}
          onMouseMove={updateOrigin}
          aria-label={ariaLabel}
          className={sharedClass}
        >
          {inner}
        </a>
      );
    }

    const LinkComponent = href.startsWith("/tools/") ? ToolLink : Link;
    return (
      <LinkComponent
        href={href}
        onMouseEnter={updateOrigin}
        onMouseMove={updateOrigin}
        aria-label={ariaLabel}
        className={sharedClass}
      >
        {inner}
      </LinkComponent>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={updateOrigin}
      onMouseMove={updateOrigin}
      aria-label={ariaLabel}
      className={`${sharedClass} disabled:cursor-not-allowed disabled:opacity-50`}
    >
      {inner}
    </button>
  );
}
