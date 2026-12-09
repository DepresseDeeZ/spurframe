"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";

const INTERACTIVE_SELECTOR = [
  "a[href]",
  "button:not(:disabled)",
  "[role='button']:not([aria-disabled='true'])",
  "summary",
  "select:not(:disabled)",
  "input[type='range']:not(:disabled)",
  "input[type='checkbox']:not(:disabled)",
  "input[type='radio']:not(:disabled)",
  "input[type='color']:not(:disabled)",
  "input[type='file']:not(:disabled)",
  "label[for]",
  "[data-clickable]:not([aria-disabled='true'])",
].join(", ");

const TEXT_INPUT_SELECTOR =
  "input:not([type='button']):not([type='submit']):not([type='reset']):not([type='checkbox']):not([type='radio']):not([type='range']):not([type='color']):not([type='file']), textarea, [contenteditable='true']";

export function StudioPointerRing() {
  const ringRef = useRef<HTMLDivElement>(null);
  const pulseRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) return;

    const ring = ringRef.current;
    const pulse = pulseRef.current;
    if (!ring || !pulse) return;

    gsap.set(ring, { xPercent: -50, yPercent: -50, autoAlpha: 0, scale: 0.7 });
    gsap.set(pulse, { xPercent: -50, yPercent: -50, autoAlpha: 0, scale: 0.5 });

    const quickX = gsap.quickTo(ring, "x", { duration: 0.14, ease: "power3.out" });
    const quickY = gsap.quickTo(ring, "y", { duration: 0.14, ease: "power3.out" });

    let hoveringInteractive = false;
    let hidingForText = false;

    function applyState(pressed: boolean) {
      if (!ring) return;
      if (hidingForText) {
        gsap.to(ring, { autoAlpha: 0.18, scale: 0.45, duration: 0.16, overwrite: "auto" });
        return;
      }
      if (pressed) {
        gsap.to(ring, {
          autoAlpha: 0.95,
          scale: hoveringInteractive ? 0.88 : 0.62,
          borderColor: "#1453AD",
          backgroundColor: "rgba(200, 250, 70, 0.28)",
          duration: 0.1,
          overwrite: "auto",
        });
      } else if (hoveringInteractive) {
        gsap.to(ring, {
          autoAlpha: 0.9,
          scale: 1.38,
          borderColor: "#C8FA46",
          backgroundColor: "rgba(200, 250, 70, 0.14)",
          duration: 0.18,
          overwrite: "auto",
        });
      } else {
        gsap.to(ring, {
          autoAlpha: 0.35,
          scale: 0.7,
          borderColor: "rgba(20, 83, 173, 0.55)",
          backgroundColor: "transparent",
          duration: 0.2,
          overwrite: "auto",
        });
      }
    }

    function onMove(e: PointerEvent) {
      quickX(e.clientX);
      quickY(e.clientY);
      const target = e.target as HTMLElement | null;
      const nextText = Boolean(target?.closest(TEXT_INPUT_SELECTOR));
      const nextInteractive = !nextText && Boolean(target?.closest(INTERACTIVE_SELECTOR));
      if (nextText !== hidingForText || nextInteractive !== hoveringInteractive) {
        hidingForText = nextText;
        hoveringInteractive = nextInteractive;
        applyState(false);
      } else if (gsap.getProperty(ring, "opacity") === 0 && !nextText) {
        applyState(false);
      }
    }

    function onDown(e: PointerEvent) {
      applyState(true);
      if (!pulse) return;
      gsap.set(pulse, { x: e.clientX, y: e.clientY, scale: 0.45, autoAlpha: 0.85 });
      gsap.to(pulse, { scale: 1.9, autoAlpha: 0, duration: 0.34, ease: "power2.out", overwrite: "auto" });
    }

    function onUp() {
      applyState(false);
    }

    function onLeave() {
      if (!ring) return;
      gsap.to(ring, { autoAlpha: 0, duration: 0.15, overwrite: "auto" });
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[70] hidden md:block">
      <div
        ref={ringRef}
        className="fixed left-0 top-0 h-7 w-7 rounded-full border-2 border-[var(--accent-azure)] opacity-0 will-change-transform"
      />
      <div
        ref={pulseRef}
        className="fixed left-0 top-0 h-8 w-8 rounded-full border-2 border-[var(--accent-lime)] opacity-0 will-change-transform"
      />
    </div>
  );
}
