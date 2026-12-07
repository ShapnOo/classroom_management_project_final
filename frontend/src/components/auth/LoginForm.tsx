"use client";

import { useState, useEffect } from "react";
import {
  GraduationCap,
  Mail,
  Lock,
  AlertCircle,
  Loader2,
  ShieldCheck,
  ArrowLeft,
  Eye,
  EyeOff,
  Building2,
  UserCheck,
  RotateCw,
  Move,
  RotateCcw,
  Sparkles,
  Check,
  KeyRound,
} from "lucide-react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useDragControls,
} from "framer-motion";
import { useRouter } from "next/navigation";
import { api, authStorage } from "@/lib/api";
import type { LoginRoleTheme } from "./Interactive3DOrbitalCanvas";

const demoCredentials: Record<
  LoginRoleTheme,
  { email: string; password: string; roleLabel: string; desc: string; accent: string }
> = {
  Admin: {
    email: "admin@edu",
    password: "admin123",
    roleLabel: "Super Administrator",
    desc: "Institutional Administration & Central Verification",
    accent: "from-emerald-400 via-teal-400 to-indigo-400",
  },
  Teacher: {
    email: "sam@juniv.edu",
    password: "teacher123",
    roleLabel: "Faculty Professor",
    desc: "Lecture Slides, Course Schedules & Grading",
    accent: "from-teal-400 via-cyan-400 to-sky-400",
  },
  Student: {
    email: "fa25a1@edu",
    password: "student123",
    roleLabel: "Enrolled Student",
    desc: "Academic Transcripts, LMS & Course Materials",
    accent: "from-sky-400 via-indigo-400 to-violet-400",
  },
};

const PUBLIC_WEB_URL = process.env.NEXT_PUBLIC_PUBLICWEB_URL || "http://localhost:3001";

interface LoginFormProps {
  selectedRole?: LoginRoleTheme;
  onRoleChange?: (role: LoginRoleTheme) => void;
  pointerX?: number;
  pointerY?: number;
  paused?: boolean;
}

