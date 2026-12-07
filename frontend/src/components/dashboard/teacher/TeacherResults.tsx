"use client";

import {
  Award, ArrowLeft, Download, Star, TrendingUp, Users,
  CheckCircle2, AlertCircle, Search
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useStore } from "@/lib/store";

interface TeacherResultsProps {
  courseId?: string; // classroomId
}

type GradeBreakdown = {
  studentId: string;
  name: string;
  rollNo: string;
  ct: number | null;        // out of 20
  assignment: number | null; // out of 20
  midterm: number | null;   // out of 25
  final: number | null;     // out of 35
  total: number;            // out of 100
  hasGrades: boolean;
  attendancePct: number | null;
  grade: string;
  letterGrade: string;
};

function letterGrade(pct: number): string {
  if (pct >= 80) return "A+";
  if (pct >= 75) return "A";
  if (pct >= 70) return "A-";
  if (pct >= 65) return "B+";
  if (pct >= 60) return "B";
  if (pct >= 55) return "B-";
  if (pct >= 50) return "C+";
  if (pct >= 45) return "C";
  if (pct >= 40) return "D";
  return "F";
}

function gradeColor(lg: string) {
  if (lg === "Pending") return "bg-slate-100 text-slate-500";
  if (lg.startsWith("A")) return "bg-emerald-100 text-emerald-700";
  if (lg.startsWith("B")) return "bg-blue-100 text-blue-700";
  if (lg.startsWith("C")) return "bg-amber-100 text-amber-700";
  return "bg-red-100 text-red-700";
}

