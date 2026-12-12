"use client";

import { useEffect, useRef } from "react";

/**
 * The painted star ceiling of an Egyptian tomb: rows of five-armed stars. Near the cursor (or a
 * finger) the stars light up and join into circuit traces.
 *
 * - Decorative only: aria-hidden, ignores clicks, and the page reads the same without it.
 * - Draws a frame only while something moves, so it costs nothing at rest.
 * - The first paint sweeps outwards once; with prefers-reduced-motion it is a still picture.
 * - Stars keep clear of any element marked data-clear, so text stays easy to read.
 */

const GAP_X = 52;
const GAP_Y = 44;
const REACH = 190;
const SWEEP_MS = 1500;

type Star = { x: number; y: number; row: number; col: number; delay: number };

function starPath(size: number) {
  // five thin arms around a small centre, as they were painted
  const path = new Path2D();
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const side = 0.6;
    path.moveTo(Math.cos(a) * size, Math.sin(a) * size);
    path.lineTo(Math.cos(a + side) * size * 0.24, Math.sin(a + side) * size * 0.24);
    path.lineTo(Math.cos(a - side) * size * 0.24, Math.sin(a - side) * size * 0.24);
    path.closePath();
  }
  return path;
}

export function StarCeiling({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const area = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !area || !ctx) return;

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const shape = starPath(13);
    let stars: Star[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let colors = { star: "#e8b44a", trace: "#52cfc5" };
    const started = performance.now();
    // the light follows the pointer; `on` fades it in and out
    const light = { x: 0, y: 0, tx: 0, ty: 0, on: 0, target: 0 };

    const readColors = () => {
      const css = getComputedStyle(document.documentElement);
      colors = {
        star: css.getPropertyValue("--star").trim() || colors.star,
        trace: css.getPropertyValue("--trace").trim() || colors.trace,
      };
    };

    const layout = () => {
      const box = area.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      width = box.width;
      height = box.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const clear = [...area.querySelectorAll("[data-clear]")].map((el) => {
        const r = el.getBoundingClientRect();
        return {
          left: r.left - box.left - 22,
          right: r.right - box.left + 22,
          top: r.top - box.top - 22,
          bottom: r.bottom - box.top + 22,
        };
      });
      const reach = Math.hypot(width, height);
      stars = [];
      for (let row = 0; row * GAP_Y + 38 < height; row++) {
        const shift = row % 2 ? GAP_X / 2 : 0;
        for (let col = 0; col * GAP_X < width + GAP_X; col++) {
          const x = col * GAP_X + shift;
          const y = row * GAP_Y + 24;
          if (clear.some((c) => x > c.left && x < c.right && y > c.top && y < c.bottom)) continue;
          const fromCentre = Math.hypot(x - width / 2, y - height / 2) / reach;
          stars.push({ x, y, row, col, delay: fromCentre * 1.6 });
        }
      }
      draw();
    };

    const draw = () => {
      frame = 0;
      const age = still.matches ? 1 : Math.min(1, (performance.now() - started) / SWEEP_MS);
      const ease = still.matches ? 1 : 0.16;
      light.x += (light.tx - light.x) * ease;
      light.y += (light.ty - light.y) * ease;
      light.on += (light.target - light.on) * ease;

      ctx.clearRect(0, 0, width, height);
      const glow = (s: Star) =>
        light.on * Math.max(0, 1 - Math.hypot(s.x - light.x, s.y - light.y) / REACH);

      // traces between lit neighbours: along the row, then a 45° step to the next one
      const at = new Map(stars.map((s) => [`${s.row}:${s.col}`, s]));
      ctx.strokeStyle = colors.trace;
      ctx.lineWidth = 1.5;
      ctx.lineCap = "round";
      for (const s of stars) {
        const g = glow(s);
        if (g < 0.05) continue;
        const next =
          (s.row + s.col) % 3 === 0
            ? at.get(`${s.row + 1}:${s.col + (s.row % 2)}`)
            : at.get(`${s.row}:${s.col + 1}`);
        if (!next) continue;
        ctx.globalAlpha = Math.min(g, glow(next)) * 0.9;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        if (next.row === s.row) ctx.lineTo(next.x, next.y);
        else {
          const drop = next.y - s.y - Math.abs(next.x - s.x);
          ctx.lineTo(s.x, s.y + drop);
          ctx.lineTo(next.x, next.y);
        }
        ctx.stroke();
      }

      ctx.fillStyle = colors.star;
      for (const s of stars) {
        const shown = Math.min(1, Math.max(0, (age * 1.9 - s.delay) * 3));
        if (!shown) continue;
        const g = glow(s);
        const scale = (0.72 + g * 0.5) * shown;
        ctx.globalAlpha = shown * (0.62 + g * 0.38);
        ctx.translate(s.x, s.y);
        ctx.scale(scale, scale);
        ctx.fill(shape);
        ctx.scale(1 / scale, 1 / scale);
        ctx.translate(-s.x, -s.y);
      }
      ctx.globalAlpha = 1;

      const moving =
        Math.abs(light.target - light.on) > 0.01 ||
        (light.on > 0.01 && Math.hypot(light.tx - light.x, light.ty - light.y) > 0.5);
      if (age < 1 || moving) request();
    };
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      light.tx = e.clientX - box.left;
      light.ty = e.clientY - box.top;
      if (light.on < 0.02) {
        light.x = light.tx;
        light.y = light.ty;
      }
      light.target = 1;
      request();
    };
    const onLeave = () => {
      light.target = 0;
      request();
    };

    readColors();
    const resize = new ResizeObserver(layout);
    resize.observe(area);
    const theme = new MutationObserver(() => {
      readColors();
      request();
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    // web fonts change the size of the text the stars keep clear of
    void document.fonts?.ready.then(layout);
    area.addEventListener("pointermove", onMove);
    area.addEventListener("pointerdown", onMove);
    area.addEventListener("pointerleave", onLeave);
    area.addEventListener("pointercancel", onLeave);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      theme.disconnect();
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerdown", onMove);
      area.removeEventListener("pointerleave", onLeave);
      area.removeEventListener("pointercancel", onLeave);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 size-full ${className ?? ""}`}
    />
  );
}
