"use client";

import { useEffect, useRef } from "react";

export type LoginRoleTheme = "Admin" | "Teacher" | "Student";

interface Interactive3DOrbitalCanvasProps {
  role: LoginRoleTheme;
  paused: boolean;
  pointerX: number; // normalized -1..1
  pointerY: number; // normalized -1..1
}

interface Node3D {
  x: number;
  y: number;
  z: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  size: number;
  phase: number;
}

const ROLE_RGB: Record<LoginRoleTheme, { primary: string; secondary: string; glow: string }> = {
  Admin: {
    primary: "52, 211, 153",   // emerald-400
    secondary: "99, 102, 241", // indigo-500
    glow: "16, 185, 129",
  },
  Teacher: {
    primary: "45, 212, 191",   // teal-400
    secondary: "56, 189, 248", // sky-400
    glow: "20, 184, 166",
  },
  Student: {
    primary: "56, 189, 248",   // sky-400
    secondary: "167, 139, 250", // violet-400
    glow: "14, 165, 233",
  },
};

export default function Interactive3DOrbitalCanvas({
  role,
  paused,
  pointerX,
  pointerY,
}: Interactive3DOrbitalCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetRotRef = useRef({ x: 0, y: 0 });
  const roleRef = useRef(role);
  const pausedRef = useRef(paused);

  useEffect(() => {
    targetRotRef.current = { x: pointerY * 0.45, y: pointerX * 0.55 };
  }, [pointerX, pointerY]);

  useEffect(() => {
    roleRef.current = role;
  }, [role]);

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

    let animId = 0;
    let width = 0;
    let height = 0;
    let currentRotX = 0.22;
    let currentRotY = 0;
    let autoAngle = 0;

    // Build Fibonacci 3D geodesic sphere + outer ambient stars
    const sphereNodes: Node3D[] = [];
    const sphereCount = 58;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < sphereCount; i++) {
      const y = 1 - (i / (sphereCount - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const r = 215;
      const x = Math.cos(theta) * radiusAtY * r;
      const z = Math.sin(theta) * radiusAtY * r;
      const py = y * r;
      sphereNodes.push({
        x,
        y: py,
        z,
        baseX: x,
        baseY: py,
        baseZ: z,
        size: i % 5 === 0 ? 3.2 : 1.9,
        phase: i * 0.35,
      });
    }

    const starCount = 46;
    const stars: Node3D[] = Array.from({ length: starCount }, (_, i) => {
      const angle = (i / starCount) * Math.PI * 2;
      const dist = 290 + ((i * 73) % 340);
      const y = (((i * 97) % 500) - 250) * 1.1;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      return {
        x,
        y,
        z,
        baseX: x,
        baseY: y,
        baseZ: z,
        size: (i % 3) + 1.1,
        phase: i * 0.7,
      };
    });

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

    const project = (x: number, y: number, z: number, cx: number, cy: number) => {
      const fov = 720;
      const depth = z + 640;
      if (depth <= 40) return null;
      const scale = fov / depth;
      return {
        sx: cx + x * scale,
        sy: cy + y * scale,
        scale,
        z,
      };
    };

    const rotatePoint = (nx: number, ny: number, nz: number, rx: number, ry: number) => {
      // Rotate Y
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const x1 = nx * cosY - nz * sinY;
      const z1 = nx * sinY + nz * cosY;

      // Rotate X
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const y2 = ny * cosX - z1 * sinX;
      const z2 = ny * sinX + z1 * cosX;

      return { x: x1, y: y2, z: z2 };
    };

    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!pausedRef.current && !prefersReduced) {
        autoAngle += dt * 0.24;
      }

      // Smoothly damp camera towards pointer target
      currentRotX += (0.24 + targetRotRef.current.x - currentRotX) * 0.06;
      currentRotY += (autoAngle + targetRotRef.current.y - currentRotY) * 0.06;

      ctx.clearRect(0, 0, width, height);

      // Anchor primary geodesic core on right half (desktop) + subtle security lattice halo behind left auth card
      const cx = width >= 1024 ? width * 0.72 : width * 0.5;
      const cy = height * 0.5;
      const palette = ROLE_RGB[roleRef.current];

      // 0. Left-side 3D Isometric Security Lattice Halo behind Auth Card (desktop)
      if (width >= 1024) {
        const lx = width * 0.25;
        const ly = height * 0.5;
        for (let rIdx = 0; rIdx < 3; rIdx++) {
          const haloR = 175 + rIdx * 48;
          const hTiltX = currentRotX * 0.7 + (rIdx - 1) * 0.45;
          const hTiltY = -currentRotY * 0.65 + rIdx * 0.6;
          ctx.beginPath();
          let started = false;
          for (let a = 0; a <= 64; a++) {
            const t = (a / 64) * Math.PI * 2;
            const pt = rotatePoint(Math.cos(t) * haloR, 0, Math.sin(t) * haloR, hTiltX, hTiltY);
            const pr = project(pt.x, pt.y, pt.z, lx, ly);
            if (!pr) continue;
            if (!started) {
              ctx.moveTo(pr.sx, pr.sy);
              started = true;
            } else {
              ctx.lineTo(pr.sx, pr.sy);
            }
          }
          ctx.strokeStyle =
            rIdx % 2 === 0
              ? `rgba(${palette.primary}, 0.16)`
              : `rgba(${palette.secondary}, 0.12)`;
          ctx.lineWidth = rIdx === 1 ? 1.2 : 0.85;
          ctx.stroke();

          // Orbiting node beads on each ring
          const beadAngle = (pausedRef.current || prefersReduced ? 0 : now * 0.00055) * (rIdx % 2 === 0 ? 1 : -1) + rIdx * 2.1;
          const bPt = rotatePoint(Math.cos(beadAngle) * haloR, 0, Math.sin(beadAngle) * haloR, hTiltX, hTiltY);
          const bPr = project(bPt.x, bPt.y, bPt.z, lx, ly);
          if (bPr) {
            ctx.beginPath();
            ctx.arc(bPr.sx, bPr.sy, Math.max(1.5, 3.2 * bPr.scale), 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${palette.primary}, 0.75)`;
            ctx.fill();
          }
        }
      }

      // 1. Subtle 3D orbital rings
      for (let ringIdx = 0; ringIdx < 2; ringIdx++) {
        const ringRadius = ringIdx === 0 ? 255 : 310;
        const tiltX = ringIdx === 0 ? currentRotX + 0.55 : currentRotX - 0.72;
        const tiltY = ringIdx === 0 ? currentRotY * 0.8 : -currentRotY * 0.5;
        ctx.beginPath();
        let started = false;
        for (let a = 0; a <= 72; a++) {
          const theta = (a / 72) * Math.PI * 2;
          const rx = Math.cos(theta) * ringRadius;
          const rz = Math.sin(theta) * ringRadius;
          const pt = rotatePoint(rx, 0, rz, tiltX, tiltY);
          const proj = project(pt.x, pt.y, pt.z, cx, cy);
          if (!proj) continue;
          if (!started) {
            ctx.moveTo(proj.sx, proj.sy);
            started = true;
          } else {
            ctx.lineTo(proj.sx, proj.sy);
          }
        }
        ctx.strokeStyle =
          ringIdx === 0
            ? `rgba(${palette.primary}, 0.22)`
            : `rgba(${palette.secondary}, 0.16)`;
        ctx.lineWidth = ringIdx === 0 ? 1.3 : 1;
        ctx.stroke();
      }

      // 2. Project sphere nodes
      const projectedSphere: Array<{
        sx: number;
        sy: number;
        scale: number;
        z: number;
        size: number;
      }> = [];

      const breath = pausedRef.current || prefersReduced ? 1 : 1 + Math.sin(now * 0.0014) * 0.03;

      for (const node of sphereNodes) {
        const pt = rotatePoint(
          node.baseX * breath,
          node.baseY * breath,
          node.baseZ * breath,
          currentRotX,
          currentRotY
        );
        const proj = project(pt.x, pt.y, pt.z, cx, cy);
        if (proj) {
          projectedSphere.push({ ...proj, size: node.size });
        }
      }

      // 3. Connect nearby geodesic neighbors in 3D space
      ctx.lineWidth = 0.8;
      for (let i = 0; i < projectedSphere.length; i++) {
        const a = projectedSphere[i];
        for (let j = i + 1; j < projectedSphere.length; j++) {
          const b = projectedSphere[j];
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const distSq = dx * dx + dy * dy;
          if (distSq < 9200) {
            const depthAlpha = Math.max(0.03, Math.min(0.28, (300 - (a.z + b.z) * 0.5) / 900));
            ctx.strokeStyle = `rgba(${palette.primary}, ${depthAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      // 4. Draw outer stars + sphere nodes sorted back-to-front
      const allPoints = [
        ...stars.map((s) => {
          const pt = rotatePoint(s.baseX, s.baseY, s.baseZ, currentRotX * 0.4, currentRotY * 0.4);
          const p = project(pt.x, pt.y, pt.z, cx, cy);
          return p ? { ...p, size: s.size, isCore: false } : null;
        }),
        ...projectedSphere.map((p) => ({ ...p, isCore: true })),
      ].filter(Boolean) as Array<{
        sx: number;
        sy: number;
        scale: number;
        z: number;
        size: number;
        isCore: boolean;
      }>;

      allPoints.sort((a, b) => b.z - a.z);

      for (const p of allPoints) {
        const alpha = p.isCore
          ? Math.max(0.2, Math.min(0.95, (280 - p.z) / 380))
          : Math.max(0.12, Math.min(0.55, (400 - p.z) / 600));
        const r = Math.max(0.8, p.size * p.scale);
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fillStyle = p.isCore
          ? `rgba(${palette.primary}, ${alpha.toFixed(2)})`
          : `rgba(${palette.secondary}, ${alpha.toFixed(2)})`;
        ctx.fill();
      }

      animId = requestAnimationFrame(drawFrame);
    };

    animId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}
