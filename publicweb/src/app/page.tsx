"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  Calendar,
  MapPin,
  Mail,
  Phone,
  FileCheck,
  GraduationCap,
  Fingerprint,
  BookOpen,
  CheckCircle2,
  Building2,
  Clock,
  FileText,
  HelpCircle,
  Users,
} from "lucide-react";
import { useState, useEffect, useRef, useMemo } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { api } from "@/lib/api";
import SpatialTiltCard from "@/components/spatial/SpatialTiltCard";
import CampusScrollStage from "@/components/spatial/CampusScrollStage";
import Campus3DMonumentCanvas from "@/components/spatial/Campus3DMonumentCanvas";

const LMS_LOGIN_URL = process.env.NEXT_PUBLIC_LMS_URL
  ? `${process.env.NEXT_PUBLIC_LMS_URL}/auth/login`
  : "http://localhost:3000/auth/login";

type FacultyKey = "engineering" | "science" | "business";
type NoticeCategory = "All" | "Admissions" | "Academic" | "Examinations";

const FACULTIES: Record<
  FacultyKey,
  {
    label: string;
    deanOffice: string;
    programs: Array<{
      code: string;
      name: string;
      degree: string;
      duration: string;
      credits: string;
      seats: string;
    }>;
  }
> = {
  engineering: {
    label: "Engineering & Computing",
    deanOffice: "Faculty of Mathematical & Computing Sciences",
    programs: [
      {
        code: "CSE",
        name: "Computer Science & Engineering",
        degree: "B.Sc. (Hons.)",
        duration: "4 Years • 8 Semesters",
        credits: "160 Credits",
        seats: "55 Seats",
      },
      {
        code: "IIT",
        name: "Information Technology",
        degree: "B.Sc. (Hons.)",
        duration: "4 Years • 8 Semesters",
        credits: "156 Credits",
        seats: "50 Seats",
      },
      {
        code: "DATA",
        name: "Applied Data Science & AI",
        degree: "M.Sc. / Honours Track",
        duration: "2–4 Years",
        credits: "148 Credits",
        seats: "40 Seats",
      },
    ],
  },
  science: {
    label: "Physical Sciences",
    deanOffice: "Faculty of Mathematical & Physical Sciences",
    programs: [
      {
        code: "MATH",
        name: "Mathematics & Computational Modelling",
        degree: "B.Sc. (Hons.)",
        duration: "4 Years • 8 Semesters",
        credits: "144 Credits",
        seats: "65 Seats",
      },
      {
        code: "STAT",
        name: "Statistics & Data Science",
        degree: "B.Sc. (Hons.)",
        duration: "4 Years • 8 Semesters",
        credits: "146 Credits",
        seats: "60 Seats",
      },
      {
        code: "PHYS",
        name: "Applied Physics & Electronics",
        degree: "B.Sc. (Hons.)",
        duration: "4 Years • 8 Semesters",
        credits: "152 Credits",
        seats: "60 Seats",
      },
    ],
  },
  business: {
    label: "Business & Social Sciences",
    deanOffice: "Faculty of Business Studies & Social Sciences",
    programs: [
      {
        code: "IBA",
        name: "Business Administration (IBA-JU)",
        degree: "BBA (Hons.)",
        duration: "4 Years • 8 Semesters",
        credits: "132 Credits",
        seats: "50 Seats",
      },
      {
        code: "ECON",
        name: "Economics & Econometrics",
        degree: "BSS (Hons.)",
        duration: "4 Years • 8 Semesters",
        credits: "136 Credits",
        seats: "70 Seats",
      },
      {
        code: "FIN",
        name: "Finance & Banking",
        degree: "BBA (Hons.)",
        duration: "4 Years • 8 Semesters",
        credits: "130 Credits",
        seats: "50 Seats",
      },
    ],
  },
};

const ONBOARDING_STEPS = [
  {
    num: "01",
    title: "Admission Seat Verification",
    desc: "Verify your allocated roll number, institutional email, and contact number against the Registrar admission roster.",
  },
  {
    num: "02",
    title: "2FA Identity Confirmation",
    desc: "Confirm your one-time verification code to unlock your personal academic dossier securely.",
  },
  {
    num: "03",
    title: "Bio-Data & Document Upload",
    desc: "Complete guardian particulars, addresses, and upload all 6 required scanned statutory documents.",
  },
  {
    num: "04",
    title: "Registrar Clearance & LMS",
    desc: "Once reviewed by the Admissions Desk, sign in to access class slides, schedules, assignments, and grades.",
  },
];

