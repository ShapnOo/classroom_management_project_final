import type { Metadata } from "next";
import {
  Inter,
  UnifrakturMaguntia,
  EB_Garamond,
  Cormorant_Garamond,
  Merienda,
} from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const blackletter = UnifrakturMaguntia({
  weight: "400",
  variable: "--font-blackletter",
  subsets: ["latin"],
});

const garamond = EB_Garamond({
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-garamond",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  subsets: ["latin"],
});

const chancery = Merienda({
  weight: ["500", "600", "700"],
  variable: "--font-chancery",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Academic & Classroom Management System",
  description: "Academic & Classroom Management System - Developed by Tahmid Afsar Shapno (shapno.official@gmail.com)",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${blackletter.variable} ${garamond.variable} ${cormorant.variable} ${chancery.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col font-sans" suppressHydrationWarning>{children}</body>
    </html>
  );
}
