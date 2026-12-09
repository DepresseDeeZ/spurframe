"use client";

import React, { type ComponentProps } from "react";
import Link from "next/link";
import { preloadTool } from "@/components/tools/ToolWorkbench";

type ToolLinkProps = Omit<ComponentProps<typeof Link>, "href"> & { href: string };

export function ToolLink({
  href,
  onMouseEnter,
  onFocus,
  onTouchStart,
  ...props
}: ToolLinkProps) {
  const slug = href.match(/^\/tools\/([^/?#]+)/)?.[1];

  function preload() {
    if (slug) preloadTool(slug);
  }

  return (
    <Link
      href={href}
      prefetch={false}
      {...props}
      onMouseEnter={(event) => {
        onMouseEnter?.(event);
        preload();
      }}
      onFocus={(event) => {
        onFocus?.(event);
        preload();
      }}
      onTouchStart={(event) => {
        onTouchStart?.(event);
        preload();
      }}
    />
  );
}