const CALENDAR_MILESTONES = [
  {
    date: "Nov 06 – Nov 20, 2026",
    title: "Online Verification & Document Window",
    venue: "Central Admissions Portal",
    tag: "Active Now",
  },
  {
    date: "Nov 28, 2026",
    title: "Freshmen Orientation & Welcome Ceremony",
    venue: "Zahir Raihan Auditorium",
    tag: "Upcoming",
  },
  {
    date: "Dec 01, 2026",
    title: "Commencement of Semester Lectures",
    venue: "Respective Academic Buildings",
    tag: "Scheduled",
  },
  {
    date: "Jan 18 – Jan 26, 2027",
    title: "Mid-Term Continuous Examinations",
    venue: "Departmental Exam Halls",
    tag: "Academic",
  },
];

const FAQS = [
  {
    q: "Which 6 documents are required during candidate verification?",
    a: "You will need to upload: (1) Recent formal passport-size photograph, (2) Applicant signature specimen, (3) SSC/equivalent certificate & marksheet, (4) HSC/equivalent certificate & marksheet, (5) University admission test admit card, and (6) National ID or digital birth certificate.",
  },
  {
    q: "What happens if I did not receive my OTP code immediately?",
    a: "During admission verification, a one-time passcode is issued to your registered institutional email/phone. Check your spam folder or verify your exact roll number with the Admissions Desk (admission@juniv.edu).",
  },
  {
    q: "How long does Registrar clearance take before I can log in to the LMS?",
    a: "Most complete submissions are reviewed by departmental administrators within 1–2 working days. Once approved, you can sign in immediately on the LMS portal using the institutional email and password you created.",
  },
  {
    q: "Can I update my emergency contact or address after onboarding?",
    a: "Yes. After logging in to your Student Portal, open My Profile or Account Settings to view your Digital Student ID and keep your phone number, emergency contact, and residential address up to date.",
  },
];

const DEFAULT_NOTICES = [
  {
    id: "NTC-ADM-01",
    category: "Admissions" as const,
    ref: "JU/REG/ADM/2026/102",
    date: "Nov 06, 2026",
    title:
      "Mandatory Online E-Verification & Document Submission for Admitted Students (Session 2026)",
    desc: "All candidates allocated admission seats across university faculties must authenticate their Student ID / Roll Number and submit scanned statutory documents through this portal.",
    link: "/onboarding",
  },
  {
    id: "NTC-ACAD-02",
    category: "Academic" as const,
    ref: "JU/REG/ACAD/2026/044",
    date: "Nov 04, 2026",
    title: "Central Freshmen Orientation Ceremony & Commencement of Semester Classes",
    desc: "Orientation ceremony for incoming freshmen will be held at Zahir Raihan Auditorium followed by departmental class inaugurations as per the academic calendar.",
    link: "#admissions",
  },
  {
    id: "NTC-EXAM-03",
    category: "Examinations" as const,
    ref: "JU/COE/EXAM/2026/088",
    date: "Oct 30, 2026",
    title: "Semester Final Examination Registration & Digital Admit Card Issuance",
    desc: "Eligible students are advised to confirm their semester course registrations and clear hall/library dues to download authenticated digital admit cards on the LMS portal.",
    link: LMS_LOGIN_URL,
  },
  {
    id: "NTC-ACAD-04",
    category: "Academic" as const,
    ref: "JU/REG/GEN/2026/019",
    date: "Oct 25, 2026",
    title: "Central Library E-Resource Access & Campus Network Credentials",
    desc: "Registered students can activate institutional credentials to access international e-journals, digital thesis archives, and campus optical fiber Wi-Fi services.",
    link: "#contact",
  },
];

