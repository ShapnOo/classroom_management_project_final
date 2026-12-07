import CalendarView from "@/components/dashboard/shared/CalendarView";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Calendar | Teacher Dashboard",
  description: "View your upcoming classes, tests, and assignment deadlines",
};

export default function TeacherCalendarPage() {
  return <CalendarView role="Teacher" />;
}
