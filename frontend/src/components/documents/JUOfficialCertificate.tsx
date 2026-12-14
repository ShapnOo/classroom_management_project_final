"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import type { OfficialStudentDocumentInfo } from "./printHelper";

interface JUOfficialCertificateProps {
  student: OfficialStudentDocumentInfo;
}

export default function JUOfficialCertificate({ student }: JUOfficialCertificateProps) {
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
      width: 160,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#0f172a", light: "#fdfcf4" },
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

  const refCode =
    student.registrationNo || `JU-CSE-${student.rollNo || "2026-001"}`;
  const conferDate =
    student.publishedDate ||
    student.issueDate ||
    new Date().toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });

  return (
    <div className="w-full overflow-x-auto print:overflow-visible">
      <article
        aria-label="Jahangirnagar University Official Degree Certificate"
        className="relative mx-auto w-full min-w-[760px] max-w-[1040px] aspect-[1.414/1] bg-gradient-to-b from-[#fdfcf4] via-[#fbfae8] to-[#f2f4e2] text-slate-950 border border-slate-300 shadow-sm px-12 py-8 flex flex-col justify-between overflow-hidden select-text print:min-w-0 print:max-w-none print:w-full print:h-[188mm] print:aspect-auto print:border print:border-slate-300 print:shadow-none print:px-[16mm] print:py-[11mm] print-avoid-break"
      >
        {/* Subtle Parchment Security Inner Frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 border border-emerald-900/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 border border-amber-700/15"
        />

        {/* Centered Large Faint University Watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <img
            src="/JU_logo.png"
            alt=""
            className="w-[340px] h-[340px] object-contain opacity-[0.065] grayscale contrast-125"
          />
        </div>

        {/* Top Crest & Blackletter Title */}
        <header className="relative z-10 text-center space-y-1.5 pt-1">
          <div className="mx-auto w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center">
            <img
              src="/JU_logo.png"
              alt="Jahangirnagar University Crest"
              className="w-full h-full object-contain"
            />
          </div>

          <h2 className="font-[family-name:var(--font-blackletter)] text-[34px] sm:text-[44px] leading-none tracking-wide text-slate-950 pt-0.5">
            Jahangirnagar University
          </h2>

          <p className="font-[family-name:var(--font-garamond)] italic text-[14px] sm:text-[16px] text-slate-800 pt-0.5">
            Upon the recommendation of the Academic Council and by virtue of the authority vested in the Syndicate,
          </p>
        </header>

        {/* Central Conferral Citation */}
        <section className="relative z-10 text-center font-[family-name:var(--font-garamond)] space-y-2.5 my-auto py-2">
          <p className="text-[19px] sm:text-[22px] font-bold text-slate-950 font-sans tracking-tight">
            Jahangirnagar University
          </p>
          <p className="text-[16px] sm:text-[18px] text-slate-900 font-sans">
            has conferred upon
          </p>

          <div className="mx-auto max-w-xl border-b border-slate-800 pb-0.5 px-6">
            <p className="italic font-semibold text-[23px] sm:text-[27px] text-[#0f2447] leading-snug">
              {student.name || "Student Name"}
            </p>
          </div>

          <p className="text-[16px] sm:text-[18px] text-slate-900 font-sans pt-0.5">
            The degree of
          </p>

          <div className="mx-auto max-w-3xl border-b border-slate-800 pb-0.5 px-6">
            <p className="italic font-semibold text-[18px] sm:text-[22px] text-[#0f2447] leading-snug">
              {student.degreeName || "Bachelor of Science in Computer Science & Engineering"}
            </p>
          </div>

          <p className="text-[15px] sm:text-[17px] text-slate-900 font-sans pt-0.5">
            having all the rights, privileges and obligations pertaining thereto
          </p>

          <p className="text-[16px] sm:text-[18px] text-slate-900 font-sans">
            on{" "}
            <span className="font-[family-name:var(--font-garamond)] font-bold italic text-[19px] sm:text-[21px] text-[#0f2447] border-b border-slate-800 px-4 pb-0.5">
              {conferDate}
            </span>
            .
          </p>
        </section>

        {/* Bottom Metadata Row + Signatures + QR Seal */}
        <footer className="relative z-10 space-y-4 pb-1">
          <div className="grid grid-cols-3 items-baseline text-[12px] sm:text-[14px] text-slate-900 font-[family-name:var(--font-garamond)] px-2">
            <div className="text-left italic font-bold text-[#0f2447]">
              ID No: {student.rollNo || "—"}
            </div>
            <div className="text-center font-sans text-[13px] sm:text-[15px]">
              His/Her CGPA is{" "}
              <span className="font-[family-name:var(--font-garamond)] font-bold text-[16px] sm:text-[18px] text-[#0f2447] border-b border-slate-800 px-4">
                {Number(student.cgpa || 0).toFixed(2)}
              </span>{" "}
              on a scale of 4.00.
            </div>
            <div className="text-right italic font-bold text-[#0f2447] text-[11px] sm:text-[13px]">
              Ref: {refCode}
            </div>
          </div>

          <div className="flex items-end justify-between gap-4 px-2 pt-1">
            {/* Vice Chancellor */}
            <div className="w-52 text-center">
              <svg viewBox="0 0 180 42" className="w-36 h-8 mx-auto text-[#1e3a8a]" fill="none">
                <path
                  d="M14 30 C22 10, 30 34, 42 18 C48 28, 56 12, 66 24 C76 16, 86 28, 98 20 C110 24, 128 19, 152 22"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </svg>
              <div className="border-t border-slate-800 pt-1 font-[family-name:var(--font-garamond)] italic text-[14px] text-slate-900">
                Vice Chancellor
              </div>
            </div>

            {/* Compact Cryptographic QR Verification Seal */}
            {code && (
              <div className="flex flex-col items-center gap-0.5">
                {qrDataUrl && (
                  <img
                    src={qrDataUrl}
                    alt={`Verify ${code}`}
                    className="w-12 h-12 border border-slate-400/70 bg-white p-0.5"
                  />
                )}
                <span className="font-mono text-[8.5px] font-semibold text-slate-700 tracking-tight">
                  {code}
                </span>
              </div>
            )}

            {/* Controller of Examinations */}
            <div className="w-56 text-center">
              <svg viewBox="0 0 180 42" className="w-40 h-8 mx-auto text-[#1e3a8a]" fill="none">
                <path
                  d="M18 22 C28 10, 34 28, 44 16 C52 26, 62 15, 74 22 C88 18, 102 22, 114 34 L126 14 C138 20, 152 16, 164 19"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </svg>
              <div className="border-t border-slate-800 pt-1 font-[family-name:var(--font-garamond)] italic text-[14px] text-slate-900">
                Controller of Examinations
              </div>
            </div>
          </div>
        </footer>
      </article>
    </div>
  );
}