export default function PublicWebLandingPage() {
  const router = useRouter();
  const heroRef = useRef<HTMLElement>(null);
  const [quickRollNo, setQuickRollNo] = useState("");
  const [activeFaculty, setActiveFaculty] = useState<FacultyKey>("engineering");
  const [noticeFilter, setNoticeFilter] = useState<NoticeCategory>("All");
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const [stats, setStats] = useState({
    programs: 12,
    departments: 15,
    batches: 5,
    students: 100,
  });
  const [notices, setNotices] = useState<
    Array<{
      id: string;
      category: NoticeCategory;
      ref: string;
      date: string;
      title: string;
      desc: string;
      link: string;
    }>
  >(DEFAULT_NOTICES);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroBgY = useTransform(heroScroll, [0, 1], [0, 90]);
  const heroBgScale = useTransform(heroScroll, [0, 1], [1.02, 1.1]);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setReducedMotion(true);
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
            category:
              (n.title || "").toLowerCase().includes("exam")
                ? ("Examinations" as const)
                : (n.title || "").toLowerCase().includes("admission") ||
                  (n.title || "").toLowerCase().includes("onboarding")
                ? ("Admissions" as const)
                : ("Academic" as const),
            ref: n.priority ? `PRIORITY: ${String(n.priority).toUpperCase()}` : "JU/REG/2026",
            date: n.date
              ? new Date(n.date).toLocaleDateString("en-US", {
                  month: "short",
                  day: "2-digit",
                  year: "numeric",
                })
              : "Session 2026",
            title: n.title,
            desc: n.content || n.description || "Official circular published by Registrar Office.",
            link: "/onboarding",
          }));
          setNotices(remote);
        }
      })
      .catch(() => {});
  }, []);

  const filteredNotices = useMemo(() => {
    if (noticeFilter === "All") return notices;
    return notices.filter((n) => n.category === noticeFilter);
  }, [notices, noticeFilter]);

  const handleQuickVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickRollNo.trim()) return;
    router.push(`/onboarding?rollNo=${encodeURIComponent(quickRollNo.trim())}`);
  };

  return (
    <div className="min-h-screen bg-[#fafaf9] text-slate-900 overflow-x-clip">
      {/* ── 1. ARCHITECTURAL PHOTOGRAPHIC HERO WITH 3D DEPTH & PARALLAX ── */}
      <section
        ref={heroRef}
        className="relative overflow-hidden bg-emerald-950 text-white border-b border-slate-200"
      >
        {/* Parallax Campus Architecture Backdrop */}
        <motion.div
          aria-hidden="true"
          style={{
            y: reducedMotion ? 0 : heroBgY,
            scale: reducedMotion ? 1 : heroBgScale,
          }}
          className="absolute inset-0 pointer-events-none"
        >
          <img
            src="/images/ju-campus-hero.jpg"
            alt=""
            className="w-full h-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#041f17]/95 via-[#062e22]/85 to-[#06261d]/65" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#031610]/80 via-transparent to-transparent" />
        </motion.div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* LEFT EDITORIAL COLUMN */}
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold text-emerald-200 tracking-wider uppercase backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Central Academic &amp; Admissions Portal • Session 2026</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-black text-white tracking-tight leading-[1.08]">
                Student Identity <br />
                <span className="text-emerald-300">Verification &amp; Campus Access</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-200/95 leading-relaxed max-w-xl">
                The official online gateway of Jahangirnagar University for admitted candidates. Confirm your seat allocation, submit statutory academic documents, and activate your Learning Management System account in minutes.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 text-white font-medium border border-white/15 backdrop-blur-sm">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Two-Factor Seat Lookup</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 text-white font-medium border border-white/15 backdrop-blur-sm">
                  <FileCheck className="w-3.5 h-3.5 text-amber-300" />
                  <span>6 Statutory Records</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 text-white font-medium border border-white/15 backdrop-blur-sm">
                  <GraduationCap className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Unified LMS Credentials</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/onboarding"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs sm:text-sm font-extrabold transition-colors shadow-lg shadow-emerald-950/40 cursor-pointer"
                >
                  <span>Begin Student Registration</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <a
                  href={LMS_LOGIN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/25 rounded-xl text-xs sm:text-sm font-semibold transition-colors backdrop-blur-md cursor-pointer"
                >
                  <span>LMS Portal Login</span>
                  <ExternalLink className="w-3.5 h-3.5 text-emerald-200" />
                </a>
              </div>
            </motion.div>

            {/* RIGHT LAYERED ADMISSION PASS & VERIFICATION TERMINAL */}
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <SpatialTiltCard maxTilt={12} disabled={reducedMotion}>
                <div
                  style={{ transformStyle: "preserve-3d" }}
                  className="bg-white text-slate-900 rounded-3xl border border-white/60 p-6 sm:p-8 shadow-[0_36px_90px_-16px_rgba(0,0,0,0.65)] space-y-5"
                >
                  {/* Official Pass Header (Elevated Z-Layer) */}
                  <div
                    style={{ transform: "translateZ(36px)" }}
                    className="flex items-center justify-between pb-4 border-b border-slate-100"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-slate-50 border border-slate-200 p-1.5 flex items-center justify-center shrink-0 shadow-sm">
                        <img
                          src="/JU_logo.png"
                          alt="Jahangirnagar University Crest"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div>
                        <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-tight">
                          Candidate Verification Desk
                        </h2>
                        <p className="text-[11px] font-semibold text-emerald-800">
                          Admissions Directorate • Session 2026
                        </p>
                      </div>
                    </div>

                    {/* Smart Metallic Seal */}
                    <div className="w-10 h-7 rounded-md bg-gradient-to-br from-amber-200 via-amber-400 to-amber-500 border border-amber-400 shadow-sm flex items-center justify-center p-0.5 shrink-0">
                      <div className="w-full h-full border border-amber-800/35 rounded-sm grid grid-cols-2 gap-0.5 opacity-60">
                        <div className="border-r border-amber-800/30" />
                        <div />
                      </div>
                    </div>
                  </div>

                  {/* Quick Lookup Form (Elevated Z-Layer) */}
                  <form
                    onSubmit={handleQuickVerify}
                    style={{ transform: "translateZ(44px)" }}
                    className="space-y-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="hero-roll-input"
                        className="text-xs font-bold text-slate-700 flex items-center gap-1.5"
                      >
                        <Fingerprint className="w-4 h-4 text-emerald-700" />
                        <span>Admission Roll Number / Student ID</span>
                      </label>
                      <span className="text-[11px] font-mono text-slate-400">e.g. SP26A001</span>
                    </div>

                    <div className="relative">
                      <input
                        id="hero-roll-input"
                        type="text"
                        value={quickRollNo}
                        onChange={(e) => setQuickRollNo(e.target.value)}
                        placeholder="Enter your university roll number"
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-300 focus:border-emerald-700 focus:bg-white rounded-xl text-sm font-mono font-bold text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700/15 uppercase tracking-wide transition-colors"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        JU-ADM
                      </span>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 bg-emerald-800 hover:bg-emerald-900 text-white text-xs sm:text-sm font-bold rounded-xl transition-colors shadow-md shadow-emerald-900/15 flex items-center justify-center gap-2 cursor-pointer group"
                    >
                      <span>Verify Seat &amp; Continue Onboarding</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </form>

                  {/* Live Specimen Status Strip */}
                  <div
                    style={{ transform: "translateZ(24px)" }}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5 shadow-inner"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                          <GraduationCap className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            {quickRollNo.trim()
                              ? `Roll: ${quickRollNo.trim().toUpperCase()}`
                              : "Digital Student Dossier"}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {quickRollNo.trim()
                              ? "Ready to look up seat allocation"
                              : "Enter roll number above to begin verification"}
                          </p>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                        Online
                      </span>
                    </div>

                    <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                      <span>|||| |||| || ||||| |||| |||</span>
                      <span className="text-emerald-800 font-bold">REGISTRAR OFFICE • SAVAR</span>
                    </div>
                  </div>
                </div>
              </SpatialTiltCard>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── 2. UNIVERSITY LIVE METRICS BAR ── */}
      <section className="relative z-10 -mt-7 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: "Degree Programs", val: stats.programs, icon: GraduationCap, accent: "text-emerald-700 bg-emerald-50" },
            { label: "Departments", val: stats.departments, icon: Building2, accent: "text-blue-700 bg-blue-50" },
            { label: "Active Batches", val: stats.batches, icon: Calendar, accent: "text-amber-700 bg-amber-50" },
            { label: "Enrolled Students", val: `${stats.students}+`, icon: Users, accent: "text-indigo-700 bg-indigo-50" },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.label}
                className="reveal-3d-on-scroll bg-white rounded-2xl border border-slate-200/90 p-4 shadow-md shadow-slate-900/5 flex items-center gap-3.5"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${m.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight">
                    {m.val}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500">{m.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── 3. SCROLL-DRIVEN 3D CAMPUS & SEMINAR SHOWCASE ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
            Academic Infrastructure
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Built for Faculty, Students &amp; Central Administration
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            From departmental seminar rooms and live lecture slides to continuous evaluation and verified academic transcripts, every campus workflow connects in one place.
          </p>
        </div>

        <CampusScrollStage disabled={reducedMotion} />
      </section>

      {/* ── 4. FACULTIES & ACADEMIC PROGRAMS DIRECTORY ── */}
      <section
        id="programs"
        className="bg-white border-y border-slate-200/80 py-16 sm:py-20 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Academic Offerings
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Faculties &amp; Featured Programs
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Explore undergraduate honours and graduate tracks across our major faculties.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Academic Faculties"
              className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200"
            >
              {(Object.keys(FACULTIES) as FacultyKey[]).map((key) => {
                const selected = activeFaculty === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveFaculty(key)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      selected
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {FACULTIES[key].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5" style={{ perspective: "1200px" }}>
            {FACULTIES[activeFaculty].programs.map((prog, idx) => (
              <motion.div
                key={prog.code}
                initial={reducedMotion ? false : { opacity: 0, rotateX: 16, y: 30 }}
                whileInView={{ opacity: 1, rotateX: 0, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                style={{ transformStyle: "preserve-3d" }}
              >
                <SpatialTiltCard maxTilt={12} disabled={reducedMotion}>
                  <div className="h-full bg-[#fafaf9] hover:bg-white rounded-2xl border border-slate-200 hover:border-emerald-300 p-6 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 rounded-md bg-emerald-900 text-white text-[11px] font-bold tracking-wide">
                          {prog.code}
                        </span>
                        <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                          {prog.degree}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900">{prog.name}</h3>
                      <p className="text-xs text-slate-500">{FACULTIES[activeFaculty].deanOffice}</p>
                    </div>

                    <div className="pt-4 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-600 font-medium">
                      <span>{prog.duration}</span>
                      <span className="font-bold text-slate-800">
                        {prog.credits} • {prog.seats}
                      </span>
                    </div>
                  </div>
                </SpatialTiltCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 4.5 SUNLIT CAMPUS ARCHITECTURE & HERITAGE PAVILION (3D MODEL) ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20">
        <div
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-gradient-to-br from-emerald-950 via-[#052e23] to-slate-950 text-white rounded-3xl p-6 sm:p-10 shadow-2xl border border-emerald-900/60 overflow-hidden"
          style={{ perspective: "1200px" }}
        >
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, rotateY: -12, x: -24 }}
            whileInView={{ opacity: 1, rotateY: 0, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-5 space-y-5"
          >
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <Building2 className="w-3.5 h-3.5" />
              Savar Heritage Campus
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
              Iconic Red-Brick Architecture &amp; Living Residential Campus
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Founded along the serene lakes and woodlands of Savar, Jahangirnagar University combines signature modernist brick architecture with dedicated departmental buildings, residential student halls, and centralized digital academic records.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-2xl bg-white/[0.06] border border-white/10">
                <p className="text-lg font-extrabold text-emerald-300">16+ Halls</p>
                <p className="text-[11px] text-slate-300">Full Residential Campus</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.06] border border-white/10">
                <p className="text-lg font-extrabold text-amber-300">Central IT</p>
                <p className="text-[11px] text-slate-300">Optical Campus Backbone</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, scale: 0.9, rotateX: 10 }}
            whileInView={{ opacity: 1, scale: 1, rotateX: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65 }}
            className="lg:col-span-7 h-72 sm:h-96 relative rounded-2xl bg-gradient-to-b from-white/[0.06] to-white/[0.02] border border-white/10 overflow-hidden"
          >
            <Campus3DMonumentCanvas variant="architectural" paused={reducedMotion} />
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] text-slate-300 pointer-events-none">
              <span className="font-semibold text-white/90">
                Architectural Monument &amp; Courtyard Model
              </span>
              <span className="text-emerald-300 font-mono">Savar, Dhaka-1342</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── 5. CANDIDATE VERIFICATION JOURNEY & ACADEMIC CALENDAR ── */}
      <section
        id="admissions"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-14"
      >
        {/* 4-Step Verification Process */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Admissions Clearance
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                Four Steps to Your Student Account
              </h2>
            </div>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950"
            >
              <span>Start Verification Now</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" style={{ perspective: "1200px" }}>
            {ONBOARDING_STEPS.map((step, idx) => (
              <motion.div
                key={step.num}
                initial={reducedMotion ? false : { opacity: 0, rotateX: 16, y: 28 }}
                whileInView={{ opacity: 1, rotateX: 0, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                style={{ transformStyle: "preserve-3d" }}
              >
                <SpatialTiltCard maxTilt={10} disabled={reducedMotion}>
                  <div className="h-full bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-lg space-y-3 hover:border-emerald-300 transition-all">
                    <div className="flex items-center justify-between">
                      <span className="w-9 h-9 rounded-xl bg-emerald-800 text-white font-mono text-xs font-extrabold flex items-center justify-center shadow-xs">
                        {step.num}
                      </span>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900">{step.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{step.desc}</p>
                  </div>
                </SpatialTiltCard>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Key Academic Calendar Milestones */}
        <div className="reveal-3d-on-scroll bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                Academic Calendar 2026–27
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold mt-1">
                Important Dates &amp; Orientation Schedule
              </h2>
            </div>
            <Link
              href="/onboarding"
              className="self-start md:self-auto px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold transition-colors inline-flex items-center gap-1.5"
            >
              <span>Verify Before Deadline</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-6">
            {CALENDAR_MILESTONES.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-bold text-emerald-300 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {item.date}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-200">
                    {item.tag}
                  </span>
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-white leading-snug">
                  {item.title}
                </h3>
                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3 shrink-0" /> {item.venue}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 6. OFFICIAL NOTICE BOARD ── */}
      <section
        id="notices"
        className="bg-white border-t border-slate-200/80 py-16 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Registrar Circulars
              </span>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
                Official Notice Board
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(["All", "Admissions", "Academic", "Examinations"] as NoticeCategory[]).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setNoticeFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      noticeFilter === cat
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl bg-[#fafaf9] overflow-hidden shadow-2xs">
            {filteredNotices.map((ntc) => (
              <div
                key={ntc.id}
                className="p-5 hover:bg-white transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-500">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-sans font-bold text-[10px]">
                      {ntc.category}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {ntc.date}
                    </span>
                    <span>•</span>
                    <span>Ref: {ntc.ref}</span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 hover:text-emerald-800 transition-colors">
                    <Link href={ntc.link}>{ntc.title}</Link>
                  </h3>

                  <p className="text-xs text-slate-600 max-w-3xl leading-relaxed">{ntc.desc}</p>
                </div>

                <Link
                  href={ntc.link}
                  className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-emerald-800"
                >
                  <span>Read Circular</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 7. CANDIDATE FAQ & CAMPUS DIRECTORY ── */}
      <section
        id="contact"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-slate-200/80 space-y-12"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* FAQ Column */}
          <div className="lg:col-span-7 space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" /> Frequently Asked Questions
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                Verification &amp; Admission Support
              </h2>
            </div>

            <div className="space-y-2.5">
              {FAQS.map((faq, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <div
                    key={idx}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(open ? null : idx)}
                      aria-expanded={open}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition-colors"
                    >
                      <span className="text-xs sm:text-sm font-bold text-slate-900">{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                          open ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="px-5 pb-4 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Contact Directory Cards */}
          <div className="lg:col-span-5 space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" /> Campus Offices
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                Direct Contact Directory
              </h2>
            </div>

            <div className="space-y-3 text-xs">
              <div className="reveal-3d-on-scroll p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1.5">
                <span className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-emerald-700" />
                  Campus Address
                </span>
                <p className="text-slate-600 leading-relaxed">
                  Registrar Building &amp; Central Admissions Office,
                  <br />
                  Jahangirnagar University, Savar, Dhaka-1342.
                </p>
              </div>

              <div className="reveal-3d-on-scroll p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1.5">
                <span className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                  <Mail className="w-4 h-4 text-emerald-700" />
                  Official Email Desks
                </span>
                <p className="text-slate-600 leading-relaxed">
                  Registrar Office: <strong className="text-slate-900">registrar@juniv.edu</strong>
                  <br />
                  Admissions Helpdesk: <strong className="text-slate-900">admission@juniv.edu</strong>
                </p>
              </div>

              <div className="reveal-3d-on-scroll p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-1.5">
                <span className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                  <Phone className="w-4 h-4 text-emerald-700" />
                  Central PABX &amp; Candidate Helpline
                </span>
                <p className="text-slate-600 leading-relaxed">
                  PABX: +880-2-7791045-51
                  <br />
                  Admissions Helpline (Sun–Thu, 9 AM – 4 PM): +880 1711-223344
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
