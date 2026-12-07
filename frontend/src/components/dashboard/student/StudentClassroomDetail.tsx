"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  BookOpen,
  FileText,
  ListTodo,
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Layers,
  UserCheck,
  Bell,
  Download,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import { api } from "@/lib/api";
import { TableSkeleton } from "@/components/ui/Skeleton";

type DetailTab = "timeline" | "syllabus" | "materials" | "assignments" | "tests";

export default function StudentClassroomDetail() {
  const params = useParams<{ id: string }>();
  const classroomId = params?.id || "";
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<DetailTab>("timeline");
  const [liveState, setLiveState] = useState<any | null>(null);
  const [pinInput, setPinInput] = useState("");
  const [checkinMsg, setCheckinMsg] = useState<string | null>(null);
  const [checkinErr, setCheckinErr] = useState<string | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);

  const apiBase = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api").replace(
    /\/api\/?$/,
    ""
  );

  const loadDetail = () => {
    if (!classroomId) return;
    setLoading(true);
    setError("");
    api
      .getStudentClassroomDetail(classroomId)
      .then((res) => setData(res))
      .catch((err: any) => setError(err?.message || "Failed to load classroom details"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDetail();
  }, [classroomId]);

  useEffect(() => {
    if (!classroomId) return;
    let active = true;
    const pollLive = () => {
      api.getStudentClassroomLiveState(classroomId)
        .then((res) => { if (active) setLiveState(res); })
        .catch(() => {});
    };
    pollLive();
    const timer = setInterval(pollLive, 6000);
    return () => { active = false; clearInterval(timer); };
  }, [classroomId]);

  const handlePinCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput.trim()) return;
    setCheckingIn(true);
    setCheckinErr(null);
    setCheckinMsg(null);
    try {
      const res = await api.studentPinCheckin(classroomId, pinInput.trim());
      setCheckinMsg(`Marked Present for "${res.topic}"!`);
      setPinInput("");
      const updated = await api.getStudentClassroomLiveState(classroomId);
      setLiveState(updated);
      loadDetail();
    } catch (err: any) {
      setCheckinErr(err?.message || "Invalid check-in PIN.");
    } finally {
      setCheckingIn(false);
    }
  };

  const handleStudentVote = async (pollId: string, optionKey: "A" | "B" | "C" | "D") => {
    try {
      await api.submitStudentPollVote(pollId, optionKey);
      const updated = await api.getStudentClassroomLiveState(classroomId);
      setLiveState(updated);
    } catch {}
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-40 bg-slate-200 rounded animate-pulse" />
        <TableSkeleton rows={6} cols={3} />
      </div>
    );
  }

  if (error || !data?.classroom) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
        <h2 className="text-sm font-bold text-slate-900">Unable to load classroom</h2>
        <p className="text-xs text-slate-500">{error || "Classroom record not found."}</p>
        <Link
          href="/dashboard/student/classrooms"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-dark text-white text-xs font-bold hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to My Classrooms
        </Link>
      </div>
    );
  }

  const {
    classroom,
    schedules = [],
    syllabusTopics = [],
    sessions = [],
    materials = [],
    assignments = [],
    tests = [],
    announcements = [],
  } = data;

  const tabs: { id: DetailTab; label: string; count?: number; icon: any }[] = [
    { id: "timeline", label: "Class Timeline", count: sessions.length, icon: Clock },
    { id: "syllabus", label: "Syllabus Continuity", count: syllabusTopics.length, icon: Layers },
    { id: "materials", label: "Materials", count: materials.length, icon: BookOpen },
    { id: "assignments", label: "Assignments", count: assignments.length, icon: ListTodo },
    { id: "tests", label: "Class Tests", count: tests.length, icon: ClipboardCheck },
  ];

  const attendanceBadge = (status?: string | null) => {
    const norm = (status || "").toLowerCase();
    if (norm === "present") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
          <CheckCircle2 className="w-3 h-3" /> Present
        </span>
      );
    }
    if (norm === "late") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
          <Clock className="w-3 h-3" /> Late
        </span>
      );
    }
    if (norm === "absent") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
          <XCircle className="w-3 h-3" /> Absent
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-semibold">
        Not Marked
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <Link
          href="/dashboard/student/classrooms"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-brand-dark transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to My Classrooms
        </Link>
        <span className="text-[11px] font-semibold text-slate-500">
          Semester {classroom.semester || "-"} • {classroom.batch_code || classroom.batch_name || "Batch"}
        </span>
      </div>

      {/* Classroom Banner */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-brand-dark text-white text-[11px] font-bold tracking-wide">
                {classroom.course_code}
              </span>
              {classroom.credits && (
                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                  {classroom.credits} Credits
                </span>
              )}
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                {classroom.status || "Active"}
              </span>
            </div>
            <h1 className="text-lg font-extrabold text-slate-900">{classroom.course_title}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                Instructor: <strong className="text-slate-800">{classroom.teacher_name || "TBA"}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                Room: <strong className="text-slate-800">{classroom.room || "TBA"}</strong>
              </span>
              {schedules.length > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {schedules.map((s: any) => `${s.day} ${s.start_time}`).join(" • ")}
                </span>
              )}
            </div>
          </div>

          {/* KPI Summary Chips */}
          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-center">
              <p className="text-[10px] font-semibold text-slate-500 uppercase">Syllabus</p>
              <p className="text-base font-extrabold text-slate-900">{classroom.progress ?? 0}%</p>
              <p className="text-[10px] text-slate-500">
                {classroom.doneTopics ?? 0}/{classroom.totalTopics ?? 0} topics
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-center">
              <p className="text-[10px] font-semibold text-slate-500 uppercase">Attendance</p>
              <p className="text-base font-extrabold text-emerald-700">
                {classroom.attendanceRate ?? 100}%
              </p>
              <p className="text-[10px] text-slate-500">{sessions.length} classes</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-center">
              <p className="text-[10px] font-semibold text-slate-500 uppercase">Assessments</p>
              <p className="text-base font-extrabold text-indigo-700">
                {assignments.length + tests.length}
              </p>
              <p className="text-[10px] text-slate-500">
                {assignments.length} HW • {tests.length} CT
              </p>
            </div>
          </div>
        </div>

        {/* Course Announcements Strip */}
        {announcements.length > 0 && (
          <div className="bg-amber-50/70 border border-amber-200/80 rounded-lg px-3.5 py-2.5 flex items-start gap-2.5">
            <Bell className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-amber-900 truncate">
                Latest Notice: {announcements[0].title}
              </p>
              <p className="text-[11px] text-amber-800 line-clamp-1">{announcements[0].content}</p>
            </div>
            <Link
              href="/dashboard/student/announcements"
              className="text-[11px] font-bold text-amber-800 hover:underline shrink-0"
            >
              All Notices
            </Link>
          </div>
        )}

        {/* Two-Way Live Classroom Sync Panel (PIN Attendance + Live Poll + Slide Telemetry) */}
        {(liveState?.checkinOpen || liveState?.activePoll || liveState?.liveSlide) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
            {liveState.checkinOpen && (
              <div className="rounded-xl bg-slate-900 text-white p-4 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    Live Check-In Open
                  </span>
                  {liveState.liveSlide && (
                    <span className="text-[10px] font-mono text-indigo-300 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-800">
                      Instructor on Slide {liveState.liveSlide.lastSlide}/{liveState.liveSlide.totalSlides}
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold text-slate-200">
                  {liveState.checkinTopic || "Active Lecture Session"}
                </p>
                {liveState.alreadyCheckedIn ? (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4" /> Checked in as Present!
                  </div>
                ) : (
                  <form onSubmit={handlePinCheckin} className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="Enter 6-digit PIN"
                      className="flex-1 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs font-mono tracking-widest focus:outline-none focus:border-emerald-400"
                    />
                    <button
                      type="submit"
                      disabled={checkingIn || pinInput.trim().length < 4}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs disabled:opacity-50"
                    >
                      {checkingIn ? "Checking..." : "Mark Present"}
                    </button>
                  </form>
                )}
                {checkinMsg && <p className="text-[11px] text-emerald-300 font-semibold">{checkinMsg}</p>}
                {checkinErr && <p className="text-[11px] text-rose-300 font-semibold">{checkinErr}</p>}
              </div>
            )}

            {liveState.activePoll && (
              <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">
                    Live Concept Pulse Poll
                  </span>
                  <span className="text-[10px] font-bold text-indigo-600">
                    {liveState.activePoll.votes?.total || 0} votes
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-900">{liveState.activePoll.question}</p>
                <div className="space-y-1.5">
                  {(liveState.activePoll.options || []).map((opt: any) => {
                    const count = liveState.activePoll.votes?.[opt.key] || 0;
                    const total = liveState.activePoll.votes?.total || 0;
                    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                    const isMine = liveState.activePoll.myVote === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => handleStudentVote(liveState.activePoll.id, opt.key)}
                        className={`w-full relative overflow-hidden text-left px-2.5 py-1.5 rounded-lg border text-xs transition-all cursor-pointer ${
                          isMine
                            ? "border-indigo-600 bg-white ring-1 ring-indigo-600"
                            : "border-indigo-200 bg-white/80 hover:border-indigo-400"
                        }`}
                      >
                        <div className="absolute inset-y-0 left-0 bg-indigo-100/80 transition-all" style={{ width: `${pct}%` }} />
                        <div className="relative flex items-center justify-between gap-2">
                          <span className="font-medium text-slate-800 truncate">
                            <strong className="text-indigo-700 mr-1">{opt.key}.</strong>
                            {opt.label}
                          </span>
                          <span className="text-[10px] font-mono font-bold text-indigo-800 shrink-0">
                            {isMine ? "✓ " : ""}{pct}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200 shadow-xs">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                active
                  ? "bg-brand-dark text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    active ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-700"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === "timeline" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Class-wise Academic Timeline</h2>
              <p className="text-xs text-slate-500">
                Chronological log of held lectures, covered topics, and your recorded attendance.
              </p>
            </div>
          </div>

          {sessions.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-500">
              No conducted class sessions logged for this classroom yet.
            </div>
          ) : (
            <div className="relative pl-6 border-l-2 border-slate-200 space-y-5">
              {sessions.map((s: any, idx: number) => {
                const classNum = sessions.length - idx;
                return (
                  <div key={s.id} className="relative">
                    <span className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-brand-dark border-2 border-white shadow-xs" />
                    <div className="bg-slate-50/70 hover:bg-slate-50 border border-slate-200/90 rounded-lg p-3.5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                            Class #{String(classNum).padStart(2, "0")}
                          </span>
                          <span className="text-xs font-bold text-slate-800">
                            {s.date || (s.conducted_at ? String(s.conducted_at).slice(0, 10) : "Date TBA")}
                          </span>
                          {s.duration && (
                            <span className="text-[11px] text-slate-500">• {s.duration}</span>
                          )}
                        </div>
                        {attendanceBadge(s.my_attendance_status)}
                      </div>
                      <h3 className="text-xs font-bold text-slate-900">
                        {s.topic_covered || "Lecture Session"}
                      </h3>
                      {s.slide_summary && (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-50/90 border border-indigo-200/80 text-[10.5px] font-semibold text-indigo-800">
                          <Sparkles className="w-3 h-3 text-indigo-600" />
                          <span>
                            Lecture Digest: {s.slide_summary.materialTitle || "Slides"} • Reached Slide {s.slide_summary.slideNum || 1}/{s.slide_summary.totalSlides || 20}
                          </span>
                        </div>
                      )}
                      {s.notes && <p className="text-xs text-slate-600 leading-relaxed">{s.notes}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "syllabus" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Syllabus Continuity & Coverage</h2>
            <p className="text-xs text-slate-500">
              Track completed, ongoing, and upcoming curriculum topics for this course.
            </p>
          </div>
          {syllabusTopics.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-500">
              No syllabus breakdown published yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {syllabusTopics.map((topic: any, idx: number) => {
                const status = topic.teacher_status || "Pending";
                const isDone = status === "Completed";
                const isOngoing = status === "In Progress" || status === "Ongoing";
                return (
                  <div key={topic.id || idx} className="p-3.5 flex items-start justify-between gap-3 bg-white">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                          Week {topic.week || idx + 1}
                        </span>
                        <h3 className="text-xs font-bold text-slate-900">{topic.topic}</h3>
                      </div>
                      {topic.sub_topics && (
                        <p className="text-[11px] text-slate-600">{topic.sub_topics}</p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        isDone
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : isOngoing
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      {status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "materials" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Classroom Materials & Decks</h2>
              <p className="text-xs text-slate-500">
                Download slides, notes, or resume interactive study mode in Materials.
              </p>
            </div>
            <Link
              href={`/dashboard/student/materials?course=${encodeURIComponent(classroom.course_code || "")}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-dark text-white text-xs font-bold hover:bg-slate-800 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Open in Study Mode
            </Link>
          </div>
          {materials.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-500">
              No course materials uploaded for this classroom yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {materials.map((m: any) => {
                const fileUrl = m.file_name
                  ? `${apiBase}/uploads/${encodeURIComponent(m.file_name)}`
                  : null;
                return (
                  <div
                    key={m.id}
                    className="border border-slate-200 rounded-lg p-3.5 flex items-start justify-between gap-3 bg-slate-50/50"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700 text-[10px] font-bold uppercase">
                          {m.file_type || "FILE"}
                        </span>
                        {m.deck_total_slides ? (
                          <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                            Slide {m.current_slide || 1} / {m.deck_total_slides}
                          </span>
                        ) : null}
                      </div>
                      <h3 className="text-xs font-bold text-slate-900 truncate">{m.title}</h3>
                      {m.description && (
                        <p className="text-[11px] text-slate-500 line-clamp-2">{m.description}</p>
                      )}
                      <p className="text-[10px] text-slate-400">
                        {m.file_name || "Attachment"} {m.file_size ? `• ${m.file_size}` : ""}
                      </p>
                    </div>
                    {fileUrl && (
                      <a
                        href={fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
                        title="Download / View File"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "assignments" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Classroom Assignments</h2>
              <p className="text-xs text-slate-500">
                Deadlines, submission status, and obtained grades for this course.
              </p>
            </div>
            <Link
              href="/dashboard/student/assignments"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold hover:bg-slate-200 transition-colors"
            >
              <span>Go to Submissions</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
          {assignments.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-500">
              No assignments posted in this classroom yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {assignments.map((a: any) => (
                <div key={a.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="text-xs font-bold text-slate-900">{a.title}</h3>
                    {a.description && (
                      <p className="text-[11px] text-slate-500 line-clamp-2">{a.description}</p>
                    )}
                    <div className="flex items-center gap-3 text-[11px] text-slate-500">
                      <span>Due: {a.due_date || "TBA"}</span>
                      <span>Total Marks: {a.total_marks ?? 0}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {a.obtained_marks != null && (
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                        {a.obtained_marks} / {a.total_marks}
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        a.submission_status === "Graded"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : a.submission_status === "Submitted"
                          ? "bg-blue-50 text-blue-700 border-blue-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      }`}
                    >
                      {a.submission_status || "Pending"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "tests" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Class Tests & Assessments</h2>
              <p className="text-xs text-slate-500">
                Scheduled quizzes, midterms, and published scores.
              </p>
            </div>
            <Link
              href="/dashboard/student/tests"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold hover:bg-slate-200 transition-colors"
            >
              <span>All Tests</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
          {tests.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-500">
              No class tests scheduled in this classroom yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {tests.map((t: any) => (
                <div key={t.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-bold text-slate-900">{t.title}</h3>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                        {t.status || "Upcoming"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500">
                      <span>Date: {t.test_date || "TBA"}</span>
                      {t.duration && <span>Duration: {t.duration}</span>}
                      <span>Total Marks: {t.total_marks ?? 0}</span>
                    </div>
                    {t.feedback && (
                      <p className="text-[11px] text-slate-600 italic">Feedback: {t.feedback}</p>
                    )}
                  </div>
                  {t.obtained_marks != null && (
                    <span className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-extrabold">
                      {t.obtained_marks} / {t.total_marks}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
