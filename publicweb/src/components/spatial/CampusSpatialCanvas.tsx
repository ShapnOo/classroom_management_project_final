"use client";

import { useEffect, useRef, useState } from "react";

interface CampusSpatialCanvasProps {
  mode?: "backdrop" | "globe";
  paused?: boolean;
  onSelectHub?: (hubName: string) => void;
  className?: string;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
  size: number;
  label?: string;
  accent?: boolean;
}

const ACADEMIC_HUBS = [
  "CSE • Computing",
  "IIT • Software",
  "AI & Data Lab",
  "Registrar Core",
  "Exam Control",
  "LMS Telemetry",
];

export default function CampusSpatialCanvas({
  mode = "backdrop",
  paused = false,
  onSelectHub,
  className = "",
}: CampusSpatialCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  const dragRef = useRef({
    dragging: false,
    lastX: 0,
    lastY: 0,
    velX: 0,
    velY: 0,
    rotX: 0.32,
    rotY: 0.4,
    pointerNx: 0,
    pointerNy: 0,
  });
  const [activeHub, setActiveHub] = useState<string>(ACADEMIC_HUBS[0]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let animId = 0;

    const count = mode === "globe" ? 72 : 68;
    const radius = mode === "globe" ? 132 : 250;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    const nodes: Point3D[] = Array.from({ length: count }, (_, i) => {
      const y = 1 - (i / (count - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const hubIdx = i % Math.floor(count / ACADEMIC_HUBS.length) === 0 ? Math.floor(i / Math.floor(count / ACADEMIC_HUBS.length)) : -1;
      const label = hubIdx >= 0 && hubIdx < ACADEMIC_HUBS.length ? ACADEMIC_HUBS[hubIdx] : undefined;
      return {
        x: Math.cos(theta) * rAtY * radius,
        y: y * radius,
        z: Math.sin(theta) * rAtY * radius,
        size: label ? 4.2 : i % 4 === 0 ? 2.6 : 1.5,
        label,
        accent: Boolean(label),
      };
    });

    const ambientStars: Point3D[] =
      mode === "backdrop"
        ? Array.from({ length: 55 }, (_, i) => {
            const angle = (i / 55) * Math.PI * 2;
            const d = 340 + ((i * 89) % 380);
            return {
              x: Math.cos(angle) * d,
              y: (((i * 113) % 640) - 320) * 1.15,
              z: Math.sin(angle) * d,
              size: (i % 3) + 0.9,
            };
          })
        : [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const rotate = (x: number, y: number, z: number, rx: number, ry: number) => {
      const cy = Math.cos(ry);
      const sy = Math.sin(ry);
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      const cx = Math.cos(rx);
      const sx = Math.sin(rx);
      const y2 = y * cx - z1 * sx;
      const z2 = y * sx + z1 * cx;
      return { x: x1, y: y2, z: z2 };
    };

    const project = (x: number, y: number, z: number, cx: number, cy: number) => {
      const fov = mode === "globe" ? 420 : 760;
      const depth = z + (mode === "globe" ? 390 : 680);
      if (depth <= 20) return null;
      const s = fov / depth;
      return { sx: cx + x * s, sy: cy + y * s, s, z };
    };

    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const d = dragRef.current;

      if (!d.dragging) {
        if (!pausedRef.current && !prefersReduced) {
          d.rotY += dt * (mode === "globe" ? 0.34 : 0.16) + d.velX;
          d.rotX += d.velY;
          if (mode === "backdrop") {
            d.rotX += (0.24 + d.pointerNy * 0.28 - d.rotX) * 0.04;
          }
        }
        d.velX *= 0.94;
        d.velY *= 0.94;
      }

      ctx.clearRect(0, 0, width, height);

      const cx = mode === "globe" ? width * 0.5 : width >= 1024 ? width * 0.68 : width * 0.5;
      const cy = mode === "globe" ? height * 0.5 : height * 0.45;

      // Orbital wire rings
      const rings = mode === "globe" ? [radius * 1.18, radius * 1.38] : [radius * 1.25, radius * 1.55];
      rings.forEach((rr, idx) => {
        ctx.beginPath();
        let started = false;
        const tiltX = d.rotX + (idx === 0 ? 0.65 : -0.78);
        const tiltY = d.rotY * (idx === 0 ? 0.85 : -0.6);
        for (let a = 0; a <= 72; a++) {
          const t = (a / 72) * Math.PI * 2;
          const pt = rotate(Math.cos(t) * rr, 0, Math.sin(t) * rr, tiltX, tiltY);
          const pr = project(pt.x, pt.y, pt.z, cx, cy);
          if (!pr) continue;
          if (!started) {
            ctx.moveTo(pr.sx, pr.sy);
            started = true;
          } else {
            ctx.lineTo(pr.sx, pr.sy);
          }
        }
        ctx.strokeStyle =
          idx === 0 ? "rgba(52, 211, 153, 0.25)" : "rgba(56, 189, 248, 0.16)";
        ctx.lineWidth = idx === 0 ? 1.25 : 0.9;
        ctx.stroke();
      });

      const projectedNodes: Array<{
        sx: number;
        sy: number;
        s: number;
        z: number;
        size: number;
        label?: string;
        accent?: boolean;
      }> = [];

      for (const n of nodes) {
        const pt = rotate(n.x, n.y, n.z, d.rotX, d.rotY);
        const pr = project(pt.x, pt.y, pt.z, cx, cy);
        if (pr) {
          projectedNodes.push({ ...pr, size: n.size, label: n.label, accent: n.accent });
        }
      }

      // Wire mesh links
      const linkDistSq = mode === "globe" ? 4200 : 10500;
      ctx.lineWidth = mode === "globe" ? 0.9 : 0.7;
      for (let i = 0; i < projectedNodes.length; i++) {
        const a = projectedNodes[i];
        for (let j = i + 1; j < projectedNodes.length; j++) {
          const b = projectedNodes[j];
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          if (dx * dx + dy * dy < linkDistSq) {
            const alpha = Math.max(0.04, Math.min(0.28, (260 - (a.z + b.z) * 0.5) / 760));
            ctx.strokeStyle = `rgba(52, 211, 153, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      const starsProj = ambientStars
        .map((st) => {
          const pt = rotate(st.x, st.y, st.z, d.rotX * 0.35, d.rotY * 0.35);
          const pr = project(pt.x, pt.y, pt.z, cx, cy);
          return pr ? { ...pr, size: st.size, accent: false, label: undefined } : null;
        })
        .filter(Boolean) as typeof projectedNodes;

      const sorted = [...starsProj, ...projectedNodes].sort((a, b) => b.z - a.z);

      for (const p of sorted) {
        const alpha = Math.max(0.16, Math.min(0.95, (280 - p.z) / 360));
        const r = Math.max(0.8, p.size * p.s);
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fillStyle = p.accent
          ? `rgba(45, 212, 191, ${alpha.toFixed(2)})`
          : `rgba(110, 231, 183, ${(alpha * 0.8).toFixed(2)})`;
        ctx.fill();

        if (mode === "globe" && p.label && p.z < 40) {
          ctx.font = "600 10px ui-monospace, SFMono-Regular, monospace";
          ctx.fillStyle = `rgba(226, 232, 240, ${(alpha * 0.92).toFixed(2)})`;
          ctx.fillText(p.label, p.sx + r + 5, p.sy + 3);
        }
      }

      animId = requestAnimationFrame(frame);
    };

    animId = requestAnimationFrame(frame);

    const onWindowMove = (e: PointerEvent) => {
      if (mode === "backdrop") {
        const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
        dragRef.current.pointerNx = nx;
        dragRef.current.pointerNy = ny;
      }
    };

    window.addEventListener("pointermove", onWindowMove, { passive: true });
    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      window.removeEventListener("pointermove", onWindowMove);
    };
  }, [mode]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== "globe") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current.dragging = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== "globe" || !dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    dragRef.current.rotY += dx * 0.008;
    dragRef.current.rotX += dy * 0.008;
    dragRef.current.velX = dx * 0.0025;
    dragRef.current.velY = dy * 0.0025;
  };

  const handlePointerUp = () => {
    if (mode !== "globe") return;
    dragRef.current.dragging = false;
    const nextIdx = (ACADEMIC_HUBS.indexOf(activeHub) + 1) % ACADEMIC_HUBS.length;
    const nextHub = ACADEMIC_HUBS[nextIdx];
    setActiveHub(nextHub);
    onSelectHub?.(nextHub);
  };

  return (
    <canvas
      ref={canvasRef}
      aria-hidden={mode === "backdrop" ? "true" : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`${
        mode === "backdrop"
          ? "fixed inset-0 w-full h-full pointer-events-none"
          : "w-full h-full cursor-grab active:cursor-grabbing touch-none"
      } ${className}`}
    />
  );
}
