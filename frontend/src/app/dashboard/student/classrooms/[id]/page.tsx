import StudentClassroomDetail from "@/components/dashboard/student/StudentClassroomDetail";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Classroom Detail | Student Portal",
  description: "View class-wise academic timeline, syllabus continuity, materials, and assessments",
};

export default function StudentClassroomDetailPage() {
  return <StudentClassroomDetail />;
}