export default function TeacherResults({ courseId }: TeacherResultsProps) {
  const router = useRouter();
  const {
    getMyClassroomViews, classSessions, attendanceRecords, gradeRecords, upsertGradeRecord,
    fetchClassrooms, fetchCourses, fetchBatches, fetchStudents, fetchTeachers, fetchGradeRecords, fetchClassSessions, fetchAttendanceRecords
  } = useStore();

  useEffect(() => {
    fetchTeachers();
    fetchClassrooms();
    fetchCourses();
    fetchBatches();
    fetchStudents();
    fetchGradeRecords();
    fetchClassSessions();
    fetchAttendanceRecords();
  }, []);

  const myClassrooms = getMyClassroomViews();
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"sheet" | "entry">("sheet");
  const [entryTestId, setEntryTestId] = useState<string>("");
  const [marks, setMarks] = useState<Record<string, number>>({});
  const [saved, setSaved] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);

  // ── BATCH / CLASSROOM PICKER ──────────────────────────────────────────────────────
  if (!courseId) {
    if (!selectedBatchId) {
      const uniqueBatches = Array.from(new Map(myClassrooms.map(c => [c.batch.id, c.batch])).values());
      return (
        <div className="space-y-4 animate-in fade-in duration-500 pb-12">
          <div className="pb-4 border-b border-slate-200">
            <h2 className="text-[13px] font-semibold text-slate-900">Select Academic Batch</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Select a batch to view and evaluate its course marks.</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3.5">Academic Batch</th>
                  <th className="px-5 py-3.5">Assigned Courses</th>
                  <th className="px-5 py-3.5">Enrolled Students</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {uniqueBatches.map(b => {
                  const batchClasses = myClassrooms.filter(c => c.batch.id === b.id);
                  const totalStudents = batchClasses[0]?.students.length || 0;
                  return (
                    <tr
                      key={b.id}
                      onClick={() => setSelectedBatchId(b.id)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      <td className="px-5 py-4 font-bold text-slate-900 group-hover:text-brand-dark transition-colors">
                        {b.name}
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-600">
                        <span className="font-semibold text-slate-900">{batchClasses.length}</span> Courses
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-600">
                        <span className="font-semibold text-slate-900">{totalStudents}</span> Students
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-dark hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-colors shadow-2xs"
                        >
                          <span>Open Batch</span>
                          <span>→</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      );
    } else {
      const batchClasses = myClassrooms.filter(c => c.batch.id === selectedBatchId);
      const batchInfo = batchClasses[0]?.batch;
      return (
        <div className="space-y-4 animate-in fade-in duration-500 pb-12">
          <div className="pb-4 border-b border-slate-200 flex items-center gap-3">
            <button onClick={() => setSelectedBatchId(null)} className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center hover:bg-slate-200 text-slate-600 transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-[13px] font-semibold text-slate-900">Courses in {batchInfo?.name}</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">Select a course to view, enter, or manage grades.</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3.5">Course Code</th>
                  <th className="px-5 py-3.5 min-w-[200px]">Course Title</th>
                  <th className="px-5 py-3.5">Enrolled Students</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {batchClasses.map(({ classroom: cls, course, batch, students, colors }) => (
                  <tr
                    key={cls.id}
                    className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                    onClick={() => router.push(`/dashboard/teacher/results/${cls.id}`)}
                  >
                    <td className="px-5 py-4 font-bold text-slate-900">
                      <span className={`inline-block px-2.5 py-1 rounded text-[11px] font-extrabold uppercase ${colors.light} ${colors.text}`}>
                        {course.code}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-bold text-slate-900 group-hover:text-brand-dark transition-colors">
                      {course.title}
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-600">
                      <span className="font-bold text-slate-800">{students.length}</span> Students
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/dashboard/teacher/results/${cls.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-dark hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-colors shadow-2xs"
                      >
                        <span>Manage Results</span>
                        <span>→</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }
  }

  // ── CLASSROOM DETAIL ──────────────────────────────────────────────────────
  const view = myClassrooms.find(v => v.classroom.id === courseId);
  if (!view) return <div className="text-[11px] text-slate-500 py-8 text-center">Classroom not found.</div>;

  const { classroom: cls, course, batch, session, students, tests, assignments, colors } = view;
  const totalSessions = classSessions.filter(s => s.classroomId === cls.id).length;

  // Build result sheet strictly from real DB grade & attendance records (no fabricated scores)
  const resultSheet: GradeBreakdown[] = students.map(student => {
    const studentGrades = gradeRecords.filter(r => r.classroomId === cls.id && r.studentId === student.id);

    // Attendance
    const attRecs = attendanceRecords.filter(r => r.classroomId === cls.id && r.studentId === student.id);
    const present = attRecs.filter(r => r.status === "present" || r.status === "late").length;
    const attendancePct = totalSessions > 0 && attRecs.length > 0 ? Math.round((present / totalSessions) * 100) : null;

    // Class Tests (out of 20)
    const ctTests = tests.filter(t => t.totalMarks <= 25);
    const ctGraded = ctTests
      .map(t => {
        const rec = studentGrades.find(r => r.testId === t.id);
        return rec && t.totalMarks > 0 ? (rec.obtainedMarks / t.totalMarks) * 20 : null;
      })
      .filter((v): v is number => v !== null);
    const ctOut20 = ctGraded.length > 0
      ? Math.round(ctGraded.reduce((s, v) => s + v, 0) / ctGraded.length)
      : null;

    // Assignments (out of 20)
    const assnGraded = assignments
      .map(a => {
        const rec = studentGrades.find(r => r.assignmentId === a.id);
        return rec && a.totalMarks > 0 ? (rec.obtainedMarks / a.totalMarks) * 20 : null;
      })
      .filter((v): v is number => v !== null);
    const assnOut20 = assnGraded.length > 0
      ? Math.round(assnGraded.reduce((s, v) => s + v, 0) / assnGraded.length)
      : null;

    // Midterm (out of 25) & Final Exam (out of 35) from larger exams if recorded
    const majorTests = tests.filter(t => t.totalMarks > 25);
    const finalTest = majorTests.find(t => /final/i.test(t.title)) || majorTests[1];
    const midtermTest = majorTests.find(t => t.id !== finalTest?.id && /mid/i.test(t.title)) || (majorTests[0]?.id !== finalTest?.id ? majorTests[0] : undefined);

    const midRec = midtermTest ? studentGrades.find(r => r.testId === midtermTest.id) : undefined;
    const midtermOut25 = midRec && midtermTest && midtermTest.totalMarks > 0
      ? Math.round((midRec.obtainedMarks / midtermTest.totalMarks) * 25)
      : null;

    const finalRec = finalTest ? studentGrades.find(r => r.testId === finalTest.id) : undefined;
    const finalOut35 = finalRec && finalTest && finalTest.totalMarks > 0
      ? Math.round((finalRec.obtainedMarks / finalTest.totalMarks) * 35)
      : null;

    const hasGrades = ctOut20 !== null || assnOut20 !== null || midtermOut25 !== null || finalOut35 !== null;
    const total = (ctOut20 ?? 0) + (assnOut20 ?? 0) + (midtermOut25 ?? 0) + (finalOut35 ?? 0);

    return {
      studentId: student.id,
      name: student.name,
      rollNo: student.rollNo,
      ct: ctOut20,
      assignment: assnOut20,
      midterm: midtermOut25,
      final: finalOut35,
      total,
      hasGrades,
      attendancePct,
      grade: hasGrades ? String(total) : "—",
      letterGrade: hasGrades ? letterGrade(total) : "Pending",
    };
  });

  const filtered = resultSheet.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.rollNo.toLowerCase().includes(search.toLowerCase())
  );

  const gradedResults = resultSheet.filter(r => r.hasGrades);
  const avgTotal = gradedResults.length > 0
    ? Math.round(gradedResults.reduce((s, r) => s + r.total, 0) / gradedResults.length)
    : 0;
  const passed = gradedResults.filter(r => r.letterGrade !== "F").length;
  const highest = gradedResults.length > 0 ? Math.max(...gradedResults.map(r => r.total)) : 0;
  const gradeDistribution = ["A+","A","A-","B+","B","B-","C+","C","D","F"].map(g => ({
    grade: g,
    count: gradedResults.filter(r => r.letterGrade === g).length
  })).filter(g => g.count > 0);

  const handleExportCSV = () => {
    const headers = ["Roll No", "Student Name", "CT (20)", "Assignment (20)", "Midterm (25)", "Final (35)", "Total (100)", "Attendance %", "Grade"];
    const rows = filtered.map(r => [
      r.rollNo,
      `"${r.name}"`,
      r.ct ?? "-",
      r.assignment ?? "-",
      r.midterm ?? "-",
      r.final ?? "-",
      r.hasGrades ? r.total : "-",
      r.attendancePct !== null ? `${r.attendancePct}%` : "-",
      r.letterGrade,
    ]);
    const csv = [headers.join(","), ...rows.map(row => row.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${course.code}_Result_Sheet.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Entry mode: select test and enter marks
  const handleMarkSave = async () => {
    if (!entryTestId) return;
    const test = tests.find(t => t.id === entryTestId);
    if (!test) return;
    const entries = Object.entries(marks);
    await Promise.all(entries.map(([studentId, obtained]) =>
      upsertGradeRecord({ classroomId: cls.id, studentId, testId: entryTestId, obtainedMarks: obtained, totalMarks: test.totalMarks })
    ));
    await fetchGradeRecords(true);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-500 pb-12">
      {/* Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
        <Link href="/dashboard/teacher/results" className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-white hover:text-slate-900 transition-colors shadow-sm shrink-0">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <span className={`text-[9px] font-semibold px-2 py-0.5 rounded uppercase ${colors.light} ${colors.text}`}>{course.code}</span>
            <span className="text-[10px] text-slate-500">{session.name}</span>
          </div>
          <h1 className="text-[13px] font-semibold text-slate-900 mt-0.5">{course.title} — Results</h1>
          <p className="text-[10px] text-slate-500">{batch.name}</p>
        </div>
        <button onClick={handleExportCSV} className="ml-auto flex items-center gap-1.5 text-[11px] font-medium text-slate-600 border border-slate-200 bg-white px-3 py-1.5 rounded-md hover:bg-slate-50 shadow-sm">
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Students", value: students.length, icon: Users, color: "text-slate-700", bg: "bg-slate-50" },
          { label: "Class Average", value: gradedResults.length > 0 ? `${avgTotal}/100` : "—", icon: TrendingUp, color: "text-blue-700", bg: "bg-blue-50" },
          { label: "Pass Rate", value: gradedResults.length > 0 ? `${Math.round((passed / gradedResults.length) * 100)}%` : "—", icon: CheckCircle2, color: "text-emerald-700", bg: "bg-emerald-50" },
          { label: "Highest Score", value: gradedResults.length > 0 ? String(highest) : "—", icon: Star, color: "text-amber-700", bg: "bg-amber-50" },
        ].map((stat, i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${stat.bg}`}><stat.icon className={`w-4 h-4 ${stat.color}`} /></div>
            <div>
              <p className="text-[17px] font-bold text-slate-900">{stat.value}</p>
              <p className="text-[10px] text-slate-500 font-medium">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Grade Distribution */}
      {gradeDistribution.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <h2 className="text-[11px] font-medium text-slate-700 uppercase tracking-wide mb-3">Grade Distribution</h2>
          <div className="flex gap-2 flex-wrap">
            {gradeDistribution.map(g => (
              <div key={g.grade} className={`flex flex-col items-center px-3 py-2 rounded-lg ${gradeColor(g.grade)}`}>
                <span className="text-[14px] font-bold">{g.count}</span>
                <span className="text-[10px] font-medium">{g.grade}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 rounded-lg p-1 w-fit">
        {(["sheet","entry"] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-1.5 text-[11px] font-medium rounded-md transition-all capitalize ${activeTab === tab ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
            {tab === "sheet" ? "Result Sheet" : "Enter Marks"}
          </button>
        ))}
      </div>

      {/* Result Sheet */}
      {activeTab === "sheet" && (
        <>
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input type="text" placeholder="Search students..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-8 pr-3 py-1.5 text-[11px] border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-brand-dark/20 focus:border-brand-dark" />
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500 font-medium">
                    <th className="px-4 py-2.5">#</th>
                    <th className="px-4 py-2.5">Student</th>
                    <th className="px-4 py-2.5 text-center">CT (20)</th>
                    <th className="px-4 py-2.5 text-center">Assn (20)</th>
                    <th className="px-4 py-2.5 text-center">Midterm (25)</th>
                    <th className="px-4 py-2.5 text-center">Final (35)</th>
                    <th className="px-4 py-2.5 text-center">Total (100)</th>
                    <th className="px-4 py-2.5 text-center">Att %</th>
                    <th className="px-4 py-2.5 text-center">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((r, idx) => (
                    <tr key={r.studentId} className="hover:bg-slate-50 transition-colors text-[11px]">
                      <td className="px-4 py-3 text-slate-400 font-medium">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{r.name}</p>
                        <p className="text-[9px] text-slate-500">{r.rollNo}</p>
                      </td>
                      <td className="px-4 py-3 text-center font-medium text-slate-700">{r.ct ?? "—"}</td>
                      <td className="px-4 py-3 text-center font-medium text-slate-700">{r.assignment ?? "—"}</td>
                      <td className="px-4 py-3 text-center font-medium text-slate-700">{r.midterm ?? "—"}</td>
                      <td className="px-4 py-3 text-center font-medium text-slate-700">{r.final ?? "—"}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="font-bold text-slate-900">{r.hasGrades ? r.total : "—"}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {r.attendancePct !== null ? (
                          <span className={`text-[10px] font-medium ${r.attendancePct >= 75 ? "text-emerald-700" : "text-red-600"}`}>{r.attendancePct}%</span>
                        ) : (
                          <span className="text-[10px] text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${gradeColor(r.letterGrade)}`}>{r.letterGrade}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Mark Entry */}
      {activeTab === "entry" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
            <h2 className="text-[11px] font-medium text-slate-700 uppercase tracking-wide">Enter Marks for a Test</h2>
            <select value={entryTestId} onChange={e => { setEntryTestId(e.target.value); setMarks({}); setSaved(false); }} className="w-full max-w-sm px-3 py-2 rounded-lg border border-slate-200 text-[11px] text-slate-600 bg-white focus:outline-none focus:ring-2 focus:ring-brand-dark/20 focus:border-brand-dark transition-all">
              <option value="">Select test / assignment</option>
              {tests.map(t => <option key={t.id} value={t.id}>{t.title} (/{t.totalMarks})</option>)}
              {assignments.map(a => <option key={a.id} value={a.id}>{a.title} (/{a.totalMarks})</option>)}
            </select>
          </div>

          {entryTestId && (() => {
            const item = [...tests, ...assignments].find(x => x.id === entryTestId);
            if (!item) return null;
            return (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-700">Entering marks for: <strong>{item.title}</strong> (Max: {item.totalMarks})</span>
                  <button onClick={handleMarkSave} className="flex items-center gap-1.5 bg-brand-dark text-white text-[11px] font-medium px-3 py-1.5 rounded-lg hover:bg-slate-800 transition-colors shadow-sm">
                    {saved ? <><CheckCircle2 className="w-3 h-3" /> Saved!</> : "Save Marks"}
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {students.map((student, idx) => {
                    const existing = gradeRecords.find(r => r.studentId === student.id && (r.testId === entryTestId || r.assignmentId === entryTestId));
                    const value = marks[student.id] ?? (existing?.obtainedMarks ?? "");
                    return (
                      <div key={student.id} className="px-4 py-2.5 flex items-center gap-4">
                        <span className="text-[10px] text-slate-400 w-5 text-right shrink-0">{idx + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] font-medium text-slate-900">{student.name}</p>
                          <p className="text-[9px] text-slate-500">{student.rollNo}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number" min={0} max={item.totalMarks}
                            value={value}
                            onChange={e => setMarks(prev => ({ ...prev, [student.id]: Number(e.target.value) }))}
                            className="w-16 text-center px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-medium focus:outline-none focus:ring-2 focus:ring-brand-dark/20 focus:border-brand-dark transition-all"
                          />
                          <span className="text-[10px] text-slate-400">/{item.totalMarks}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
