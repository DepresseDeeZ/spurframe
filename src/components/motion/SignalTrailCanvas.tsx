"use client";

import React, { useEffect, useRef } from "react";

interface SignalPoint {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  glyph: string;
  hue: string;
}

const GLYPHS = ["*", "+", "×", "·", "◆", "○"];
const HUES = ["#C8FA46", "#FF7864", "#86DC54", "#367FEA"];

export function SignalTrailCanvas({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const points: SignalPoint[] = [];
    let rafId = 0;

    function resize() {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    let lastSpawn = 0;
    function onMove(e: PointerEvent) {
      const now = performance.now();
      if (now - lastSpawn < 22) return;
      lastSpawn = now;
      points.push({
        x: e.clientX,
        y: e.clientY,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -0.6 - Math.random() * 1.2,
        life: 1,
        glyph: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        hue: HUES[Math.floor(Math.random() * HUES.length)],
      });
      if (points.length > 64) points.shift();
    }

    window.addEventListener("pointermove", onMove, { passive: true });

    function tick() {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = "600 13px var(--font-mono), monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = points.length - 1; i >= 0; i--) {
        const p = points[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.032;
        if (p.life <= 0) {
          points.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.hue;
        ctx.fillText(p.glyph, p.x, p.y);
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50"
    />
  );
}
