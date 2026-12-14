"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import type { OfficialStudentDocumentInfo } from "./printHelper";

interface JUOfficialCertificateProps {
  student: OfficialStudentDocumentInfo;
}

const ARCHIVAL_PAPER_GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='grain'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23grain)' opacity='0.065'/%3E%3C/svg%3E")`;

export default function JUOfficialCertificate({ student }: JUOfficialCertificateProps) {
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

  const cgpaFormatted = Number(student.cgpa || 0).toFixed(2);
  const conferPeriod =
    student.publishedDate ||
    student.issueDate ||
    new Date().toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });

  return (
    <div className="w-full overflow-x-auto print:overflow-visible">
      <article
        aria-label="Jahangirnagar University Official Certificate"
        style={{
          backgroundColor: "#f4f1e6",
          backgroundImage:
            "radial-gradient(ellipse at 50% 42%, rgba(255,253,245,0.85) 0%, rgba(242,238,223,0.92) 62%, rgba(230,224,205,0.96) 100%)",
        }}
        className="relative mx-auto w-full min-w-[820px] max-w-[1060px] aspect-[1.64/1] text-[#1c1e22] border border-stone-300 shadow-[0_18px_45px_-14px_rgba(15,23,42,0.28)] px-14 py-10 sm:py-12 flex flex-col justify-between overflow-hidden select-text print:min-w-0 print:max-w-none print:w-full print:h-[164mm] print:aspect-auto print:border print:border-stone-300 print:shadow-none print:px-[16mm] print:py-[13mm] print-avoid-break"
      >
        {/* Archival Cotton Paper Fiber Overlay */}
        <div
          aria-hidden="true"
          style={{ backgroundImage: ARCHIVAL_PAPER_GRAIN }}
          className="pointer-events-none absolute inset-0 opacity-95 mix-blend-multiply"
        />

        {/* Subtle Inner Paper Depth Highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 shadow-[inset_0_0_64px_rgba(120,105,75,0.12)]"
        />

        {/* Large Centered Faint University Watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center z-0"
        >
          <img
            src="/JU_logo.png"
            alt=""
            className="w-[430px] h-[430px] object-contain opacity-[0.075] grayscale mix-blend-multiply"
          />
        </div>

        {/* Authentic JU Masthead: University Title -> Department */}
        <header className="relative z-10 text-center space-y-0.5">
          <h2 className="font-[family-name:var(--font-blackletter)] text-[34px] sm:text-[42px] leading-none tracking-[0.02em] text-[#1a1c20]">
            Jahangirnagar University
          </h2>
          <p className="font-[family-name:var(--font-garamond)] text-[15px] sm:text-[18px] font-medium tracking-wide text-[#272a30]">
            Department of Computer Science &amp; Engineering
          </p>
        </header>

        {/* Centered Crest Positioned Mid-Way Between Department & Citation */}
        <div className="relative z-10 flex justify-center">
          <img
            src="/JU_logo.png"
            alt="Jahangirnagar University Crest"
            className="w-24 h-24 sm:w-[108px] sm:h-[108px] object-contain opacity-95 mix-blend-multiply"
          />
        </div>

        {/* Central Engraved Citation matching JU Certificate Typography */}
        <section className="relative z-10 text-center font-[family-name:var(--font-garamond)] space-y-1">
          <p className="italic text-[16px] sm:text-[18px] text-[#2b2e35]">
            This is to certify that
          </p>

          <p className="font-[family-name:var(--font-chancery)] font-bold uppercase tracking-[0.06em] text-[22px] sm:text-[26px] text-[#17191d] py-0.5">
            {student.name || "Student Name"}
          </p>

          <p className="italic text-[16px] sm:text-[18px] text-[#2b2e35]">
            has successfully completed all requirements for
          </p>

          <p className="font-[family-name:var(--font-garamond)] font-bold text-[19px] sm:text-[22px] text-[#111317] tracking-tight px-6">
            {student.degreeName || "Bachelor of Science in Computer Science & Engineering"}
          </p>

          <p className="italic text-[16px] sm:text-[18px] text-[#2b2e35]">
            from this University in {conferPeriod}.
          </p>

          <p className="italic text-[16px] sm:text-[18px] text-[#1f2228] pt-0.5 whitespace-nowrap">
            The candidate secured a Cumulative Grade Point Average (CGPA) of{" "}
            <span className="not-italic font-bold">{cgpaFormatted}</span> on a scale of{" "}
            <span className="not-italic font-bold">4.00</span> (four).
          </p>
        </section>

        {/* Footer: Updated Sign1 & sign2 Signatures + Embossed Seal + Framed Verification QR Box */}
        <footer className="relative z-10 flex items-end justify-between gap-4 pt-0 pb-0">
          {/* Left Signatory (Sign1.png) */}
          <div className="w-52 text-center shrink-0">
            <div className="h-12 flex items-end justify-center -mb-1.5">
              <img
                src="/Sign1.png"
                alt="Pro Vice-Chancellor Signature"
                className="max-h-12 w-auto object-contain mix-blend-multiply"
              />
            </div>
            <div className="border-t border-slate-700/80 pt-1 text-[13px] font-bold text-[#1d2025] font-sans">
              Pro Vice-Chancellor
            </div>
          </div>

          {/* Center-Left Signatory (sign2.png) */}
          <div className="w-52 text-center shrink-0">
            <div className="h-12 flex items-end justify-center -mb-1.5">
              <img
                src="/sign2.png"
                alt="Controller of Examinations Signature"
                className="max-h-12 w-auto object-contain mix-blend-multiply"
              />
            </div>
            <div className="border-t border-slate-700/80 pt-1 text-[13px] font-bold text-[#1d2025] font-sans">
              Controller of Examinations
            </div>
          </div>

          {/* Framed Simple Verification Box matching Reference Image */}
          <div className="border border-slate-700/80 grid grid-cols-[1fr_74px] text-left shrink-0 max-w-[275px]">
            <div className="flex flex-col justify-between divide-y divide-slate-700/80 font-[family-name:var(--font-garamond)] leading-snug text-slate-900">
              <div className="px-2.5 py-1">
                <p className="uppercase tracking-wide text-[9.5px] text-slate-800">
                  Certificate ID
                </p>
                <p className="font-bold text-[10.5px] text-slate-950 tracking-tight break-all">
                  {code || student.rollNo || "JU-VERIFIED"}
                </p>
              </div>
              <div className="px-2.5 py-1">
                <p className="uppercase tracking-wide text-[9.5px] text-slate-800">
                  Verify Authenticity
                </p>
                <p className="text-[9.5px] text-slate-800">Scan QR code or visit</p>
                <p className="text-[9.5px] text-slate-900 truncate">
                  {verifyOrigin}/verify/transcript
                </p>
              </div>
            </div>

            <div className="border-l border-slate-700/80 p-1.5 flex items-center justify-center">
              <div className="relative w-15 h-15 flex items-center justify-center">
                {qrDataUrl ? (
                  <>
                    <img
                      src={qrDataUrl}
                      alt={`QR Verification ${code || student.rollNo}`}
                      className="w-full h-full object-contain mix-blend-multiply"
                    />
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <img
                        src="/JU_logo.png"
                        alt=""
                        className="w-3.5 h-3.5 object-contain opacity-65 grayscale bg-[#f4f1e6]/85 rounded-xs p-[1px]"
                      />
                    </div>
                  </>
                ) : (
                  <span className="text-[9px] text-slate-400 font-mono">QR</span>
                )}
              </div>
            </div>
          </div>
        </footer>
      </article>
    </div>
  );
}
