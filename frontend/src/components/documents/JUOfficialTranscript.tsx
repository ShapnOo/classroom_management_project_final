"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import type { OfficialStudentDocumentInfo, OfficialTranscriptCourse } from "./printHelper";

interface JUOfficialTranscriptProps {
  student: OfficialStudentDocumentInfo;
  courses: OfficialTranscriptCourse[];
}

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
  const code = student.verificationCode;

  useEffect(() => {
    if (!code) {
      setQrDataUrl("");
      return;
    }
    let cancelled = false;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
    QRCode.toDataURL(`${origin}/verify/transcript/${encodeURIComponent(code)}`, {
      width: 180,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#0f172a", light: "#ffffff" },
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
  const publishedDate =
    student.publishedDate ||
    new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).toUpperCase();
  const refNo = student.registrationNo || `JU-CSE-AT-${student.rollNo || "001"}`;

  return (
    <article
      aria-label="Jahangirnagar University Official Academic Transcript"
      className="mx-auto w-full max-w-[820px] bg-white text-slate-950 border border-slate-300 shadow-sm p-6 sm:p-9 space-y-3 print:max-w-none print:w-full print:border-none print:shadow-none print:p-0"
    >
      {/* University Masthead matching Reference Images 2 & 4 */}
      <header className="flex items-start justify-between gap-3">
        <div className="w-16 h-16 sm:w-[70px] sm:h-[70px] shrink-0 flex items-center justify-center">
          <img
            src="/JU_logo.png"
            alt="Jahangirnagar University Crest"
            className="w-full h-full object-contain"
          />
        </div>

        <div className="flex-1 text-center pt-0.5">
          <h2 className="font-[family-name:var(--font-garamond)] text-2xl sm:text-[30px] font-bold tracking-tight text-slate-950 leading-none">
            Jahangirnagar University
          </h2>
          <p className="text-[14px] sm:text-[16px] font-bold uppercase tracking-wide underline underline-offset-4 decoration-2 text-slate-950 mt-2">
            ACADEMIC TRANSCRIPT
          </p>
        </div>

        <div className="text-right text-[10px] sm:text-[10.5px] font-sans text-slate-800 leading-snug shrink-0 pt-1">
          <p className="font-semibold">{refNo}</p>
          <p>RESULT PUBLISHED ON : {publishedDate}</p>
        </div>
      </header>

      {/* Metadata Strip matching Reference Images 2 & 4 */}
      <section className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-x-6 gap-y-0.5 text-[11.5px] leading-tight pt-1">
        <div className="space-y-0.5">
          <div className="grid grid-cols-[92px_10px_1fr]">
            <span className="font-bold">Degree</span>
            <span>:</span>
            <span className="font-medium">{student.degreeName}</span>
          </div>
          <div className="grid grid-cols-[92px_10px_1fr]">
            <span className="font-bold">Session</span>
            <span>:</span>
            <span>{student.sessionName}</span>
          </div>
          <div className="grid grid-cols-[92px_10px_1fr]">
            <span className="font-bold">Date of Issue</span>
            <span>:</span>
            <span>{issueDate}</span>
          </div>
        </div>

        <div className="space-y-0.5">
          <div className="grid grid-cols-[92px_10px_1fr]">
            <span className="font-bold">Student ID</span>
            <span>:</span>
            <span className="font-mono font-bold">{student.rollNo}</span>
          </div>
          <div className="grid grid-cols-[92px_10px_1fr]">
            <span className="font-bold">Name</span>
            <span>:</span>
            <span className="font-semibold">{student.name}</span>
          </div>
          {code && (
            <div className="grid grid-cols-[92px_10px_1fr]">
              <span className="font-bold">Seal No.</span>
              <span>:</span>
              <span className="font-mono text-[10.5px]">{code}</span>
            </div>
          )}
        </div>
      </section>

      {/* Main 5-Column Course Ledger Table (Auto-repeats thead on multi-page prints) */}
      <section>
        <table className="w-full border-collapse border border-slate-900 text-[11px] leading-tight">
          <thead>
            <tr className="bg-slate-50/70 border-b-2 border-slate-900 text-slate-950 font-bold">
              <th className="border border-slate-900 py-1 px-2 text-left w-[92px]">
                Course Code
              </th>
              <th className="border border-slate-900 py-1 px-2 text-center">
                Course Title
              </th>
              <th className="border border-slate-900 py-1 px-2 text-center w-[90px]">
                Credit Hour(s)
              </th>
              <th className="border border-slate-900 py-1 px-2 text-center w-[78px]">
                Letter Grade
              </th>
              <th className="border border-slate-900 py-1 px-2 text-center w-[76px]">
                Grade Point
              </th>
            </tr>
          </thead>
          <tbody>
            {courses.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="border border-slate-900 py-6 px-3 text-center text-slate-500 italic"
                >
                  No completed course grades recorded for this student yet.
                </td>
              </tr>
            ) : (
              courses.map((course, idx) => (
                <tr key={`${course.courseCode}-${idx}`}>
                  <td className="border border-slate-900 py-[3px] px-2 font-medium whitespace-nowrap">
                    {course.courseCode}
                  </td>
                  <td className="border border-slate-900 py-[3px] px-2">
                    {course.courseTitle}
                  </td>
                  <td className="border border-slate-900 py-[3px] px-2 text-center tabular-nums">
                    {Number(course.credits || 0).toFixed(2)}
                  </td>
                  <td className="border border-slate-900 py-[3px] px-2 text-center font-semibold">
                    {course.letterGrade}
                  </td>
                  <td className="border border-slate-900 py-[3px] px-2 text-center tabular-nums">
                    {Number(course.gradePoint || 0).toFixed(2)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      {/* Bottom Summary & Grading Scale Block (Keep together on print) */}
      <section className="grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-4 pt-2 items-start print-avoid-break">
        <div className="md:col-span-7 print:col-span-7 text-[11.5px] font-bold space-y-1 pt-1">
          <div className="grid grid-cols-[190px_12px_1fr]">
            <span>Program Credit Hours</span>
            <span>:</span>
            <span className="tabular-nums">{requiredCredits.toFixed(2)}</span>
          </div>
          <div className="grid grid-cols-[190px_12px_1fr]">
            <span>Additional Required Credit Hours</span>
            <span>:</span>
            <span className="tabular-nums">0.00</span>
          </div>
          <div className="grid grid-cols-[190px_12px_1fr]">
            <span>Transferred Credit Hours</span>
            <span>:</span>
            <span className="tabular-nums">0.00</span>
          </div>
          <div className="grid grid-cols-[190px_12px_1fr]">
            <span>Required Credit Hours</span>
            <span>:</span>
            <span className="tabular-nums">{requiredCredits.toFixed(2)}</span>
          </div>
          <div className="grid grid-cols-[190px_12px_1fr]">
            <span>Completed Credit Hours</span>
            <span>:</span>
            <span className="tabular-nums">{completedCredits.toFixed(2)}</span>
          </div>
          <div className="grid grid-cols-[190px_12px_1fr]">
            <span>CGPA</span>
            <span>:</span>
            <span className="tabular-nums">{cgpaNum.toFixed(2)}</span>
          </div>
          <div className="grid grid-cols-[190px_12px_1fr]">
            <span>Assessment</span>
            <span>:</span>
            <span>{getAssessmentLabel(cgpaNum, courses.length)}</span>
          </div>
        </div>

        {/* Grading & Point System Box matching Image 4 */}
        <div className="md:col-span-5 print:col-span-5">
          <table className="w-full border-collapse border border-slate-900 text-[9.5px] leading-tight">
            <thead>
              <tr>
                <th
                  colSpan={4}
                  className="border border-slate-900 py-0.5 px-1.5 text-center font-bold bg-slate-50"
                >
                  Grading &amp; Point System
                </th>
              </tr>
              <tr className="font-bold bg-slate-50/60">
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

      {/* Footer Notice + Signatures + QR Code + Blue Contact Bar matching Image 3 */}
      <footer className="pt-2 space-y-4 print-avoid-break">
        <div>
          <span className="inline-block border border-slate-900 px-2 py-0.5 text-[11px] font-bold">
            The medium of instruction of this University is English.
          </span>
        </div>

        <div className="flex items-end justify-between gap-4 pt-3">
          {/* Verified By */}
          <div className="flex items-end gap-2">
            <img src="/JU_logo.png" alt="" className="w-7 h-7 object-contain opacity-80" />
            <div>
              <svg viewBox="0 0 130 30" className="w-28 h-6 text-[#1e3a8a]" fill="none">
                <path
                  d="M6 22 C16 8, 22 25, 32 13 C40 22, 52 9, 64 19 C76 12, 92 24, 118 17"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
              </svg>
              <p className="text-[11px] font-bold text-slate-950">Verified by:</p>
            </div>
          </div>

          {/* Center QR Seal */}
          {code && (
            <div className="flex flex-col items-center gap-0.5">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt={`Verify ${code}`}
                  className="w-14 h-14 border border-slate-300 bg-white p-0.5"
                />
              )}
              <span className="font-mono text-[8.5px] font-bold text-slate-700">{code}</span>
            </div>
          )}

          {/* Controller of Examinations */}
          <div className="flex items-end gap-2 text-center">
            <img src="/JU_logo.png" alt="" className="w-8 h-8 object-contain opacity-85" />
            <div>
              <svg viewBox="0 0 160 32" className="w-36 h-7 mx-auto text-[#1e3a8a]" fill="none">
                <path
                  d="M12 18 C22 7, 30 24, 42 12 C52 22, 64 11, 76 18 C88 14, 100 18, 108 29 L118 10 C128 16, 140 13, 152 15"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
              </svg>
              <p className="text-[10.5px] font-bold text-slate-950 leading-tight">
                Controller of Examinations
              </p>
              <p className="text-[10px] font-bold text-slate-900 leading-tight">
                Jahangirnagar University
              </p>
            </div>
          </div>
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
