"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { ShieldCheck, Copy, Check, Download, ExternalLink, QrCode } from "lucide-react";

interface TranscriptVerificationBadgeProps {
  verificationCode?: string;
  studentName?: string;
  variant?: "card" | "inline";
}

export default function TranscriptVerificationBadge({
  verificationCode,
  studentName,
  variant = "card",
}: TranscriptVerificationBadgeProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const verifyPath = verificationCode
    ? `/verify/transcript/${encodeURIComponent(verificationCode)}`
    : "/verify/transcript";

  useEffect(() => {
    if (!verificationCode) {
      setQrDataUrl("");
      return;
    }

    let cancelled = false;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
    const fullUrl = `${origin}/verify/transcript/${encodeURIComponent(verificationCode)}`;

    QRCode.toDataURL(fullUrl, {
      width: 260,
      margin: 2,
      errorCorrectionLevel: "H",
      color: {
        dark: "#0c2340",
        light: "#ffffff",
      },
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
  }, [verificationCode]);

  if (!verificationCode) return null;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(verificationCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const qrBlock = (sizeClass: string) => (
    <div className="rounded-xl border border-[#0c2340]/20 bg-white shadow-xs overflow-hidden shrink-0">
      <div className="bg-[#0c2340] px-2 py-0.5 text-center border-b border-amber-400/70">
        <span className="text-[7.5px] font-bold uppercase tracking-[0.16em] text-amber-300">
          Scan To Verify
        </span>
      </div>
      <div className="p-1.5 flex items-center justify-center bg-white">
        <div className={`relative ${sizeClass}`}>
          {qrDataUrl ? (
            <>
              <img
                src={qrDataUrl}
                alt={`Verification QR code for ${studentName || verificationCode}`}
                className="w-full h-full object-contain rounded"
              />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-5 h-5 rounded-full bg-white p-0.5 shadow-2xs ring-1 ring-[#0c2340]/25 flex items-center justify-center">
                  <img src="/JU_logo.png" alt="" className="w-full h-full object-contain" />
                </div>
              </div>
            </>
          ) : (
            <QrCode className="w-full h-full p-3 text-slate-400" />
          )}
        </div>
      </div>
    </div>
  );

  if (variant === "inline") {
    return (
      <div className="border border-[#0c2340]/25 rounded-xl bg-gradient-to-r from-[#faf8f0] via-white to-[#f6f3e7] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {qrBlock("w-18 h-18")}
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#0c2340] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              Cryptographic Verification Seal (HMAC-SHA256)
            </p>
            <p className="text-[11px] text-slate-600 font-mono">
              Verification No: <strong className="text-[#0c2340] select-all">{verificationCode}</strong>
            </p>
            <p className="text-[10px] text-slate-500">
              Scan the QR code or enter the Verification Number at <span className="font-mono">/verify/transcript</span> to authenticate.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden shrink-0">
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied" : "Copy No."}
          </button>
          {qrDataUrl && (
            <a
              href={qrDataUrl}
              download={`transcript-qr-${verificationCode}.png`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Save QR
            </a>
          )}
          <Link
            href={verifyPath}
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0c2340] hover:bg-[#13355c] text-white text-[11px] font-bold transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Verify Record
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-[#faf8f0] via-white to-[#f6f3e7] rounded-xl border border-[#0c2340]/20 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs">
      <div className="flex items-center gap-4">
        {qrBlock("w-20 h-20")}

        <div className="space-y-1.5 min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0c2340] text-amber-300 text-[10px] font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3 h-3 text-emerald-300" /> Official Cryptographic Transcript Seal
          </div>
          <p className="text-xs text-slate-700 font-mono break-all">
            Verification No:{" "}
            <strong className="text-[#0c2340] font-bold select-all">{verificationCode}</strong>
          </p>
          <p className="text-[11px] text-slate-500">
            Verify by scanning this QR code or entering the Verification Number at the public verification portal.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 print:hidden shrink-0">
        <button
          type="button"
          onClick={handleCopyCode}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied!" : "Copy Number"}
        </button>

        {qrDataUrl && (
          <a
            href={qrDataUrl}
            download={`transcript-qr-${verificationCode}.png`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Download QR
          </a>
        )}

        <Link
          href={verifyPath}
          target="_blank"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0c2340] hover:bg-[#13355c] text-white text-xs font-bold transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" /> Verify Public Record
        </Link>
      </div>
    </div>
  );
}
