import StudentCoursesRoadmap from "@/components/dashboard/student/StudentCoursesRoadmap";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Courses | Student Portal",
  description: "View semester-wise program curriculum roadmap, completed credits, and syllabus outlines",
};

export default function StudentCoursesPage() {
  return <StudentCoursesRoadmap />;
}
