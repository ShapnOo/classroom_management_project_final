"use client";

import { useState, useEffect, useMemo } from "react";
import { Bell, Search, Megaphone, Globe, Users, BookOpen, RefreshCw, AlertCircle, Calendar } from "lucide-react";
import { api } from "@/lib/api";
import { TableSkeleton } from "@/components/ui/Skeleton";

export default function StudentAnnouncements() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [audienceFilter, setAudienceFilter] = useState<"All" | "Global" | "Program" | "Batch" | "Course">("All");
  const [priorityFilter, setPriorityFilter] = useState<"All" | "High" | "Normal">("All");

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const loadAnnouncements = () => {
    setLoading(true);
    api
      .getStudentAnnouncements()
      .then((rows) => setAnnouncements(Array.isArray(rows) ? rows : []))
      .catch((err) => console.warn("Could not load student announcements:", err))
      .finally(() => setLoading(false));
  };

  const filtered = useMemo(() => {
    return announcements.filter((a) => {
      if (audienceFilter !== "All" && a.audience_type !== audienceFilter) return false;
      if (priorityFilter !== "All" && a.priority !== priorityFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        a.title?.toLowerCase().includes(q) ||
        a.content?.toLowerCase().includes(q) ||
        a.author_name?.toLowerCase().includes(q) ||
        a.course_code?.toLowerCase().includes(q)
      );
    });
  }, [announcements, audienceFilter, priorityFilter, searchQuery]);

  if (loading && announcements.length === 0) {
    return <TableSkeleton rows={5} cols={3} />;
  }

  return (
    <div className="w-full mx-auto space-y-5 pb-12 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Bell className="w-5 h-5 text-brand-dark" />
            Academic Notices & Announcements ({announcements.length})
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            University-wide notices, batch circulars, and course announcements published by Administration & Faculty
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search notices or courses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-brand-dark/20"
            />
          </div>
          <button
            type="button"
            onClick={loadAnnouncements}
            className="p-2 bg-white border border-slate-200 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-50 shadow-xs cursor-pointer"
            title="Refresh Notices"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["All", "Global", "Program", "Batch", "Course"] as const).map((aud) => (
            <button
              key={aud}
              type="button"
              onClick={() => setAudienceFilter(aud)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                audienceFilter === aud
                  ? "bg-brand-dark text-white shadow-xs"
                  : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              {aud}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {(["All", "High", "Normal"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriorityFilter(p)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                priorityFilter === p
                  ? "bg-rose-600 text-white shadow-xs"
                  : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              {p === "All" ? "All Priorities" : `${p} Priority`}
            </button>
          ))}
        </div>
      </div>

      {/* Announcements Feed */}
      <div className="space-y-3">
        {filtered.length > 0 ? (
          filtered.map((item) => {
            const isHigh = item.priority === "High";
            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl border p-5 shadow-xs transition-all hover:shadow-md ${
                  isHigh ? "border-rose-200 bg-rose-50/15" : "border-slate-200"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-flex items-center gap-1 ${
                        item.audience_type === "Global"
                          ? "bg-blue-50 text-blue-700 border border-blue-200"
                          : item.audience_type === "Course"
                          ? "bg-purple-50 text-purple-700 border border-purple-200"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}
                    >
                      {item.audience_type === "Global" ? (
                        <Globe className="w-3 h-3" />
                      ) : item.audience_type === "Course" ? (
                        <BookOpen className="w-3 h-3" />
                      ) : (
                        <Users className="w-3 h-3" />
                      )}
                      {item.audience_type}
                      {item.course_code ? ` • ${item.course_code}` : item.batch_code ? ` • ${item.batch_code}` : ""}
                    </span>

                    {isHigh && (
                      <span className="text-[10px] font-bold bg-rose-100 text-rose-800 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> High Priority
                      </span>
                    )}
                  </div>

                  <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(item.date).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>

                <h2 className="text-sm font-bold text-slate-900">{item.title}</h2>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed whitespace-pre-line">
                  {item.content}
                </p>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    Published by <strong className="text-slate-700">{item.author_name}</strong> ({item.author_role})
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-16 text-center bg-white rounded-2xl border border-slate-200">
            <Megaphone className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-700">No notices match your filters</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Try clearing your search keyword or switching audience filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}
