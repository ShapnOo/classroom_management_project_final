import StudentAnnouncements from "@/components/dashboard/student/StudentAnnouncements";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Announcements | Student Portal",
  description: "View all university notices, batch circulars, and course announcements",
};

export default function StudentAnnouncementsPage() {
  return <StudentAnnouncements />;
}
