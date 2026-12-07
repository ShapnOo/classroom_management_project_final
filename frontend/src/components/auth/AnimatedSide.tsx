"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "framer-motion";
import {
  GraduationCap,
  Users,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Radio,
  Layers,
  Clock,
  Award,
  Presentation,
  Move,
  RotateCcw,
  BarChart3,
  BookOpen,
} from "lucide-react";
import type { LoginRoleTheme } from "./Interactive3DOrbitalCanvas";

interface AnimatedSideProps {
  role?: LoginRoleTheme;
  pointerX?: number;
  pointerY?: number;
  paused?: boolean;
}

const ROLE_SHOWCASE: Record<
  LoginRoleTheme,
  {
    badge: string;
    headingTop: string;
    headingAccent: string;
    gradientText: string;
    subtext: string;
    cardTitle: string;
    cardSub: string;
    roomPill: string;
    leftMetricLabel: string;
    leftMetricVal: string;
    leftPct: number;
    leftFooterA: string;
    leftFooterB: string;
    rightMetricLabel: string;
    rightMetricVal: string;
    rightPct: number;
    rightFooterA: string;
    rightFooterB: string;
    accentGlow: string;
    iconBg: string;
  }
> = {
  Admin: {
    badge: "Unified Institutional Governance",
    headingTop: "Next-Gen Academic &",
    headingAccent: "Campus Intelligence",
    gradientText: "from-emerald-300 via-teal-200 to-sky-300",
    subtext:
      "Orchestrate departments, faculty assignments, statutory candidate verification, and real-time analytics across Jahangirnagar University.",
    cardTitle: "Institutional Operations Matrix",
    cardSub: "Central Control Plane • Dept. of CSE",
    roomPill: "15 Depts",
    leftMetricLabel: "Onboarding Verified",
    leftMetricVal: "100%",
    leftPct: 100,
    leftFooterA: "6 Statutory Docs",
    leftFooterB: "Zero Backlog",
    rightMetricLabel: "Active Classrooms",
    rightMetricVal: "24 / 24",
    rightPct: 96,
    rightFooterA: "5 Live Batches",
    rightFooterB: "Synced DB",
    accentGlow: "via-emerald-400",
    iconBg: "from-emerald-500 to-teal-600",
  },
  Teacher: {
    badge: "Live Interactive Teaching Cockpit",
    headingTop: "Real-Time Lectures &",
    headingAccent: "Classroom Telemetry",
    gradientText: "from-teal-300 via-cyan-200 to-indigo-300",
    subtext:
      "Conduct live classes with built-in stopwatch, instant PPTX/PDF slide sync, pulse polls, cold-call roll call, and direct grading.",
    cardTitle: "Database Systems (CSE-305)",
    cardSub: "Prof. Dr. Shamim Al Mamun • Live Cockpit",
    roomPill: "Room 402",
    leftMetricLabel: "Live Roll Call",
    leftMetricVal: "95%",
    leftPct: 95,
    leftFooterA: "19 Present",
    leftFooterB: "Spring 2026 - A",
    rightMetricLabel: "Slide Telemetry",
    rightMetricVal: "Slide 14/24",
    rightPct: 58,
    rightFooterA: "Presenter Synced",
    rightFooterB: "Live Timer",
    accentGlow: "via-cyan-400",
    iconBg: "from-teal-500 to-sky-600",
  },
  Student: {
    badge: "Unified Student Academic Hub",
    headingTop: "Your Coursework, Slides &",
    headingAccent: "Academic Roadmap",
    gradientText: "from-sky-300 via-indigo-200 to-violet-300",
    subtext:
      "Access class-wise lecture timelines, self-study slide decks, assignment submissions, CT scores, and verified semester transcripts.",
    cardTitle: "Bachelor of Science in CSE",
    cardSub: "Digital Student ID Verified • Session 2026",
    roomPill: "Sem 1–8",
    leftMetricLabel: "Term Attendance",
    leftMetricVal: "96%",
    leftPct: 96,
    leftFooterA: "24 Sessions",
    leftFooterB: "Good Standing",
    rightMetricLabel: "Cumulative CGPA",
    rightMetricVal: "3.92 / 4.00",
    rightPct: 92,
    rightFooterA: "Transcript Live",
    rightFooterB: "Dean's List",
    accentGlow: "via-sky-400",
    iconBg: "from-sky-500 to-indigo-600",
  },
};

