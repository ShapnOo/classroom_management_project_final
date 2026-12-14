"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, LogIn, Menu, X, ExternalLink } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const LMS_BASE_URL = process.env.NEXT_PUBLIC_LMS_URL || "http://localhost:3000";
const LMS_LOGIN_URL = `${LMS_BASE_URL}/auth/login`;
const LMS_VERIFY_URL = `${LMS_BASE_URL}/verify/transcript`;

export function PublicNavbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 bg-white/88 backdrop-blur-xl border-b border-slate-200/80 shadow-2xs transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18">
          {/* University Brand */}
          <Link href="/" className="flex items-center gap-3 group cursor-pointer shrink-0">
            <div className="w-10 h-10 shrink-0 rounded-xl p-1 bg-white border border-slate-200 shadow-xs group-hover:border-emerald-300 transition-colors">
              <img
                src="/JU_logo.png"
                alt="Jahangirnagar University Crest"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 group-hover:text-emerald-800 transition-colors whitespace-nowrap">
                Jahangirnagar University
              </span>
              <span className="text-[11px] text-slate-500 font-medium whitespace-nowrap">
                Savar, Dhaka • Est. 1970
              </span>
            </div>
          </Link>

          {/* Clean Academic Navigation */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-xs font-semibold">
            <Link
              href="/"
              aria-current={pathname === "/" ? "page" : undefined}
              className={`relative py-1 transition-colors whitespace-nowrap ${
                pathname === "/"
                  ? "text-emerald-800 font-bold after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-emerald-700"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Home
            </Link>
            <Link
              href="/#programs"
              className="text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
            >
              Programs
            </Link>
            <Link
              href="/#admissions"
              className="text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
            >
              Admissions
            </Link>
            <Link
              href="/#notices"
              className="text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
            >
              Notice Board
            </Link>
            <Link
              href="/#contact"
              className="text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
            >
              Contact
            </Link>
            <a
              href={LMS_VERIFY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-800 hover:text-emerald-950 font-bold transition-colors whitespace-nowrap"
            >
              Verify Transcript
            </a>
          </nav>

          {/* Primary Actions */}
          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
            <Link
              href="/onboarding"
              aria-current={pathname === "/onboarding" ? "page" : undefined}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold transition-colors shadow-xs cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Student Registration</span>
            </Link>

            <a
              href={LMS_LOGIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 rounded-xl text-xs font-semibold transition-colors shadow-2xs cursor-pointer whitespace-nowrap"
            >
              <span>LMS Login</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
          </div>

          {/* Mobile Menu Trigger */}
          <div className="flex md:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              className="p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-b border-slate-200 px-5 pt-3 pb-6 space-y-3 shadow-lg"
          >
            <nav aria-label="Mobile" className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
              <Link href="/" onClick={() => setMobileMenuOpen(false)} className="py-2 px-3 hover:bg-slate-50 rounded-lg">
                Home
              </Link>
              <Link href="/#programs" onClick={() => setMobileMenuOpen(false)} className="py-2 px-3 hover:bg-slate-50 rounded-lg">
                Programs
              </Link>
              <Link href="/#admissions" onClick={() => setMobileMenuOpen(false)} className="py-2 px-3 hover:bg-slate-50 rounded-lg">
                Admissions
              </Link>
              <Link href="/#notices" onClick={() => setMobileMenuOpen(false)} className="py-2 px-3 hover:bg-slate-50 rounded-lg">
                Notice Board
              </Link>
              <Link href="/#contact" onClick={() => setMobileMenuOpen(false)} className="py-2 px-3 hover:bg-slate-50 rounded-lg">
                Contact
              </Link>
              <a
                href={LMS_VERIFY_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 hover:bg-emerald-50 text-emerald-800 font-bold rounded-lg"
              >
                Verify Transcript (QR / No.)
              </a>
            </nav>

            <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
              <Link
                href="/onboarding"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center px-4 py-2.5 bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Student Registration</span>
              </Link>
              <a
                href={LMS_LOGIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full text-center px-4 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5 text-emerald-400" />
                <span>LMS Login</span>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
