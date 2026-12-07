"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Presentation,
  Tv,
  Play,
  Pause,
  RotateCcw,
  Check,
  CheckCircle2,
  Clock,
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  ClipboardCheck,
  Users,
  Search,
  Sparkles,
  Megaphone,
  Upload,
  BookOpen,
  StickyNote,
  BarChart3,
  Send,
  Layers,
  Shuffle,
  Eye,
  Copy,
  FileText,
} from "lucide-react";
import { api } from "@/lib/api";
import type { SyllabusTopic, AttendanceRecord } from "@/lib/types";

type AttendanceStatus = AttendanceRecord["status"];
type CompanionTab = "roster" | "topics" | "notes" | "sessions";

export interface LiveMaterialItem {
  id: string;
  title: string;
  fileName: string;
  type: string;
  totalSlides: number;
  fileUrl?: string;
  fileData?: string;
  parsedSlides?: any[];
}

interface LiveClassroomWorkspaceProps {
  classroomId: string;
  courseCode: string;
  courseTitle: string;
  courseSyllabus: SyllabusTopic[];
  currentTopic?: SyllabusTopic;
  onSelectTopic: (topicId: string) => void;
  onStartTopic: (topic: SyllabusTopic) => void;
  onFinishTopic: (topic: SyllabusTopic) => void;
  availableMaterials: LiveMaterialItem[];
  activeSlideNum: number;
  totalSlidesCount: number;
  onStepSlide: (delta: number) => void;
  onJumpToSlide: (slideNum: number) => void;
  onOpenSlidePresenter: (topic?: SyllabusTopic, overrideMaterial?: LiveMaterialItem) => void;
  resolveFileUrl: (url?: string) => string;
  students: Array<{ id: string; name: string; rollNo: string; email?: string }>;
  attendanceMap: Record<string, AttendanceStatus>;
  onUpdateAttendanceMap: React.Dispatch<React.SetStateAction<Record<string, AttendanceStatus>>>;
  onSetAllAttendance: (status: AttendanceStatus) => void;
  onOpenAttendanceModal: (prefill?: { topic?: string; duration?: string; notes?: string }) => void;
  classroomSessions: Array<{
    id: string;
    date: string;
    topicCovered: string;
    duration?: string;
    notes?: string;
  }>;
  attendanceRecords: Array<{ sessionId: string; status: string }>;
  onOpenMaterialModal: () => void;
  onOpenAnnouncementModal: () => void;
}

const QUICK_POLL_DEFAULTS = [
  {
    question: "How clear is today's core concept before we move forward?",
    options: [
      { key: "A", label: "Crystal clear — ready for examples" },
      { key: "B", label: "Mostly clear — one minor doubt" },
      { key: "C", label: "Need one more walkthrough" },
      { key: "D", label: "Lost — please recap basics" },
    ],
  },
  {
    question: "Which complexity / trade-off applies best to this lecture's approach?",
    options: [
      { key: "A", label: "Optimal time & linear space" },
      { key: "B", label: "Constant extra space tradeoff" },
      { key: "C", label: "Requires preprocessing step" },
      { key: "D", label: "Depends on input distribution" },
    ],
  },
];

