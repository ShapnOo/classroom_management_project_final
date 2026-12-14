"use client";

import { 
  BarChart3,
  Award,
  GraduationCap,
  BookOpen,
  FileText,
  Search,
  CheckCircle2,
  Printer,
  Download,
  ShieldCheck,
  TrendingUp,
  Percent,
  RefreshCw,
  Sparkles,
  ScrollText,
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import TranscriptVerificationBadge from "@/components/ui/TranscriptVerificationBadge";
import JUOfficialTranscript from "@/components/documents/JUOfficialTranscript";
import JUOfficialCertificate from "@/components/documents/JUOfficialCertificate";
import { printWithOrientation } from "@/components/documents/printHelper";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { api } from "@/lib/api";
import { TableSkeleton } from "@/components/ui/Skeleton";

export default function StudentResults() {
  const [resultsData, setResultsData] = useState<{
    student: any;
    transcripts: any[];
    semesterBreakdown: any[];
    grades: any[];
    cgpa: number;
    totalCreditsCompleted: number;
    totalCoursesCompleted: number;
    verificationCode?: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("All");
  const [docView, setDocView] = useState<"overview" | "ju_transcript" | "ju_certificate">("overview");

  useEffect(() => {
    loadResults();
  }, []);

  const loadResults = () => {
    setLoading(true);
    api.getStudentResults()
      .then((data: any) => {
        setResultsData(data);
      })
      .catch((err) => {
        console.warn("Could not load student results API:", err);
      })
      .finally(() => setLoading(false));
  };

  const transcripts = resultsData?.transcripts || [];
  const semesterBreakdown = resultsData?.semesterBreakdown || [];
  const cgpa = resultsData?.cgpa !== undefined ? Number(resultsData.cgpa).toFixed(2) : "0.00";
  const totalCredits = resultsData?.totalCreditsCompleted ?? 0;
  const totalCourses = resultsData?.totalCoursesCompleted ?? transcripts.length;

  const availableSemesters = useMemo(() => {
    const sems = new Set<string>();
    transcripts.forEach((t) => {
      if (t.semester) sems.add(t.semester);
    });
    return Array.from(sems).sort();
  }, [transcripts]);

  const filteredTranscripts = useMemo(() => {
    return transcripts.filter((t) => {
      if (selectedSemester !== "All" && t.semester !== selectedSemester) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        t.course_title?.toLowerCase().includes(q) ||
        t.course_code?.toLowerCase().includes(q) ||
        t.semester?.toLowerCase().includes(q)
      );
    });
  }, [transcripts, selectedSemester, searchQuery]);

  const semesterChartData = useMemo(() => {
    const bySem = new Map<string, { weightPts: number; credits: number }>();
    transcripts.forEach((t) => {
      const sem = t.semester || "Semester 1";
      const cr = Number(t.course_credits || 3);
      const gp = Number(t.grade_point || 0);
      const curr = bySem.get(sem) || { weightPts: 0, credits: 0 };
      curr.weightPts += gp * cr;
      curr.credits += cr;
      bySem.set(sem, curr);
    });
    return Array.from(bySem.entries())
      .map(([semester, agg]) => ({
        semester: semester.replace("Semester ", "Sem "),
        gpa: agg.credits > 0 ? Number((agg.weightPts / agg.credits).toFixed(2)) : 0,
        credits: agg.credits,
      }))
      .sort((a, b) => a.semester.localeCompare(b.semester, undefined, { numeric: true }));
  }, [transcripts]);

  const componentChartData = useMemo(() => {
    if (filteredTranscripts.length === 0) return [];
    const n = filteredTranscripts.length;
    const sum = { ct: 0, assn: 0, proj: 0, att: 0, mid: 0, fin: 0 };
    filteredTranscripts.forEach((t) => {
      sum.ct += Number(t.ct_mark ?? 0);
      sum.assn += Number(t.assn_mark ?? 0);
      sum.proj += Number(t.proj_mark ?? 0);
      sum.att += Number(t.att_mark ?? 0);
      sum.mid += Number(t.midterm_mark ?? 0);
      sum.fin += Number(t.final_exam_mark ?? 0);
    });
    return [
      { name: "CT (15)", avgPct: Math.round(((sum.ct / n) / 15) * 100) },
      { name: "Assn (10)", avgPct: Math.round(((sum.assn / n) / 10) * 100) },
      { name: "Proj (15)", avgPct: Math.round(((sum.proj / n) / 15) * 100) },
      { name: "Att (10)", avgPct: Math.round(((sum.att / n) / 10) * 100) },
      { name: "Mid (20)", avgPct: Math.round(((sum.mid / n) / 20) * 100) },
      { name: "Final (30)", avgPct: Math.round(((sum.fin / n) / 30) * 100) },
    ];
  }, [filteredTranscripts]);

  const getGradeBadge = (grade: string) => {
    if (grade.startsWith("A")) return "bg-emerald-100 text-emerald-800 border-emerald-200";
    if (grade.startsWith("B")) return "bg-blue-100 text-blue-800 border-blue-200";
    if (grade.startsWith("C")) return "bg-amber-100 text-amber-800 border-amber-200";
    return "bg-rose-100 text-rose-800 border-rose-200";
  };

  const handlePrintOfficial = (target: "ju_transcript" | "ju_certificate") => {
    setDocView(target);
    setTimeout(() => {
      printWithOrientation(target === "ju_certificate" ? "landscape" : "portrait");
    }, 100);
  };

  if (loading && !resultsData) {
    return <TableSkeleton rows={7} cols={6} />;
  }

  const officialStudentInfo = {
    name: resultsData?.student?.name || "Student",
    rollNo: resultsData?.student?.roll_no || resultsData?.student?.student_id || "—",
    degreeName:
      resultsData?.student?.program_name ||
      "Bachelor of Science in Computer Science & Engineering",
    sessionName:
      resultsData?.student?.batch_name || resultsData?.student?.batch_code || "Spring 2026",
    registrationNo: `JU-CSE-${resultsData?.student?.roll_no || "001"}`,
    cgpa,
    completedCredits: Number(totalCredits || 0),
    requiredCredits: Math.max(Number(totalCredits || 0), 140),
    verificationCode: resultsData?.verificationCode,
  };

  const officialTranscriptCourses = transcripts.map((t: any) => ({
    courseCode: t.course_code || t.code || "",
    courseTitle: t.course_title || t.title || "",
    credits: Number(t.course_credits ?? t.credits ?? 3),
    letterGrade: t.letter_grade || t.letterGrade || "F",
    gradePoint: Number(t.grade_point ?? t.gradePoint ?? 0),
    semester: t.semester,
  }));

  return (
    <div className="w-full mx-auto space-y-6 pb-12 animate-in fade-in duration-300 print:p-0 print:m-0 print:space-y-0">
      {/* ── Print-Only Official Transcript Header (Overview fallback) ──────── */}
      {docView === "overview" && (
        <div className="hidden print:block border-b-2 border-slate-900 pb-3 mb-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Jahangirnagar University • Department of Computer Science & Engineering
              </p>
              <h1 className="text-lg font-extrabold text-slate-900">
                Official Academic Transcript
              </h1>
              {resultsData?.student && (
                <p className="text-xs text-slate-700 mt-1">
                  Student: <strong>{resultsData.student.name}</strong> • Roll:{" "}
                  <strong>{resultsData.student.roll_no || resultsData.student.student_id || "-"}</strong> • Batch:{" "}
                  <strong>{resultsData.student.batch_code || resultsData.student.batch_name || "-"}</strong>
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="text-xs font-bold text-slate-900">CGPA: {cgpa} / 4.00</p>
              <p className="text-[11px] text-slate-600">Credits Earned: {totalCredits}</p>
              <p className="text-[10px] text-slate-500">Printed: {new Date().toLocaleDateString("en-GB")}</p>
            </div>
          </div>
        </div>
      )}

      {/* ── Page Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-200 print:hidden">
        <div>
          <h1 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-brand-dark" />
            Official Academic Transcript & Results
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Semester-by-semester continuous evaluation breakdown, official JU transcript, and degree certificate
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {docView === "overview" && (
            <div className="relative flex-1 md:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search course code or title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-brand-dark/20 focus:border-brand-dark transition-all placeholder:text-slate-400 shadow-xs"
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => handlePrintOfficial("ju_transcript")}
            className="px-3 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Transcript</span>
          </button>

          <button
            type="button"
            onClick={() => handlePrintOfficial("ju_certificate")}
            className="px-3 py-2 bg-emerald-700 text-white hover:bg-emerald-600 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <Award className="w-3.5 h-3.5" />
            <span>Print Certificate</span>
          </button>
        </div>
      </div>

      {/* ── Document Mode Switcher ─────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 print:hidden">
        <button
          type="button"
          onClick={() => setDocView("overview")}
          className={`flex-1 min-w-[170px] py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-2 ${
            docView === "overview"
              ? "bg-white text-slate-900 shadow-2xs border border-slate-200"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Analytics &amp; Course Grades
        </button>
        <button
          type="button"
          onClick={() => setDocView("ju_transcript")}
          className={`flex-1 min-w-[170px] py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-2 ${
            docView === "ju_transcript"
              ? "bg-white text-emerald-800 shadow-2xs border border-emerald-200"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <ScrollText className="w-3.5 h-3.5" />
          Official JU Transcript (A4 Portrait)
        </button>
        <button
          type="button"
          onClick={() => setDocView("ju_certificate")}
          className={`flex-1 min-w-[170px] py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-2 ${
            docView === "ju_certificate"
              ? "bg-white text-amber-800 shadow-2xs border border-amber-200"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          Degree Certificate (A4 Landscape)
        </button>
      </div>

      {docView === "ju_transcript" && (
        <JUOfficialTranscript
          student={officialStudentInfo}
          courses={officialTranscriptCourses}
        />
      )}

      {docView === "ju_certificate" && (
        <JUOfficialCertificate student={officialStudentInfo} />
      )}

      {docView === "overview" && (
        <div className="space-y-6">

      {/* ── CGPA & Academic Standing Hero Grid ───────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Cumulative GPA Card */}
        <div className="bg-gradient-to-br from-slate-900 via-brand-dark to-slate-900 text-white rounded-xl p-5 shadow-xs border border-slate-800 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold tracking-wider uppercase text-amber-400 bg-amber-950/80 px-2 py-0.5 rounded border border-amber-800/60">
              Cumulative CGPA
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white">{cgpa}</span>
              <span className="text-xs text-slate-300 font-medium">/ 4.00 Scale</span>
            </div>
            <p className="text-[11px] text-emerald-400 font-semibold pt-1 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              {totalCourses === 0
                ? "1st Semester In Progress"
                : Number(cgpa) >= 3.75
                  ? "First Class with Distinction"
                  : Number(cgpa) >= 3.5
                    ? "First Class"
                    : "Good Academic Standing"}
            </p>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-amber-400">
            <Award className="w-8 h-8" />
          </div>
        </div>

        {/* Total Credits */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Credits Completed</span>
            <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900">{totalCredits}</p>
          <p className="text-[11px] text-slate-500 mt-1">Total Degree Credits Earned</p>
        </div>

        {/* Courses Completed */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Courses Cleared</span>
            <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-emerald-700">{totalCourses}</p>
          <p className="text-[11px] text-slate-500 mt-1">Zero Retakes / Backlogs</p>
        </div>

        {/* Academic Status */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Registrar Standing</span>
            <div className="p-1.5 bg-purple-50 text-purple-600 rounded-lg">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-lg font-bold text-purple-700">Good Standing</p>
          <p className="text-[11px] text-slate-500 mt-1">Eligible for Graduation</p>
        </div>

      </div>

      {/* ── Visual Performance Analytics (Recharts) ──────────────────────── */}
      {transcripts.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 break-inside-avoid">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
                  Semester GPA Progression
                </h2>
                <p className="text-[11px] text-slate-500">Term-by-term weighted GPA trajectory (4.00 scale)</p>
              </div>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={semesterChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gpaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="semester" tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis domain={[0, 4]} ticks={[0, 1, 2, 3, 4]} tick={{ fontSize: 11, fill: "#64748b" }} />
                  <Tooltip
                    contentStyle={{ fontSize: "12px", borderRadius: "8px", borderColor: "#cbd5e1" }}
                    formatter={(val: any) => [Number(val).toFixed(2), "GPA"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="gpa"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    fill="url(#gpaGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-emerald-600" />
                  Continuous Evaluation Breakdown
                </h2>
                <p className="text-[11px] text-slate-500">Average attainment % across assessment components</p>
              </div>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={componentChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#64748b" }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "#64748b" }} />
                  <Tooltip
                    contentStyle={{ fontSize: "12px", borderRadius: "8px", borderColor: "#cbd5e1" }}
                    formatter={(val: any) => [`${val}%`, "Avg Score"]}
                  />
                  <Bar dataKey="avgPct" fill="#0f172a" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* ── Semester Filter Tabs ────────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none print:hidden">
        <button
          type="button"
          onClick={() => setSelectedSemester("All")}
          className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap ${
            selectedSemester === "All"
              ? "bg-brand-dark text-white shadow-xs"
              : "bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200"
          }`}
        >
          All Semesters ({transcripts.length})
        </button>

        {availableSemesters.map((sem) => (
          <button
            key={sem}
            type="button"
            onClick={() => setSelectedSemester(sem)}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap ${
              selectedSemester === sem
                ? "bg-brand-dark text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200"
            }`}
          >
            {sem}
          </button>
        ))}
      </div>

      {/* ── Transcript Table ───────────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              {selectedSemester === "All" ? "Cumulative Transcript Record" : `${selectedSemester} Course Results`}
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
              {filteredTranscripts.length} Courses
            </span>
          </div>

          <div className="text-[11px] text-slate-500 font-medium">
            Grading Scale: <strong>80%+ = A+ (4.00)</strong> • <strong>75%-79% = A (3.75)</strong> • <strong>70%-74% = A- (3.50)</strong>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
              <tr>
                <th className="py-3 px-3">Course</th>
                <th className="py-3 px-3 text-center">Credits</th>
                <th className="py-3 px-3 text-center">CT (15)</th>
                <th className="py-3 px-3 text-center">Assn (10)</th>
                <th className="py-3 px-3 text-center">Proj (15)</th>
                <th className="py-3 px-3 text-center">Att (10)</th>
                <th className="py-3 px-3 text-center">Mid (20)</th>
                <th className="py-3 px-3 text-center">Final (30)</th>
                <th className="py-3 px-3 text-center">Total (100)</th>
                <th className="py-3 px-3 text-center">Grade</th>
                <th className="py-3 px-3 text-right">GPA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTranscripts.length > 0 ? (
                filteredTranscripts.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-brand-dark bg-brand-dark/10 px-2 py-0.5 rounded">
                          {t.course_code}
                        </span>
                        <div>
                          <div className="font-bold text-slate-900">{t.course_title}</div>
                          <div className="text-[10px] text-slate-400">{t.semester}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-slate-700">
                      {t.course_credits ?? 3}
                    </td>
                    <td className="py-3 px-3 text-center text-slate-700 font-medium bg-slate-50/30">
                      {t.ct_mark ?? 0}
                    </td>
                    <td className="py-3 px-3 text-center text-slate-700 font-medium bg-slate-50/30">
                      {t.assn_mark ?? 0}
                    </td>
                    <td className="py-3 px-3 text-center text-slate-700 font-medium bg-slate-50/30">
                      {t.proj_mark ?? 0}
                    </td>
                    <td className="py-3 px-3 text-center text-slate-700 font-medium bg-slate-50/30">
                      {t.att_mark ?? 0}
                    </td>
                    <td className="py-3 px-3 text-center text-slate-700 font-medium bg-slate-50/30">
                      {t.midterm_mark ?? 0}
                    </td>
                    <td className="py-3 px-3 text-center text-slate-700 font-medium bg-slate-50/30">
                      {t.final_exam_mark ?? 0}
                    </td>
                    <td className="py-3 px-3 text-center font-extrabold text-slate-900 bg-emerald-50/30">
                      {t.total_score ?? 0}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded border ${getGradeBadge(t.letter_grade || "F")}`}>
                        {t.letter_grade || "F"}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                      {Number(t.grade_point ?? 0).toFixed(2)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-slate-400">
                    No course results found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Continuous Evaluation Policy Monograph ───────────────────────────── */}
      <div className="bg-slate-50 rounded-xl border border-slate-200 p-5 text-xs text-slate-600 space-y-2">
        <h3 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-brand-dark" />
          University Continuous Evaluation Weighted Policy (UGC Guidelines)
        </h3>
        <p className="leading-relaxed">
          Course evaluations are governed by institutional continuous assessment regulations:
          <strong> Class Tests (Best 3 of 5, 15%)</strong>, 
          <strong> Coursework Assignments (Best 2 of 3, 10%)</strong>, 
          <strong> Term Project & Presentation (15%)</strong>, 
          <strong> Continuous Attendance (10%)</strong>, 
          <strong> Mid-Term Examination (20%)</strong>, and 
          <strong> Semester Final Examination (30%)</strong> totaling 100%.
        </p>
      </div>

      {/* ── Cryptographic Verification QR & Serial Number Seal ──────────────── */}
      <TranscriptVerificationBadge
        verificationCode={resultsData?.verificationCode}
        studentName={resultsData?.student?.name}
      />

        </div>
      )}

    </div>
  );
}
