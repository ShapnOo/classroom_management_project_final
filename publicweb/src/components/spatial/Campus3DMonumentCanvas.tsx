"use client";

import { useEffect, useRef } from "react";

interface Campus3DMonumentCanvasProps {
  variant?: "hero" | "architectural";
  paused?: boolean;
  className?: string;
}

type Vec3 = [number, number, number];
interface Face {
  verts: number[];
  color: [number, number, number];
  alpha?: number;
}

function createBox(
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  color: [number, number, number],
  alpha = 1
): { vertices: Vec3[]; faces: Face[] } {
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;
  const vertices: Vec3[] = [
    [cx - hw, cy - hh, cz - hd],
    [cx + hw, cy - hh, cz - hd],
    [cx + hw, cy + hh, cz - hd],
    [cx - hw, cy + hh, cz - hd],
    [cx - hw, cy - hh, cz + hd],
    [cx + hw, cy - hh, cz + hd],
    [cx + hw, cy + hh, cz + hd],
    [cx - hw, cy + hh, cz + hd],
  ];
  const faces: Face[] = [
    { verts: [0, 1, 2, 3], color, alpha }, // back
    { verts: [4, 5, 6, 7], color, alpha }, // front
    { verts: [0, 4, 7, 3], color, alpha }, // left
    { verts: [1, 5, 6, 2], color, alpha }, // right
    { verts: [0, 1, 5, 4], color, alpha }, // top
    { verts: [3, 2, 6, 7], color, alpha }, // bottom
  ];
  return { vertices, faces };
}

function createOctahedron(
  cx: number,
  cy: number,
  cz: number,
  r: number,
  h: number,
  color: [number, number, number],
  alpha = 0.92
): { vertices: Vec3[]; faces: Face[] } {
  const vertices: Vec3[] = [
    [cx, cy - h, cz], // top 0
    [cx + r, cy, cz], // 1
    [cx, cy, cz + r], // 2
    [cx - r, cy, cz], // 3
    [cx, cy, cz - r], // 4
    [cx, cy + h, cz], // bottom 5
  ];
  const faces: Face[] = [
    { verts: [0, 1, 2], color, alpha },
    { verts: [0, 2, 3], color, alpha },
    { verts: [0, 3, 4], color, alpha },
    { verts: [0, 4, 1], color, alpha },
    { verts: [5, 2, 1], color, alpha },
    { verts: [5, 3, 2], color, alpha },
    { verts: [5, 4, 3], color, alpha },
    { verts: [5, 1, 4], color, alpha },
  ];
  return { vertices, faces };
}

