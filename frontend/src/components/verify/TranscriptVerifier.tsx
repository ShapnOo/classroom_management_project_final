"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import jsQR from "jsqr";
import {
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  Award,
  QrCode,
  Camera,
  CameraOff,
  Upload,
  Hash,
  Search,
  Printer,
  ScrollText,
} from "lucide-react";
import { extractTranscriptCode, isValidTranscriptCodeFormat } from "@/lib/transcriptVerify";
import JUOfficialTranscript from "@/components/documents/JUOfficialTranscript";
import JUOfficialCertificate from "@/components/documents/JUOfficialCertificate";
import { printWithOrientation } from "@/components/documents/printHelper";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api";
const PUBLIC_WEB_URL = process.env.NEXT_PUBLIC_PUBLIC_WEB_URL || "http://localhost:3001";

type VerifyMethod = "number" | "qr";

interface TranscriptVerifierProps {
  initialCode?: string;
}

export default function TranscriptVerifier({ initialCode = "" }: TranscriptVerifierProps) {
  const codeInputId = useId();
  const codeHintId = useId();
  const codeErrorId = useId();
  const fileInputId = useId();

  const normalizedInitial = extractTranscriptCode(initialCode);
  const [method, setMethod] = useState<VerifyMethod>("number");
  const [docTab, setDocTab] = useState<"transcript" | "certificate">("transcript");
  const [codeInput, setCodeInput] = useState(normalizedInitial);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [hasBlurred, setHasBlurred] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [activeCode, setActiveCode] = useState(normalizedInitial);
  const [data, setData] = useState<any | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(normalizedInitial));
  const [statusAnnouncement, setStatusAnnouncement] = useState<string>("");

  // QR scanner states
  const [cameraActive, setCameraActive] = useState(false);
  const [qrStatusMsg, setQrStatusMsg] = useState<string | null>(null);
  const [qrErrorMsg, setQrErrorMsg] = useState<string | null>(null);

  const codeInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const verifyAgainstBackend = async (rawCode: string) => {
    const code = extractTranscriptCode(rawCode);
    if (!code) return;

    setLoading(true);
    setServerError(null);
    setActiveCode(code);
    setCodeInput(code);
    setStatusAnnouncement(`Verifying transcript code ${code}`);

    if (typeof window !== "undefined") {
      const targetUrl = `/verify/transcript/${encodeURIComponent(code)}`;
      if (window.location.pathname !== targetUrl) {
        window.history.replaceState(null, "", targetUrl);
      }
    }

    try {
      const res = await fetch(`${API_BASE_URL}/public/verify-transcript/${encodeURIComponent(code)}`);
      const json = await res.json();
      if (json.success && json.data?.verified) {
        setData(json.data);
        setServerError(null);
        setStatusAnnouncement(`Transcript verified for ${json.data.student?.name}`);
      } else {
        setData(null);
        const msg = json.error || json.message || "Transcript could not be verified.";
        setServerError(msg);
        setStatusAnnouncement(`Verification failed: ${msg}`);
      }
    } catch {
      setData(null);
      const msg = "Unable to reach verification server. Please ensure the backend service is running.";
      setServerError(msg);
      setStatusAnnouncement(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (normalizedInitial) {
      verifyAgainstBackend(normalizedInitial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalizedInitial]);

  const validateCodeField = (val: string): string | null => {
    const extracted = extractTranscriptCode(val);
    if (!extracted) {
      return "Enter the Verification Number printed on the student's transcript (SC-<ROLL_NO>-<SIGNATURE>).";
    }
    if (!isValidTranscriptCodeFormat(extracted)) {
      return "Format must begin with SC-<ROLL_NO>-<SIGNATURE>, or paste the full verification link.";
    }
    return null;
  };

  const handleNumberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHasInteracted(true);
    setHasBlurred(true);

    const err = validateCodeField(codeInput);
    if (err) {
      setValidationError(err);
      setStatusAnnouncement(err);
      codeInputRef.current?.focus();
      return;
    }

    setValidationError(null);
    verifyAgainstBackend(codeInput);
  };

  const handleDecodedQrPayload = (decodedPayload: string) => {
    const extracted = extractTranscriptCode(decodedPayload);
    if (!isValidTranscriptCodeFormat(extracted)) {
      setQrErrorMsg("The scanned QR code does not contain a valid Scholaris transcript verification seal.");
      return false;
    }

    stopCamera();
    setQrErrorMsg(null);
    setQrStatusMsg(`QR decoded: ${extracted}`);
    setValidationError(null);
    verifyAgainstBackend(extracted);
    return true;
  };

  const startCameraScanner = async () => {
    setQrErrorMsg(null);
    setQrStatusMsg(null);

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setQrErrorMsg("Live camera access is unavailable in this browser. Upload the QR image below instead.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);

      // Attach stream once <video> mounts
      requestAnimationFrame(() => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.play().catch(() => {});

        const scanFrame = () => {
          const v = videoRef.current;
          const c = canvasRef.current;
          if (!v || !c || !streamRef.current) return;

          if (v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0) {
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            const ctx = c.getContext("2d", { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(v, 0, 0, c.width, c.height);
              const imageData = ctx.getImageData(0, 0, c.width, c.height);
              const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: "dontInvert",
              });
              if (decoded?.data && handleDecodedQrPayload(decoded.data)) {
                return;
              }
            }
          }
          rafRef.current = requestAnimationFrame(scanFrame);
        };

        rafRef.current = requestAnimationFrame(scanFrame);
      });
    } catch {
      stopCamera();
      setQrErrorMsg("Camera permission was denied or no camera was detected. You can upload a QR image below instead.");
    }
  };

  const handleQrImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setQrErrorMsg(null);
    setQrStatusMsg("Decoding uploaded QR image...");

    try {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Invalid image"));
        img.src = objectUrl;
      });

      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext("2d");
      URL.revokeObjectURL(objectUrl);

      if (!ctx || !canvas.width || !canvas.height) {
        setQrStatusMsg(null);
        setQrErrorMsg("Could not read image dimensions. Please upload a PNG or JPG screenshot of the QR code.");
        return;
      }

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: "attemptBoth",
      });

      if (!decoded?.data) {
        setQrStatusMsg(null);
        setQrErrorMsg("No QR code detected in that image. Ensure the square QR pattern is clearly visible.");
        return;
      }

      handleDecodedQrPayload(decoded.data);
    } catch {
      setQrStatusMsg(null);
      setQrErrorMsg("Failed to decode the uploaded file. Please try a crisp PNG/JPG image.");
    }
  };

  const describedByIds = validationError ? `${codeHintId} ${codeErrorId}` : codeHintId;

  return (
    <div className="min-h-screen bg-slate-50 py-8 sm:py-10 px-4 print:bg-white print:p-0 print:min-h-0">
      {/* Polite screen-reader announcement region */}
      <div className="sr-only" aria-live="polite" role="status">
        {statusAnnouncement}
      </div>

      <div className={`${data ? "max-w-5xl" : "max-w-3xl"} mx-auto space-y-5 print:max-w-none print:space-y-0`}>
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <a
            href={PUBLIC_WEB_URL}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to University Portal
          </a>
          <div className="flex items-center gap-3">
            {activeCode && (
              <span className="text-[11px] font-mono text-slate-500">
                Active ID: <strong className="text-slate-700">{activeCode}</strong>
              </span>
            )}
            <Link
              href="/auth/login"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Portal Login →
            </Link>
          </div>
        </div>

        {/* Dual Verification Console (QR Code OR Verification Number) */}
        <section
          aria-labelledby="verifier-heading"
          className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4 print:hidden"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-emerald-700" />
              </div>
              <div>
                <h1 id="verifier-heading" className="text-base font-bold text-slate-900">
                  Official Transcript Verification Portal
                </h1>
                <p className="text-xs text-slate-500">
                  Verify using either the <strong>Verification Number</strong> or by <strong>Scanning / Uploading the QR Code</strong>.
                </p>
              </div>
            </div>

            {/* Method Toggle */}
            <div
              role="tablist"
              aria-label="Verification method"
              className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={method === "number"}
                onClick={() => {
                  stopCamera();
                  setMethod("number");
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  method === "number"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Hash className="w-3.5 h-3.5" /> Verification No.
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={method === "qr"}
                onClick={() => setMethod("qr")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  method === "qr"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <QrCode className="w-3.5 h-3.5" /> Scan / Upload QR
              </button>
            </div>
          </div>

          {method === "number" ? (
            <form onSubmit={handleNumberSubmit} noValidate className="space-y-2.5">
              <label
                htmlFor={codeInputId}
                className="block text-xs font-bold text-slate-800"
              >
                Transcript Verification Number <span aria-hidden="true" className="text-rose-600">*</span>
              </label>
              <p id={codeHintId} className="text-[11px] text-slate-500">
                Format: <span className="font-mono text-slate-700">SC-&lt;ROLL_NO&gt;-&lt;SIGNATURE&gt;</span> — copy it from the Student&apos;s Academic Performance or Admin Transcript seal, or paste the verification link.
              </p>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  ref={codeInputRef}
                  id={codeInputId}
                  name="verificationCode"
                  type="text"
                  required
                  value={codeInput}
                  onChange={(e) => {
                    const next = e.target.value;
                    setCodeInput(next);
                    setHasInteracted(true);
                    if (validationError && !validateCodeField(next)) {
                      setValidationError(null);
                    } else if (hasBlurred && validationError) {
                      setValidationError(validateCodeField(next));
                    }
                  }}
                  onBlur={() => {
                    setHasBlurred(true);
                    if (hasInteracted) {
                      setValidationError(validateCodeField(codeInput));
                    }
                  }}
                  placeholder="Enter Verification No. from transcript (SC-...)"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="search"
                  aria-invalid={validationError ? "true" : "false"}
                  aria-describedby={describedByIds}
                  className={`flex-1 min-h-11 px-3.5 py-2.5 rounded-xl border text-xs font-mono text-slate-900 bg-white focus:outline-2 focus:outline-offset-1 ${
                    validationError
                      ? "border-rose-500 bg-rose-50/40 focus:outline-rose-600"
                      : "border-slate-300 focus:outline-emerald-700"
                  }`}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-1.5 min-h-11 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white text-xs font-bold transition-colors shrink-0"
                >
                  <Search className="w-3.5 h-3.5" />
                  {loading ? "Verifying..." : "Verify Transcript"}
                </button>
              </div>

              {validationError && (
                <p id={codeErrorId} className="text-xs text-rose-700 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {validationError}
                </p>
              )}
            </form>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Camera Scan Card */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-emerald-700" /> Live Camera QR Scanner
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Point your device webcam or phone camera at the QR seal on the printed transcript.
                    </p>
                  </div>

                  {cameraActive ? (
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="inline-flex items-center justify-center gap-1.5 min-h-10 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
                    >
                      <CameraOff className="w-3.5 h-3.5" /> Stop Camera
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={startCameraScanner}
                      className="inline-flex items-center justify-center gap-1.5 min-h-10 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                    >
                      <Camera className="w-3.5 h-3.5" /> Start Camera Scan
                    </button>
                  )}
                </div>

                {/* Upload QR Image Card */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Upload className="w-4 h-4 text-emerald-700" /> Upload QR Code Image
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Upload a downloaded QR PNG or screenshot from the transcript to decode automatically.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor={fileInputId}
                      className="inline-flex w-full items-center justify-center gap-1.5 min-h-10 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold cursor-pointer transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" /> Choose QR Image (PNG / JPG)
                    </label>
                    <input
                      id={fileInputId}
                      type="file"
                      accept="image/*"
                      onChange={handleQrImageUpload}
                      className="sr-only"
                    />
                  </div>
                </div>
              </div>

              {cameraActive && (
                <div className="rounded-xl overflow-hidden border-2 border-emerald-500/40 bg-slate-950 relative max-w-md mx-auto">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full aspect-video object-cover"
                  />
                  <canvas ref={canvasRef} className="hidden" />
                  <div className="absolute inset-x-0 bottom-0 bg-slate-950/75 text-white text-[11px] py-1.5 px-3 text-center">
                    Align the transcript QR code inside the frame...
                  </div>
                </div>
              )}

              {qrStatusMsg && (
                <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" /> {qrStatusMsg}
                </p>
              )}

              {qrErrorMsg && (
                <p className="text-xs text-rose-700 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" /> {qrErrorMsg}
                </p>
              )}
            </div>
          )}
        </section>

        {/* Verification Output */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
            Verifying cryptographic transcript signature against PostgreSQL ledger...
          </div>
        ) : serverError ? (
          <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-3 shadow-xs">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
            <h2 className="text-base font-bold text-slate-900">Verification Failed</h2>
            <p className="text-xs text-slate-600 max-w-md mx-auto">{serverError}</p>
          </div>
        ) : data ? (
          <div className="space-y-4 print:space-y-0">
            {/* Verified Status & Document Switcher Banner (Hidden on Print) */}
            <div className="bg-emerald-950 text-white rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-4 shadow-sm print:hidden">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    <CheckCircle2 className="w-3 h-3" /> Authenticity Verified Against PostgreSQL Ledger
                  </span>
                  <h2 className="text-sm sm:text-base font-bold">
                    {data.student?.name} ({data.student?.rollNo}) • CGPA {Number(data.cgpa || 0).toFixed(2)} / 4.00
                  </h2>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex p-1 rounded-xl bg-white/10 border border-white/15">
                  <button
                    type="button"
                    onClick={() => setDocTab("transcript")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      docTab === "transcript"
                        ? "bg-white text-emerald-950"
                        : "text-emerald-100 hover:text-white"
                    }`}
                  >
                    <ScrollText className="w-3.5 h-3.5" /> Official Transcript
                  </button>
                  <button
                    type="button"
                    onClick={() => setDocTab("certificate")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      docTab === "certificate"
                        ? "bg-white text-emerald-950"
                        : "text-emerald-100 hover:text-white"
                    }`}
                  >
                    <Award className="w-3.5 h-3.5" /> Degree Certificate
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    printWithOrientation(docTab === "certificate" ? "landscape" : "portrait")
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {docTab === "certificate" ? "Print Certificate (Landscape)" : "Print Transcript (Portrait)"}
                </button>
              </div>
            </div>

            {docTab === "transcript" ? (
              <JUOfficialTranscript
                student={{
                  name: data.student?.name || "Student",
                  rollNo: data.student?.rollNo || "—",
                  degreeName:
                    data.student?.programName ||
                    "Bachelor of Science in Computer Science & Engineering",
                  sessionName: data.student?.batchName || "Academic Cohort",
                  registrationNo: `JU-CSE-${data.student?.rollNo || "001"}`,
                  cgpa: Number(data.cgpa || 0).toFixed(2),
                  completedCredits: Number(data.totalCreditsCompleted || 0),
                  requiredCredits: Math.max(Number(data.totalCreditsCompleted || 0), 140),
                  verificationCode: data.verificationCode,
                }}
                courses={(data.transcripts || []).map((t: any) => ({
                  courseCode: t.courseCode,
                  courseTitle: t.courseTitle,
                  credits: Number(t.credits || 3),
                  letterGrade: t.letterGrade || "F",
                  gradePoint: Number(t.gradePoint || 0),
                  semester: t.semester,
                }))}
              />
            ) : (
              <JUOfficialCertificate
                student={{
                  name: data.student?.name || "Student",
                  rollNo: data.student?.rollNo || "—",
                  degreeName:
                    data.student?.programName ||
                    "Bachelor of Science in Computer Science & Engineering",
                  sessionName: data.student?.batchName || "Academic Cohort",
                  registrationNo: `JU-CSE-${data.student?.rollNo || "001"}`,
                  cgpa: Number(data.cgpa || 0).toFixed(2),
                  completedCredits: Number(data.totalCreditsCompleted || 0),
                  verificationCode: data.verificationCode,
                }}
              />
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-2 text-xs text-slate-500">
            <QrCode className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="font-semibold text-slate-700">Ready to Verify Official Transcripts</p>
            <p className="max-w-md mx-auto">
              Enter a transcript Verification Number above or switch to <strong>Scan / Upload QR</strong> to authenticate a student&apos;s academic record.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
