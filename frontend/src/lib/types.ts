// ─── Core Entities ─────────────────────────────────────────────────────────

export type Session = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: "Active" | "Upcoming" | "Completed";
};

export type Department = {
  id: string;
  programId?: string;
  programName?: string;
  programCode?: string;
  name: string;
  code: string;
};

export type Program = {
  id: string;
  departmentId?: string;
  name: string;
  code: string;
  duration: string;
  departmentCount?: number;
  departments?: { id: string; name: string; code: string }[];
};

export type BatchCourse = {
  courseId: string;
  semester: number;
};

export type Batch = {
  id: string;
  code: string;
  name: string;
  programId: string;
  sessionId: string;
  section: string;
  status: "Active" | "Upcoming" | "Completed";
  semesterCount?: number;
  batchCourses?: BatchCourse[];
};

export type StudentDocument = {
  id?: string;
  title: string;
  fileName: string;
  fileSize?: string;
  fileData?: string; // Base64
  fileUrl?: string;
  uploadedAt?: string;
};

export type Student = {
  id: string;
  rollNo: string;
  name: string;
  email: string;
  batchId: string;
  status?: string;
  phone?: string;
  documents?: StudentDocument[];
  verificationStatus?: string;
  fatherName?: string;
  motherName?: string;
  dob?: string;
  bloodGroup?: string;
  address?: string;
  emergencyContact?: string;
  nidBirthCert?: string;
  onboardedAt?: string;
  batchName?: string;
  batchCode?: string;
  programName?: string;
  profileInfo?: any;
};

export type Teacher = {
  id: string;
  name: string;
  email: string;
  departmentId: string;
  designation: string;
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "Super Admin" | "Staff";
};

export type AppSettings = {
  schoolName: string;
  logoBase64: string;
};

// ─── Academic Entities ─────────────────────────────────────────────────────

export type Course = {
  id: string;
  code: string;
  title: string;
  programId: string;
  credits: number;
  semester?: string;
};

export type SyllabusTopic = {
  id: string;
  courseId: string;
  programId?: string;
  batchId?: string;
  semester?: number;
  topic: string;
  week: number;
  subTopics: string[];
  teacherStatus: "pending" | "current" | "done"; // teacher marks progress
  adminStatus: "Published" | "Draft" | "Archived"; // admin controls visibility
  totalSlides?: number;
  completedSlides?: number;
  materialId?: string;
  materialTitle?: string;
  materialFileName?: string;
  startDate?: string;
  finishDate?: string;
};

/**
 * Classroom = Admin creates this to link:
 *   Course + Batch + Teacher + Room + Dates
 * Teacher sees classrooms assigned to them.
 */
export type Classroom = {
  id: string;
  courseId: string;
  batchId: string;
  teacherId: string;
  room: string;
  startDate: string;
  endDate: string;
  status: "ongoing" | "upcoming" | "completed";
  classesCompleted: number;
  totalClasses: number;
  colorIndex: number; // 0-5, maps to CLASSROOM_COLORS
  semester?: string;
};

export type ClassSchedule = {
  id: string;
  classroomId: string;
  day: string;
  startTime: string;
  endTime: string;
  room: string;
};

// ─── Teacher-Created Entities ───────────────────────────────────────────────

export type Assignment = {
  id: string;
  classroomId: string;
  title: string;
  description?: string;
  dueDate: string;
  totalMarks: number;
  status: "Active" | "Upcoming" | "Completed";
  submissions: number;
};

export type Test = {
  id: string;
  classroomId: string;
  title: string;
  description?: string;
  testDate: string;
  duration?: string; // e.g. "1h 30m"
  totalMarks: number;
  status: "Active" | "Upcoming" | "Completed";
  submissions: number;
};

/**
 * A single conducted class session.
 * Created when teacher starts a class and marks attendance.
 */
export type ClassSession = {
  id: string;
  classroomId: string;
  date: string;              // ISO date string
  topicCovered: string;      // which syllabus topic was taught
  notes?: string;
  duration: string;          // e.g. "1h 30m"
  conductedAt: string;       // timestamp
  slideSummary?: {
    materialId?: string;
    materialTitle?: string;
    slideNum?: number;
    totalSlides?: number;
  };
};

