"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Bell,
  Menu,
  User,
  Settings,
  LogOut,
  ChevronDown,
  ArrowRight,
  Megaphone,
} from "lucide-react";
import { adminMenu, teacherMenu, studentMenu, MenuItem } from "@/lib/menus";
import { api, authStorage } from "@/lib/api";

export default function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [notices, setNotices] = useState<Array<{ id: string; title: string; subtitle: string; href: string; badge?: string }>>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const user = authStorage.getUser();
    if (!user) return;
    setCurrentUser(user);
    const roleLower = String(user.role || "").toLowerCase();

    const loadRoleAlerts = async () => {
      const items: Array<{ id: string; title: string; subtitle: string; href: string; badge?: string }> = [];
      try {
        if (roleLower === "student") {
          const [annRes, assignRes] = await Promise.allSettled([
            api.getStudentAnnouncements(),
            api.getStudentAssignments(),
          ]);
          if (assignRes.status === "fulfilled" && Array.isArray(assignRes.value)) {
            assignRes.value
              .filter((a: any) => !a.submission_id && a.student_submission_status === "Active")
              .slice(0, 3)
              .forEach((a: any) =>
                items.push({
                  id: `hw-${a.id}`,
                  title: `Pending Homework: ${a.title}`,
                  subtitle: `${a.course_code || "Course"} • Due ${String(a.due_date || "").slice(0, 10)}`,
                  href: "/dashboard/student/assignments",
                  badge: "Task",
                })
              );
          }
          if (annRes.status === "fulfilled" && Array.isArray(annRes.value)) {
            annRes.value.slice(0, 4).forEach((n: any) =>
              items.push({
                id: `ann-${n.id}`,
                title: n.title,
                subtitle: n.content || "",
                href: "/dashboard/student/announcements",
                badge: "Notice",
              })
            );
          }
        } else if (roleLower === "teacher") {
          const [annRes, reschRes, riskRes] = await Promise.allSettled([
            api.getAnnouncements(),
            api.getReschedules(),
            api.getTeacherAtRiskRadar(),
          ]);
          if (riskRes.status === "fulfilled" && riskRes.value?.summary?.totalFlagged > 0) {
            items.push({
              id: `risk-summary`,
              title: `${riskRes.value.summary.totalFlagged} Students Below Eligibility`,
              subtitle: `${riskRes.value.summary.criticalBelow60} critical (<60%) on 75% Attendance Radar`,
              href: "/dashboard/teacher",
              badge: "Radar",
            });
          }
          if (reschRes.status === "fulfilled" && Array.isArray(reschRes.value)) {
            reschRes.value
              .filter((r: any) => String(r.status || "").toLowerCase() === "pending")
              .slice(0, 2)
              .forEach((r: any) =>
                items.push({
                  id: `swap-${r.id}`,
                  title: `Pending Slot Request: ${r.courseCode || "Class"}`,
                  subtitle: `${r.newDate || ""} • ${r.newStartTime || ""}`,
                  href: "/dashboard/teacher/reschedules",
                  badge: "Swap",
                })
              );
          }
          if (annRes.status === "fulfilled" && Array.isArray(annRes.value)) {
            annRes.value.slice(0, 3).forEach((n: any) =>
              items.push({
                id: `ann-${n.id}`,
                title: n.title,
                subtitle: n.content || "",
                href: "/dashboard/teacher/announcements",
                badge: "Notice",
              })
            );
          }
        } else {
          const [annRes, reschRes] = await Promise.allSettled([
            api.getAnnouncements(),
            api.getReschedules(),
          ]);
          if (reschRes.status === "fulfilled" && Array.isArray(reschRes.value)) {
            const pendingCount = reschRes.value.filter((r: any) => String(r.status || "").toLowerCase() === "pending").length;
            if (pendingCount > 0) {
              items.push({
                id: "admin-pending-swaps",
                title: `${pendingCount} Pending Reschedule/Swap Request(s)`,
                subtitle: "Review faculty slot exchanges in Academic Schedules",
                href: "/dashboard/admin/academic/schedules",
                badge: "Action",
              });
            }
          }
          if (annRes.status === "fulfilled" && Array.isArray(annRes.value)) {
            annRes.value.slice(0, 4).forEach((n: any) =>
              items.push({
                id: `ann-${n.id}`,
                title: n.title,
                subtitle: n.content || "",
                href: "/dashboard/admin/announcements",
                badge: "Notice",
              })
            );
          }
        }
      } catch {}

      setNotices(items);
      try {
        const seenIds: string[] = JSON.parse(localStorage.getItem(`scholaris_seen_alerts_${user.id}`) || "[]");
        const unread = items.filter((it) => !seenIds.includes(it.id)).length;
        setUnreadCount(unread);
      } catch {
        setUnreadCount(items.length);
      }
    };

    loadRoleAlerts();
  }, []);

  const markAllRead = () => {
    setUnreadCount(0);
    if (currentUser?.id) {
      try {
        localStorage.setItem(
          `scholaris_seen_alerts_${currentUser.id}`,
          JSON.stringify(notices.map((n) => n.id))
        );
      } catch {}
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
        setIsNotifOpen(false);
        setIsProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  let title = "Dashboard";

  const roleLower = String(currentUser?.role || "").toLowerCase();
  const roleMenus: MenuItem[] =
    roleLower === "admin"
      ? adminMenu
      : roleLower === "teacher"
      ? teacherMenu
      : studentMenu;

  const allMenus = [...adminMenu, ...teacherMenu, ...studentMenu];
  const flatMenus: { title: string; href?: string }[] = [];
  allMenus.forEach((menu) => {
    if (menu.href) flatMenus.push(menu);
    if (menu.submenu) {
      menu.submenu.forEach((sub) => flatMenus.push(sub));
    }
  });

  const flatRoleMenus: { title: string; href: string }[] = useMemo(() => {
    const items: { title: string; href: string }[] = [];
    roleMenus.forEach((m) => {
      if (m.href && m.href !== "#") items.push({ title: m.title, href: m.href });
      if (m.submenu) {
        m.submenu.forEach((s) => {
          if (s.href && s.href !== "#") items.push({ title: `${m.title} • ${s.title}`, href: s.href });
        });
      }
    });
    return items;
  }, [roleMenus]);

  const searchResults = useMemo(() => {
    if (!searchTerm.trim()) return flatRoleMenus.slice(0, 6);
    const q = searchTerm.toLowerCase();
    return flatRoleMenus.filter((item) => item.title.toLowerCase().includes(q)).slice(0, 7);
  }, [flatRoleMenus, searchTerm]);

  const exactMatch = flatMenus.find((m) => m.href === pathname);
  if (exactMatch) {
    title = exactMatch.title;
  } else {
    const partialMatch = flatMenus.find(
      (m) =>
        m.href &&
        m.href !== "#" &&
        !m.href.endsWith("/admin") &&
        !m.href.endsWith("/teacher") &&
        !m.href.endsWith("/student") &&
        pathname.startsWith(m.href)
    );
    if (partialMatch) {
      title = partialMatch.title;
    }
  }

  const initials = currentUser?.name
    ? currentUser.name
        .split(" ")
        .filter(Boolean)
        .map((n: string) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "AD";

  const profileHref =
    roleLower === "student"
      ? "/dashboard/student/profile"
      : roleLower === "teacher"
      ? "/dashboard/teacher/profile"
      : "/dashboard/admin/profile";

  const settingsHref =
    roleLower === "student"
      ? "/dashboard/student/settings"
      : roleLower === "teacher"
      ? "/dashboard/teacher/settings"
      : "/dashboard/admin/settings";

  const noticesHref =
    roleLower === "student" ? "/dashboard/student/announcements" : "/dashboard";

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {}
    authStorage.clear();
    router.replace("/auth/login");
  };

  return (
    <header
      ref={headerRef}
      className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 relative z-30 print:hidden"
    >
      <div className="flex items-center gap-4">
        <button
          type="button"
          className="md:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
          aria-label="Toggle menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-[15px] font-semibold text-slate-800">{title}</h1>
      </div>

      <div className="flex items-center gap-3">
        {/* Interactive Quick-Nav Search */}
        <div className="relative hidden md:block">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="Quick jump to page..."
            value={searchTerm}
            onFocus={() => setIsSearchOpen(true)}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsSearchOpen(true);
            }}
            className="pl-9 pr-4 py-1.5 w-64 bg-slate-50 border border-slate-200 rounded-lg text-[13px] focus:outline-none focus:ring-2 focus:ring-brand-dark/20 focus:border-brand-dark transition-all placeholder:text-slate-400"
          />

          {isSearchOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-40">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Portal Navigation
              </div>
              {searchResults.length === 0 ? (
                <div className="p-3 text-xs text-slate-400 text-center">No matching pages</div>
              ) : (
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                  {searchResults.map((item) => (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => {
                        setIsSearchOpen(false);
                        setSearchTerm("");
                        router.push(item.href);
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                    >
                      <span>{item.title}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notifications Bell Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setIsNotifOpen((v) => !v);
              setIsProfileOpen(false);
            }}
            aria-label="Notifications"
            className="relative p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center ring-2 ring-white">
                {unreadCount}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-40">
              <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Megaphone className="w-3.5 h-3.5 text-brand-dark" />
                  Alerts &amp; Notices
                </span>
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                ) : (
                  <span className="text-[10px] font-bold text-slate-400">All caught up</span>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notices.length === 0 ? (
                  <div className="p-4 text-xs text-slate-400 text-center">No active alerts right now.</div>
                ) : (
                  notices.map((n) => (
                    <Link
                      key={n.id}
                      href={n.href}
                      onClick={() => {
                        markAllRead();
                        setIsNotifOpen(false);
                      }}
                      className="block p-3 hover:bg-slate-50 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900 line-clamp-1">{n.title}</p>
                        {n.badge && (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 shrink-0">
                            {n.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-2">{n.subtitle}</p>
                    </Link>
                  ))
                )}
              </div>
              {roleLower === "student" && (
                <Link
                  href={noticesHref}
                  onClick={() => setIsNotifOpen(false)}
                  className="block py-2 text-center text-[11px] font-bold text-brand-dark bg-slate-50 hover:bg-slate-100 border-t border-slate-100"
                >
                  Open Notice Board
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Profile Avatar Dropdown */}
        <div className="relative pl-2 border-l border-slate-200">
          <button
            type="button"
            onClick={() => {
              setIsProfileOpen((v) => !v);
              setIsNotifOpen(false);
            }}
            className="flex items-center gap-2.5 hover:bg-slate-50 px-2 py-1 rounded-lg transition-colors cursor-pointer"
          >
            <div className="h-8 w-8 rounded-full bg-brand-dark text-white flex items-center justify-center text-[11px] font-medium shadow-sm">
              {initials}
            </div>
            {currentUser && (
              <div className="hidden lg:flex flex-col text-left">
                <span className="text-[12px] font-medium text-slate-800 leading-tight">
                  {currentUser.name}
                </span>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                  {currentUser.role}
                </span>
              </div>
            )}
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-40">
              {currentUser && (
                <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900 truncate">{currentUser.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">{currentUser.email}</p>
                </div>
              )}
              <div className="p-1.5 space-y-0.5 text-xs">
                <Link
                  href={profileHref}
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-slate-700 hover:bg-slate-100 font-medium"
                >
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  <span>My Profile</span>
                </Link>
                <Link
                  href={settingsHref}
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-slate-700 hover:bg-slate-100 font-medium"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-500" />
                  <span>Account Settings</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-rose-600 hover:bg-rose-50 font-semibold cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
