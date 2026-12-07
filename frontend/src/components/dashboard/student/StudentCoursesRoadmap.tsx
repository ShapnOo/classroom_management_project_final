"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Circle,
  ChevronDown,
  ChevronRight,
  Layers,
  Award,
  ExternalLink,
  Search,
  MapPin,
  UserCheck,
} from "lucide-react";
import { api } from "@/lib/api";
import { TableSkeleton } from "@/components/ui/Skeleton";

type CourseFilter = "All" | "Completed" | "Running" | "Upcoming";

export default function StudentCoursesRoadmap() {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<CourseFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setLoading(true);
    api
      .getStudentCourses()
      .then((res) => setCourses(Array.isArray(res) ? res : []))
      .catch((err) => console.warn("Failed to load student courses roadmap:", err))
      .finally(() => setLoading(false));
  }, []);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const counts = useMemo(() => {
    const completed = courses.filter((c) => c.enrollmentStatus === "Completed").length;
    const running = courses.filter((c) => c.enrollmentStatus === "Running").length;
    const upcoming = courses.filter((c) => c.enrollmentStatus === "Upcoming").length;
    const totalCredits = courses.reduce((sum, c) => sum + Number(c.credits || 0), 0);
    const earnedCredits = courses
      .filter((c) => c.enrollmentStatus === "Completed")
      .reduce((sum, c) => sum + Number(c.credits || 0), 0);
    return { completed, running, upcoming, totalCredits, earnedCredits };
  }, [courses]);

  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      if (filter !== "All" && c.enrollmentStatus !== filter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          (c.code || "").toLowerCase().includes(q) ||
          (c.title || "").toLowerCase().includes(q) ||
          (c.teacherName || "").toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [courses, filter, searchQuery]);

  const groupedBySemester = useMemo(() => {
    const map = new Map<number, any[]>();
    for (const c of filteredCourses) {
      const match = String(c.semester || "1").match(/\d+/);
      const sem = match ? Number(match[0]) : 1;
      if (!map.has(sem)) map.set(sem, []);
      map.get(sem)!.push(c);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [filteredCourses]);

  if (loading) {
    return <TableSkeleton rows={6} cols={4} />;
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">
            Program Curriculum Roadmap (Semesters 1–8)
          </h1>
          <p className="text-xs text-slate-500">
            Track completed coursework, active classrooms, and upcoming semester subjects with syllabus outlines.
          </p>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search course code or title..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-dark/20"
          />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs">
          <p className="text-[11px] font-semibold text-slate-500">Total Curriculum</p>
          <p className="text-lg font-extrabold text-slate-900 mt-0.5">{courses.length} Courses</p>
          <p className="text-[10px] text-slate-500">{counts.totalCredits} Total Credits</p>
        </div>
        <div className="bg-white rounded-xl border border-emerald-200/80 p-3.5 shadow-xs">
          <p className="text-[11px] font-semibold text-emerald-700">Completed</p>
          <p className="text-lg font-extrabold text-emerald-700 mt-0.5">{counts.completed} Courses</p>
          <p className="text-[10px] text-emerald-600">{counts.earnedCredits} Credits Earned</p>
        </div>
        <div className="bg-white rounded-xl border border-indigo-200/80 p-3.5 shadow-xs">
          <p className="text-[11px] font-semibold text-indigo-700">Running This Term</p>
          <p className="text-lg font-extrabold text-indigo-700 mt-0.5">{counts.running} Courses</p>
          <p className="text-[10px] text-indigo-600">Active Classroom Enrollment</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs">
          <p className="text-[11px] font-semibold text-slate-500">Upcoming</p>
          <p className="text-lg font-extrabold text-slate-800 mt-0.5">{counts.upcoming} Courses</p>
          <p className="text-[10px] text-slate-500">Future Semesters</p>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {(["All", "Completed", "Running", "Upcoming"] as CourseFilter[]).map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
              filter === status
                ? "bg-brand-dark text-white border-brand-dark"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Semester Sections */}
      {groupedBySemester.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-xs text-slate-500">
          No courses match the current filter.
        </div>
      ) : (
        <div className="space-y-4">
          {groupedBySemester.map(([semester, semCourses]) => {
            const semCredits = semCourses.reduce((sum, c) => sum + Number(c.credits || 0), 0);
            return (
              <div
                key={semester}
                className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
              >
                <div className="px-4 py-3 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-brand-dark text-white text-[10px] font-bold">
                      SEM {semester}
                    </span>
                    <h2 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
                      Semester {semester} Curriculum
                    </h2>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {semCourses.length} courses • {semCredits} credits
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {semCourses.map((course) => {
                    const isExpanded = !!expandedIds[course.id];
                    const topics: any[] = Array.isArray(course.syllabusTopics)
                      ? course.syllabusTopics
                      : [];
                    const statusBadge =
                      course.enrollmentStatus === "Completed" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3" /> Completed
                        </span>
                      ) : course.enrollmentStatus === "Running" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                          <Clock className="w-3 h-3" /> Running
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-semibold">
                          <Circle className="w-3 h-3" /> Upcoming
                        </span>
                      );

                    return (
                      <div key={course.id} className="p-4 space-y-2.5">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                                {course.code}
                              </span>
                              <h3 className="text-xs font-bold text-slate-900">{course.title}</h3>
                              <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                                {course.credits} Cr
                              </span>
                              {statusBadge}
                              {course.grade && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                                  <Award className="w-3 h-3" />
                                  {course.grade} ({Number(course.gpa || 0).toFixed(2)})
                                </span>
                              )}
                            </div>
                            {(course.teacherName || course.room) && (
                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                                {course.teacherName && (
                                  <span className="inline-flex items-center gap-1">
                                    <UserCheck className="w-3 h-3" /> {course.teacherName}
                                  </span>
                                )}
                                {course.room && (
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="w-3 h-3" /> Room {course.room}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {topics.length > 0 && (
                              <button
                                onClick={() => toggleExpand(course.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
                              >
                                <Layers className="w-3 h-3" />
                                <span>Syllabus ({topics.length})</span>
                                {isExpanded ? (
                                  <ChevronDown className="w-3 h-3" />
                                ) : (
                                  <ChevronRight className="w-3 h-3" />
                                )}
                              </button>
                            )}
                            {course.classroomId && (
                              <Link
                                href={`/dashboard/student/classrooms/${course.classroomId}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-dark hover:bg-slate-800 text-white text-[11px] font-bold transition-colors"
                              >
                                <BookOpen className="w-3 h-3" />
                                <span>Open Classroom</span>
                                <ExternalLink className="w-3 h-3" />
                              </Link>
                            )}
                          </div>
                        </div>

                        {isExpanded && topics.length > 0 && (
                          <div className="mt-2 bg-slate-50 border border-slate-200/80 rounded-lg p-3 space-y-1.5">
                            {topics.map((t: any, idx: number) => (
                              <div
                                key={t.id || idx}
                                className="flex items-start justify-between gap-2 text-[11px]"
                              >
                                <div>
                                  <span className="font-bold text-slate-700">
                                    Week {t.week || idx + 1}:
                                  </span>{" "}
                                  <span className="font-semibold text-slate-900">{t.topic}</span>
                                  {t.sub_topics && (
                                    <span className="text-slate-500"> — {t.sub_topics}</span>
                                  )}
                                </div>
                                {t.teacher_status && (
                                  <span className="shrink-0 text-[10px] font-semibold text-slate-600 bg-white border border-slate-200 px-1.5 py-0.2 rounded">
                                    {t.teacher_status}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
