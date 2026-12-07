"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  Calendar,
  MapPin,
  Mail,
  Phone,
  FileCheck,
  GraduationCap,
  Fingerprint,
  RotateCw,
  Pause,
  Play,
  Layers,
  Globe,
  Cpu,
  CheckCircle2,
  Lock,
  Move,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { api } from "@/lib/api";
import CampusSpatialCanvas from "@/components/spatial/CampusSpatialCanvas";
import SpatialTiltCard from "@/components/spatial/SpatialTiltCard";

const LMS_LOGIN_URL = process.env.NEXT_PUBLIC_LMS_URL
  ? `${process.env.NEXT_PUBLIC_LMS_URL}/auth/login`
  : "http://localhost:3000/auth/login";

const ONBOARDING_STEPS = [
  {
    step: "01",
    title: "Admission Roll & 2FA Verification",
    desc: "Lookup allocated seat via University Roll & Email, then authenticate with instant 2FA OTP.",
  },
  {
    step: "02",
    title: "Bio-Data & 6 Statutory Documents",
    desc: "Submit guardian records, NID/Birth Certificate, transcripts, and photo specimen securely.",
  },
  {
    step: "03",
    title: "Registrar Clearance & LMS Access",
    desc: "Receive central verification approval and unlock live classroom slides, tests & transcripts.",
  },
];

const DEPT_SPOTLIGHTS = [
  {
    code: "CSE",
    name: "Computer Science & Engineering",
    highlight: "AI Systems, Distributed DBs & Live Slide Telemetry",
  },
  {
    code: "IIT",
    name: "Institute of Information Technology",
    highlight: "Software Architecture, Cloud & Verification Labs",
  },
  {
    code: "DATA",
    name: "Data Science & Analytics",
    highlight: "Machine Learning Workflows & Statistical Research",
  },
];

const DEFAULT_NOTICES = [
  {
    id: "NTC-ADM-01",
    ref: "JU/REG/ADM/2026/102",
    date: "Nov 06, 2026",
    title:
      "Mandatory Online E-Verification & Document Submission for Admitted Students (Session 2026)",
    desc: "All students allocated admission seats across university faculties must authenticate their Student ID / Roll Number and submit digital documents through this portal.",
    link: "/onboarding",
  },
  {
    id: "NTC-ACAD-02",
    ref: "JU/REG/ACAD/2026/044",
    date: "Nov 04, 2026",
    title:
      "Central Freshmen Orientation Ceremony & Commencement of Academic Semester Classes",
    desc: "Orientation ceremony for incoming freshmen will be held at Zahir Raihan Auditorium followed by departmental class inaugurations as per the academic calendar.",
    link: "#contact",
  },
  {
    id: "NTC-EXAM-03",
    ref: "JU/COE/EXAM/2026/088",
    date: "Oct 30, 2026",
    title: "Semester Final Examination Registration & Digital Admit Card Issuance",
    desc: "Eligible students are advised to confirm their semester course registrations and clear dues to download authenticated digital admit cards on the LMS portal.",
    link: LMS_LOGIN_URL,
  },
  {
    id: "NTC-ACAD-04",
    ref: "JU/REG/GEN/2026/019",
    date: "Oct 25, 2026",
    title: "Central Library E-Resource Access & Campus High-Speed Network Credentials",
    desc: "Registered students can activate institutional credentials to access global e-journals, digital archives, and campus-wide optical fiber network services.",
    link: "#ecosystem",
  },
];

