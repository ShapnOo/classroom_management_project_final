import CalendarView from "@/components/dashboard/shared/CalendarView";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Calendar | Student Dashboard",
  description: "View your class schedules, assignment deadlines, and upcoming class tests",
};

export default function StudentCalendarPage() {
  return <CalendarView role="Student" />;
}
