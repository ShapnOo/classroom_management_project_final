"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, AlertCircle, GraduationCap, CheckCircle2, ArrowLeft, Award } from "lucide-react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api";

export default function VerifyTranscriptPage() {
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params?.code || "");
  const [data, setData] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!code) return;
    fetch(`${API_BASE_URL}/public/verify-transcript/${encodeURIComponent(code)}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data?.verified) {
          setData(json.data);
        } else {
          setError(json.message || "Transcript could not be verified.");
        }
      })
      .catch(() => setError("Unable to reach verification server."))
      .finally(() => setLoading(false));
  }, [code]);

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to University Portal
          </Link>
          <span className="text-[11px] font-mono text-slate-500">Verification ID: {code}</span>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
            Verifying cryptographic transcript signature...
          </div>
        ) : error || !data ? (
          <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-3 shadow-sm">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
            <h1 className="text-base font-bold text-slate-900">Verification Failed</h1>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              {error || "This verification code does not match any official university transcript record."}
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm overflow-hidden">
            <div className="bg-emerald-950 text-white px-6 py-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    <CheckCircle2 className="w-3 h-3" /> Authenticity Verified
                  </span>
                  <h1 className="text-base font-bold">Jahangirnagar University — Official Transcript Record</h1>
                </div>
              </div>
              <span className="px-3 py-1 rounded-lg bg-white/10 font-mono text-[11px] font-bold">
                {data.verificationCode}
              </span>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Student Name</p>
                  <p className="font-bold text-slate-900 mt-0.5">{data.student.name}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Roll Number</p>
                  <p className="font-mono font-bold text-slate-900 mt-0.5">{data.student.rollNo}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Cumulative GPA</p>
                  <p className="font-extrabold text-emerald-700 text-sm mt-0.5 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5" /> {Number(data.cgpa).toFixed(2)} / 4.00
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Credits Earned</p>
                  <p className="font-bold text-slate-900 mt-0.5 flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5 text-slate-500" />
                    {data.totalCreditsCompleted} ({data.totalCoursesCompleted} courses)
                  </p>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
                      <th className="py-2.5 px-3">Course</th>
                      <th className="py-2.5 px-3">Semester</th>
                      <th className="py-2.5 px-3 text-center">Credits</th>
                      <th className="py-2.5 px-3 text-center">Score</th>
                      <th className="py-2.5 px-3 text-center">Grade</th>
                      <th className="py-2.5 px-3 text-right">GP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(data.transcripts || []).map((t: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-slate-900">{t.courseCode}</span>{" "}
                          <span className="text-slate-600">— {t.courseTitle}</span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-500">{t.semester}</td>
                        <td className="py-2.5 px-3 text-center font-semibold">{t.credits}</td>
                        <td className="py-2.5 px-3 text-center font-semibold">{t.totalScore}</td>
                        <td className="py-2.5 px-3 text-center font-bold text-emerald-700">{t.letterGrade}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold">{Number(t.gradePoint).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="text-[11px] text-slate-400 text-center">
                Cryptographically verified on {new Date(data.verifiedAt).toLocaleString()} against Jahangirnagar University live PostgreSQL academic ledger.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
