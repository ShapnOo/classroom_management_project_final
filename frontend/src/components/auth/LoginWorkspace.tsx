"use client";

import { useState, useEffect } from "react";
import { Pause, Play } from "lucide-react";
import LoginForm from "./LoginForm";
import AnimatedSide from "./AnimatedSide";
import Interactive3DOrbitalCanvas, { LoginRoleTheme } from "./Interactive3DOrbitalCanvas";

export default function LoginWorkspace() {
  const [role, setRole] = useState<LoginRoleTheme>("Admin");
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [motionPaused, setMotionPaused] = useState(false);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setMotionPaused(true);
    }
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (motionPaused) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setPointer({ x: nx, y: ny });
  };

  const handlePointerLeave = () => {
    setPointer({ x: 0, y: 0 });
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative flex min-h-screen bg-[#040c16] overflow-hidden"
    >
      {/* ── Ambient Gradient Depth Layers ── */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            role === "Admin"
              ? "radial-gradient(circle at 72% 45%, rgba(16,185,129,0.16), transparent 52%), radial-gradient(circle at 22% 20%, rgba(99,102,241,0.12), transparent 45%)"
              : role === "Teacher"
              ? "radial-gradient(circle at 72% 45%, rgba(20,184,166,0.18), transparent 52%), radial-gradient(circle at 22% 20%, rgba(56,189,248,0.12), transparent 45%)"
              : "radial-gradient(circle at 72% 45%, rgba(56,189,248,0.18), transparent 52%), radial-gradient(circle at 22% 20%, rgba(167,139,250,0.12), transparent 45%)",
        }}
      />

      {/* ── Interactive Full-Viewport 3D Geodesic Canvas ── */}
      <Interactive3DOrbitalCanvas
        role={role}
        paused={motionPaused}
        pointerX={pointer.x}
        pointerY={pointer.y}
      />

      {/* ── Left Column: Tactile 3D Liquid-Glass Auth Card ── */}
      <div className="flex-1 flex flex-col justify-center relative z-10 py-6 px-4 sm:px-6 lg:border-r lg:border-white/10">
        <LoginForm
          selectedRole={role}
          onRoleChange={setRole}
          pointerX={pointer.x}
          pointerY={pointer.y}
          paused={motionPaused}
        />
      </div>

      {/* ── Right Column: Interactive 3D Spatial Stage ── */}
      <div className="hidden lg:flex flex-1 relative z-10">
        <AnimatedSide
          role={role}
          pointerX={pointer.x}
          pointerY={pointer.y}
          paused={motionPaused}
        />
      </div>

      {/* ── Accessible Pause/Resume 3D Motion Control (WCAG 2.2.2) ── */}
      <button
        type="button"
        onClick={() => setMotionPaused((p) => !p)}
        className="fixed bottom-4 right-4 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-white/15 text-slate-300 hover:text-white text-[11px] font-semibold backdrop-blur-md transition-colors cursor-pointer shadow-lg"
        title={motionPaused ? "Resume 3D Spatial Motion" : "Pause 3D Spatial Motion"}
      >
        {motionPaused ? (
          <>
            <Play className="w-3 h-3 text-emerald-400" />
            <span>Play 3D Motion</span>
          </>
        ) : (
          <>
            <Pause className="w-3 h-3 text-slate-400" />
            <span>Pause 3D</span>
          </>
        )}
      </button>
    </div>
  );
}