export default function PublicWebLandingPage() {
  const router = useRouter();
  const [quickRollNo, setQuickRollNo] = useState("");
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [activeHub, setActiveHub] = useState("CSE • Computing");
  const [activeOnboardIdx, setActiveOnboardIdx] = useState(0);
  const [activeDeptIdx, setActiveDeptIdx] = useState(0);
  const [bentoResetKey, setBentoResetKey] = useState(0);
  const [stats, setStats] = useState({
    programs: 12,
    departments: 15,
    batches: 5,
    students: 100,
  });
  const [notices, setNotices] = useState(DEFAULT_NOTICES);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setMotionPaused(true);
    }

    api
      .getPublicLandingData()
      .then((res) => {
        const d = res?.data;
        if (d?.stats) {
          setStats({
            programs: d.stats.totalPrograms ?? d.stats.programs ?? 12,
            departments: d.stats.totalDepartments ?? d.stats.departments ?? 15,
            batches: d.stats.totalBatches ?? d.stats.batches ?? 5,
            students: d.stats.totalStudents ?? d.stats.students ?? 100,
          });
        }
        if (Array.isArray(d?.notices) && d.notices.length > 0) {
          const remote = d.notices.slice(0, 4).map((n: any, idx: number) => ({
            id: n.id || `REMOTE-${idx}`,
            ref: n.priority ? `PRIORITY: ${String(n.priority).toUpperCase()}` : "JU/NOTICE/2026",
            date: n.date
              ? new Date(n.date).toLocaleDateString("en-US", {
                  month: "short",
                  day: "2-digit",
                  year: "numeric",
                })
              : "Session 2026",
            title: n.title,
            desc: n.content || n.description || "Official campus notice published via registrar desk.",
            link: "/onboarding",
          }));
          setNotices(remote);
        }
      })
      .catch(() => {});
  }, []);

  const handleQuickVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickRollNo.trim()) return;
    router.push(`/onboarding?rollNo=${encodeURIComponent(quickRollNo.trim())}`);
  };

  return (
    <div className="relative min-h-screen bg-[#030914] text-slate-100 overflow-x-clip">
      {/* ── Ambient Atmospheric Gradients & Live 3D Lattice Canvas ── */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 75% 24%, rgba(16,185,129,0.16), transparent 48%), radial-gradient(circle at 18% 42%, rgba(56,189,248,0.12), transparent 46%), radial-gradient(circle at 55% 85%, rgba(99,102,241,0.12), transparent 50%)",
        }}
      />
      <CampusSpatialCanvas mode="backdrop" paused={motionPaused} />

      {/* ── 1. INTERACTIVE 3D HERO SECTION ── */}
      <section className="relative z-10 pt-10 pb-14 sm:pt-16 sm:pb-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* LEFT EDITORIAL COLUMN */}
          <motion.div
            initial={motionPaused ? false : { opacity: 0, x: -18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6 space-y-6 text-left"
          >
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-[11px] font-bold text-emerald-300 tracking-wider uppercase backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Jahangirnagar University • Spatial Portal 2026</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.06]">
                Student Identity <br />
                <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-sky-300 bg-clip-text text-transparent">
                  Verification &amp; 3D Hub
                </span>
              </h1>

              <p className="text-sm sm:text-base font-bold text-slate-200">
                Central Admissions Directorate &amp; Academic Cloud Gateway
              </p>

              <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed max-w-lg">
                Authenticate your university seat allocation, verify statutory documents in real time, and unlock interactive live classrooms, transcripts, and syllabus telemetry on a unified 2026 spatial platform.
              </p>
            </div>

            {/* Trust Badges */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] text-emerald-300 font-semibold border border-white/15 backdrop-blur-md">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Statutory 2FA Verification</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] text-slate-200 font-semibold border border-white/15 backdrop-blur-md">
                <FileCheck className="w-3.5 h-3.5 text-sky-400" />
                <span>6-Doc Encrypted Vault</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] text-slate-200 font-semibold border border-white/15 backdrop-blur-md">
                <GraduationCap className="w-3.5 h-3.5 text-teal-400" />
                <span>Instant LMS Clearance</span>
              </span>
            </div>

            {/* Action CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 rounded-xl text-xs font-extrabold transition-all shadow-lg shadow-emerald-500/25 cursor-pointer"
              >
                <span>Begin Candidate Verification</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <a
                href={LMS_LOGIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-3 bg-white/[0.07] hover:bg-white/[0.14] text-white border border-white/15 rounded-xl text-xs font-bold transition-all backdrop-blur-md cursor-pointer"
              >
                <span>Student / Faculty LMS Login</span>
                <ExternalLink className="w-3.5 h-3.5 text-emerald-300" />
              </a>
            </div>
          </motion.div>

          {/* RIGHT 3D HOLOGRAPHIC FLIP-CARD TERMINAL */}
          <motion.div
            initial={motionPaused ? false : { opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-6 relative"
          >
            <div className="flex items-center justify-between mb-2.5 px-1 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                Move pointer to tilt in 3D
              </span>
              <button
                type="button"
                onClick={() => setIsCardFlipped((f) => !f)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 text-emerald-300 font-bold transition-colors cursor-pointer"
              >
                <RotateCw className="w-3 h-3" />
                <span>{isCardFlipped ? "Flip to Front ID" : "Flip Card 180°"}</span>
              </button>
            </div>

            <SpatialTiltCard maxTilt={11} disabled={motionPaused}>
              <div style={{ perspective: "1400px" }} className="w-full">
                <motion.div
                  animate={{ rotateY: isCardFlipped ? 180 : 0 }}
                  transition={{ type: "spring", stiffness: 180, damping: 22 }}
                  style={{ transformStyle: "preserve-3d" }}
                  className="relative w-full min-h-[410px]"
                >
                  {/* ── FRONT FACE ── */}
                  <div
                    style={{ backfaceVisibility: "hidden", transformStyle: "preserve-3d" }}
                    className="relative bg-slate-900/75 text-white border border-emerald-400/35 rounded-3xl p-6 sm:p-7 backdrop-blur-2xl shadow-[0_32px_90px_-14px_rgba(0,0,0,0.85)] space-y-5 overflow-hidden"
                  >
                    <div className="absolute top-0 inset-x-6 h-[1.5px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent" />

                    {/* Card Header (3D elevated layer) */}
                    <div
                      className="flex items-center justify-between pb-4 border-b border-white/10"
                      style={{ transform: "translateZ(26px)" }}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-white p-1 flex items-center justify-center shadow-lg shrink-0">
                          <img
                            src="/JU_logo.png"
                            alt="Jahangirnagar University Crest"
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div>
                          <h2 className="text-xs sm:text-sm font-black tracking-tight text-white uppercase">
                            Jahangirnagar University
                          </h2>
                          <p className="text-[10px] font-mono text-emerald-400 font-semibold tracking-wider uppercase">
                            3D Digital Credential • Session 2026
                          </p>
                        </div>
                      </div>

                      {/* Metallic EMV Smart Chip */}
                      <div className="w-10 h-7 rounded-md bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 border border-amber-300 shadow-sm flex items-center justify-center p-0.5 shrink-0">
                        <div className="w-full h-full border border-amber-800/40 rounded-sm grid grid-cols-2 gap-0.5 opacity-60">
                          <div className="border-r border-amber-800/30" />
                          <div />
                        </div>
                      </div>
                    </div>

                    {/* Roll Number Terminal */}
                    <div className="space-y-3" style={{ transform: "translateZ(34px)" }}>
                      <label
                        htmlFor="hero-roll-input"
                        className="text-[11px] font-mono font-bold text-slate-300 tracking-wider uppercase flex items-center gap-1.5"
                      >
                        <Fingerprint className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Enter Admission Roll / Student ID</span>
                      </label>

                      <form onSubmit={handleQuickVerify} className="space-y-3">
                        <div className="relative">
                          <input
                            id="hero-roll-input"
                            type="text"
                            value={quickRollNo}
                            onChange={(e) => setQuickRollNo(e.target.value)}
                            placeholder="e.g. SP26A001"
                            className="w-full px-4 py-3 bg-white/[0.06] border border-emerald-400/40 focus:border-emerald-300 rounded-2xl text-xs sm:text-sm font-mono font-bold text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/25 transition-all uppercase tracking-wider"
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
                            JU-ADM
                          </span>
                        </div>

                        <button
                          type="submit"
                          className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs sm:text-sm font-extrabold rounded-2xl transition-all shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 cursor-pointer group"
                        >
                          <span>Authenticate Credentials &amp; Proceed</span>
                          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </button>
                      </form>
                    </div>

                    {/* Pass Specimen Preview */}
                    <div
                      className="p-4 bg-white/[0.05] border border-white/10 rounded-2xl space-y-2.5"
                      style={{ transform: "translateZ(20px)" }}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
                            <GraduationCap className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white leading-tight">
                              {quickRollNo ? "Candidate Verification Ready" : "Digital Credential Vault"}
                            </p>
                            <p className="text-[10px] font-mono text-emerald-300">
                              {quickRollNo ? `Roll: ${quickRollNo.toUpperCase()}` : "Instant Seat Lookup"}
                            </p>
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 text-[10px] font-mono font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                          Active
                        </span>
                      </div>

                      <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                        <span className="tracking-widest opacity-80">|||| | |||| ||| ||||| ||||</span>
                        <span className="text-emerald-300 font-semibold">REGISTRAR SEAL • SAVAR</span>
                      </div>
                    </div>
                  </div>

                  {/* ── BACK FACE (180° FLIPPED CRYPTOGRAPHIC SEAL) ── */}
                  <div
                    style={{
                      backfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                      transformStyle: "preserve-3d",
                    }}
                    className="absolute inset-0 bg-slate-900/85 text-white border border-sky-400/35 rounded-3xl p-6 sm:p-7 backdrop-blur-2xl shadow-[0_32px_90px_-14px_rgba(0,0,0,0.85)] flex flex-col justify-between"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-white/10">
                        <span className="text-xs font-mono font-bold text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5" /> Cryptographic Ledger Back
                        </span>
                        <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30 text-[10px] font-mono">
                          SHA-256 VERIFIED
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="p-3 rounded-xl bg-white/[0.05] border border-white/10">
                          <p className="text-[10px] text-slate-400 uppercase font-mono">Authority</p>
                          <p className="font-bold text-white mt-0.5">JU Registrar Desk</p>
                        </div>
                        <div className="p-3 rounded-xl bg-white/[0.05] border border-white/10">
                          <p className="text-[10px] text-slate-400 uppercase font-mono">Required Docs</p>
                          <p className="font-bold text-emerald-300 mt-0.5">6 Statutory Files</p>
                        </div>
                        <div className="p-3 rounded-xl bg-white/[0.05] border border-white/10">
                          <p className="text-[10px] text-slate-400 uppercase font-mono">2FA Channel</p>
                          <p className="font-bold text-white mt-0.5">Email + Phone OTP</p>
                        </div>
                        <div className="p-3 rounded-xl bg-white/[0.05] border border-white/10">
                          <p className="text-[10px] text-slate-400 uppercase font-mono">Support</p>
                          <p className="font-bold text-sky-300 mt-0.5">admission@juniv.edu</p>
                        </div>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/25 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="font-bold text-emerald-300">Ready to Verify?</p>
                        <p className="text-[11px] text-slate-300">
                          Proceed straight to step-by-step document submission.
                        </p>
                      </div>
                      <Link
                        href="/onboarding"
                        className="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs shrink-0 hover:bg-emerald-400 transition-colors"
                      >
                        Start →
                      </Link>
                    </div>
                  </div>
                </motion.div>
              </div>
            </SpatialTiltCard>
          </motion.div>
        </div>
      </section>

      {/* ── 2. 2026 SPATIAL BENTO GRID ECOSYSTEM ── */}
      <section
        id="ecosystem"
        className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-white/10 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-emerald-400">
              Interactive 3D Spatial Bento
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-1">
              Academic Cloud &amp; Campus Constellation
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setBentoResetKey((k) => k + 1)}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-slate-300 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
            <span>Reset Movable Tiles</span>
          </button>
        </div>

        <div key={bentoResetKey} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* BENTO TILE 1 (7 Cols): Grab & Spin 3D Interactive Campus Globe */}
          <div className="lg:col-span-7">
            <SpatialTiltCard maxTilt={5} disabled={motionPaused}>
              <div className="h-full min-h-[340px] rounded-3xl bg-white/[0.04] border border-white/15 backdrop-blur-2xl p-5 sm:p-6 flex flex-col justify-between overflow-hidden relative shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-2 relative z-10">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-emerald-300 uppercase">
                      <Globe className="w-3.5 h-3.5" /> Interactive 3D Campus Globe
                    </span>
                    <h3 className="text-base font-bold text-white mt-0.5">
                      Drag to Rotate 360° • Explore Connected Nodes
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[11px] font-mono font-bold text-emerald-300">
                    {activeHub}
                  </span>
                </div>

                {/* Live 3D Spinable Canvas */}
                <div className="relative h-56 sm:h-64 w-full my-1">
                  <CampusSpatialCanvas
                    mode="globe"
                    paused={motionPaused}
                    onSelectHub={setActiveHub}
                  />
                </div>

                {/* Live DB Telemetry Strip */}
                <div className="grid grid-cols-4 gap-2 pt-3 border-t border-white/10 relative z-10 text-center">
                  {[
                    { label: "Programs", val: stats.programs },
                    { label: "Depts", val: stats.departments },
                    { label: "Batches", val: stats.batches },
                    { label: "Students", val: `${stats.students}+` },
                  ].map((s) => (
                    <div key={s.label} className="p-2 rounded-xl bg-white/[0.04] border border-white/10">
                      <p className="text-sm sm:text-base font-extrabold font-mono text-white">
                        {s.val}
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium">{s.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </SpatialTiltCard>
          </div>

          {/* BENTO TILE 2 (5 Cols): Interactive E-Onboarding Pipeline */}
          <div className="lg:col-span-5">
            <SpatialTiltCard maxTilt={7} disabled={motionPaused}>
              <div className="h-full rounded-3xl bg-white/[0.04] border border-white/15 backdrop-blur-2xl p-5 sm:p-6 flex flex-col justify-between space-y-4 shadow-2xl">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-sky-300 uppercase">
                    <Layers className="w-3.5 h-3.5" /> 3-Step Verification Flow
                  </span>
                  <h3 className="text-base font-bold text-white mt-0.5">
                    From Admission Seat to Live LMS
                  </h3>
                </div>

                <div className="space-y-2.5">
                  {ONBOARDING_STEPS.map((st, idx) => {
                    const active = activeOnboardIdx === idx;
                    return (
                      <button
                        key={st.step}
                        type="button"
                        onClick={() => setActiveOnboardIdx(idx)}
                        className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                          active
                            ? "bg-emerald-500/15 border-emerald-400/40"
                            : "bg-white/[0.03] border-white/10 hover:bg-white/[0.07]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-7 h-7 rounded-lg font-mono text-xs font-extrabold flex items-center justify-center shrink-0 ${
                              active
                                ? "bg-emerald-400 text-slate-950"
                                : "bg-white/10 text-slate-300"
                            }`}
                          >
                            {st.step}
                          </span>
                          <span className="text-xs font-bold text-white">{st.title}</span>
                        </div>
                        {active && (
                          <p className="text-[11px] text-slate-300 mt-2 pl-9 leading-relaxed">
                            {st.desc}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>

                <Link
                  href="/onboarding"
                  className="w-full py-2.5 rounded-xl bg-white text-slate-950 hover:bg-emerald-300 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Open Onboarding Portal</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </SpatialTiltCard>
          </div>

          {/* BENTO TILE 3 (4 Cols, Movable): Statutory Security */}
          <div className="lg:col-span-4">
            <SpatialTiltCard maxTilt={10} draggable disabled={motionPaused}>
              <div className="h-full rounded-3xl bg-white/[0.04] border border-white/15 hover:border-emerald-400/40 backdrop-blur-2xl p-5 space-y-3 shadow-xl cursor-grab">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 inline-flex items-center gap-1">
                    <Move className="w-3 h-3 text-emerald-400" /> Drag Tile
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white">Statutory Vault &amp; 2FA</h3>
                <p className="text-xs text-slate-300/90 leading-relaxed">
                  Every newly admitted candidate completes 2FA OTP verification and uploads 6 verified academic records before registrar activation.
                </p>
              </div>
            </SpatialTiltCard>
          </div>

          {/* BENTO TILE 4 (4 Cols, Movable): Unified Role Gateway */}
          <div className="lg:col-span-4">
            <SpatialTiltCard maxTilt={10} draggable disabled={motionPaused}>
              <div className="h-full rounded-3xl bg-white/[0.04] border border-white/15 hover:border-sky-400/40 backdrop-blur-2xl p-5 space-y-3 shadow-xl cursor-grab">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 inline-flex items-center gap-1">
                    <Move className="w-3 h-3 text-sky-400" /> Drag Tile
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white">3-Role Spatial LMS Workspace</h3>
                <p className="text-xs text-slate-300/90 leading-relaxed">
                  Direct access for Administrators, Faculty Live Classrooms (slides, polls, grading), and Student Timelines.
                </p>
                <a
                  href={LMS_LOGIN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-sky-300 hover:text-sky-200"
                >
                  Launch LMS Login <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </SpatialTiltCard>
          </div>

          {/* BENTO TILE 5 (4 Cols, Movable): Interactive Dept Spotlight */}
          <div className="lg:col-span-4">
            <SpatialTiltCard maxTilt={10} draggable disabled={motionPaused}>
              <div className="h-full rounded-3xl bg-white/[0.04] border border-white/15 hover:border-teal-400/40 backdrop-blur-2xl p-5 space-y-3 shadow-xl cursor-grab">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex gap-1">
                    {DEPT_SPOTLIGHTS.map((d, i) => (
                      <button
                        key={d.code}
                        type="button"
                        onClick={() => setActiveDeptIdx(i)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold transition-colors cursor-pointer ${
                          activeDeptIdx === i
                            ? "bg-teal-400 text-slate-950"
                            : "bg-white/10 text-slate-300 hover:bg-white/20"
                        }`}
                      >
                        {d.code}
                      </button>
                    ))}
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 inline-flex items-center gap-1">
                    <Move className="w-3 h-3 text-teal-400" /> Drag
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white">
                  {DEPT_SPOTLIGHTS[activeDeptIdx].name}
                </h3>
                <p className="text-xs text-slate-300/90 leading-relaxed">
                  {DEPT_SPOTLIGHTS[activeDeptIdx].highlight}
                </p>
              </div>
            </SpatialTiltCard>
          </div>
        </div>
      </section>

      {/* ── 3. LIQUID GLASS NOTICE BOARD ── */}
      <section
        id="notices"
        className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-white/10 space-y-6"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
              Official Notice Board
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live university circulars and academic directives.
            </p>
          </div>

          <Link
            href="/onboarding"
            className="text-xs font-bold text-emerald-300 hover:text-emerald-200 flex items-center gap-1"
          >
            <span>Admissions Desk</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {notices.map((ntc) => (
            <div
              key={ntc.id}
              className="group p-5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/12 hover:border-emerald-400/35 backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span className="flex items-center gap-1 text-emerald-300">
                    <Calendar className="w-3 h-3" />
                    {ntc.date}
                  </span>
                  <span>{ntc.ref}</span>
                </div>

                <h3 className="text-xs sm:text-sm font-bold text-white group-hover:text-emerald-300 transition-colors leading-snug">
                  <Link href={ntc.link}>{ntc.title}</Link>
                </h3>

                <p className="text-xs text-slate-300/80 leading-relaxed line-clamp-2">
                  {ntc.desc}
                </p>
              </div>

              <div className="pt-2 border-t border-white/10 flex justify-end">
                <Link
                  href={ntc.link}
                  className="text-xs font-bold text-emerald-300 hover:text-white inline-flex items-center gap-1"
                >
                  <span>Open Notice</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── 4. SPATIAL CAMPUS CONTACT CARDS ── */}
      <section
        id="contact"
        className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-white/10"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
          <SpatialTiltCard maxTilt={8} disabled={motionPaused}>
            <div className="h-full space-y-2 p-5 rounded-2xl bg-white/[0.04] border border-white/12 backdrop-blur-xl">
              <span className="font-bold text-white flex items-center gap-2 text-sm">
                <MapPin className="w-4 h-4 text-emerald-400" />
                <span>Campus Address</span>
              </span>
              <p className="text-slate-300 leading-relaxed">
                Jahangirnagar University,
                <br />
                Savar, Dhaka-1342, Bangladesh.
              </p>
            </div>
          </SpatialTiltCard>

          <SpatialTiltCard maxTilt={8} disabled={motionPaused}>
            <div className="h-full space-y-2 p-5 rounded-2xl bg-white/[0.04] border border-white/12 backdrop-blur-xl">
              <span className="font-bold text-white flex items-center gap-2 text-sm">
                <Mail className="w-4 h-4 text-sky-400" />
                <span>Administrative Emails</span>
              </span>
              <p className="text-slate-300 leading-relaxed">
                Registrar: <strong className="text-white">registrar@juniv.edu</strong>
                <br />
                Admissions: <strong className="text-white">admission@juniv.edu</strong>
              </p>
            </div>
          </SpatialTiltCard>

          <SpatialTiltCard maxTilt={8} disabled={motionPaused}>
            <div className="h-full space-y-2 p-5 rounded-2xl bg-white/[0.04] border border-white/12 backdrop-blur-xl">
              <span className="font-bold text-white flex items-center gap-2 text-sm">
                <Phone className="w-4 h-4 text-teal-400" />
                <span>Central PABX &amp; Hotline</span>
              </span>
              <p className="text-slate-300 leading-relaxed">
                PABX: +880-2-7791045-51
                <br />
                Helpline: +880 1711-223344
              </p>
            </div>
          </SpatialTiltCard>
        </div>
      </section>

      {/* ── Accessible Pause/Resume 3D Motion Toggle (WCAG 2.2.2) ── */}
      <button
        type="button"
        onClick={() => setMotionPaused((p) => !p)}
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/85 hover:bg-slate-800 border border-white/20 text-slate-200 text-[11px] font-semibold backdrop-blur-md shadow-xl transition-colors cursor-pointer"
        title={motionPaused ? "Play 3D Motion" : "Pause 3D Motion"}
      >
        {motionPaused ? (
          <>
            <Play className="w-3 h-3 text-emerald-400" />
            <span>Play 3D Motion</span>
          </>
        ) : (
          <>
            <Pause className="w-3 h-3 text-slate-300" />
            <span>Pause 3D</span>
          </>
        )}
      </button>
    </div>
  );
}
