"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { CheckCircle2, Calendar, Award, BookOpen, ShieldCheck } from "lucide-react";

interface CampusScrollStageProps {
  disabled?: boolean;
}

export default function CampusScrollStage({ disabled = false }: CampusScrollStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "center center"],
  });

  const mainRotateX = useTransform(scrollYProgress, [0, 1], [14, 0]);
  const mainScale = useTransform(scrollYProgress, [0, 1], [0.92, 1]);
  const mainY = useTransform(scrollYProgress, [0, 1], [48, 0]);

  const leftY = useTransform(scrollYProgress, [0, 1], [85, -12]);
  const leftRotateY = useTransform(scrollYProgress, [0, 1], [10, -2]);

  const rightY = useTransform(scrollYProgress, [0, 1], [105, -18]);
  const rightRotateY = useTransform(scrollYProgress, [0, 1], [-10, 2]);

  const ribbonY = useTransform(scrollYProgress, [0, 1], [50, 0]);

  return (
    <div ref={containerRef} className="relative py-8" style={{ perspective: "1500px" }}>
      <div className="relative max-w-5xl mx-auto">
        {/* Main 3D Perspective Photographic Stage */}
        <motion.div
          style={{
            rotateX: disabled ? 0 : mainRotateX,
            scale: disabled ? 1 : mainScale,
            y: disabled ? 0 : mainY,
            transformStyle: "preserve-3d",
          }}
          className="relative rounded-3xl overflow-hidden border border-slate-200/90 shadow-[0_32px_70px_-18px_rgba(15,23,42,0.22)] bg-slate-900 aspect-[16/9]"
        >
          <img
            src="/images/ju-lecture-hall.png"
            alt="Jahangirnagar University seminar and lecture hall"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />

          <div className="absolute bottom-5 left-5 right-5 sm:bottom-8 sm:left-8 sm:right-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
            <div className="space-y-1 max-w-lg">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-600/90 text-[11px] font-bold tracking-wide">
                <BookOpen className="w-3.5 h-3.5" />
                Departmental Teaching &amp; Seminar Facilities
              </span>
              <h3 className="text-lg sm:text-2xl font-extrabold tracking-tight">
                Interactive Classrooms, Digital Attendance &amp; Guided Coursework
              </h3>
            </div>
            <div className="text-xs font-semibold text-emerald-200 bg-slate-950/60 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/15 shrink-0">
              Session 2026 Active
            </div>
          </div>
        </motion.div>

        {/* Floating Left 3D Parallax Card (Course & Schedule Preview) */}
        <motion.div
          style={{
            y: disabled ? 0 : leftY,
            rotateY: disabled ? 0 : leftRotateY,
            transformStyle: "preserve-3d",
          }}
          className="hidden md:block absolute -left-6 lg:-left-10 top-8 w-64 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200 p-4 shadow-xl shadow-slate-900/10"
        >
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
              Academic Calendar
            </span>
            <Calendar className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-xs font-extrabold text-slate-900">Spring &amp; Fall Semesters</p>
          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
            Real-time class timetables, lecture continuity logs, and exam schedules synced directly to your student account.
          </p>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Automated Roll Call Tracking</span>
          </div>
        </motion.div>

        {/* Floating Right 3D Parallax Card (Verification & Transcript Preview) */}
        <motion.div
          style={{
            y: disabled ? 0 : rightY,
            rotateY: disabled ? 0 : rightRotateY,
            transformStyle: "preserve-3d",
          }}
          className="hidden md:block absolute -right-6 lg:-right-10 bottom-14 w-64 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200 p-4 shadow-xl shadow-slate-900/10"
        >
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
              Registrar Clearance
            </span>
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-xs font-extrabold text-slate-900">Verified Student Dossier</p>
          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
            Digital academic transcripts, continuous evaluation breakdown, and statutory clearance certificates.
          </p>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
            <span>Registrar Approved Records</span>
          </div>
        </motion.div>

        {/* Bottom Parallax Stat Ribbon */}
        <motion.div
          style={{ y: disabled ? 0 : ribbonY }}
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
              className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs"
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