/** Attendance record for one student in one session */
export type AttendanceRecord = {
  id: string;
  sessionId: string;
  classroomId: string;
  studentId: string;
  status: "present" | "absent" | "late";
};

/** Marks/score for one student on an assignment or test */
export type GradeRecord = {
  id: string;
  classroomId: string;
  studentId: string;
  assignmentId?: string;
  testId?: string;
  obtainedMarks: number;
  totalMarks: number;
  remarks?: string;
};


// ─── Derived View Types ─────────────────────────────────────────────────────

/** Enriched classroom with all joined data for display */
export type ClassroomView = {
  classroom: Classroom;
  course: Course;
  batch: Batch;
  teacher: Teacher;
  session: Session;
  program: Program;
  schedules: ClassSchedule[];
  syllabusTopics: SyllabusTopic[];
  students: Student[];
  assignments: Assignment[];
  tests: Test[];
  // computed display
  scheduleLabel: string;
  progress: number;
  studentCount: number;
  colors: { color: string; light: string; text: string };
  semester: string;
};

// ─── Color Palette ──────────────────────────────────────────────────────────

export const CLASSROOM_COLORS = [
  { color: "bg-blue-500",    light: "bg-blue-50",    text: "text-blue-700"    },
  { color: "bg-emerald-500", light: "bg-emerald-50", text: "text-emerald-700" },
  { color: "bg-purple-500",  light: "bg-purple-50",  text: "text-purple-700"  },
  { color: "bg-amber-500",   light: "bg-amber-50",   text: "text-amber-700"   },
  { color: "bg-rose-500",    light: "bg-rose-50",    text: "text-rose-700"    },
  { color: "bg-teal-500",    light: "bg-teal-50",    text: "text-teal-700"    },
] as const;

// ─── Announcements ──────────────────────────────────────────────────────────

export type AnnouncementAudienceType = "Global" | "Program" | "Batch" | "Course";

export type AnnouncementAttachment = {
  name: string;
  type: string; // e.g. "application/pdf", "image/png"
  dataUrl: string; // Base64 string or blob URL
};

export type Announcement = {
  id: string;
  title: string;
  content: string;
  date: string;
  authorId: string;
  authorName: string;
  authorRole: "Admin" | "Teacher";
  audienceType: AnnouncementAudienceType;
  programId?: string;
  batchId?: string;
  courseId?: string;
  status: "Draft" | "Published";
  priority: "Normal" | "High";
  attachment?: AnnouncementAttachment;
};

// ─── Class Rescheduling & Teacher Slot Exchange ─────────────────────────────

export type ClassReschedule = {
  id: string;
  classroomId?: string;
  classroom_id?: string;
  scheduleId?: string;
  schedule_id?: string;
  courseTitle?: string;
  course_title?: string;
  courseCode?: string;
  course_code?: string;
  batchName?: string;
  batch_name?: string;
  requestType?: "Reschedule" | "Swap";
  type?: "reschedule" | "teacher_swap";
  requestedByTeacherId?: string;
  teacher_id?: string;
  requestedByTeacherName?: string;
  teacher_name?: string;
  targetTeacherId?: string;
  target_teacher_id?: string;
  targetTeacherName?: string;
  target_teacher_name?: string;
  targetClassroomId?: string;
  target_classroom_id?: string;
  originalDate?: string;
  original_date?: string;
  original_day?: string;
  originalTime?: string;
  original_start_time?: string;
  original_end_time?: string;
  room?: string;
  newDate?: string;
  target_date?: string;
  target_day?: string;
  newStartTime?: string;
  target_start_time?: string;
  newEndTime?: string;
  target_end_time?: string;
  newRoom?: string;
  target_room?: string;
  reason?: string;
  status: "Pending" | "Approved" | "Rejected" | "Cancelled" | "pending" | "approved" | "rejected" | "cancelled";
  createdAt?: string;
  created_at?: string;
};
