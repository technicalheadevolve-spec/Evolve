"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useIsDark } from "@/lib/theme";

/**
 * Decorative three.js background: a slowly drifting "knowledge network" of particles joined by
 * lines, with an optional wireframe orb (the circle of the EVOLVE logo).
 *
 * Accessibility & performance:
 * - Purely decorative: aria-hidden and pointer-events-none, never receives focus.
 * - prefers-reduced-motion: draws one still frame, no animation and no pointer parallax.
 * - Pauses when off-screen (IntersectionObserver) or when the tab is hidden.
 * - three.js is loaded lazily on the client, so it never blocks the first paint.
 * - Falls back to nothing if WebGL is unavailable.
 */

type Variant = "light" | "dark";

const GOLD = 0xf5a623;
const RED = 0xe74c3c;
const NAVY = 0x0d1b2a;

/**
 * Colours follow the site theme. The background colour is read from the CSS theme tokens so
 * fading lines blend exactly into the section behind the canvas.
 *   light variant -> sits on --surface (white in light mode, dark card colour in dark mode)
 *   dark variant  -> sits on --band (the navy sections)
 */
function themeColors(variant: Variant, isDark: boolean) {
  const css = getComputedStyle(document.documentElement);
  const bg = css.getPropertyValue(variant === "light" ? "--surface" : "--band").trim() || "#0d1b2a";
  const navyLines = variant === "light" && !isDark;
  return { bg, point: GOLD, accent: RED, line: navyLines ? NAVY : GOLD, soft: navyLines };
}

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function ThreeScene({
  variant = "dark",
  orb = false,
  className,
}: {
  variant?: Variant;
  orb?: boolean;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const isDark = useIsDark();

  useEffect(() => {
    const box = containerRef.current;
    if (!box || !hasWebGL()) return;
    const container: HTMLDivElement = box;

    let disposed = false;
    let cleanup = () => {};

    // three.js is the heaviest code on the site. It starts once the page has loaded and the
    // browser is free, so the words and pictures come first, above all on phones.
    const start = () => import("./three-lite").then(draw);
    let idle = 0;
    const later = () => {
      idle = window.requestIdleCallback
        ? window.requestIdleCallback(start, { timeout: 2500 })
        : window.setTimeout(start, 600);
    };
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });

    function draw(THREE: typeof import("./three-lite")) {
      if (disposed) return;

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const colors = themeColors(variant, isDark);
      const bg = new THREE.Color(colors.bg);
      const lineColor = new THREE.Color(colors.line);

      // --- renderer, scene, camera
      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.setAttribute("aria-hidden", "true");
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 500);
      camera.position.z = 70;
      const group = new THREE.Group();
      scene.add(group);

      // --- particles
      const width = container.clientWidth || window.innerWidth;
      const count = Math.round(Math.min(110, Math.max(40, width / 12)));
      const spread = { x: 70, y: 40, z: 30 };
      const positions = new Float32Array(count * 3);
      const velocities = new Float32Array(count * 3);
      const pointColors = new Float32Array(count * 3);
      const gold = new THREE.Color(colors.point);
      const red = new THREE.Color(colors.accent);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * spread.x * 2;
        positions[i * 3 + 1] = (Math.random() - 0.5) * spread.y * 2;
        positions[i * 3 + 2] = (Math.random() - 0.5) * spread.z * 2;
        for (let k = 0; k < 3; k++) velocities[i * 3 + k] = (Math.random() - 0.5) * 0.05;
        const c = Math.random() < 0.12 ? red : gold;
        pointColors.set([c.r, c.g, c.b], i * 3);
      }

      // round, soft point sprite drawn on a canvas
      const sprite = document.createElement("canvas");
      sprite.width = sprite.height = 64;
      const ctx = sprite.getContext("2d")!;
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.45, "rgba(255,255,255,0.9)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
      const pointTexture = new THREE.CanvasTexture(sprite);

      const pointGeometry = new THREE.BufferGeometry();
      pointGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      pointGeometry.setAttribute("color", new THREE.BufferAttribute(pointColors, 3));
      const pointMaterial = new THREE.PointsMaterial({
        size: 1.6,
        map: pointTexture,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        opacity: colors.soft ? 0.85 : 1,
      });
      group.add(new THREE.Points(pointGeometry, pointMaterial));

      // --- connecting lines (buffer sized for the worst case, drawRange trimmed each frame)
      const maxLinks = count * 6;
      const linePositions = new Float32Array(maxLinks * 6);
      const lineColors = new Float32Array(maxLinks * 6);
      const lineGeometry = new THREE.BufferGeometry();
      lineGeometry.setAttribute("position", new THREE.BufferAttribute(linePositions, 3));
      lineGeometry.setAttribute("color", new THREE.BufferAttribute(lineColors, 3));
      const lineMaterial = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: colors.soft ? 0.5 : 0.6,
      });
      group.add(new THREE.LineSegments(lineGeometry, lineMaterial));

      // --- optional wireframe orb, echoing the logo's circle
      let orbMesh: InstanceType<typeof THREE.LineSegments> | null = null;
      if (orb) {
        const orbGeometry = new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(18, 1));
        const orbMaterial = new THREE.LineBasicMaterial({
          color: colors.point,
          transparent: true,
          opacity: 0.35,
        });
        orbMesh = new THREE.LineSegments(orbGeometry, orbMaterial);
        group.add(orbMesh);
      }

      const maxDist = 13;
      const tmp = new THREE.Color();
      const updateLinks = () => {
        let n = 0;
        for (let i = 0; i < count && n < maxLinks; i++) {
          for (let j = i + 1; j < count && n < maxLinks; j++) {
            const dx = positions[i * 3] - positions[j * 3];
            const dy = positions[i * 3 + 1] - positions[j * 3 + 1];
            const dz = positions[i * 3 + 2] - positions[j * 3 + 2];
            const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (d > maxDist) continue;
            // fade the line into the background colour as points move apart
            tmp.copy(bg).lerp(lineColor, 1 - d / maxDist);
            linePositions.set(positions.subarray(i * 3, i * 3 + 3), n * 6);
            linePositions.set(positions.subarray(j * 3, j * 3 + 3), n * 6 + 3);
            lineColors.set([tmp.r, tmp.g, tmp.b, tmp.r, tmp.g, tmp.b], n * 6);
            n++;
          }
        }
        lineGeometry.setDrawRange(0, n * 2);
        lineGeometry.attributes.position.needsUpdate = true;
        lineGeometry.attributes.color.needsUpdate = true;
      };

      // --- sizing
      const resize = () => {
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // keep the network filling narrow (mobile) screens too
        camera.position.z = w < 640 ? 55 : 70;
        if (orbMesh) orbMesh.position.x = w < 768 ? 0 : (document.dir === "rtl" ? -1 : 1) * 32;
        camera.updateProjectionMatrix();
        if (reduceMotion) renderer.render(scene, camera);
      };
      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);
      resize();

      // --- pointer parallax
      const target = { x: 0, y: 0 };
      const onPointer = (e: PointerEvent) => {
        target.x = (e.clientX / window.innerWidth - 0.5) * 0.35;
        target.y = (e.clientY / window.innerHeight - 0.5) * 0.25;
      };

      // --- animation loop
      let frame = 0;
      let running = false;
      const tick = () => {
        for (let i = 0; i < count; i++) {
          for (let k = 0; k < 3; k++) {
            const idx = i * 3 + k;
            positions[idx] += velocities[idx];
            const limit = k === 0 ? spread.x : k === 1 ? spread.y : spread.z;
            if (positions[idx] > limit || positions[idx] < -limit) velocities[idx] *= -1;
          }
        }
        pointGeometry.attributes.position.needsUpdate = true;
        updateLinks();
        group.rotation.y += (target.x - group.rotation.y) * 0.03;
        group.rotation.x += (target.y - group.rotation.x) * 0.03;
        if (orbMesh) {
          orbMesh.rotation.y += 0.0025;
          orbMesh.rotation.x += 0.001;
        }
        renderer.render(scene, camera);
        frame = requestAnimationFrame(tick);
      };
      const start = () => {
        if (running || reduceMotion || document.hidden) return;
        running = true;
        frame = requestAnimationFrame(tick);
      };
      const stop = () => {
        running = false;
        cancelAnimationFrame(frame);
      };

      updateLinks();
      renderer.render(scene, camera);
      setReady(true);

      let visible = true;
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
        else stop();
      });
      io.observe(container);
      const onVisibility = () => (document.hidden || !visible ? stop() : start());
      document.addEventListener("visibilitychange", onVisibility);
      if (!reduceMotion) window.addEventListener("pointermove", onPointer, { passive: true });

      cleanup = () => {
        stop();
        io.disconnect();
        resizeObserver.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("pointermove", onPointer);
        scene.traverse((obj) => {
          const o = obj as { geometry?: { dispose(): void }; material?: { dispose(): void } };
          o.geometry?.dispose();
          o.material?.dispose();
        });
        pointTexture.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    }

    return () => {
      disposed = true;
      window.removeEventListener("load", later);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      cleanup();
    };
  }, [variant, orb, isDark]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 transition-opacity duration-1000 motion-reduce:transition-none [&>canvas]:block [&>canvas]:size-full",
        ready ? "opacity-100" : "opacity-0",
        className,
      )}
    />
  );
}
