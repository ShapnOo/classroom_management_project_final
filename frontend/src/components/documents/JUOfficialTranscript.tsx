"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import type { OfficialStudentDocumentInfo, OfficialTranscriptCourse } from "./printHelper";

interface JUOfficialTranscriptProps {
  student: OfficialStudentDocumentInfo;
  courses: OfficialTranscriptCourse[];
}

const ARCHIVAL_PAPER_GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='tgrain'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23tgrain)' opacity='0.05'/%3E%3C/svg%3E")`;

const GRADING_SCALE = [
  { marks: "80-100", grade: "A+", gp: "4.00", assessment: "Outstanding" },
  { marks: "75-79", grade: "A", gp: "3.75", assessment: "Excellent" },
  { marks: "70-74", grade: "A-", gp: "3.50", assessment: "Very Good" },
  { marks: "65-69", grade: "B+", gp: "3.25", assessment: "Good" },
  { marks: "60-64", grade: "B", gp: "3.00", assessment: "Above Average" },
  { marks: "55-59", grade: "B-", gp: "2.75", assessment: "Average" },
  { marks: "50-54", grade: "C+", gp: "2.50", assessment: "Below Average" },
  { marks: "45-49", grade: "C", gp: "2.25", assessment: "Poor" },
  { marks: "40-44", grade: "D", gp: "2.00", assessment: "Pass" },
  { marks: "00-39", grade: "F", gp: "0.00", assessment: "Fail" },
];

function getAssessmentLabel(cgpa: number, count: number): string {
  if (count === 0) return "In Progress";
  if (cgpa >= 3.75) return "Outstanding (First Class w/ Distinction)";
  if (cgpa >= 3.5) return "Excellent (First Class)";
  if (cgpa >= 3.25) return "Very Good";
  if (cgpa >= 3.0) return "Above Average";
  if (cgpa >= 2.5) return "Average";
  return "Pass";
}

