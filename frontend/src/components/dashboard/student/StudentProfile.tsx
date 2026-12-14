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
  RotateCw,
} from "lucide-react";
import { api, resolveFileUrl } from "@/lib/api";
import { TableSkeleton } from "@/components/ui/Skeleton";

export default function StudentProfile() {
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [cardSide, setCardSide] = useState<"front" | "back">("front");
  const [photoError, setPhotoError] = useState(false);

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
  const photoDoc = docs.find(
    (d) =>
      d?.id === "photo" ||
      (typeof d?.title === "string" && d.title.toLowerCase().includes("photograph"))
  );
  const resolvedPhotoUrl =
    !photoError && photoDoc?.fileUrl && photoDoc.fileUrl !== "#"
      ? resolveFileUrl(photoDoc.fileUrl)
      : "/student_avatar_portrait.jpg";
  const regCode = `JU-${profile?.batchCode || "2026"}-${profile?.rollNo || "001"}`;
  const barcodeWidths = [2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 1, 2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 2, 1, 3, 1, 2];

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
        {/* Official Academic PVC Student Identity Card */}
        <div className="lg:col-span-1 space-y-2.5">
          {/* Card Side Controls (hidden when printing) */}
          <div className="flex items-center justify-between px-1 print:hidden">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Official PVC ID Card
            </span>
            <button
              type="button"
              onClick={() => setCardSide((prev) => (prev === "front" ? "back" : "front"))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-colors"
            >
              <RotateCw className="w-3 h-3" />
              {cardSide === "front" ? "View Back Side" : "View Front Side"}
            </button>
          </div>

          <div className="max-w-[340px] mx-auto bg-white rounded-[20px] shadow-[0_14px_38px_-10px_rgba(15,23,42,0.22)] border border-slate-300/90 overflow-hidden relative print:shadow-none print:border-slate-400">
            {/* Lanyard Slot Cutout */}
            <div className="bg-[#0B2241] pt-2.5 pb-1 flex justify-center">
              <div className="w-12 h-2 rounded-full bg-slate-200/90 border border-slate-400/70 shadow-inner" />
            </div>

            {cardSide === "front" ? (
              <>
                {/* Institutional Header */}
                <div className="bg-[#0B2241] text-white px-4 pb-3 pt-1 text-center border-b-[3px] border-amber-400 relative">
                  <div className="flex items-center justify-center gap-2.5">
                    <div className="w-10 h-10 rounded-full bg-white p-1 shrink-0 border border-amber-300 shadow-sm flex items-center justify-center">
                      <img
                        src="/JU_logo.png"
                        alt="Jahangirnagar University Crest"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="text-left">
                      <p className="text-[11.5px] font-black tracking-wide uppercase leading-tight text-white">
                        Jahangirnagar University
                      </p>
                      <p className="text-[9.5px] font-semibold text-amber-300 leading-tight mt-0.5">
                        Dept. of Computer Science &amp; Engineering
                      </p>
                      <p className="text-[8.5px] text-slate-300 leading-tight">
                        Savar, Dhaka-1342, Bangladesh
                      </p>
                    </div>
                  </div>
                </div>

                {/* Official Card Type Ribbon */}
                <div className="bg-emerald-700 text-white py-1 px-3 flex items-center justify-between text-[9.5px] font-extrabold uppercase tracking-[0.16em]">
                  <span>Student Identity Card</span>
                  <span className="inline-flex items-center gap-1 bg-white/15 px-1.5 py-0.5 rounded text-[8.5px] tracking-normal">
                    {isApproved ? <CheckCircle2 className="w-2.5 h-2.5 text-emerald-200" /> : <Clock className="w-2.5 h-2.5 text-amber-200" />}
                    {profile?.verificationStatus || "Verified"}
                  </span>
                </div>

                {/* Centered Studio Portrait & Identity */}
                <div className="px-4 pt-3.5 pb-2.5 flex flex-col items-center relative bg-gradient-to-b from-slate-50/70 to-white">
                  <div className="relative">
                    <div className="w-24 aspect-[5/6] rounded-lg border-2 border-[#0B2241]/30 bg-slate-100 p-0.5 shadow-sm overflow-hidden">
                      <img
                        src={resolvedPhotoUrl}
                        onError={() => setPhotoError(true)}
                        alt={profile?.name || "Student Portrait"}
                        className="w-full h-full object-cover object-top rounded-[5px]"
                      />
                    </div>
                    {/* Official Seal Stamp Badge */}
                    <div
                      title="Registrar Verified Photograph"
                      className="w-7 h-7 rounded-full bg-emerald-600 text-white border-2 border-white shadow flex items-center justify-center absolute -bottom-1.5 -right-2"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  <h2 className="mt-2.5 text-[15px] font-black text-[#0B2241] uppercase tracking-tight text-center leading-snug">
                    {profile?.name || "Student Name"}
                  </h2>
                  <div className="mt-1 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#0B2241] text-white text-[11px] font-mono font-bold tracking-wide">
                    <span>ID NO:</span>
                    <span className="text-amber-300">{profile?.rollNo || "—"}</span>
                  </div>
                </div>

                {/* Structured Particulars Table */}
                <div className="px-4 py-2 border-y border-slate-200/80 bg-white space-y-1.5 text-[11px]">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-slate-500 font-semibold shrink-0">Program</span>
                    <strong className="text-right text-slate-900 font-bold leading-tight">
                      {profile?.programCode || "CSE"} — {profile?.programName || "B.Sc. in CSE"}
                    </strong>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-slate-500 font-semibold shrink-0">Batch</span>
                    <strong className="text-right text-slate-900 font-bold leading-tight">
                      {profile?.batchName || profile?.batchCode || "—"}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 font-semibold shrink-0">Date of Birth</span>
                    <strong className="text-right text-slate-800 font-semibold">
                      {profile?.dob || "—"}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 font-semibold shrink-0">Contact</span>
                    <strong className="text-right text-slate-800 font-mono text-[10.5px]">
                      {profile?.phone || "—"}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-slate-500 font-semibold shrink-0">Blood Group</span>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-rose-600 text-white font-black text-[10.5px] leading-none">
                        {profile?.bloodGroup || "—"}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px] leading-none">
                        {profile?.status || "Active"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Dual Signature Strip */}
                <div className="px-4 pt-2 pb-1.5 flex items-end justify-between gap-4 bg-white">
                  <div className="flex flex-col items-center w-24">
                    <svg viewBox="0 0 100 26" className="w-20 h-5 text-slate-700" fill="none">
                      <path
                        d="M8 20 C16 6, 22 22, 30 12 C35 6, 40 19, 48 14 C56 9, 64 18, 76 11 C82 8, 88 15, 94 12"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="w-full border-t border-slate-400 pt-0.5 text-center text-[8.5px] font-bold uppercase tracking-wider text-slate-500">
                      Holder&apos;s Signature
                    </div>
                  </div>
                  <div className="flex flex-col items-center w-28">
                    <svg viewBox="0 0 110 26" className="w-22 h-5 text-[#0B2241]" fill="none">
                      <path
                        d="M10 19 C18 4, 24 22, 33 10 C39 18, 48 6, 56 15 C63 9, 71 20, 82 8 C89 14, 95 10, 102 13"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="w-full border-t border-slate-400 pt-0.5 text-center text-[8.5px] font-bold uppercase tracking-wider text-[#0B2241]">
                      Registrar / Authority
                    </div>
                  </div>
                </div>

                {/* Machine-Readable Barcode Footer */}
                <div className="bg-slate-50 border-t border-slate-200 px-4 py-2 flex flex-col items-center">
                  <svg viewBox="0 0 180 24" className="w-44 h-5 text-slate-900" aria-hidden="true">
                    {barcodeWidths.reduce<{ x: number; els: any[] }>(
                      (acc, w, idx) => {
                        const barWidth = w * 2;
                        if (idx % 2 === 0) {
                          acc.els.push(
                            <rect key={idx} x={acc.x} y={1} width={barWidth} height={22} fill="currentColor" />
                          );
                        }
                        acc.x += barWidth + 1.5;
                        return acc;
                      },
                      { x: 6, els: [] }
                    ).els}
                  </svg>
                  <span className="text-[9.5px] font-mono font-bold tracking-[0.18em] text-slate-600 mt-0.5">
                    {regCode}
                  </span>
                </div>
              </>
            ) : (
              <>
                {/* Back Side Institutional Header */}
                <div className="bg-[#0B2241] text-white px-4 pb-2.5 pt-1 text-center border-b-[3px] border-amber-400">
                  <p className="text-[10.5px] font-extrabold tracking-widest uppercase text-amber-300">
                    Terms, Emergency &amp; Verification
                  </p>
                  <p className="text-[9px] text-slate-300 mt-0.5">Jahangirnagar University • Savar, Dhaka-1342</p>
                </div>

                {/* Simulated Magnetic Stripe */}
                <div className="h-7 bg-slate-900 w-full mt-2.5 flex items-center justify-end px-3">
                  <span className="text-[8px] font-mono uppercase tracking-widest text-slate-400">
                    JU-CARD-AUTH-V2
                  </span>
                </div>

                <div className="p-4 space-y-3 text-[11px]">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 font-semibold">Father&apos;s Name:</span>
                      <strong className="text-right text-slate-900">{profile?.fatherName || "—"}</strong>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 font-semibold">Mother&apos;s Name:</span>
                      <strong className="text-right text-slate-900">{profile?.motherName || "—"}</strong>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 font-semibold">NID / Birth Reg:</span>
                      <strong className="text-right text-slate-900 font-mono text-[10px]">
                        {profile?.nidBirthCert || "—"}
                      </strong>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 font-semibold">Emergency:</span>
                      <strong className="text-right text-rose-700 font-mono font-bold">
                        {profile?.emergencyContact || "—"}
                      </strong>
                    </div>
                    <div className="pt-1 border-t border-slate-200">
                      <span className="text-slate-500 font-semibold block">Permanent Address:</span>
                      <p className="text-slate-800 font-medium leading-snug mt-0.5">
                        {profile?.address || "—"}
                      </p>
                    </div>
                  </div>

                  {/* Lost & Found Instruction Box */}
                  <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 text-[10px] text-slate-700 leading-relaxed space-y-1">
                    <p className="font-extrabold text-[#0B2241] uppercase tracking-wider text-[9.5px]">
                      Important Notice &amp; Return Instructions
                    </p>
                    <p>
                      This card is strictly non-transferable and remains the property of Jahangirnagar
                      University. Students must present it upon request inside campus, labs, and
                      examination halls.
                    </p>
                    <p className="font-semibold text-slate-900">
                      If found, please return to the Office of the Registrar, Jahangirnagar University,
                      Savar, Dhaka-1342 or contact +880-2-7791045.
                    </p>
                  </div>

                  <div className="pt-1 flex items-center justify-between text-[9.5px] font-mono text-slate-500 border-t border-slate-200">
                    <span>Email: {profile?.email}</span>
                    <span>{regCode}</span>
                  </div>
                </div>
              </>
            )}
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
                        href={resolveFileUrl(doc.fileUrl)}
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
