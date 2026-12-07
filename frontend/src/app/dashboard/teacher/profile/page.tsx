"use client";

import { useState, useEffect } from "react";
import {
  User,
  Mail,
  Shield,
  Building2,
  CheckCircle,
  Phone,
  BookOpen,
  Save,
  AlertCircle,
  Award,
} from "lucide-react";
import { api, authStorage } from "@/lib/api";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/ui/PageHeader";

interface TeacherProfileData {
  id: string;
  name: string;
  email: string;
  designation: string;
  departmentName: string;
  departmentCode: string;
  phone: string;
  bio: string;
  classroomCount: number;
  studentCount: number;
}

export default function TeacherProfilePage() {
  const { settings, getMyClassroomViews, fetchClassrooms, fetchCourses, fetchTeachers } = useStore();
  const [profile, setProfile] = useState<TeacherProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saveErr, setSaveErr] = useState<string | null>(null);

  useEffect(() => {
    fetchTeachers();
    fetchClassrooms();
    fetchCourses();

    const u = authStorage.getUser();
    api
      .getTeacherProfile()
      .then((data) => {
        setProfile(data);
        setPhone(data.phone || "");
        setBio(data.bio || "");
      })
      .catch(() => {
        if (u) {
          setProfile({
            id: u.id,
            name: u.name || "Faculty Member",
            email: u.email || "",
            designation: u.designation || "Faculty Member",
            departmentName: u.departmentName || "Assigned Department",
            departmentCode: "",
            phone: "",
            bio: "",
            classroomCount: 0,
            studentCount: 0,
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const myClassrooms = getMyClassroomViews();
  const classroomCount = profile?.classroomCount || myClassrooms.length;
  const totalStudents = profile?.studentCount || myClassrooms.reduce((sum, v) => sum + v.studentCount, 0);

  const initials = (profile?.name || "FM")
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleUpdateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMsg(null);
    setSaveErr(null);
    try {
      await api.updateTeacherProfile({ phone, bio });
      setProfile((prev) => (prev ? { ...prev, phone, bio } : prev));
      setSaveMsg("Faculty profile updated successfully.");
      setTimeout(() => setSaveMsg(null), 3500);
    } catch (err: any) {
      setSaveErr(err?.message || "Failed to update faculty profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300 pb-10">
      <PageHeader
        title="Teacher Profile"
        description="View your live faculty credentials, assigned courses, and contact details."
      />

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
          Loading faculty profile...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Profile Card */}
          <div className="md:col-span-1 bg-white rounded-xl border border-slate-200 p-5 shadow-sm text-center flex flex-col items-center">
            <div className="w-20 h-20 rounded-full bg-brand-dark text-white text-2xl font-bold flex items-center justify-center mb-3 shadow-md">
              {initials}
            </div>
            <h2 className="text-sm font-semibold text-slate-900">
              {profile?.name || "Faculty Member"}
            </h2>
            <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full uppercase tracking-wider mt-1.5">
              {profile?.designation || "Faculty Member"}
            </span>
            <p className="text-[11px] text-slate-500 mt-2">{profile?.email || "—"}</p>

            <div className="w-full mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 gap-2 text-center">
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <p className="text-lg font-bold text-slate-900">{classroomCount}</p>
                <p className="text-[10px] font-medium text-slate-500">Classrooms</p>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <p className="text-lg font-bold text-slate-900">{totalStudents}</p>
                <p className="text-[10px] font-medium text-slate-500">Students</p>
              </div>
            </div>
          </div>

          {/* Account Details & Editable Contact Info */}
          <div className="md:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-5">
            <div>
              <h3 className="text-xs font-semibold text-slate-900 border-b border-slate-100 pb-2 mb-4">
                Faculty Overview
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[11px]">
                <div className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <User className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[10px] font-medium text-slate-400 uppercase">Full Name</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{profile?.name || "—"}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <Mail className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[10px] font-medium text-slate-400 uppercase">Email Address</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{profile?.email || "—"}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <Building2 className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[10px] font-medium text-slate-400 uppercase">Department</p>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {profile?.departmentName || "Unassigned"}
                      {profile?.departmentCode ? ` (${profile.departmentCode})` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <Award className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[10px] font-medium text-slate-400 uppercase">Designation & Institution</p>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {profile?.designation || "Faculty Member"} • {settings.schoolName || "University"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <form onSubmit={handleUpdateContact} className="space-y-3 pt-2 border-t border-slate-100">
              <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-brand-dark" />
                Contact & Office Hours Bio
              </h3>

              {saveMsg && (
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                  {saveMsg}
                </div>
              )}
              {saveErr && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {saveErr}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 text-[11px]">
                <div>
                  <label className="block text-[10px] font-medium text-slate-500 uppercase mb-1">
                    Contact Phone / Extension
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+880 17XX-XXXXXX"
                      className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-brand-dark"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-slate-500 uppercase mb-1">
                    Research Focus / Consultation Hours
                  </label>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="e.g. Office Hours: Sun & Tue 2:00 PM – 4:00 PM (Room 402)"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-brand-dark resize-none"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-dark hover:bg-slate-800 text-white rounded-lg text-[11px] font-semibold transition-colors disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? "Saving..." : "Update Profile"}
                </button>
              </div>
            </form>

            <div className="pt-2 border-t border-slate-100">
              <h3 className="text-xs font-semibold text-slate-900 pb-2 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-slate-500" />
                Teacher Privileges & Responsibilities
              </h3>
              <div className="space-y-1.5">
                {[
                  "Syllabus coverage tracking and topic status updates",
                  "Conduct live sessions and instant digital attendance recording",
                  "Upload and publish course materials (PDF, Slides, Code, Notes)",
                  "Create & grade class assignments and continuous evaluation tests",
                  "Grade entry and official transcript evaluation for assigned courses",
                ].map((priv, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-[11px] text-slate-600">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>{priv}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
