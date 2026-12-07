import StudentSettings from "@/components/dashboard/student/StudentSettings";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Settings | Student Portal",
  description: "Change password, update contact info, and manage notification preferences",
};

export default function StudentSettingsPage() {
  return <StudentSettings />;
}
