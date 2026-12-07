import Link from "next/link";
import { ExternalLink, MapPin, Phone, Mail } from "lucide-react";

const LMS_LOGIN_URL = process.env.NEXT_PUBLIC_LMS_URL
  ? `${process.env.NEXT_PUBLIC_LMS_URL}/auth/login`
  : "http://localhost:3000/auth/login";

export function PublicFooter() {
  return (
    <footer className="relative z-10 bg-slate-950 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 text-xs">
        <div className="md:col-span-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl p-1 bg-white border border-slate-700 shrink-0">
              <img
                src="/JU_logo.png"
                alt="Jahangirnagar University"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <p className="font-extrabold text-sm text-white">Jahangirnagar University</p>
              <p className="text-[11px] text-emerald-400 font-medium">
                Central Admissions Directorate &amp; Academic Portal
              </p>
            </div>
          </div>
          <p className="text-slate-400 leading-relaxed max-w-sm">
            Established in 1970 as a residential public university in Savar, Dhaka, dedicated to academic excellence, interdisciplinary research, and transparent student services.
          </p>
        </div>

        <div className="md:col-span-3 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">Quick Links</h3>
          <ul className="space-y-2 text-slate-400">
            <li>
              <Link href="/" className="hover:text-white transition-colors">
                Home Overview
              </Link>
            </li>
            <li>
              <Link href="/#programs" className="hover:text-white transition-colors">
                Faculties &amp; Programs
              </Link>
            </li>
            <li>
              <Link href="/#notices" className="hover:text-white transition-colors">
                Official Notice Board
              </Link>
            </li>
            <li>
              <Link href="/onboarding" className="text-emerald-400 hover:text-emerald-300 font-semibold">
                Student Registration &amp; Onboarding
              </Link>
            </li>
            <li>
              <a
                href={LMS_LOGIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-white transition-colors"
              >
                <span>LMS Workspace Login</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </li>
          </ul>
        </div>

        <div className="md:col-span-4 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">Registrar &amp; Helpdesk</h3>
          <ul className="space-y-2 text-slate-400">
            <li className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>Registrar Building, Jahangirnagar University, Savar, Dhaka-1342</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>registrar@juniv.edu • admission@juniv.edu</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>+880-2-7791045-51 • Helpline: +880 1711-223344</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800/80 py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>&copy; {new Date().getFullYear()} Jahangirnagar University. All rights reserved.</span>
          <span>Academic &amp; Classroom Management System</span>
        </div>
      </div>
    </footer>
  );
}
