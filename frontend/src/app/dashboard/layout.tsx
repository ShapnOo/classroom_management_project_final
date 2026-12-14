import { Metadata } from "next";
import Sidebar from "@/components/dashboard/Sidebar";
import Topbar from "@/components/dashboard/Topbar";
import ClientProviders from "@/components/dashboard/ClientProviders";

export const metadata: Metadata = {
  title: "Dashboard | Classroom Management",
  description: "Manage your institution efficiently.",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClientProviders>
      <div className="flex h-screen max-h-screen bg-slate-50 overflow-hidden text-brand-dark print:block print:h-auto print:max-h-none print:overflow-visible print:bg-white">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0 h-screen max-h-screen overflow-hidden print:block print:h-auto print:max-h-none print:overflow-visible">
          <Topbar />
          <main className="flex-1 overflow-y-auto p-4 md:p-6 overscroll-contain custom-scrollbar print:overflow-visible print:p-0 print:h-auto">
            {children}
          </main>
        </div>
      </div>
    </ClientProviders>
  );
}
