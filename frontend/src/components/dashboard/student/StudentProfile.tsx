"use client";

import { useState, useEffect } from "react";
import {
  User,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  GraduationCap,
  Droplet,
  Calendar,
  FileText,
  CreditCard,
  Users,
  Printer,
  CheckCircle2,
  Clock,
  AlertCircle,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { api } from "@/lib/api";
import { TableSkeleton } from "@/components/ui/Skeleton";

export default function StudentProfile() {
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = () => {
    setLoading(true);
    api
      .getStudentProfile()
      .then((data) => setProfile(data))
      .catch((err) => console.warn("Failed to load student profile:", err))
      .finally(() => setLoading(false));
  };

  if (loading && !profile) {
    return <TableSkeleton rows={6} cols={3} />;
  }

  const initials = profile?.name
    ? profile.name
        .split(" ")
        .filter(Boolean)
        .map((n: string) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "ST";

  const isApproved =
    profile?.verificationStatus === "Approved" || profile?.verificationStatus === "Verified";
  const isRejected = profile?.verificationStatus === "Rejected";

  const docs: any[] = Array.isArray(profile?.documents) ? profile.documents : [];

  return (
    <div className="w-full mx-auto space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 print:hidden">
        <div>
          <h1 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <User className="w-5 h-5 text-brand-dark" />
            Student Academic Profile & Digital ID
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Official Jahangirnagar University student identity card, bio-data particulars, and verified onboarding documents
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadProfile}
            className="p-2 bg-white border border-slate-200 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-50 shadow-xs cursor-pointer"
            title="Refresh Profile"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-brand-dark hover:bg-slate-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print ID Card & Bio-Data</span>
          </button>
        </div>
      </div>

      {/* Top Grid: Digital Student ID Card + Bio-Data Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Digital University ID Card */}
        <div className="lg:col-span-1">
          <div className="bg-gradient-to-br from-slate-900 via-brand-dark to-emerald-950 text-white rounded-2xl p-6 shadow-lg border border-slate-800 relative overflow-hidden space-y-5">
            <div className="absolute -right-8 -top-8 w-36 h-36 bg-emerald-400/15 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -left-8 -bottom-8 w-36 h-36 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

            {/* University Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3 relative z-10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center shrink-0">
                  <img src="/JU_logo.png" alt="JU" className="w-full h-full object-contain" />
                </div>
                <div>
                  <p className="text-[11px] font-extrabold tracking-wide uppercase text-emerald-300">
                    Jahangirnagar University
                  </p>
                  <p className="text-[10px] text-slate-300">Digital Student Identity Pass</p>
                </div>
              </div>
              <span
                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                  isApproved
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                    : isRejected
                    ? "bg-rose-500/20 text-rose-300 border border-rose-400/30"
                    : "bg-amber-500/20 text-amber-300 border border-amber-400/30"
                }`}
              >
                {isApproved ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                {profile?.verificationStatus || "Verified"}
              </span>
            </div>

            {/* Avatar & Identity */}
            <div className="flex items-center gap-4 relative z-10">
              <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-xl font-black text-emerald-300 shrink-0 shadow-inner">
                {initials}
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-white truncate">{profile?.name}</h2>
                <p className="text-xs font-mono font-bold text-emerald-400 mt-0.5">
                  Roll: {profile?.rollNo}
                </p>
                <p className="text-[11px] text-slate-300 truncate mt-0.5">{profile?.email}</p>
              </div>
            </div>

            {/* Metadata Box */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 space-y-2 text-xs relative z-10">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Program:</span>
                <strong className="text-right text-white font-semibold">
                  {profile?.programCode || "CSE"} — {profile?.programName || "B.Sc. CSE"}
                </strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Batch:</span>
                <strong className="text-right text-emerald-300 font-semibold">
                  {profile?.batchCode} ({profile?.batchName})
                </strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Blood Group:</span>
                <strong className="text-rose-300 font-bold">{profile?.bloodGroup || "—"}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Status:</span>
                <strong className="text-emerald-300">{profile?.status || "Active"}</strong>
              </div>
            </div>

            <div className="pt-1 flex items-center justify-between text-[10px] text-slate-400 font-mono relative z-10">
              <span>REG: JU-{profile?.batchCode || "2026"}-{profile?.rollNo}</span>
              <span>Savar, Dhaka-1342</span>
            </div>
          </div>
        </div>

        {/* Bio-Data & Personal Particulars */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              Statutory Bio-Data & Contact Particulars
            </h3>
            {profile?.onboardedAt && (
              <span className="text-[11px] text-slate-400">
                Onboarded: {new Date(profile.onboardedAt).toLocaleDateString("en-GB")}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-start gap-3">
              <Users className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Father&apos;s Name</p>
                <p className="font-bold text-slate-900 mt-0.5">{profile?.fatherName || "Not provided"}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-start gap-3">
              <Users className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Mother&apos;s Name</p>
                <p className="font-bold text-slate-900 mt-0.5">{profile?.motherName || "Not provided"}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-start gap-3">
              <Phone className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Student Phone</p>
                <p className="font-bold font-mono text-slate-900 mt-0.5">{profile?.phone || "Not provided"}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-start gap-3">
              <Phone className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Emergency Guardian Contact</p>
                <p className="font-bold font-mono text-slate-900 mt-0.5">{profile?.emergencyContact || "Not provided"}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-start gap-3">
              <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Date of Birth</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {profile?.dob ? new Date(profile.dob).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "Not provided"}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-start gap-3">
              <CreditCard className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">NID / Birth Certificate No</p>
                <p className="font-bold font-mono text-slate-900 mt-0.5">{profile?.nidBirthCert || "Not provided"}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-start gap-3 sm:col-span-2">
              <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Registered Address</p>
                <p className="font-semibold text-slate-900 mt-0.5">{profile?.address || "Not provided"}</p>
              </div>
            </div>
          </div>

          {/* Statutory Submitted Documents */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <FileText className="w-4 h-4 text-brand-dark" />
              Submitted Statutory Admission Documents ({docs.length})
            </h4>

            {docs.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {docs.map((doc, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{doc.title || `Document #${idx + 1}`}</p>
                      <p className="text-[10px] text-slate-500 truncate font-mono mt-0.5">
                        {doc.fileName} {doc.fileSize ? `(${doc.fileSize})` : ""}
                      </p>
                    </div>
                    {doc.fileUrl && doc.fileUrl !== "#" ? (
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-600 hover:text-brand-dark shrink-0"
                        title="Open Document"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded shrink-0">
                        Verified
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-500 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-slate-400 shrink-0" />
                <span>
                  Admission dossier verified by Central Admissions Office. No additional uploaded document attachments on record.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