export default function AnimatedSide({
  role = "Admin",
  pointerX = 0,
  pointerY = 0,
  paused = false,
}: AnimatedSideProps) {
  const [dragKey, setDragKey] = useState(0);
  const [hasMovedCards, setHasMovedCards] = useState(false);

  const springConfig = { stiffness: 170, damping: 22, mass: 0.6 };
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const rotateY = useSpring(useTransform(rawX, [-1, 1], [-12, 12]), springConfig);
  const rotateX = useSpring(useTransform(rawY, [-1, 1], [10, -10]), springConfig);
  const glareX = useSpring(useTransform(rawX, [-1, 1], [15, 85]), springConfig);
  const glareY = useSpring(useTransform(rawY, [-1, 1], [15, 85]), springConfig);

  useEffect(() => {
    if (paused) {
      rawX.set(0);
      rawY.set(0);
      return;
    }
    rawX.set(pointerX);
    rawY.set(pointerY);
  }, [pointerX, pointerY, paused, rawX, rawY]);

  const glareBg = useTransform(
    [glareX, glareY],
    ([gx, gy]) =>
      `radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,0.16), transparent 55%)`
  );

  const data = ROLE_SHOWCASE[role];

  return (
    <div className="relative w-full h-full flex flex-col justify-between p-8 xl:p-12 text-white select-none">
      {/* ── Top Telemetry Bar ── */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-20 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/15 backdrop-blur-xl shadow-inner">
          <span className="relative flex h-2 w-2">
            {!paused && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            )}
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
          <span className="text-[11px] font-mono tracking-wider font-semibold text-emerald-300 uppercase">
            Campus Network Online
          </span>
          <span className="text-white/20 text-xs">•</span>
          <span className="text-[11px] text-slate-300 font-mono">Session 2026</span>
        </div>

        <div className="flex items-center gap-2">
          {hasMovedCards && (
            <button
              type="button"
              onClick={() => {
                setDragKey((k) => k + 1);
                setHasMovedCards(false);
              }}
              className="flex items-center gap-1 text-[11px] text-emerald-300 hover:text-white font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 px-2.5 py-1 rounded-xl border border-emerald-400/30 transition-colors cursor-pointer"
              title="Reset moved 3D cards"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Layout</span>
            </button>
          )}
          <div className="flex items-center gap-1.5 text-[11px] text-slate-300 font-medium bg-white/[0.06] px-3 py-1 rounded-xl border border-white/10 backdrop-blur-xl">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>JWT &amp; RBAC Protected</span>
          </div>
        </div>
      </motion.div>

      {/* ── Central 3D Perspective Stage ── */}
      <div
        className="relative z-10 my-auto py-6 space-y-6 max-w-xl mx-auto w-full"
        style={{ perspective: "1200px" }}
      >
        {/* Role-Reactive Title */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`title-${role}`}
            initial={paused ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={paused ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="space-y-3"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.07] border border-white/15 text-emerald-300 text-xs font-semibold backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>{data.badge}</span>
            </div>

            <h2 className="text-3xl xl:text-4xl font-extrabold tracking-tight text-white leading-[1.16]">
              {data.headingTop} <br />
              <span
                className={`bg-gradient-to-r ${data.gradientText} bg-clip-text text-transparent`}
              >
                {data.headingAccent}
              </span>
            </h2>

            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-lg">
              {data.subtext}
            </p>
          </motion.div>
        </AnimatePresence>

        {/* ── 3D Tiltable + Movable Hero Spatial Card ── */}
        <motion.div
          key={`hero-${dragKey}`}
          drag={!paused}
          dragMomentum={false}
          dragElastic={0.14}
          onDragStart={() => setHasMovedCards(true)}
          whileDrag={{ scale: 1.02, cursor: "grabbing" }}
          style={{
            rotateX: paused ? 0 : rotateX,
            rotateY: paused ? 0 : rotateY,
            transformStyle: "preserve-3d",
          }}
          className="relative rounded-3xl bg-slate-900/55 border border-white/20 p-5 xl:p-6 backdrop-blur-2xl shadow-[0_32px_80px_-12px_rgba(0,0,0,0.75)] space-y-4 cursor-grab group"
        >
          {/* Dynamic Pointer Specular Glare */}
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 rounded-3xl pointer-events-none"
            style={{ background: glareBg }}
          />
          {/* Specular Top Edge */}
          <div
            className={`absolute top-0 inset-x-6 h-[1.5px] bg-gradient-to-r from-transparent ${data.accentGlow} to-transparent opacity-90`}
          />

          {/* Floating Drag Hint Badge (3D elevated Z layer) */}
          <div
            className="absolute -top-3 right-5 px-2.5 py-0.5 rounded-full bg-slate-950/90 border border-white/20 text-[10px] font-semibold text-slate-300 flex items-center gap-1 shadow-lg pointer-events-none"
            style={{ transform: "translateZ(42px)" }}
          >
            <Move className="w-2.5 h-2.5 text-emerald-400" />
            <span>Interactive 3D Card • Drag or Tilt</span>
          </div>

          {/* Card Header (3D Mid-Depth Layer) */}
          <div
            className="flex items-center justify-between pb-3.5 border-b border-white/10 relative"
            style={{ transform: "translateZ(26px)" }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${data.iconBg} flex items-center justify-center text-white shadow-lg shrink-0`}
                style={{ transform: "translateZ(18px)" }}
              >
                {role === "Admin" ? (
                  <BarChart3 className="w-5 h-5" />
                ) : role === "Teacher" ? (
                  <Presentation className="w-5 h-5" />
                ) : (
                  <BookOpen className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-[13px] font-bold text-white flex flex-wrap items-center gap-2">
                  <span className="truncate">{data.cardTitle}</span>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 inline-flex items-center gap-1 shrink-0">
                    <Radio className="w-2.5 h-2.5 text-emerald-400" />
                    LIVE SYNC
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5 truncate">{data.cardSub}</p>
              </div>
            </div>

            <span className="text-[11px] font-mono text-emerald-300 bg-emerald-950/70 px-2.5 py-1 rounded-lg border border-emerald-500/30 font-bold shrink-0">
              {data.roomPill}
            </span>
          </div>

          {/* Inner 3D Telemetry Tiles (Popping further in Z space) */}
          <div
            className="grid grid-cols-2 gap-3 pt-1 relative"
            style={{ transform: "translateZ(36px)" }}
          >
            <div className="p-3.5 rounded-2xl bg-white/[0.06] border border-white/10 space-y-2 shadow-inner">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-300 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-400" />
                  {data.leftMetricLabel}
                </span>
                <span className="font-mono font-bold text-white">{data.leftMetricVal}</span>
              </div>
              <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                <motion.div
                  key={`lbar-${role}`}
                  initial={paused ? false : { width: 0 }}
                  animate={{ width: `${data.leftPct}%` }}
                  transition={{ duration: 0.7 }}
                  className="h-full bg-gradient-to-r from-emerald-400 to-teal-400 rounded-full"
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>{data.leftFooterA}</span>
                <span>{data.leftFooterB}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/[0.06] border border-white/10 space-y-2 shadow-inner">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-sky-400" />
                  {data.rightMetricLabel}
                </span>
                <span className="font-mono font-bold text-sky-300">{data.rightMetricVal}</span>
              </div>
              <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                <motion.div
                  key={`rbar-${role}`}
                  initial={paused ? false : { width: 0 }}
                  animate={{ width: `${data.rightPct}%` }}
                  transition={{ duration: 0.7, delay: 0.1 }}
                  className="h-full bg-gradient-to-r from-teal-400 to-sky-400 rounded-full"
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>{data.rightFooterA}</span>
                <span className="text-emerald-400 font-semibold">{data.rightFooterB}</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ── Movable 3D Floating Satellite Cards ── */}
        <div
          key={`satellites-${dragKey}`}
          className="grid grid-cols-3 gap-3 relative"
          style={{ transformStyle: "preserve-3d" }}
        >
          {[
            {
              value: "12",
              label: "Programs",
              icon: Layers,
              iconClass: "bg-emerald-500/20 text-emerald-300",
              drift: -5,
              duration: 4.8,
            },
            {
              value: "5",
              label: "Active Batches",
              icon: GraduationCap,
              iconClass: "bg-teal-500/20 text-teal-300",
              drift: 6,
              duration: 5.4,
            },
            {
              value: "100",
              label: "Students",
              icon: Award,
              iconClass: "bg-sky-500/20 text-sky-300",
              drift: -5,
              duration: 5.1,
            },
          ].map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                drag={!paused}
                dragMomentum={false}
                dragElastic={0.22}
                onDragStart={() => setHasMovedCards(true)}
                whileHover={paused ? undefined : { y: -4, scale: 1.03 }}
                whileDrag={{ scale: 1.07, zIndex: 50, cursor: "grabbing" }}
                animate={paused ? { y: 0 } : { y: [0, stat.drift, 0] }}
                transition={{
                  y: {
                    duration: stat.duration,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: idx * 0.45,
                  },
                }}
                style={{
                  rotateX: paused ? 0 : rotateX,
                  rotateY: paused ? 0 : rotateY,
                  transformStyle: "preserve-3d",
                }}
                className="p-3.5 rounded-2xl bg-slate-900/55 border border-white/15 hover:border-emerald-400/40 backdrop-blur-xl flex items-center gap-2.5 shadow-xl cursor-grab transition-colors"
                title="Drag to move card in 3D space"
              >
                <div
                  className={`w-9 h-9 rounded-xl ${stat.iconClass} flex items-center justify-center shrink-0`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-sm font-extrabold text-white block leading-tight font-mono">
                    {stat.value}
                  </span>
                  <span className="text-[10px] text-slate-400 block leading-tight">
                    {stat.label}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* ── Bottom Institutional Brand Bar ── */}
      <div className="relative z-20 pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400 font-medium">
        <span className="flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>Jahangirnagar University • Savar, Dhaka-1342</span>
        </span>
        <span className="text-slate-500 font-mono text-[10px]">
          Spatial Engine • 2026
        </span>
      </div>
    </div>
  );
}
