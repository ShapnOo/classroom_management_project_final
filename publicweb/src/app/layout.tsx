import React from "react";
import type { Metadata } from "next";
import "./globals.css";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";

export const metadata: Metadata = {
  title: "Jahangirnagar University — Central Academic & Student Verification Portal",
  description:
    "Official Academic Portal, Admissions Directorate Verification, Faculties Directory, and Notice Board of Jahangirnagar University.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased scroll-smooth" suppressHydrationWarning>
      <body
        className="min-h-full flex flex-col font-sans bg-[#fafaf9] text-slate-900 selection:bg-emerald-100 selection:text-emerald-950"
        suppressHydrationWarning
      >
        <div className="scroll-progress-bar" aria-hidden="true" />
        <PublicNavbar />
        <main className="flex-1 w-full relative">{children}</main>
        <PublicFooter />
      </body>
    </html>
  );
}