export default function Campus3DMonumentCanvas({
  variant = "architectural",
  paused = false,
  className = "",
}: Campus3DMonumentCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  const stateRef = useRef({
    dragging: false,
    lastX: 0,
    lastY: 0,
    rotX: 0.36,
    rotY: -0.58,
    velX: 0,
    velY: 0,
    hoverX: 0,
    hoverY: 0,
  });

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

    // Build authentic architectural mesh: Terracotta brick heritage columns + stepped courtyard + emerald prism
    const brick: [number, number, number] = [180, 83, 62];
    const brickWarm: [number, number, number] = [205, 102, 74];
    const stone: [number, number, number] = [226, 232, 240];
    const slateBase: [number, number, number] = [15, 45, 38];
    const emeraldPrism: [number, number, number] = [16, 185, 129];

    const staticParts = [
      // Stepped Campus Plaza Base
      createBox(0, 88, 0, 210, 14, 210, slateBase, 0.95),
      createBox(0, 74, 0, 160, 12, 160, stone, 0.98),
      // Three ascending Jahangirnagar terracotta brick academic towers (Shaheed Minar inspired proportions)
      createBox(-48, 8, -18, 26, 122, 26, brick, 0.98),
      createBox(0, -14, -26, 30, 166, 28, brickWarm, 0.99),
      createBox(48, 18, -18, 24, 102, 24, brick, 0.98),
      // Horizontal architectural lintel beam tying towers
      createBox(0, -34, -22, 134, 12, 34, stone, 0.98),
      // Flanking courtyard blocks
      createBox(-52, 54, 42, 42, 28, 34, stone, 0.96),
      createBox(52, 58, 42, 36, 20, 34, brickWarm, 0.96),
    ];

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

    const rotatePt = (v: Vec3, rx: number, ry: number): Vec3 => {
      const cy = Math.cos(ry);
      const sy = Math.sin(ry);
      const x1 = v[0] * cy - v[2] * sy;
      const z1 = v[0] * sy + v[2] * cy;

      const cx = Math.cos(rx);
      const sx = Math.sin(rx);
      const y2 = v[1] * cx - z1 * sx;
      const z2 = v[1] * sx + z1 * cx;

      return [x1, y2, z2];
    };

    const lightDir: Vec3 = [0.55, -0.7, 0.45];
    const lightLen = Math.hypot(lightDir[0], lightDir[1], lightDir[2]);
    const lx = lightDir[0] / lightLen;
    const ly = lightDir[1] / lightLen;
    const lz = lightDir[2] / lightLen;

    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const st = stateRef.current;
      const scrollInfluence =
        typeof window !== "undefined" ? (window.scrollY || 0) * 0.0008 : 0;

      if (!st.dragging) {
        if (!pausedRef.current && !prefersReduced) {
          st.rotY += dt * 0.28 + st.velY;
          st.rotX += st.velX;
          st.rotX += (0.34 + st.hoverY * 0.25 - st.rotX) * 0.05;
        }
        st.velX *= 0.93;
        st.velY *= 0.93;
      }

      ctx.clearRect(0, 0, width, height);

      const effectiveRotY = st.rotY + st.hoverX * 0.22 + scrollInfluence;
      const effectiveRotX = st.rotX;

      const cx = width * 0.5;
      const cy = height * 0.53;
      const fov = variant === "hero" ? 540 : 600;
      const camDist = variant === "hero" ? 440 : 420;
      const scaleBoost = Math.min(width, height) / 360;

      // Floating rotating Emerald Glass Octahedron above courtyard
      const bob = pausedRef.current || prefersReduced ? 0 : Math.sin(now * 0.002) * 8;
      const prism = createOctahedron(0, -18 + bob, 32, 22, 32, emeraldPrism, 0.88);
      const prismSpinY =
        pausedRef.current || prefersReduced ? 0 : (now * 0.0011) % (Math.PI * 2);

      // Collect all projected 3D polygons for Painter's Algorithm sorting
      const renderPolys: Array<{
        pts: Array<[number, number]>;
        depth: number;
        fill: string;
        stroke: string;
      }> = [];

      const pushMesh = (
        mesh: { vertices: Vec3[]; faces: Face[] },
        localSpinY = 0
      ) => {
        const transformed = mesh.vertices.map((v) => {
          const spun = localSpinY !== 0 ? rotatePt(v, 0, localSpinY) : v;
          const scaled: Vec3 = [
            spun[0] * scaleBoost,
            spun[1] * scaleBoost,
            spun[2] * scaleBoost,
          ];
          return rotatePt(scaled, effectiveRotX, effectiveRotY);
        });

        for (const f of mesh.faces) {
          const p0 = transformed[f.verts[0]];
          const p1 = transformed[f.verts[1]];
          const p2 = transformed[f.verts[2]];

          // Compute face normal for directional sunlight shading
          const ux = p1[0] - p0[0];
          const uy = p1[1] - p0[1];
          const uz = p1[2] - p0[2];
          const vx = p2[0] - p0[0];
          const vy = p2[1] - p0[1];
          const vz = p2[2] - p0[2];

          let nx = uy * vz - uz * vy;
          let ny = uz * vx - ux * vz;
          let nz = ux * vy - uy * vx;
          const nLen = Math.hypot(nx, ny, nz) || 1;
          nx /= nLen;
          ny /= nLen;
          nz /= nLen;

          // Ensure normal points outward visually for lighting consistency
          const dotCam = nx * 0 + ny * 0 + nz * 1;
          if (dotCam < 0) {
            nx = -nx;
            ny = -ny;
            nz = -nz;
          }

          const diff = Math.max(0.28, Math.min(1.15, 0.48 + (nx * lx + ny * ly + nz * lz) * 0.62));
          const avgZ =
            f.verts.reduce((acc, idx) => acc + transformed[idx][2], 0) /
            f.verts.length;

          const projected: Array<[number, number]> = [];
          let valid = true;
          for (const idx of f.verts) {
            const pt = transformed[idx];
            const z = pt[2] + camDist;
            if (z <= 30) {
              valid = false;
              break;
            }
            const s = fov / z;
            projected.push([cx + pt[0] * s, cy + pt[1] * s]);
          }

          if (!valid) continue;

          const r = Math.min(255, Math.round(f.color[0] * diff));
          const g = Math.min(255, Math.round(f.color[1] * diff));
          const b = Math.min(255, Math.round(f.color[2] * diff));
          const alpha = f.alpha ?? 1;

          renderPolys.push({
            pts: projected,
            depth: avgZ,
            fill: `rgba(${r}, ${g}, ${b}, ${alpha})`,
            stroke: `rgba(${Math.max(0, r - 28)}, ${Math.max(0, g - 28)}, ${Math.max(0, b - 28)}, 0.45)`,
          });
        }
      };

      staticParts.forEach((m) => pushMesh(m));
      pushMesh(prism, prismSpinY);

      // Sort back-to-front
      renderPolys.sort((a, b) => a.depth - b.depth);

      // Soft ground shadow ellipse
      ctx.save();
      const grad = ctx.createRadialGradient(
        cx,
        cy + 100 * scaleBoost,
        12,
        cx,
        cy + 100 * scaleBoost,
        145 * scaleBoost
      );
      grad.addColorStop(0, "rgba(6, 78, 59, 0.24)");
      grad.addColorStop(1, "rgba(6, 78, 59, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(
        cx,
        cy + 100 * scaleBoost,
        145 * scaleBoost,
        42 * scaleBoost,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      // Draw crisp shaded 3D faces
      for (const poly of renderPolys) {
        ctx.beginPath();
        poly.pts.forEach(([px, py], i) => {
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fillStyle = poly.fill;
        ctx.fill();
        ctx.strokeStyle = poly.stroke;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // Subtle architectural compass ring around monument base
      ctx.beginPath();
      let started = false;
      for (let a = 0; a <= 72; a++) {
        const theta = (a / 72) * Math.PI * 2;
        const p = rotatePt(
          [
            Math.cos(theta) * 145 * scaleBoost,
            96 * scaleBoost,
            Math.sin(theta) * 145 * scaleBoost,
          ],
          effectiveRotX,
          effectiveRotY
        );
        const z = p[2] + camDist;
        if (z <= 30) continue;
        const s = fov / z;
        const sx = cx + p[0] * s;
        const sy = cy + p[1] * s;
        if (!started) {
          ctx.moveTo(sx, sy);
          started = true;
        } else {
          ctx.lineTo(sx, sy);
        }
      }
      ctx.strokeStyle = "rgba(16, 185, 129, 0.28)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, [variant]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    stateRef.current.dragging = true;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width && rect.height) {
      stateRef.current.hoverX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      stateRef.current.hoverY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    }
    if (!stateRef.current.dragging) return;
    const dx = e.clientX - stateRef.current.lastX;
    const dy = e.clientY - stateRef.current.lastY;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
    stateRef.current.rotY += dx * 0.01;
    stateRef.current.rotX = Math.max(
      0.08,
      Math.min(0.85, stateRef.current.rotX + dy * 0.008)
    );
    stateRef.current.velY = dx * 0.003;
    stateRef.current.velX = dy * 0.002;
  };

  const handlePointerUp = () => {
    stateRef.current.dragging = false;
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={() => {
        stateRef.current.hoverX = 0;
        stateRef.current.hoverY = 0;
      }}
      aria-label="Jahangirnagar University interactive 3D architectural campus model"
      className={`w-full h-full cursor-grab active:cursor-grabbing touch-none ${className}`}
    />
  );
}
