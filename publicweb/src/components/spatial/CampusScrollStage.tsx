"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { CheckCircle2, Calendar, Award, BookOpen, ShieldCheck } from "lucide-react";

interface CampusScrollStageProps {
  disabled?: boolean;
}

export default function CampusScrollStage({ disabled = false }: CampusScrollStageProps) {
  const scrollTrackRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: scrollTrackRef,
    offset: ["start end", "end end"],
  });

  // Dramatic 3D Apple-style Scroll-Driven Perspective Stage
  const mainRotateX = useTransform(scrollYProgress, [0, 0.55, 0.9], [24, 6, 0]);
  const mainRotateY = useTransform(scrollYProgress, [0, 0.55, 0.9], [-12, -3, 0]);
  const mainScale = useTransform(scrollYProgress, [0, 0.6, 0.95], [0.84, 0.96, 1]);
  const mainY = useTransform(scrollYProgress, [0, 0.65], [80, 0]);

  const leftX = useTransform(scrollYProgress, [0.15, 0.85], [60, -16]);
  const leftY = useTransform(scrollYProgress, [0.15, 0.85], [110, -10]);
  const leftRotateY = useTransform(scrollYProgress, [0.15, 0.85], [24, 6]);
  const leftOpacity = useTransform(scrollYProgress, [0.1, 0.45], [0, 1]);

  const rightX = useTransform(scrollYProgress, [0.2, 0.9], [-60, 16]);
  const rightY = useTransform(scrollYProgress, [0.2, 0.9], [130, -14]);
  const rightRotateY = useTransform(scrollYProgress, [0.2, 0.9], [-24, -6]);
  const rightOpacity = useTransform(scrollYProgress, [0.15, 0.5], [0, 1]);

  const ribbonY = useTransform(scrollYProgress, [0.35, 0.9], [55, 0]);
  const ribbonOpacity = useTransform(scrollYProgress, [0.3, 0.65], [0, 1]);

  return (
    <div ref={scrollTrackRef} className="relative md:min-h-[125vh] py-6">
      <div
        className="md:sticky md:top-24 max-w-5xl mx-auto"
        style={{ perspective: "1400px" }}
      >
        <div className="relative">
          {/* Main 3D Perspective Lecture Stage */}
          <motion.div
            style={{
              rotateX: disabled ? 0 : mainRotateX,
              rotateY: disabled ? 0 : mainRotateY,
              scale: disabled ? 1 : mainScale,
              y: disabled ? 0 : mainY,
              transformStyle: "preserve-3d",
            }}
            className="relative rounded-3xl overflow-hidden border border-slate-200 shadow-[0_38px_85px_-20px_rgba(15,23,42,0.28)] bg-slate-900 aspect-[16/9]"
          >
            <img
              src="/images/ju-lecture-hall.jpg"
              alt="Jahangirnagar University faculty mentoring students inside seminar hall"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />

            <div className="absolute bottom-5 left-5 right-5 sm:bottom-8 sm:left-8 sm:right-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
              <div className="space-y-1.5 max-w-xl">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-700/90 text-[11px] font-bold tracking-wide">
                  <BookOpen className="w-3.5 h-3.5" />
                  Academic Seminars &amp; Live Classroom Sessions
                </span>
                <h3 className="text-lg sm:text-2xl font-extrabold tracking-tight">
                  Faculty Mentorship, Guided Coursework &amp; Real-Time Progress
                </h3>
              </div>
              <div className="text-xs font-semibold text-emerald-200 bg-slate-950/70 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/15 shrink-0">
                Session 2026 Active
              </div>
            </div>
          </motion.div>

          {/* Flanking Left 3D Unfolding Card */}
          <motion.div
            style={{
              x: disabled ? 0 : leftX,
              y: disabled ? 0 : leftY,
              rotateY: disabled ? 0 : leftRotateY,
              opacity: disabled ? 1 : leftOpacity,
              transformStyle: "preserve-3d",
            }}
            className="hidden md:block absolute -left-4 lg:-left-10 top-10 w-64 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200 p-4 shadow-[0_24px_50px_-12px_rgba(15,23,42,0.2)]"
          >
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                Academic Calendar
              </span>
              <Calendar className="w-4 h-4 text-emerald-700" />
            </div>
            <p className="text-xs font-extrabold text-slate-900">Spring &amp; Fall Semesters</p>
            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
              Live class timetables, lecture continuity tracking, and examination dates synced directly to each batch.
            </p>
            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Automated Roll Call Sync</span>
            </div>
          </motion.div>

          {/* Flanking Right 3D Unfolding Card */}
          <motion.div
            style={{
              x: disabled ? 0 : rightX,
              y: disabled ? 0 : rightY,
              rotateY: disabled ? 0 : rightRotateY,
              opacity: disabled ? 1 : rightOpacity,
              transformStyle: "preserve-3d",
            }}
            className="hidden md:block absolute -right-4 lg:-right-10 bottom-16 w-64 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200 p-4 shadow-[0_24px_50px_-12px_rgba(15,23,42,0.2)]"
          >
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                Registrar Clearance
              </span>
              <Award className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-xs font-extrabold text-slate-900">Verified Student Dossier</p>
            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
              Official transcripts, continuous assessment breakdowns, and verified Digital Student ID access.
            </p>
            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span>Registrar Verified</span>
            </div>
          </motion.div>
        </div>

        {/* Bottom 3D Stat Ribbon */}
        <motion.div
          style={{
            y: disabled ? 0 : ribbonY,
            opacity: disabled ? 1 : ribbonOpacity,
          }}
          className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4"
        >
          {[
            { label: "Established", value: "1970", note: "Savar Residential Campus" },
            { label: "Campus Grounds", value: "697 Acres", note: "Botanical & Lake Preserve" },
            { label: "Academic Units", value: "6 Faculties", note: "4 Institutes • 34 Depts" },
            { label: "Verification", value: "100% Online", note: "Instant Clearance Status" },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm"
            >
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                {item.label}
              </p>
              <p className="text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">
                {item.value}
              </p>
              <p className="text-[11px] text-emerald-800 font-medium mt-0.5">{item.note}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