export default function LoginForm({
  selectedRole,
  onRoleChange,
  pointerX = 0,
  pointerY = 0,
  paused = false,
}: LoginFormProps) {
  const [internalRole, setInternalRole] = useState<LoginRoleTheme>("Admin");
  const role = selectedRole ?? internalRole;
  const [email, setEmail] = useState(demoCredentials.Admin.email);
  const [password, setPassword] = useState(demoCredentials.Admin.password);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // 3D spatial state
  const [isFlipped, setIsFlipped] = useState(false);
  const [isTypingFocused, setIsTypingFocused] = useState(false);
  const [dragResetKey, setDragResetKey] = useState(0);
  const [wasMoved, setWasMoved] = useState(false);

  const router = useRouter();
  const dragControls = useDragControls();

  const springCfg = { stiffness: 170, damping: 24, mass: 0.65 };
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  // Gentle 3D tilt (dampens near 0 when actively focused on typing inputs)
  const rotateY = useSpring(
    useTransform(rawX, [-1, 1], isTypingFocused ? [-2.5, 2.5] : [-8, 8]),
    springCfg
  );
  const rotateX = useSpring(
    useTransform(rawY, [-1, 1], isTypingFocused ? [2, -2] : [6.5, -6.5]),
    springCfg
  );
  const glareX = useSpring(useTransform(rawX, [-1, 1], [15, 85]), springCfg);
  const glareY = useSpring(useTransform(rawY, [-1, 1], [15, 85]), springCfg);

  const glareBg = useTransform([glareX, glareY], ([gx, gy]) =>
    role === "Admin"
      ? `radial-gradient(circle at ${gx}% ${gy}%, rgba(52,211,153,0.16), transparent 55%)`
      : role === "Teacher"
      ? `radial-gradient(circle at ${gx}% ${gy}%, rgba(45,212,191,0.16), transparent 55%)`
      : `radial-gradient(circle at ${gx}% ${gy}%, rgba(56,189,248,0.18), transparent 55%)`
  );

  useEffect(() => {
    if (paused) {
      rawX.set(0);
      rawY.set(0);
      return;
    }
    rawX.set(pointerX);
    rawY.set(pointerY);
  }, [pointerX, pointerY, paused, rawX, rawY]);

  useEffect(() => {
    const user = authStorage.getUser();
    const token = authStorage.getToken();
    if (token && user && user.role) {
      const userRole = user.role.toLowerCase();
      const targetPath =
        userRole === "admin"
          ? "/dashboard/admin"
          : userRole === "teacher"
          ? "/dashboard/teacher"
          : "/dashboard/student";
      router.replace(targetPath);
    }
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await api.login({ email: email.trim(), password });

      const userRole = result.user?.role?.toLowerCase() || role.toLowerCase();
      const targetPath =
        userRole === "admin"
          ? "/dashboard/admin"
          : userRole === "teacher"
          ? "/dashboard/teacher"
          : "/dashboard/student";

      window.location.href = targetPath;
    } catch (err: any) {
      setError(err.message || "Failed to authenticate. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectRole = (nextRole: LoginRoleTheme) => {
    if (onRoleChange) onRoleChange(nextRole);
    else setInternalRole(nextRole);
    setEmail(demoCredentials[nextRole].email);
    setPassword(demoCredentials[nextRole].password);
    setError("");
  };

  return (
    <motion.div
      initial={paused ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55 }}
      className="flex flex-col justify-center items-center w-full max-w-md mx-auto py-4 px-2 sm:px-4"
      style={{ perspective: "1400px" }}
    >
      {/* ── 3D Floating Institutional Crest Header ── */}
      <motion.div
        style={{
          rotateX: paused ? 0 : rotateX,
          rotateY: paused ? 0 : rotateY,
          transformStyle: "preserve-3d",
        }}
        className="flex flex-col items-center mb-5 text-center"
      >
        <motion.a
          href={PUBLIC_WEB_URL}
          whileHover={paused ? undefined : { scale: 1.07, rotateZ: -3 }}
          whileTap={{ scale: 0.96 }}
          style={{ transform: "translateZ(36px)" }}
          className="relative w-16 h-16 rounded-2xl p-1.5 mb-3 bg-white shadow-[0_18px_45px_-8px_rgba(16,185,129,0.55)] border border-white/80 flex items-center justify-center transition-shadow"
          title="Return to JU Central Public Portal"
        >
          <img
            src="/JU_logo.png"
            alt="Jahangirnagar University"
            className="w-12 h-12 object-contain"
          />
          <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#040c16] flex items-center justify-center">
            {!paused && <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
          </span>
        </motion.a>

        <span
          style={{ transform: "translateZ(24px)" }}
          className="text-[11px] font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-400/30 px-3 py-1 rounded-full mb-2 inline-flex items-center gap-1.5 backdrop-blur-md shadow-inner"
        >
          <Building2 className="w-3 h-3 text-emerald-400" />
          <span>Jahangirnagar University • Dept. of CSE</span>
        </span>

        <h1
          style={{ transform: "translateZ(28px)" }}
          className="text-xl sm:text-2xl font-extrabold text-white tracking-tight"
        >
          Academic &amp; Classroom Portal
        </h1>
        <p className="text-xs text-slate-300/90 mt-1">
          Secure Single Sign-On • 2026 Spatial Identity Vault
        </p>
      </motion.div>

      {/* ── Interactive 3D Liquid-Glass Movable & Flippable Auth Card ── */}
      <div className="w-full" style={{ perspective: "1500px" }}>
        <motion.div
          key={`auth-card-${dragResetKey}`}
          drag={!paused}
          dragControls={dragControls}
          dragListener={false}
          dragMomentum={false}
          dragElastic={0.14}
          onDragStart={() => setWasMoved(true)}
          whileDrag={{ scale: 1.02, zIndex: 50 }}
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={{ rotateY: { type: "spring", stiffness: 170, damping: 22 } }}
          style={{
            rotateX: paused || isFlipped ? 0 : rotateX,
            rotateY: paused || isFlipped ? (isFlipped ? 180 : 0) : rotateY,
            transformStyle: "preserve-3d",
          }}
          className="relative w-full"
        >
          {/* ── FRONT FACE: LIQUID-GLASS SIGN IN VAULT ── */}
          <div
            style={{
              backfaceVisibility: "hidden",
              transformStyle: "preserve-3d",
            }}
            className="relative w-full rounded-3xl p-[1px] bg-gradient-to-b from-white/35 via-white/15 to-emerald-400/30 shadow-[0_32px_90px_-14px_rgba(0,0,0,0.9)]"
          >
            <div className="relative w-full bg-slate-950/75 backdrop-blur-2xl rounded-[23px] overflow-hidden">
              {/* Pointer Dynamic Refraction Glare */}
              <motion.div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{ background: glareBg }}
              />
              {/* Top Specular Edge */}
              <div
                className={`absolute top-0 inset-x-8 h-[1.5px] bg-gradient-to-r from-transparent ${
                  role === "Admin"
                    ? "via-emerald-400"
                    : role === "Teacher"
                    ? "via-teal-400"
                    : "via-sky-400"
                } to-transparent`}
              />

              {/* Interactive Top 3D Window Bar (Drag Handle + Flip + Reset) */}
              <div
                onPointerDown={(e) => {
                  if (!paused) dragControls.start(e);
                }}
                className="relative z-20 px-5 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing select-none"
              >
                <div className="flex items-center gap-2 text-[10px] font-mono text-slate-300">
                  <Move className="w-3 h-3 text-emerald-400" />
                  <span>3D Spatial Vault • Drag</span>
                </div>

                <div
                  className="flex items-center gap-1.5"
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  {wasMoved && (
                    <button
                      type="button"
                      onClick={() => {
                        setDragResetKey((k) => k + 1);
                        setWasMoved(false);
                      }}
                      className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-slate-200 inline-flex items-center gap-1 cursor-pointer transition-colors"
                      title="Reset card position"
                    >
                      <RotateCcw className="w-2.5 h-2.5" /> Reset
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsFlipped(true)}
                    className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                    title="Flip card 180° for demo accounts"
                  >
                    <RotateCw className="w-2.5 h-2.5" /> Demo Vault
                  </button>
                </div>
              </div>

              {/* Card Form Body */}
              <div
                className="relative z-10 p-6 sm:p-7 space-y-5"
                style={{ transformStyle: "preserve-3d" }}
              >
                {/* Role Switcher */}
                <div className="space-y-2" style={{ transform: "translateZ(22px)" }}>
                  <div className="flex p-1 bg-white/[0.06] rounded-2xl relative border border-white/10 shadow-inner">
                    {(["Admin", "Teacher", "Student"] as const).map((r) => {
                      const isSelected = role === r;
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => handleSelectRole(r)}
                          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-colors relative z-10 cursor-pointer ${
                            isSelected ? "text-slate-950" : "text-slate-300 hover:text-white"
                          }`}
                        >
                          {isSelected && (
                            <motion.div
                              layoutId="activeRoleIndicator"
                              className="absolute inset-0 bg-gradient-to-r from-white to-slate-100 rounded-xl shadow-[0_6px_18px_-4px_rgba(255,255,255,0.45)]"
                              transition={{ type: "spring", stiffness: 420, damping: 30 }}
                            />
                          )}
                          <span className="relative z-20 flex items-center justify-center gap-1.5">
                            {r === "Admin" && (
                              <ShieldCheck
                                className={`w-3.5 h-3.5 ${
                                  isSelected ? "text-emerald-600" : "text-emerald-400"
                                }`}
                              />
                            )}
                            {r === "Teacher" && (
                              <GraduationCap
                                className={`w-3.5 h-3.5 ${
                                  isSelected ? "text-teal-600" : "text-teal-400"
                                }`}
                              />
                            )}
                            {r === "Student" && (
                              <UserCheck
                                className={`w-3.5 h-3.5 ${
                                  isSelected ? "text-sky-600" : "text-sky-400"
                                }`}
                              />
                            )}
                            <span>{r}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="text-center px-1">
                    <span className="text-[11px] font-medium text-slate-400">
                      {demoCredentials[role].desc}
                    </span>
                  </div>
                </div>

                {/* Error Alert */}
                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, y: -5 }}
                      animate={{ opacity: 1, height: "auto", y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      className="p-3 bg-rose-500/15 border border-rose-400/35 rounded-xl flex items-start gap-2.5 text-rose-200 text-xs"
                    >
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-400" />
                      <p className="leading-snug">{error}</p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Accessible Sign-in Form */}
                <form
                  onSubmit={handleLogin}
                  onFocusCapture={() => setIsTypingFocused(true)}
                  onBlurCapture={() => setIsTypingFocused(false)}
                  className="space-y-4"
                  style={{ transform: "translateZ(18px)" }}
                >
                  {/* Email Well */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="login-email" className="text-xs font-bold text-slate-200">
                        Official Institutional Email
                      </label>
                      <span className="text-[10px] font-mono text-slate-400">
                        {demoCredentials[role].email}
                      </span>
                    </div>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <Mail className="h-4 w-4 text-slate-400 group-focus-within:text-emerald-400 transition-colors" />
                      </div>
                      <input
                        id="login-email"
                        name="email"
                        type="email"
                        autoComplete="username"
                        spellCheck={false}
                        enterKeyHint="next"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@edu"
                        className="w-full pl-10 pr-4 py-2.5 bg-white/[0.06] border border-white/15 focus:border-emerald-400/70 focus:bg-white/[0.1] rounded-xl text-xs font-medium text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20 transition-all shadow-inner"
                        required
                      />
                    </div>
                  </div>

                  {/* Password Well */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="login-password" className="text-xs font-bold text-slate-200">
                        Account Password
                      </label>
                      <span className="text-[10px] font-mono text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-400/25 font-semibold">
                        Demo: {demoCredentials[role].password}
                      </span>
                    </div>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <Lock className="h-4 w-4 text-slate-400 group-focus-within:text-emerald-400 transition-colors" />
                      </div>
                      <input
                        id="login-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        enterKeyHint="done"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-10 py-2.5 bg-white/[0.06] border border-white/15 focus:border-emerald-400/70 focus:bg-white/[0.1] rounded-xl text-xs font-medium text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20 transition-all font-mono shadow-inner"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Tactile 3D Submit Button */}
                  <motion.button
                    whileHover={paused ? undefined : { scale: 1.015, y: -1 }}
                    whileTap={{ scale: 0.985, y: 1 }}
                    type="submit"
                    disabled={loading}
                    style={{ transform: "translateZ(26px)" }}
                    className="w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold py-3 rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-[0_14px_30px_-8px_rgba(16,185,129,0.55)] cursor-pointer disabled:opacity-70 mt-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                        <span>Authenticating Credentials...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4 text-slate-950" />
                        <span>Sign in as {demoCredentials[role].roleLabel}</span>
                      </>
                    )}
                  </motion.button>
                </form>

                {/* Onboarding & Portal Links */}
                <div className="pt-3 border-t border-white/10 space-y-2.5 text-center">
                  <a
                    href={`${PUBLIC_WEB_URL}/onboarding`}
                    className="w-full p-2.5 rounded-xl bg-white/[0.06] hover:bg-emerald-500/15 border border-white/15 hover:border-emerald-400/35 text-emerald-300 text-xs font-bold transition-all flex items-center justify-center gap-2 group cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-110 transition-transform" />
                    <span>Newly Admitted Candidate? Complete Onboarding &rarr;</span>
                  </a>

                  <div>
                    <a
                      href={PUBLIC_WEB_URL}
                      className="text-[11px] font-semibold text-slate-400 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-3 h-3" />
                      <span>Back to Jahangirnagar University Public Web Portal</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── BACK FACE (180° FLIPPED QUICK ACCESS VAULT) ── */}
          <div
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
              transformStyle: "preserve-3d",
            }}
            className="absolute inset-0 w-full rounded-3xl p-[1px] bg-gradient-to-b from-sky-400/40 via-white/15 to-indigo-400/30 shadow-[0_32px_90px_-14px_rgba(0,0,0,0.9)]"
          >
            <div className="w-full h-full bg-slate-950/90 backdrop-blur-2xl rounded-[23px] p-6 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-sky-400" />
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
                      Quick Credential Vault
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsFlipped(false)}
                    className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCw className="w-2.5 h-2.5" /> Back to Sign In
                  </button>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Select any sandboxed institutional role below to autofill credentials and preview its 3D workspace:
                </p>

                <div className="space-y-2.5">
                  {(["Admin", "Teacher", "Student"] as const).map((r) => {
                    const cred = demoCredentials[r];
                    const active = role === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          handleSelectRole(r);
                          setIsFlipped(false);
                        }}
                        className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          active
                            ? "bg-emerald-500/15 border-emerald-400/45"
                            : "bg-white/[0.04] border-white/10 hover:bg-white/[0.08]"
                        }`}
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold text-white">{r}</span>
                            <span className="text-[10px] text-slate-400 truncate">
                              • {cred.roleLabel}
                            </span>
                          </div>
                          <p className="text-[11px] font-mono text-emerald-300">
                            {cred.email} / {cred.password}
                          </p>
                        </div>
                        <span className="px-2 py-1 rounded-lg bg-white/10 text-white text-[10px] font-bold inline-flex items-center gap-1 shrink-0">
                          {active ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" /> Selected
                            </>
                          ) : (
                            "Use"
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsFlipped(false)}
                className="w-full py-2.5 rounded-xl bg-white text-slate-950 hover:bg-emerald-300 font-extrabold text-xs transition-colors cursor-pointer"
              >
                Return to Sign-In Form
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Footer Attribution */}
      <p className="text-[11px] text-slate-400 mt-5 text-center leading-relaxed">
        Academic &amp; Classroom Management System • Developed by{" "}
        <strong className="text-slate-200">Tahmid Afsar Shapno</strong> (
        <a
          href="mailto:shapno.official@gmail.com"
          className="text-emerald-400 hover:underline font-medium"
        >
          shapno.official@gmail.com
        </a>
        )
      </p>
    </motion.div>
  );
}