export default function LiveClassroomWorkspace({
  classroomId,
  courseCode,
  courseTitle,
  courseSyllabus,
  currentTopic,
  onSelectTopic,
  onStartTopic,
  onFinishTopic,
  availableMaterials,
  activeSlideNum,
  totalSlidesCount,
  onStepSlide,
  onJumpToSlide,
  onOpenSlidePresenter,
  resolveFileUrl,
  students,
  attendanceMap,
  onUpdateAttendanceMap,
  onSetAllAttendance,
  onOpenAttendanceModal,
  classroomSessions,
  attendanceRecords,
  onOpenMaterialModal,
  onOpenAnnouncementModal,
}: LiveClassroomWorkspaceProps) {
  // Cockpit layout & sub-tabs
  const [companionTab, setCompanionTab] = useState<CompanionTab>("roster");
  const [isTheaterWide, setIsTheaterWide] = useState(false);

  // Live lecture timer
  const [isSessionRunning, setIsSessionRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Deck switcher (defaults to topic's linked material if found, otherwise real uploaded material or briefing)
  const [manualMaterialId, setManualMaterialId] = useState<string>("");

  // Roster tools
  const [rosterSearch, setRosterSearch] = useState("");
  const [coldCallStudentId, setColdCallStudentId] = useState<string | null>(null);

  // Checkable sub-topics progress in UI
  const [checkedSubTopics, setCheckedSubTopics] = useState<Record<string, boolean>>({});

  // Live lecture scratchpad
  const notesStorageKey = `scholaris_live_notes_${classroomId}`;
  const [liveNotes, setLiveNotes] = useState("");
  const [notesCopied, setNotesCopied] = useState(false);

  // Live PIN Self Check-In & DB-Synced Poll state
  const [checkinPin, setCheckinPin] = useState<{ pinCode: string; expiresAt: string; topic: string } | null>(null);
  const [checkedInCount, setCheckedInCount] = useState(0);
  const [generatingPin, setGeneratingPin] = useState(false);

  // Quick Pulse Poll inside Live Class
  const [pollQuestion, setPollQuestion] = useState(QUICK_POLL_DEFAULTS[0].question);
  const [pollOptions, setPollOptions] = useState(QUICK_POLL_DEFAULTS[0].options);
  const [pollActive, setPollActive] = useState(false);
  const [pollTimeLeft, setPollTimeLeft] = useState(120);
  const [pollVotes, setPollVotes] = useState({ A: 0, B: 0, C: 0, D: 0, total: 0 });
  const [pollPublished, setPollPublished] = useState(false);

  const refreshLiveState = async () => {
    try {
      const live = await api.getTeacherLiveState(classroomId);
      if (live.activePin) {
        setCheckinPin({
          pinCode: live.activePin.pinCode,
          expiresAt: live.activePin.expiresAt,
          topic: live.activePin.topic,
        });
      }
      if (Array.isArray(live.checkedInStudentIds) && live.checkedInStudentIds.length > 0) {
        setCheckedInCount(live.checkedInStudentIds.length);
        onUpdateAttendanceMap((prev) => {
          const next = { ...prev };
          live.checkedInStudentIds.forEach((sid) => {
            next[sid] = "present";
          });
          return next;
        });
      }
      if (live.activePoll) {
        setPollVotes(live.activePoll.votes);
        if (live.activePoll.isActive) {
          setPollQuestion(live.activePoll.question);
          if (Array.isArray(live.activePoll.options)) setPollOptions(live.activePoll.options);
          setPollActive(true);
        }
      }
    } catch {}
  };

  useEffect(() => {
    refreshLiveState();
  }, [classroomId]);

  useEffect(() => {
    if (!checkinPin && !pollActive) return;
    const id = setInterval(refreshLiveState, 4000);
    return () => clearInterval(id);
  }, [classroomId, Boolean(checkinPin), pollActive]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem(notesStorageKey);
      if (saved) setLiveNotes(saved);
    } catch {}
  }, [notesStorageKey]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(notesStorageKey, liveNotes);
    } catch {}
  }, [notesStorageKey, liveNotes]);

  useEffect(() => {
    if (!isSessionRunning) return;
    const id = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [isSessionRunning]);

  useEffect(() => {
    if (!pollActive) return;
    const id = setInterval(() => {
      setPollTimeLeft((t) => {
        if (t <= 1) {
          setPollActive(false);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [pollActive]);

  // Reset manual deck override when topic changes so topic-matched material takes precedence
  useEffect(() => {
    setManualMaterialId("");
  }, [currentTopic?.id]);

  const formatTimer = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
  };

  const formatDurationLabel = (sec: number) => {
    if (sec < 60) return "1h 00m";
    const h = Math.floor(sec / 3600);
    const m = Math.max(1, Math.round((sec % 3600) / 60));
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  // Resolve active material for the live viewport cleanly
  const activeMaterial = useMemo(() => {
    if (manualMaterialId) {
      const chosen = availableMaterials.find((m) => m.id === manualMaterialId);
      if (chosen) return chosen;
    }
    if (currentTopic?.materialId) {
      const byId = availableMaterials.find((m) => m.id === currentTopic.materialId);
      if (byId) return byId;
    }
    if (currentTopic?.materialFileName) {
      const fname = currentTopic.materialFileName.toLowerCase();
      const byName = availableMaterials.find(
        (m) => m.fileName && m.fileName.toLowerCase() === fname
      );
      if (byName) return byName;
    }
    // Prefer real uploaded classroom materials over bundled sample fallbacks
    const nonSample = availableMaterials.find(
      (m) => !["mat_pres1", "mat_incep2", "mat_uml"].includes(m.id)
    );
    return nonSample || availableMaterials[0] || null;
  }, [manualMaterialId, currentTopic, availableMaterials]);

  const resolvedFileLower = (
    activeMaterial?.fileName ||
    currentTopic?.materialFileName ||
    ""
  ).toLowerCase();
  const topicLower = (currentTopic?.topic || "").toLowerCase();

  const isPdfMaterial = Boolean(
    activeMaterial?.type?.toUpperCase() === "PDF" ||
      resolvedFileLower.endsWith(".pdf") ||
      topicLower.includes("uml")
  );
  const isInception = !isPdfMaterial && resolvedFileLower.includes("inception");
  const isPresentation1 = !isPdfMaterial && resolvedFileLower.includes("presentation1");

  const effectiveTotalSlides = Math.max(
    1,
    activeMaterial?.totalSlides || totalSlidesCount || 20
  );
  const safeSlideNum = Math.min(Math.max(1, activeSlideNum), effectiveTotalSlides);

  // Syllabus summary metrics
  const completedCount = courseSyllabus.filter((t) => t.teacherStatus === "done").length;
  const syllabusPct = Math.round((completedCount / (courseSyllabus.length || 1)) * 100);

  // Attendance stats
  const presentCount = Object.values(attendanceMap).filter((s) => s === "present").length;
  const lateCount = Object.values(attendanceMap).filter((s) => s === "late").length;
  const absentCount = Object.values(attendanceMap).filter((s) => s === "absent").length;
  const liveAttRate =
    students.length > 0
      ? Math.round(((presentCount + lateCount) / students.length) * 100)
      : 100;

  const filteredRoster = useMemo(() => {
    if (!rosterSearch.trim()) return students;
    const q = rosterSearch.toLowerCase();
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q)
    );
  }, [students, rosterSearch]);

  const coldCallStudent = useMemo(
    () => students.find((s) => s.id === coldCallStudentId) || null,
    [students, coldCallStudentId]
  );

  const handleColdCall = () => {
    const eligible = students.filter((s) => (attendanceMap[s.id] || "present") !== "absent");
    const pool = eligible.length > 0 ? eligible : students;
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setColdCallStudentId(pick.id);
  };

  const handleEndAndLogClass = () => {
    setIsSessionRunning(false);
    onOpenAttendanceModal({
      topic: currentTopic?.topic || `${courseCode} Live Lecture`,
      duration: elapsedSeconds > 60 ? formatDurationLabel(elapsedSeconds) : "1h 30m",
      notes: liveNotes.trim(),
    });
  };

  const handleGeneratePin = async () => {
    setGeneratingPin(true);
    try {
      const res = await api.generateCheckinPin(classroomId, currentTopic?.topic || `${courseCode} Live Lecture`, 15);
      setCheckinPin({ pinCode: res.pinCode, expiresAt: res.expiresAt, topic: res.topic });
      setIsSessionRunning(true);
    } catch (err) {
      console.warn("Could not generate check-in PIN:", err);
    } finally {
      setGeneratingPin(false);
    }
  };

  const handleLaunchPoll = async () => {
    setPollVotes({ A: 0, B: 0, C: 0, D: 0, total: 0 });
    setPollTimeLeft(120);
    setPollActive(true);
    setPollPublished(false);
    try {
      await api.launchLivePoll(classroomId, {
        question: pollQuestion,
        options: pollOptions,
        durationSeconds: 120,
      });
    } catch (err) {
      console.warn("Could not broadcast live poll:", err);
    }
  };

  const handleVoteOption = (key: "A" | "B" | "C" | "D") => {
    setPollVotes((prev) => ({
      ...prev,
      [key]: prev[key] + 1,
      total: prev.total + 1,
    }));
  };

  const handlePublishPollAsQuiz = async () => {
    try {
      await api.createTest({
        classroomId,
        title: `Live Check: ${(currentTopic?.topic || courseCode).slice(0, 48)}`,
        description: `${pollQuestion}\n${pollOptions.map((o) => `${o.key}) ${o.label}`).join(" | ")}`,
        testDate: new Date().toISOString().split("T")[0],
        duration: "10m",
        totalMarks: 5,
        submissions: 0,
        status: "Upcoming",
      });
      setPollPublished(true);
      setTimeout(() => setPollPublished(false), 3500);
    } catch (err) {
      console.warn("Could not publish live check as test:", err);
    }
  };

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      if (safeSlideNum < effectiveTotalSlides) onStepSlide(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (safeSlideNum > 1) onStepSlide(-1);
    }
  };

  return (
    <div className="space-y-4">
      {/* ── Top Live Session Command Bar ────────────────────────────────────── */}
      <div className="bg-slate-900 text-white rounded-2xl border border-slate-800 p-4 shadow-md">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Left: Live Topic & Syllabus Progress */}
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-extrabold shrink-0">
              <span
                className={`w-2 h-2 rounded-full ${
                  isSessionRunning ? "bg-emerald-400 animate-ping" : "bg-emerald-400"
                }`}
              />
              {isSessionRunning ? "LIVE SESSION ACTIVE" : "CLASSROOM READY"}
            </div>

            {courseSyllabus.length > 0 ? (
              <div className="flex items-center gap-2 min-w-0">
                <label htmlFor="live-topic-select" className="sr-only">
                  Active Lecture Topic
                </label>
                <select
                  id="live-topic-select"
                  value={currentTopic?.id || ""}
                  onChange={(e) => onSelectTopic(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-white text-xs font-bold rounded-xl px-3 py-1.5 max-w-xs sm:max-w-sm truncate focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                >
                  {courseSyllabus.map((t) => (
                    <option key={t.id} value={t.id}>
                      W{t.week}: {t.topic} ({t.teacherStatus === "done" ? "Done" : t.teacherStatus === "current" ? "Teaching" : "Upcoming"})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <span className="text-xs font-bold text-slate-300">
                {courseCode} • {courseTitle}
              </span>
            )}

            <div className="hidden sm:flex items-center gap-2 text-[11px] text-slate-300 bg-slate-800/80 border border-slate-700/80 px-2.5 py-1 rounded-lg">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              <span>
                {completedCount}/{courseSyllabus.length} Topics ({syllabusPct}%)
              </span>
            </div>
          </div>

          {/* Right: Session Stopwatch + Action Triggers */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Stopwatch Cluster */}
            <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1">
              <Clock className="w-3.5 h-3.5 text-indigo-400" />
              <span className="font-mono text-xs font-extrabold tracking-wider text-white w-16 text-center">
                {formatTimer(elapsedSeconds)}
              </span>
              <button
                type="button"
                onClick={() => setIsSessionRunning((v) => !v)}
                className={`p-1 rounded-lg transition-colors cursor-pointer ${
                  isSessionRunning
                    ? "bg-amber-500/20 text-amber-300 hover:bg-amber-500/30"
                    : "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                }`}
                title={isSessionRunning ? "Pause Lecture Timer" : "Start Lecture Timer"}
              >
                {isSessionRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsSessionRunning(false);
                  setElapsedSeconds(0);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
                title="Reset Timer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>

            {currentTopic && currentTopic.teacherStatus === "pending" && (
              <button
                type="button"
                onClick={() => {
                  onStartTopic(currentTopic);
                  setIsSessionRunning(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" /> Start Topic
              </button>
            )}

            {currentTopic && currentTopic.teacherStatus !== "done" && (
              <button
                type="button"
                onClick={() => onFinishTopic(currentTopic)}
                className="px-3 py-1.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Complete current topic and advance to next"
              >
                <Check className="w-3.5 h-3.5" /> Finish Topic
              </button>
            )}

            <button
              type="button"
              onClick={handleGeneratePin}
              disabled={generatingPin}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                checkinPin
                  ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30"
                  : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200"
              }`}
              title="Generate rotating 6-digit self-attendance PIN for students"
            >
              <ClipboardCheck className="w-3.5 h-3.5 text-emerald-400" />
              {checkinPin ? (
                <span className="font-mono tracking-wider">PIN: {checkinPin.pinCode} ({checkedInCount})</span>
              ) : (
                <span>{generatingPin ? "Generating..." : "Open PIN Check-In"}</span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenAnnouncementModal}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Broadcast quick announcement to class"
            >
              <Megaphone className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Broadcast</span>
            </button>

            <button
              type="button"
              onClick={handleEndAndLogClass}
              className="px-3.5 py-1.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-extrabold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" />
              Log Session & Attendance
            </button>
          </div>
        </div>
      </div>

      {/* ── Main 12-Column Interactive Teaching Cockpit ──────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT STAGE: SLIDES / PDF / BRIEFING */}
        <div
          className={`${isTheaterWide ? "lg:col-span-12" : "lg:col-span-8"} min-w-0 space-y-3`}
        >
          <div
            tabIndex={0}
            onKeyDown={handleStageKeyDown}
            className="bg-slate-950 text-white rounded-2xl border border-slate-800 shadow-xl overflow-hidden focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          >
            {/* Stage Top Bar */}
            <div className="px-4 py-2.5 bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Presentation className="w-4 h-4 text-indigo-400 shrink-0" />
                <label htmlFor="live-deck-select" className="sr-only">
                  Select presentation deck or material
                </label>
                <select
                  id="live-deck-select"
                  value={activeMaterial?.id || ""}
                  onChange={(e) => setManualMaterialId(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-slate-100 text-xs font-bold rounded-lg px-2.5 py-1 max-w-[220px] sm:max-w-xs truncate focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                >
                  {availableMaterials.some((m) => !["mat_pres1", "mat_incep2", "mat_uml"].includes(m.id)) && (
                    <optgroup label="Course Materials">
                      {availableMaterials
                        .filter((m) => !["mat_pres1", "mat_incep2", "mat_uml"].includes(m.id))
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.title} ({m.type})
                          </option>
                        ))}
                    </optgroup>
                  )}
                  <optgroup label="Built-in Sample Decks">
                    {availableMaterials
                      .filter((m) => ["mat_pres1", "mat_incep2", "mat_uml"].includes(m.id))
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title} ({m.type})
                        </option>
                      ))}
                  </optgroup>
                </select>
                <button
                  type="button"
                  onClick={onOpenMaterialModal}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors cursor-pointer"
                  title="Upload new lecture slides or PDF"
                >
                  <Upload className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] font-mono font-bold text-indigo-300 bg-indigo-950/80 border border-indigo-800/80 px-2.5 py-1 rounded-lg">
                  Slide {safeSlideNum} / {effectiveTotalSlides}
                </span>
                <button
                  type="button"
                  onClick={() => setIsTheaterWide((w) => !w)}
                  className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-bold transition-colors cursor-pointer"
                  title={isTheaterWide ? "Show Companion Panel" : "Expand Stage to Theater Mode"}
                >
                  {isTheaterWide ? (
                    <>
                      <Minimize2 className="w-3.5 h-3.5" /> Split View
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-3.5 h-3.5" /> Theater
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSlidePresenter(currentTopic, activeMaterial || undefined)}
                  className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <Tv className="w-3.5 h-3.5" /> Presenter Mode
                </button>
              </div>
            </div>

            {/* 16:9 Slide Viewport */}
            <div className="relative aspect-video w-full bg-slate-900 flex items-center justify-center overflow-hidden select-none">
              {isPresentation1 ? (
                <img
                  src={`/Presentation Deck/presentation1_slides/slide_${Math.max(1, Math.min(20, safeSlideNum))}.png`}
                  alt={`Slide ${safeSlideNum}`}
                  className="w-full h-full object-contain pointer-events-none"
                />
              ) : isInception ? (
                <iframe
                  src={`/Presentation Deck/inception_html/slide_${Math.max(1, Math.min(24, safeSlideNum))}.html`}
                  title={`Slide ${safeSlideNum}`}
                  className="w-full h-full border-0 bg-transparent"
                />
              ) : isPdfMaterial ? (
                <iframe
                  src={`${
                    resolveFileUrl(activeMaterial?.fileUrl || activeMaterial?.fileData) ||
                    "/UML Diagram - Library System.pdf"
                  }#page=${safeSlideNum}&view=FitH`}
                  title={activeMaterial?.title || "PDF Document"}
                  className="w-full h-full border-0 bg-slate-900"
                />
              ) : activeMaterial?.parsedSlides &&
                activeMaterial.parsedSlides[safeSlideNum - 1] ? (
                activeMaterial.parsedSlides[safeSlideNum - 1].imageUrl ? (
                  <img
                    src={activeMaterial.parsedSlides[safeSlideNum - 1].imageUrl}
                    alt={
                      activeMaterial.parsedSlides[safeSlideNum - 1].title ||
                      `Slide ${safeSlideNum}`
                    }
                    className="w-full h-full object-contain pointer-events-none"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col justify-between p-8 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 text-left">
                    <div className="border-b border-slate-800 pb-3">
                      <span className="text-[11px] font-bold text-indigo-400 uppercase font-mono">
                        Slide {safeSlideNum} of {effectiveTotalSlides}
                      </span>
                      <h3 className="text-xl font-bold text-white mt-1 line-clamp-2">
                        {activeMaterial.parsedSlides[safeSlideNum - 1].title}
                      </h3>
                    </div>
                    {activeMaterial.parsedSlides[safeSlideNum - 1].bullets && (
                      <ul className="space-y-2 my-auto text-sm text-slate-300">
                        {activeMaterial.parsedSlides[safeSlideNum - 1].bullets
                          .slice(0, 5)
                          .map((b: string, i: number) => (
                            <li key={i} className="flex items-start gap-2.5">
                              <span className="text-indigo-400 font-bold">•</span>
                              <span>{b}</span>
                            </li>
                          ))}
                      </ul>
                    )}
                    <div className="pt-3 text-[11px] font-mono text-slate-500 flex justify-between">
                      <span>{currentTopic?.topic || courseTitle}</span>
                      <span>{courseCode} • Live Classroom</span>
                    </div>
                  </div>
                )
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-slate-900 via-indigo-950/80 to-slate-950 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
                    <BookOpen className="w-7 h-7" />
                  </div>
                  <div className="space-y-1 max-w-md">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-300">
                      {courseCode} • {currentTopic ? `Week ${currentTopic.week}` : "Live Module"}
                    </span>
                    <h3 className="text-lg sm:text-xl font-extrabold text-white">
                      {currentTopic?.topic || courseTitle}
                    </h3>
                    <p className="text-xs text-slate-300">
                      {activeMaterial?.fileName
                        ? `${activeMaterial.fileName} (${activeMaterial.type})`
                        : "Use Presenter Mode for fullscreen canvas, whiteboard & laser tools."}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenSlidePresenter(currentTopic, activeMaterial || undefined)}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Tv className="w-3.5 h-3.5" /> Launch Full Presenter
                    </button>
                    <button
                      type="button"
                      onClick={onOpenMaterialModal}
                      className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" /> Attach Deck
                    </button>
                  </div>
                </div>
              )}

              {/* Stage Prev/Next Floating Arrows */}
              <button
                type="button"
                onClick={() => onStepSlide(-1)}
                disabled={safeSlideNum <= 1}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-xl bg-slate-950/75 hover:bg-slate-950 text-white disabled:opacity-20 border border-white/10 transition-all cursor-pointer"
                aria-label="Previous slide"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => onStepSlide(1)}
                disabled={safeSlideNum >= effectiveTotalSlides}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-xl bg-slate-950/75 hover:bg-slate-950 text-white disabled:opacity-20 border border-white/10 transition-all cursor-pointer"
                aria-label="Next slide"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              {/* Bottom Status Pill */}
              <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-slate-950/85 border border-emerald-500/30 text-[10px] font-bold text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3 h-3" /> Synced • Slide {safeSlideNum}
              </div>
            </div>

            {/* Compact Scrubber Footer */}
            <div className="px-4 py-2.5 bg-slate-900 border-t border-slate-800 flex items-center gap-3">
              <button
                type="button"
                onClick={() => onStepSlide(-1)}
                disabled={safeSlideNum <= 1}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-xs font-bold text-slate-200 cursor-pointer shrink-0"
              >
                ← Prev
              </button>
              <div className="flex-1 flex items-center gap-2 min-w-0">
                <input
                  type="range"
                  min={1}
                  max={effectiveTotalSlides}
                  value={safeSlideNum}
                  onChange={(e) => onJumpToSlide(Number(e.target.value))}
                  aria-label="Jump to slide number"
                  className="w-full accent-indigo-500 cursor-pointer"
                />
                <span className="text-[11px] font-mono text-slate-400 shrink-0 w-16 text-right">
                  {Math.round((safeSlideNum / effectiveTotalSlides) * 100)}%
                </span>
              </div>
              <button
                type="button"
                onClick={() => onStepSlide(1)}
                disabled={safeSlideNum >= effectiveTotalSlides}
                className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-35 text-xs font-bold text-white cursor-pointer shrink-0"
              >
                Next →
              </button>
            </div>
          </div>

          {/* Lecture Sub-Topics Checklist Bar */}
          {currentTopic && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-extrabold">
                    WEEK {currentTopic.week}
                  </span>
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
                    {currentTopic.topic}
                  </h3>
                </div>
                <span className="text-[11px] text-slate-500 font-medium">
                  Click sub-topics as you cover them in class
                </span>
              </div>
              {currentTopic.subTopics && currentTopic.subTopics.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {currentTopic.subTopics.map((sub, i) => {
                    const key = `${currentTopic.id}_${i}`;
                    const checked = !!checkedSubTopics[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          setCheckedSubTopics((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          checked
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 line-through"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <CheckCircle2
                          className={`w-3 h-3 ${
                            checked ? "text-emerald-600" : "text-slate-400"
                          }`}
                        />
                        {sub}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  No sub-topics broken out for this lecture yet. Use Notes tab to record live coverage.
                </p>
              )}
            </div>
          )}
        </div>

        {/* RIGHT COMPANION PANEL: ROSTER / TOPICS / NOTES & POLL / SESSIONS */}
        <div
          className={`${
            isTheaterWide ? "lg:col-span-12" : "lg:col-span-4"
          } min-w-0 bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col`}
        >
          {/* Single-row Accessible Tablist per Modern Web Guidance */}
          <div
            role="tablist"
            aria-label="Live Classroom Companion Tools"
            className="flex border-b border-slate-200 bg-slate-50/70 overflow-x-auto no-scrollbar px-2 pt-2 gap-1"
          >
            {(
              [
                { id: "roster", label: "Roster", badge: `${presentCount}/${students.length}`, icon: Users },
                { id: "topics", label: "Topics", badge: `${courseSyllabus.length}`, icon: Layers },
                { id: "notes", label: "Notes & Poll", icon: StickyNote },
                { id: "sessions", label: "History", badge: `${classroomSessions.length}`, icon: CalendarDays },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const selected = companionTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`companion-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setCompanionTab(tab.id)}
                  className={`relative flex-none px-3 py-2 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer rounded-t-lg ${
                    selected
                      ? "text-indigo-700 bg-white border-b-2 border-indigo-600"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {"badge" in tab && tab.badge && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                        selected
                          ? "bg-indigo-100 text-indigo-700"
                          : "bg-slate-200/80 text-slate-600"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* PANEL 1: LIVE ATTENDANCE ROSTER + COLD CALL */}
          <div
            role="tabpanel"
            aria-labelledby="companion-tab-roster"
            hidden={companionTab !== "roster"}
            className={companionTab === "roster" ? "p-3.5 space-y-3" : undefined}
          >
            {/* Attendance Summary + Cold Call */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-emerald-50 border border-emerald-200/70 rounded-xl p-2">
                <p className="text-sm font-extrabold text-emerald-700">{presentCount}</p>
                <p className="text-[10px] font-bold text-emerald-600 uppercase">Present</p>
              </div>
              <div className="bg-amber-50 border border-amber-200/70 rounded-xl p-2">
                <p className="text-sm font-extrabold text-amber-700">{lateCount}</p>
                <p className="text-[10px] font-bold text-amber-600 uppercase">Late</p>
              </div>
              <div className="bg-rose-50 border border-rose-200/70 rounded-xl p-2">
                <p className="text-sm font-extrabold text-rose-700">{absentCount}</p>
                <p className="text-[10px] font-bold text-rose-600 uppercase">Absent ({liveAttRate}%)</p>
              </div>
            </div>

            {/* Cold-Call Random Student Highlight */}
            {coldCallStudent && (
              <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Selected for Participation
                  </p>
                  <p className="text-xs font-extrabold text-slate-900 truncate">
                    {coldCallStudent.name}{" "}
                    <span className="font-mono text-[11px] font-semibold text-indigo-700">
                      ({coldCallStudent.rollNo})
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleColdCall}
                  className="px-2 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-700 text-[10px] font-bold hover:bg-indigo-100 cursor-pointer shrink-0"
                >
                  Re-pick
                </button>
              </div>
            )}

            {/* Roster Search & Bulk Actions */}
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  placeholder="Search student or roll..."
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <button
                type="button"
                onClick={handleColdCall}
                className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                title="Pick a random present student for Q&A"
              >
                <Shuffle className="w-3 h-3" /> Pick
              </button>
              <button
                type="button"
                onClick={() => onSetAllAttendance("present")}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold cursor-pointer shrink-0"
                title="Mark all students present"
              >
                All P
              </button>
            </div>

            {/* Scrollable Student List */}
            <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100 border border-slate-200/80 rounded-xl">
              {filteredRoster.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No students match your search.
                </div>
              ) : (
                filteredRoster.map((student) => {
                  const status = attendanceMap[student.id] || "present";
                  const isColdCalled = coldCallStudentId === student.id;
                  return (
                    <div
                      key={student.id}
                      className={`px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                        isColdCalled ? "bg-indigo-50/70" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">{student.name}</p>
                        <p className="font-mono text-[10px] text-slate-500">{student.rollNo}</p>
                      </div>
                      <div className="inline-flex items-center gap-1 shrink-0">
                        {(["present", "late", "absent"] as const).map((st) => {
                          const active = status === st;
                          const label = st === "present" ? "P" : st === "late" ? "L" : "A";
                          const cls =
                            active && st === "present"
                              ? "bg-emerald-600 text-white border-emerald-600"
                              : active && st === "late"
                              ? "bg-amber-500 text-white border-amber-500"
                              : active && st === "absent"
                              ? "bg-rose-600 text-white border-rose-600"
                              : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200";
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                onUpdateAttendanceMap((prev) => ({
                                  ...prev,
                                  [student.id]: st,
                                }))
                              }
                              className={`w-7 h-7 rounded-lg text-[11px] font-extrabold border transition-colors cursor-pointer ${cls}`}
                              title={`Mark ${student.name} as ${st}`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <button
              type="button"
              onClick={handleEndAndLogClass}
              className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <ClipboardCheck className="w-3.5 h-3.5 text-emerald-400" />
              Save & Finalize Today&apos;s Attendance
            </button>
          </div>

          {/* PANEL 2: TOPIC QUEUE */}
          <div
            role="tabpanel"
            aria-labelledby="companion-tab-topics"
            hidden={companionTab !== "topics"}
            className={companionTab === "topics" ? "p-3.5 space-y-2.5" : undefined}
          >
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 px-1">
              <span>Syllabus Progress ({syllabusPct}%)</span>
              <span>
                {completedCount}/{courseSyllabus.length} Done
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${syllabusPct}%` }}
              />
            </div>

            <div className="max-h-[430px] overflow-y-auto space-y-2 pr-0.5">
              {courseSyllabus.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  No syllabus topics created yet. Add topics in Outline & Slides.
                </div>
              ) : (
                courseSyllabus.map((top) => {
                  const isSel = currentTopic?.id === top.id;
                  const isDone = top.teacherStatus === "done";
                  const isCurrent = top.teacherStatus === "current";
                  const total = top.totalSlides || 20;
                  const done = isDone ? total : top.completedSlides || 0;
                  const pct = isDone ? 100 : isCurrent ? Math.round((done / total) * 100) : 0;

                  return (
                    <div
                      key={top.id}
                      onClick={() => onSelectTopic(top.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer space-y-2 ${
                        isSel
                          ? "bg-indigo-50/70 border-indigo-300 shadow-2xs"
                          : "bg-slate-50/60 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                                isDone
                                  ? "bg-emerald-100 text-emerald-800"
                                  : isCurrent
                                  ? "bg-indigo-600 text-white"
                                  : "bg-slate-200 text-slate-700"
                              }`}
                            >
                              W{top.week}
                            </span>
                            <span className="text-xs font-extrabold text-slate-900 line-clamp-1">
                              {top.topic}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-1">
                            {top.startDate && <span>Started {top.startDate}</span>}
                            {top.finishDate && <span>• Finished {top.finishDate}</span>}
                            {!top.startDate && !top.finishDate && <span>{total} slides</span>}
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isCurrent ? (
                            <button
                              type="button"
                              onClick={() => onFinishTopic(top)}
                              className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer"
                            >
                              Finish ✓
                            </button>
                          ) : !isDone ? (
                            <button
                              type="button"
                              onClick={() => onStartTopic(top)}
                              className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold cursor-pointer"
                            >
                              Start
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenSlidePresenter(top)}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer"
                              title="Review deck"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isDone ? "bg-emerald-500" : isCurrent ? "bg-indigo-600" : "bg-slate-300"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* PANEL 3: NOTES & QUICK LIVE POLL */}
          <div
            role="tabpanel"
            aria-labelledby="companion-tab-notes"
            hidden={companionTab !== "notes"}
            className={companionTab === "notes" ? "p-3.5 space-y-4" : undefined}
          >
            {/* Teacher Scratchpad */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="live-scratchpad"
                  className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5"
                >
                  <StickyNote className="w-3.5 h-3.5 text-amber-500" />
                  Live Class Scratchpad
                </label>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(liveNotes).catch(() => {});
                    setNotesCopied(true);
                    setTimeout(() => setNotesCopied(false), 2000);
                  }}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  {notesCopied ? "Copied!" : "Copy"}
                </button>
              </div>
              <textarea
                id="live-scratchpad"
                rows={4}
                value={liveNotes}
                onChange={(e) => setLiveNotes(e.target.value)}
                placeholder="Jot down key board examples, homework reminders, or student questions (auto-prefills when saving session)..."
                className="w-full p-2.5 text-xs bg-amber-50/40 border border-amber-200/80 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400/30 resize-y"
              />
            </div>

            {/* Quick In-Class Pulse Poll */}
            <div className="border-t border-slate-200 pt-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5 text-indigo-600" />
                  Live Pulse Check
                </span>
                {pollActive && (
                  <span className="px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 font-mono text-[11px] font-bold text-indigo-700">
                    00:{String(pollTimeLeft).padStart(2, "0")}
                  </span>
                )}
              </div>

              <div className="flex gap-1.5">
                {QUICK_POLL_DEFAULTS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setPollQuestion(preset.question);
                      setPollOptions(preset.options);
                    }}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
                  >
                    Preset #{idx + 1}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />

              <div className="space-y-1.5">
                {pollOptions.map((opt) => {
                  const key = opt.key as "A" | "B" | "C" | "D";
                  const count = pollVotes[key] || 0;
                  const pct =
                    pollVotes.total > 0 ? Math.round((count / pollVotes.total) * 100) : 0;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleVoteOption(key)}
                      className="w-full relative overflow-hidden text-left px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-indigo-300 text-xs transition-colors cursor-pointer"
                    >
                      <div
                        className="absolute inset-y-0 left-0 bg-indigo-100/70 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                      <div className="relative flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-800 truncate">
                          <strong className="text-indigo-700 mr-1">{opt.key}.</strong>
                          {opt.label}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-slate-600 shrink-0">
                          {count} ({pct}%)
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleLaunchPoll}
                  className="flex-1 py-1.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  {pollActive ? "Relaunch Live Poll" : "Broadcast 2m Live Poll"}
                </button>
                <button
                  type="button"
                  onClick={handlePublishPollAsQuiz}
                  className="py-1.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  title="Save as a Quick Quiz in Class Tests"
                >
                  {pollPublished ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" /> Saved
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" /> Save Quiz
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* PANEL 4: SESSION LOGS */}
          <div
            role="tabpanel"
            aria-labelledby="companion-tab-sessions"
            hidden={companionTab !== "sessions"}
            className={companionTab === "sessions" ? "p-3.5 space-y-2.5" : undefined}
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-extrabold text-slate-900">
                Conducted Sessions ({classroomSessions.length})
              </span>
            </div>
            <div className="max-h-[440px] overflow-y-auto space-y-2 pr-0.5">
              {classroomSessions.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  No class sessions logged yet. Click &ldquo;Log Session &amp; Attendance&rdquo; after teaching.
                </div>
              ) : (
                classroomSessions.map((sess, idx) => {
                  const recs = attendanceRecords.filter((r) => r.sessionId === sess.id);
                  const present = recs.filter(
                    (r) => r.status === "present" || r.status === "late"
                  ).length;
                  return (
                    <div
                      key={sess.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                          Session #{classroomSessions.length - idx}
                        </span>
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {present} Present
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-900">{sess.topicCovered}</p>
                      <p className="text-[10px] text-slate-500">
                        {new Date(sess.date).toLocaleDateString("en-GB")} •{" "}
                        {sess.duration || "1h 30m"}
                      </p>
                      {sess.notes && (
                        <p className="text-[11px] text-slate-600 line-clamp-2 pt-0.5 flex items-start gap-1">
                          <FileText className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                          <span>{sess.notes}</span>
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
