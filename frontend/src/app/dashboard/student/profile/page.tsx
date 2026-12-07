import StudentProfile from "@/components/dashboard/student/StudentProfile";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Profile | Student Portal",
  description: "View your digital university ID card, bio-data particulars, and verified documents",
};

export default function StudentProfilePage() {
  return <StudentProfile />;
}
