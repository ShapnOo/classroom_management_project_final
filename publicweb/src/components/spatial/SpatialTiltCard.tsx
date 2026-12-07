"use client";

import React, { useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

interface SpatialTiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  disabled?: boolean;
}

export default function SpatialTiltCard({
  children,
  className = "",
  maxTilt = 6,
  disabled = false,
}: SpatialTiltCardProps) {
  const [hovered, setHovered] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const springCfg = { stiffness: 190, damping: 24, mass: 0.6 };
  const rotateY = useSpring(useTransform(rawX, [-0.5, 0.5], [-maxTilt, maxTilt]), springCfg);
  const rotateX = useSpring(useTransform(rawY, [-0.5, 0.5], [maxTilt, -maxTilt]), springCfg);
  const glareX = useSpring(useTransform(rawX, [-0.5, 0.5], [15, 85]), springCfg);
  const glareY = useSpring(useTransform(rawY, [-0.5, 0.5], [15, 85]), springCfg);

  const glareBg = useTransform(
    [glareX, glareY],
    ([gx, gy]) =>
      `radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,0.28), transparent 58%)`
  );

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLeave = () => {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <div style={{ perspective: "1300px" }} className="w-full h-full">
      <motion.div
        onPointerEnter={() => setHovered(true)}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        style={{
          rotateX: disabled ? 0 : rotateX,
          rotateY: disabled ? 0 : rotateY,
          transformStyle: "preserve-3d",
        }}
        className={`relative w-full h-full ${className}`}
      >
        {hovered && !disabled && (
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 rounded-[inherit] pointer-events-none z-10"
            style={{ background: glareBg }}
          />
        )}
        {children}
      </motion.div>
    </div>
  );
}