export default function JUOfficialTranscript({ student, courses }: JUOfficialTranscriptProps) {
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [verifyOrigin, setVerifyOrigin] = useState("localhost:3000");
  const code = student.verificationCode;

  useEffect(() => {
    if (typeof window !== "undefined") {
      setVerifyOrigin(window.location.host || "localhost:3000");
    }
    if (!code) {
      setQrDataUrl("");
      return;
    }
    let cancelled = false;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
    QRCode.toDataURL(`${origin}/verify/transcript/${encodeURIComponent(code)}`, {
      width: 200,
      margin: 1,
      errorCorrectionLevel: "H",
      color: { dark: "#1f2328", light: "#00000000" },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  const cgpaNum = Number(student.cgpa || 0);
  const requiredCredits = Number(student.requiredCredits ?? Math.max(student.completedCredits, 140));
  const completedCredits = Number(student.completedCredits || 0);
  const issueDate =
    student.issueDate ||
    new Date().toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });

  return (
    <article
      aria-label="Jahangirnagar University Official Academic Transcript"
      style={{
        backgroundColor: "#f8f6ee",
        backgroundImage:
          "radial-gradient(ellipse at 50% 35%, rgba(255,254,249,0.92) 0%, rgba(247,244,234,0.95) 68%, rgba(238,234,218,0.98) 100%)",
      }}
      className="relative mx-auto w-full max-w-[840px] text-[#1b1d21] border border-stone-300 shadow-[0_16px_40px_-14px_rgba(15,23,42,0.22)] px-7 py-10 sm:px-9 sm:py-12 space-y-3.5 overflow-hidden print:max-w-none print:w-full print:border-none print:shadow-none print:px-[6mm] print:py-[11mm]"
    >
      {/* Archival Cotton Paper Texture Overlay */}
      <div
        aria-hidden="true"
        style={{ backgroundImage: ARCHIVAL_PAPER_GRAIN }}
        className="pointer-events-none absolute inset-0 opacity-95 mix-blend-multiply"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 shadow-[inset_0_0_52px_rgba(120,105,75,0.09)]"
      />

      {/* Centered University Crest Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center z-0"
      >
        <img
          src="/JU_logo.png"
          alt=""
          className="w-[430px] h-[430px] object-contain opacity-[0.07] grayscale mix-blend-multiply"
        />
      </div>

      {/* University Masthead */}
      <header className="relative z-10 flex items-center justify-between gap-4 border-b border-stone-400/70 pb-3">
        <div className="w-20 h-20 sm:w-[88px] sm:h-[88px] print:w-[84px] print:h-[84px] shrink-0 flex items-center justify-center">
          <img
            src="/JU_logo.png"
            alt="Jahangirnagar University Crest"
            className="w-full h-full object-contain mix-blend-multiply"
          />
        </div>

        <div className="flex-1 text-center">
          <h2 className="font-[family-name:var(--font-blackletter)] text-[28px] sm:text-[35px] text-[#17191d] leading-none tracking-wide">
            Jahangirnagar University
          </h2>
          <p className="font-[family-name:var(--font-garamond)] text-[12px] font-semibold tracking-wide text-slate-700 mt-1">
            Department of Computer Science &amp; Engineering • Savar, Dhaka-1342
          </p>
          <p className="text-[14px] sm:text-[15px] font-bold uppercase tracking-wider underline underline-offset-4 decoration-2 text-slate-950 mt-1.5">
            ACADEMIC TRANSCRIPT
          </p>
        </div>

        <div aria-hidden="true" className="hidden sm:block w-20 sm:w-[88px] print:block print:w-[84px] shrink-0" />
      </header>

      {/* Aligned Metadata Grid */}
      <section className="relative z-10 grid grid-cols-1 sm:grid-cols-[1.35fr_1fr] print:grid-cols-[1.35fr_1fr] gap-x-6 gap-y-0.5 text-[11.5px] leading-snug font-[family-name:var(--font-garamond)]">
        <div className="space-y-0.5">
          <div className="grid grid-cols-[88px_10px_1fr]">
            <span className="font-bold text-slate-900">Degree</span>
            <span>:</span>
            <span className="font-semibold">{student.degreeName}</span>
          </div>
          <div className="grid grid-cols-[88px_10px_1fr]">
            <span className="font-bold text-slate-900">Session</span>
            <span>:</span>
            <span>{student.sessionName}</span>
          </div>
          <div className="grid grid-cols-[88px_10px_1fr]">
            <span className="font-bold text-slate-900">Date of Issue</span>
            <span>:</span>
            <span>{issueDate}</span>
          </div>
        </div>

        <div className="space-y-0.5">
          <div className="grid grid-cols-[96px_10px_1fr]">
            <span className="font-bold text-slate-900">Student ID</span>
            <span>:</span>
            <span className="font-mono font-bold text-[11px]">{student.rollNo}</span>
          </div>
          <div className="grid grid-cols-[96px_10px_1fr]">
            <span className="font-bold text-slate-900">Name</span>
            <span>:</span>
            <span className="font-bold">{student.name}</span>
          </div>
          {code && (
            <div className="grid grid-cols-[96px_10px_1fr]">
              <span className="font-bold text-slate-900">Transcript ID</span>
              <span>:</span>
              <span className="font-mono text-[10px] font-semibold">{code}</span>
            </div>
          )}
        </div>
      </section>

      {/* Main 5-Column Course Ledger Table */}
      <section className="relative z-10">
        <table className="w-full border-collapse border border-slate-900 text-[10.5px] leading-tight bg-white/45">
          <thead>
            <tr className="bg-stone-200/55 border-b-2 border-slate-900 text-slate-950 font-bold">
              <th className="border border-slate-900 py-1.5 px-2 text-left w-[90px]">
                Course Code
              </th>
              <th className="border border-slate-900 py-1.5 px-2 text-center">
                Course Title
              </th>
              <th className="border border-slate-900 py-1.5 px-2 text-center w-[88px]">
                Credit Hour(s)
              </th>
              <th className="border border-slate-900 py-1.5 px-2 text-center w-[76px]">
                Letter Grade
              </th>
              <th className="border border-slate-900 py-1.5 px-2 text-center w-[74px]">
                Grade Point
              </th>
            </tr>
          </thead>
          <tbody>
            {courses.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="border border-slate-900 py-6 px-3 text-center text-slate-600 italic"
                >
                  No completed course grades recorded for this student yet.
                </td>
              </tr>
            ) : (
              courses.map((course, idx) => (
                <tr key={`${course.courseCode}-${idx}`}>
                  <td className="border border-slate-900 py-[2.5px] px-2 font-mono font-semibold whitespace-nowrap">
                    {course.courseCode}
                  </td>
                  <td className="border border-slate-900 py-[2.5px] px-2">
                    {course.courseTitle}
                  </td>
                  <td className="border border-slate-900 py-[2.5px] px-2 text-center tabular-nums">
                    {Number(course.credits || 0).toFixed(2)}
                  </td>
                  <td className="border border-slate-900 py-[2.5px] px-2 text-center font-bold">
                    {course.letterGrade}
                  </td>
                  <td className="border border-slate-900 py-[2.5px] px-2 text-center tabular-nums">
                    {Number(course.gradePoint || 0).toFixed(2)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      {/* Bottom Summary & Grading Legend */}
      <section className="relative z-10 grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-5 pt-2 items-start print-avoid-break">
        <div className="md:col-span-7 print:col-span-7 text-[11px] font-bold space-y-1.5 pt-1">
          <div className="grid grid-cols-[224px_12px_1fr] items-baseline">
            <span>Program Credit Hours</span>
            <span>:</span>
            <span className="tabular-nums font-semibold">{requiredCredits.toFixed(2)}</span>
          </div>
          <div className="grid grid-cols-[224px_12px_1fr] items-baseline">
            <span>Additional Required Credit Hours</span>
            <span>:</span>
            <span className="tabular-nums font-semibold">0.00</span>
          </div>
          <div className="grid grid-cols-[224px_12px_1fr] items-baseline">
            <span>Transferred Credit Hours</span>
            <span>:</span>
            <span className="tabular-nums font-semibold">0.00</span>
          </div>
          <div className="grid grid-cols-[224px_12px_1fr] items-baseline">
            <span>Required Credit Hours</span>
            <span>:</span>
            <span className="tabular-nums font-semibold">{requiredCredits.toFixed(2)}</span>
          </div>
          <div className="grid grid-cols-[224px_12px_1fr] items-baseline">
            <span>Completed Credit Hours</span>
            <span>:</span>
            <span className="tabular-nums font-semibold">{completedCredits.toFixed(2)}</span>
          </div>
          <div className="grid grid-cols-[224px_12px_1fr] items-baseline">
            <span>CGPA</span>
            <span>:</span>
            <span className="tabular-nums text-[12.5px] font-extrabold text-slate-950">
              {cgpaNum.toFixed(2)}
            </span>
          </div>
          <div className="grid grid-cols-[224px_12px_1fr] items-baseline">
            <span>Assessment</span>
            <span>:</span>
            <span className="font-semibold">{getAssessmentLabel(cgpaNum, courses.length)}</span>
          </div>
        </div>

        {/* Grading & Point System Table */}
        <div className="md:col-span-5 print:col-span-5">
          <table className="w-full border-collapse border border-slate-900 text-[9.5px] leading-tight bg-white/55">
            <thead>
              <tr>
                <th
                  colSpan={4}
                  className="border border-slate-900 py-0.5 px-1.5 text-center font-bold bg-stone-200/55"
                >
                  Grading &amp; Point System
                </th>
              </tr>
              <tr className="font-bold bg-stone-100/70">
                <th className="border border-slate-900 py-0.5 px-1 text-center">Marks</th>
                <th className="border border-slate-900 py-0.5 px-1 text-center">
                  Letter
                  <br />
                  Grade
                </th>
                <th className="border border-slate-900 py-0.5 px-1 text-center">
                  Grade
                  <br />
                  Point
                </th>
                <th className="border border-slate-900 py-0.5 px-1 text-center">Assessment</th>
              </tr>
            </thead>
            <tbody>
              {GRADING_SCALE.map((row) => (
                <tr key={row.grade}>
                  <td className="border border-slate-900 py-[1px] px-1 text-center">{row.marks}</td>
                  <td className="border border-slate-900 py-[1px] px-1 text-center font-semibold">
                    {row.grade}
                  </td>
                  <td className="border border-slate-900 py-[1px] px-1 text-center tabular-nums">
                    {row.gp}
                  </td>
                  <td className="border border-slate-900 py-[1px] px-1.5 text-left">
                    {row.assessment}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Official Notice, Real Signatures (Sign1.png & sign2.png) & Framed QR Box */}
      <footer className="relative z-10 pt-2 space-y-3 print-avoid-break">
        <div>
          <span className="inline-block border border-slate-900 px-2.5 py-0.5 text-[10.5px] font-bold bg-white/60">
            The medium of instruction of this University is English.
          </span>
        </div>

        <div className="flex items-start justify-between gap-4 pt-1">
          {/* Verified By (Sign1.png) */}
          <div className="w-44 text-center shrink-0">
            <div className="h-10 flex items-end justify-center -mb-1">
              <img
                src="/Sign1.png"
                alt="Verified By Signature"
                className="max-h-10 w-auto object-contain mix-blend-multiply"
              />
            </div>
            <p className="text-[10.5px] font-bold text-slate-950 border-t border-slate-600 pt-0.5 leading-tight px-3">
              Verified by
            </p>
          </div>

          {/* Controller of Examinations (sign2.png) */}
          <div className="w-48 text-center shrink-0">
            <div className="h-10 flex items-end justify-center -mb-1">
              <img
                src="/sign2.png"
                alt="Controller of Examinations Signature"
                className="max-h-10 w-auto object-contain mix-blend-multiply"
              />
            </div>
            <p className="text-[10.5px] font-bold text-slate-950 border-t border-slate-600 pt-0.5 leading-tight px-2">
              Controller of Examinations
            </p>
            <p className="text-[9.5px] font-semibold text-slate-800 leading-tight">
              Jahangirnagar University
            </p>
          </div>

          {/* Framed Verification Box */}
          {code && (
            <div className="border border-slate-700/80 grid grid-cols-[1fr_64px] text-left shrink-0 max-w-[245px]">
              <div className="flex flex-col justify-between divide-y divide-slate-700/80 font-[family-name:var(--font-garamond)] leading-snug text-slate-900">
                <div className="px-2 py-1">
                  <p className="uppercase tracking-wide text-[8.5px] text-slate-800">
                    Transcript ID
                  </p>
                  <p className="font-bold text-[9.5px] text-slate-950 tracking-tight break-all">
                    {code}
                  </p>
                </div>
                <div className="px-2 py-1">
                  <p className="uppercase tracking-wide text-[8.5px] text-slate-800">
                    Verify Authenticity
                  </p>
                  <p className="text-[8.5px] text-slate-800">Scan QR code or visit</p>
                  <p className="text-[8.5px] text-slate-900 truncate">
                    {verifyOrigin}/verify/transcript
                  </p>
                </div>
              </div>
              <div className="border-l border-slate-700/80 p-1 flex items-center justify-center">
                <div className="relative w-13 h-13 flex items-center justify-center">
                  {qrDataUrl && (
                    <>
                      <img
                        src={qrDataUrl}
                        alt={`Verify ${code}`}
                        className="w-full h-full object-contain mix-blend-multiply"
                      />
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <img
                          src="/JU_logo.png"
                          alt=""
                          className="w-3 h-3 object-contain opacity-65 grayscale bg-[#f8f6ee]/85 rounded-xs p-[1px]"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Blue Campus Bar */}
        <div className="border-t-2 border-[#1d5b9b] pt-1.5 text-[10px] leading-snug text-[#0c3c6e]">
          <p>
            <strong className="font-bold">Campus</strong> : Savar, Dhaka-1342, Bangladesh, Tel:
            +880-2-7791045, +880-2-7791046, Fax: +880-2-7791052
          </p>
          <p>
            <strong className="font-bold">E-mail</strong> : controller@juniv.edu,{" "}
            <strong className="font-bold">Web Page:</strong> www.juniv.edu
          </p>
        </div>
      </footer>
    </article>
  );
}
