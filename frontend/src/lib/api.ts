/**
 * Scholaris API Client
 * Clean, structured, and decoupled service layer for communicating with Express + PostgreSQL backend.
 */

import type {
  Session, Department, Program, Batch, Student, Teacher,
  Course, SyllabusTopic, Classroom, ClassSchedule, Assignment, Test,
  ClassSession, AttendanceRecord, GradeRecord, Announcement, AdminUser, AppSettings,
  ClassReschedule
} from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api";
const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

export function resolveFileUrl(url?: string | null): string {
  if (!url || url.startsWith("#")) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:") || url.startsWith("blob:")) {
    return url;
  }
  return url.startsWith("/") ? `${API_ORIGIN}${url}` : `${API_ORIGIN}/${url}`;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data: T;
  meta?: Record<string, any>;
}

// ─── Token Management ────────────────────────────────────────────────────────

const TOKEN_KEY = "scholaris_token";
const USER_KEY = "scholaris_user";

export const authStorage = {
  getToken: (): string | null => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(TOKEN_KEY);
  },
  setToken: (token: string) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(TOKEN_KEY, token);
    }
  },
  getUser: (): any | null => {
    if (typeof window === "undefined") return null;
    const str = localStorage.getItem(USER_KEY);
    return str ? JSON.parse(str) : null;
  },
  setUser: (user: any) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
  },
  clear: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  },
};

// ─── Generic HTTP Fetcher with Automatic Bearer Token & Response Unwrapping ──

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = authStorage.getToken();

  const isFormData = typeof FormData !== "undefined" && options?.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options?.headers as Record<string, string>),
  };

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });

    const json = await res.json().catch(() => ({}));

    if (!res.ok || json.success === false) {
      const errorMessage = json.error || json.message || `HTTP error! status: ${res.status}`;
      throw new Error(errorMessage);
    }

    // Seamlessly unwrap standardized envelope { success: true, data: T } if present
    if (json && typeof json === "object" && "data" in json) {
      return json.data as T;
    }

    return json as T;
  } catch (err: any) {
    console.warn(`[API] Request failed for ${endpoint}:`, err.message);
    throw err;
  }
}

// ─── Data Transformers (PostgreSQL snake_case <-> Frontend camelCase) ────────

export const api = {
  // ── Auth & Session ──
  login: async (credentials: { email: string; password: string }) => {
    const data = await request<{ token: string; user: any }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
    if (data.token) {
      authStorage.setToken(data.token);
      authStorage.setUser(data.user);
    }
    return data;
  },
  getMe: () => request<{ user: any }>("/auth/me"),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ updated: boolean }>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  logout: async () => {
    try {
      await request("/auth/logout", { method: "POST" });
    } catch (err: any) {
      console.warn("[API] Logout network warning (clearing local session):", err?.message);
    } finally {
      authStorage.clear();
    }
  },

  // Health
  checkHealth: () => request<{ status: string; service: string }>("/health"),

  // Batch Promotion & Student Progression
  getPromotionQueue: () => request<any[]>("/admin/academic/promotion-queue"),
  getPromotionHistory: () => request<any[]>("/admin/academic/promotion-history"),
  getNonPromotedStudents: () => request<any[]>("/admin/academic/non-promoted-students"),
  reintegrateStudent: (payload: { studentId: string; targetBatchId: string; newStatus?: string }) =>
    request<any>("/admin/academic/reintegrate-student", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  submitImprovementMarks: (payload: { studentId: string; courseId?: string; marks: number; letterGrade?: string; remarks?: string }) =>
    request<any>("/admin/academic/submit-improvement-marks", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  executeBatchPromotion: (payload: { sourceBatchId: string; targetSemester: number; studentDecisions: Array<{ studentId: string; decision: string }> }) =>
    request<{ sourceBatchId: string; targetSemester: number; count: number }>("/admin/academic/batch-promotion", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // ── Settings ──
  getSettings: async (): Promise<AppSettings> => {
    const data = await request<{ schoolName: string; logoBase64: string }>("/admin/settings");
    return {
      schoolName: data.schoolName || "Jahangirnagar University",
      logoBase64: data.logoBase64 || "",
    };
  },
  updateSettings: async (settings: Partial<AppSettings>): Promise<AppSettings> => {
    return request<AppSettings>("/admin/settings", {
      method: "PUT",
      body: JSON.stringify(settings),
    });
  },

  // ── Departments ──
  getDepartments: async (): Promise<Department[]> => {
    const rows = await request<any[]>("/admin/academic/departments");
    return rows.map(r => ({
      id: r.id,
      programId: r.program_id,
      programName: r.program_name,
      programCode: r.program_code,
      name: r.name,
      code: r.code,
    }));
  },
  createDepartment: (data: Omit<Department, "id">) =>
    request<Department>("/admin/academic/departments", {
      method: "POST",
      body: JSON.stringify({
        programId: data.programId,
        name: data.name,
        code: data.code,
      }),
    }),
  updateDepartment: (id: string, data: Partial<Department>) =>
    request<Department>(`/admin/academic/departments/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        programId: data.programId,
        name: data.name,
        code: data.code,
      }),
    }),
  deleteDepartment: (id: string) =>
    request<{ message: string }>(`/admin/academic/departments/${id}`, { method: "DELETE" }),

  // ── Programs ──
  getPrograms: async (): Promise<Program[]> => {
    const rows = await request<any[]>("/admin/academic/programs");
    return rows.map(r => ({
      id: r.id,
      departmentId: r.department_id,
      name: r.name,
      code: r.code,
      duration: r.duration || "4 Years",
      departmentCount: r.department_count ? Number(r.department_count) : 0,
      departments: r.departments || [],
    }));
  },
  createProgram: (data: Omit<Program, "id">) =>
    request<Program>("/admin/academic/programs", { method: "POST", body: JSON.stringify(data) }),
  updateProgram: (id: string, data: Partial<Program>) =>
    request<Program>(`/admin/academic/programs/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteProgram: (id: string) =>
    request<{ message: string }>(`/admin/academic/programs/${id}`, { method: "DELETE" }),

  // ── Academic Sessions ──
  getSessions: async (): Promise<Session[]> => {
    const rows = await request<any[]>("/admin/academic/sessions");
    return rows.map(r => ({
      id: r.id,
      name: r.name,
      startDate: r.start_date ? r.start_date.split("T")[0] : "",
      endDate: r.end_date ? r.end_date.split("T")[0] : "",
      status: r.status,
    }));
  },
  createSession: (data: Omit<Session, "id">) =>
    request<Session>("/admin/academic/sessions", { method: "POST", body: JSON.stringify(data) }),
  updateSession: (id: string, data: Partial<Session>) =>
    request<Session>(`/admin/academic/sessions/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteSession: (id: string) =>
    request<{ message: string }>(`/admin/academic/sessions/${id}`, { method: "DELETE" }),

  // ── Batches ──
  getBatches: async (): Promise<Batch[]> => {
    const rows = await request<any[]>("/admin/academic/batches");
    return rows.map(r => ({
      id: r.id,
      code: r.code,
      name: r.name,
      programId: r.program_id,
      sessionId: r.session_id,
      section: r.section,
      status: r.status,
      semesterCount: r.semester_count || 8,
    }));
  },
  createBatch: (data: Omit<Batch, "id">) =>
    request<Batch>("/admin/academic/batches", { method: "POST", body: JSON.stringify(data) }),
  updateBatch: (id: string, data: Partial<Batch>) =>
    request<Batch>(`/admin/academic/batches/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteBatch: (id: string) =>
    request<{ message: string }>(`/admin/academic/batches/${id}`, { method: "DELETE" }),

  // ── Courses ──
  getCourses: async (): Promise<Course[]> => {
    const rows = await request<any[]>("/admin/academic/courses");
    return rows.map(r => ({
      id: r.id,
      code: r.code,
      title: r.title,
      programId: r.program_id,
      credits: Number(r.credits) || 3,
    }));
  },
  createCourse: (data: Omit<Course, "id">) =>
    request<Course>("/admin/academic/courses", { method: "POST", body: JSON.stringify(data) }),
  updateCourse: (id: string, data: Partial<Course>) =>
    request<Course>(`/admin/academic/courses/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteCourse: (id: string) =>
    request<{ message: string }>(`/admin/academic/courses/${id}`, { method: "DELETE" }),

  // ── Syllabus Topics ──
  getSyllabusTopics: async (): Promise<SyllabusTopic[]> => {
    const rows = await request<any[]>("/admin/academic/syllabus");
    return rows.map(r => ({
      id: r.id,
      courseId: r.course_id,
      topic: r.topic,
      week: Number(r.week) || 1,
      subTopics: r.sub_topics || [],
      teacherStatus: r.teacher_status || "pending",
      adminStatus: r.admin_status || "Published",
      totalSlides: Number(r.total_slides ?? r.totalSlides) || 0,
      completedSlides: Number(r.completed_slides ?? r.completedSlides) || 0,
      materialId: r.material_id || r.materialId || undefined,
      materialTitle: r.material_title || r.materialTitle || undefined,
      materialFileName: r.material_file_name || r.materialFileName || undefined,
    }));
  },
  createSyllabusTopic: async (data: Omit<SyllabusTopic, "id">): Promise<SyllabusTopic> => {
    const r = await request<any>("/admin/academic/syllabus", { method: "POST", body: JSON.stringify(data) });
    return {
      id: r.id,
      courseId: r.course_id || r.courseId,
      topic: r.topic,
      week: Number(r.week) || 1,
      subTopics: r.sub_topics || r.subTopics || [],
      teacherStatus: r.teacher_status || r.teacherStatus || "pending",
      adminStatus: r.admin_status || r.adminStatus || "Published",
      totalSlides: Number(r.total_slides ?? r.totalSlides) || 0,
      completedSlides: Number(r.completed_slides ?? r.completedSlides) || 0,
      materialId: r.material_id || r.materialId || undefined,
      materialTitle: r.material_title || r.materialTitle || undefined,
      materialFileName: r.material_file_name || r.materialFileName || undefined,
    };
  },
  updateSyllabusTopic: async (id: string, data: Partial<SyllabusTopic>): Promise<SyllabusTopic> => {
    const r = await request<any>(`/admin/academic/syllabus/${id}`, { method: "PUT", body: JSON.stringify(data) });
    return {
      id: r.id,
      courseId: r.course_id || r.courseId,
      topic: r.topic,
      week: Number(r.week) || 1,
      subTopics: r.sub_topics || r.subTopics || [],
      teacherStatus: r.teacher_status || r.teacherStatus || "pending",
      adminStatus: r.admin_status || r.adminStatus || "Published",
      totalSlides: Number(r.total_slides ?? r.totalSlides) || 0,
      completedSlides: Number(r.completed_slides ?? r.completedSlides) || 0,
      materialId: r.material_id || r.materialId || undefined,
      materialTitle: r.material_title || r.materialTitle || undefined,
      materialFileName: r.material_file_name || r.materialFileName || undefined,
    };
  },
  deleteSyllabusTopic: (id: string) =>
    request<{ message: string }>(`/admin/academic/syllabus/${id}`, { method: "DELETE" }),

  // ── Teachers ──
  getTeachers: async (): Promise<Teacher[]> => {
    const rows = await request<any[]>("/admin/users/teachers");
    return rows.map(r => ({
      id: r.id,
      name: r.name,
      email: r.email,
      departmentId: r.department_id || "",
      designation: r.designation || "Faculty",
    }));
  },
  createTeacher: (data: Omit<Teacher, "id">) =>
    request<Teacher>("/admin/users/teachers", { method: "POST", body: JSON.stringify(data) }),
  updateTeacher: (id: string, data: Partial<Teacher>) =>
    request<Teacher>(`/admin/users/teachers/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteTeacher: (id: string) =>
    request<{ message: string }>(`/admin/users/teachers/${id}`, { method: "DELETE" }),

  // ── Admins ──
  getAdmins: async (): Promise<AdminUser[]> => {
    const rows = await request<any[]>("/admin/users/admins");
    return rows.map(r => ({
      id: r.id,
      name: r.name,
      email: r.email,
      role: r.role || "Super Admin",
    }));
  },
  createAdmin: (data: Omit<AdminUser, "id">) =>
    request<AdminUser>("/admin/users/admins", { method: "POST", body: JSON.stringify(data) }),
  updateAdmin: (id: string, data: Partial<AdminUser>) =>
    request<AdminUser>(`/admin/users/admins/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteAdmin: (id: string) =>
    request<{ message: string }>(`/admin/users/admins/${id}`, { method: "DELETE" }),

  // ── Students ──
  getStudents: async (batchId?: string): Promise<Student[]> => {
    const url = batchId ? `/admin/users/students?batchId=${batchId}` : "/admin/users/students";
    const rows = await request<any[]>(url);
    return rows.map(r => ({
      id: r.id,
      rollNo: r.rollNo || r.roll_no || "",
      name: r.name,
      email: r.email,
      batchId: r.batchId || r.batch_id || "",
      phone: r.phone || "",
      status: r.status || "Active",
      verificationStatus: r.verificationStatus || r.verification_status || "Pending Verification",
      fatherName: r.fatherName || r.father_name || "",
      motherName: r.motherName || r.mother_name || "",
      dob: r.dob ? (typeof r.dob === "string" ? r.dob.split("T")[0] : "") : "",
      bloodGroup: r.bloodGroup || r.blood_group || "",
      address: r.address || "",
      emergencyContact: r.emergencyContact || r.emergency_contact || "",
      nidBirthCert: r.nidBirthCert || r.nid_birth_cert || "",
      onboardedAt: r.onboardedAt || r.onboarded_at || "",
      batchName: r.batchName || "",
      batchCode: r.batchCode || "",
      programName: r.programName || "",
      profileInfo: r.profileInfo || r.profile_info || {},
      documents: Array.isArray(r.documents)
        ? r.documents
        : typeof r.documents === "string"
        ? JSON.parse(r.documents)
        : [],
    }));
  },
  createStudent: (data: Omit<Student, "id">) =>
    request<Student>("/admin/users/students", { method: "POST", body: JSON.stringify(data) }),
  updateStudent: (id: string, data: Partial<Student>) =>
    request<Student>(`/admin/users/students/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteStudent: (id: string) =>
    request<{ message: string }>(`/admin/users/students/${id}`, { method: "DELETE" }),
  approveStudent: (id: string) =>
    request<{ message: string; student: any }>(`/admin/users/students/${id}/approve`, { method: "POST" }),
  rejectStudent: (id: string, reason?: string) =>
    request<{ message: string; student: any }>(`/admin/users/students/${id}/reject`, { method: "POST", body: JSON.stringify({ reason }) }),

  // ── Classrooms ──
  getClassrooms: async (): Promise<Classroom[]> => {
    const rows = await request<any[]>("/admin/classrooms");
    return rows.map(r => ({
      id: r.id,
      courseId: r.course_id,
      batchId: r.batch_id,
      teacherId: r.teacher_id,
      room: r.room,
      startDate: r.start_date ? r.start_date.split("T")[0] : "",
      endDate: r.end_date ? r.end_date.split("T")[0] : "",
      status: r.status,
      classesCompleted: Number(r.classes_completed) || 0,
      totalClasses: Number(r.total_classes) || 24,
      colorIndex: Number(r.color_index) || 0,
    }));
  },
  createClassroom: (data: Omit<Classroom, "id">) =>
    request<Classroom>("/admin/classrooms", { method: "POST", body: JSON.stringify(data) }),
  updateClassroom: (id: string, data: Partial<Classroom>) =>
    request<Classroom>(`/admin/classrooms/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteClassroom: (id: string) =>
    request<{ message: string }>(`/admin/classrooms/${id}`, { method: "DELETE" }),

  // ── Class Schedules ──
  getSchedules: async (): Promise<ClassSchedule[]> => {
    const rows = await request<any[]>("/admin/classrooms/schedules/all");
    return rows.map(r => ({
      id: r.id,
      classroomId: r.classroom_id,
      day: r.day,
      startTime: r.start_time,
      endTime: r.end_time,
      room: r.room,
    }));
  },
  createSchedule: (data: Omit<ClassSchedule, "id">) =>
    request<ClassSchedule>("/admin/classrooms/schedules", { method: "POST", body: JSON.stringify(data) }),
  updateSchedule: (id: string, data: Partial<ClassSchedule>) =>
    request<ClassSchedule>(`/admin/classrooms/schedules/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteSchedule: (id: string) =>
    request<{ message: string }>(`/admin/classrooms/schedules/${id}`, { method: "DELETE" }),

  // ── Assignments ──
  getAssignments: async (): Promise<Assignment[]> => {
    const rows = await request<any[]>("/admin/activities/assignments");
    return rows.map(r => ({
      id: r.id,
      classroomId: r.classroom_id,
      title: r.title,
      description: r.description || "",
      dueDate: r.due_date ? r.due_date.split("T")[0] : "",
      totalMarks: Number(r.total_marks) || 20,
      status: r.status,
      submissions: Number(r.submissions) || 0,
    }));
  },
  createAssignment: async (data: Omit<Assignment, "id">): Promise<Assignment> => {
    const r = await request<any>("/admin/activities/assignments", { method: "POST", body: JSON.stringify(data) });
    return {
      id: r.id,
      classroomId: r.classroom_id || data.classroomId,
      title: r.title || data.title,
      description: r.description || data.description || "",
      dueDate: r.due_date ? r.due_date.split("T")[0] : data.dueDate,
      totalMarks: Number(r.total_marks) || data.totalMarks,
      status: r.status || data.status,
      submissions: Number(r.submissions) || 0,
    };
  },
  updateAssignment: async (id: string, data: Partial<Assignment>): Promise<Assignment> => {
    const r = await request<any>(`/admin/activities/assignments/${id}`, { method: "PUT", body: JSON.stringify(data) });
    return {
      id: r.id || id,
      classroomId: r.classroom_id || data.classroomId || "",
      title: r.title || data.title || "",
      description: r.description || data.description || "",
      dueDate: r.due_date ? r.due_date.split("T")[0] : (data.dueDate || ""),
      totalMarks: Number(r.total_marks) || data.totalMarks || 20,
      status: r.status || data.status || "Active",
      submissions: Number(r.submissions) || data.submissions || 0,
    };
  },
  deleteAssignment: (id: string) =>
    request<{ message: string }>(`/admin/activities/assignments/${id}`, { method: "DELETE" }),
  getAssignmentSubmissions: async (assignmentId: string): Promise<any[]> => {
    try {
      const rows = await request<any[]>(`/admin/activities/assignments/${assignmentId}/submissions`);
      return Array.isArray(rows) ? rows : [];
    } catch {
      return [];
    }
  },

  // ── Tests ──
  getTests: async (): Promise<Test[]> => {
    const rows = await request<any[]>("/admin/activities/tests");
    return rows.map(r => ({
      id: r.id,
      classroomId: r.classroom_id,
      title: r.title,
      description: r.description || "",
      testDate: r.test_date ? r.test_date.split("T")[0] : "",
      duration: r.duration || "1h",
      totalMarks: Number(r.total_marks) || 25,
      status: r.status,
      submissions: Number(r.submissions) || 0,
    }));
  },
  createTest: async (data: Omit<Test, "id">): Promise<Test> => {
    const r = await request<any>("/admin/activities/tests", { method: "POST", body: JSON.stringify(data) });
    return {
      id: r.id,
      classroomId: r.classroom_id || data.classroomId,
      title: r.title || data.title,
      description: r.description || data.description || "",
      testDate: r.test_date ? r.test_date.split("T")[0] : data.testDate,
      duration: r.duration || data.duration,
      totalMarks: Number(r.total_marks) || data.totalMarks,
      status: r.status || data.status,
      submissions: Number(r.submissions) || 0,
    };
  },
  updateTest: async (id: string, data: Partial<Test>): Promise<Test> => {
    const r = await request<any>(`/admin/activities/tests/${id}`, { method: "PUT", body: JSON.stringify(data) });
    return {
      id: r.id || id,
      classroomId: r.classroom_id || data.classroomId || "",
      title: r.title || data.title || "",
      description: r.description || data.description || "",
      testDate: r.test_date ? r.test_date.split("T")[0] : (data.testDate || ""),
      duration: r.duration || data.duration || "1h",
      totalMarks: Number(r.total_marks) || data.totalMarks || 25,
      status: r.status || data.status || "Upcoming",
      submissions: Number(r.submissions) || data.submissions || 0,
    };
  },
  deleteTest: (id: string) =>
    request<{ message: string }>(`/admin/activities/tests/${id}`, { method: "DELETE" }),

  // ── Class Sessions ──
  getClassSessions: async (): Promise<ClassSession[]> => {
    const rows = await request<any[]>("/admin/activities/sessions");
    return rows.map(r => ({
      id: r.id,
      classroomId: r.classroom_id,
      date: r.date,
      topicCovered: r.topic_covered,
      notes: r.notes || "",
      duration: r.duration || "1h 30m",
      conductedAt: r.conducted_at || r.date,
    }));
  },
  createClassSession: async (data: Omit<ClassSession, "id"> & { id?: string }): Promise<ClassSession> => {
    const r = await request<any>("/admin/activities/sessions", { method: "POST", body: JSON.stringify(data) });
    return {
      id: r.id,
      classroomId: r.classroom_id || data.classroomId,
      date: r.date || data.date,
      topicCovered: r.topic_covered || data.topicCovered,
      notes: r.notes ?? data.notes ?? "",
      duration: r.duration || data.duration || "1h 30m",
      conductedAt: r.conducted_at || data.conductedAt || r.date,
    };
  },

  // ── Attendance Records ──
  getAttendanceRecords: async (): Promise<AttendanceRecord[]> => {
    const rows = await request<any[]>("/admin/activities/attendance");
    return rows.map(r => ({
      id: r.id,
      sessionId: r.session_id,
      classroomId: r.classroom_id,
      studentId: r.student_id,
      status: r.status,
    }));
  },
  saveAttendance: (records: { sessionId: string; classroomId: string; studentId: string; status: string }[]) =>
    request<{ message: string }>("/admin/activities/attendance", { method: "POST", body: JSON.stringify({ records }) }),

  // ── Grade Records ──
  getGradeRecords: async (): Promise<GradeRecord[]> => {
    const rows = await request<any[]>("/admin/activities/results");
    return rows.map(r => ({
      id: r.id,
      classroomId: r.classroom_id,
      studentId: r.student_id,
      assignmentId: r.assignment_id || undefined,
      testId: r.test_id || undefined,
      obtainedMarks: Number(r.obtained_marks),
      totalMarks: Number(r.total_marks),
      remarks: r.remarks || "",
    }));
  },
  saveGradeRecord: async (data: Omit<GradeRecord, "id">): Promise<GradeRecord> => {
    const r = await request<any>("/admin/activities/results", { method: "POST", body: JSON.stringify(data) });
    return {
      id: r.id,
      classroomId: r.classroom_id || data.classroomId,
      studentId: r.student_id || data.studentId,
      assignmentId: r.assignment_id || data.assignmentId,
      testId: r.test_id || data.testId,
      obtainedMarks: Number(r.obtained_marks) ?? data.obtainedMarks,
      totalMarks: Number(r.total_marks) ?? data.totalMarks,
      remarks: r.remarks || data.remarks || "",
    };
  },
  publishCourseEvaluation: (payload: {
    classroomId?: string;
    courseId?: string;
    semester?: string;
    evaluations: Array<{
      studentId: string;
      ctMark: number;
      assnMark: number;
      projMark: number;
      attMark: number;
      midtermMark: number;
      finalExamMark: number;
      totalScore: number;
      letterGrade: string;
      gradePoint: number;
    }>;
  }) =>
    request<{ savedCount: number; courseId: string; semester: string }>(
      "/admin/activities/evaluation/publish",
      { method: "POST", body: JSON.stringify(payload) }
    ),
  getClassroomEvaluationPolicy: (classroomId: string) =>
    request<{ classroomId: string; policy: any | null }>(`/teacher/classrooms/${classroomId}/policy`),
  saveClassroomEvaluationPolicy: (classroomId: string, policy: any) =>
    request<{ classroomId: string; policy: any }>(`/teacher/classrooms/${classroomId}/policy`, {
      method: "PUT",
      body: JSON.stringify({ policy }),
    }),
  getTeacherProfile: () =>
    request<{
      id: string;
      name: string;
      email: string;
      designation: string;
      departmentId: string | null;
      departmentName: string;
      departmentCode: string;
      phone: string;
      bio: string;
      classroomCount: number;
      studentCount: number;
      notificationPrefs: {
        emailNotifs: boolean;
        classAlerts: boolean;
        gradeAlerts: boolean;
      };
      createdAt?: string;
    }>("/teacher/profile"),
  updateTeacherProfile: (data: { phone?: string; bio?: string }) =>
    request<any>("/teacher/profile", { method: "PUT", body: JSON.stringify(data) }),
  updateTeacherSettings: (prefs: { emailNotifs: boolean; classAlerts: boolean; gradeAlerts: boolean }) =>
    request<{ notificationPrefs: { emailNotifs: boolean; classAlerts: boolean; gradeAlerts: boolean } }>(
      "/teacher/settings",
      { method: "PUT", body: JSON.stringify(prefs) }
    ),
  getTeacherAtRiskRadar: () =>
    request<{
      threshold: number;
      summary: { totalFlagged: number; criticalBelow60: number; warningBelow75: number; lowGradeCount: number };
      students: Array<{
        classroomId: string;
        courseId: string;
        batchId: string;
        courseCode: string;
        courseTitle: string;
        batchName: string;
        studentId: string;
        rollNo: string;
        studentName: string;
        totalSessions: number;
        attendedSessions: number;
        attendancePct: number;
        avgScorePct: number | null;
        severity: "critical" | "warning";
        reasons: string[];
      }>;
    }>("/teacher/at-risk"),
  generateCheckinPin: (classroomId: string, topic?: string, durationMinutes = 15) =>
    request<{ id: string; classroomId: string; sessionId: string; pinCode: string; topic: string; expiresAt: string }>(
      `/teacher/classrooms/${classroomId}/checkin-pin`,
      { method: "POST", body: JSON.stringify({ topic, durationMinutes }) }
    ),
  getTeacherLiveState: (classroomId: string) =>
    request<{
      activePin: { id: string; sessionId: string; pinCode: string; topic: string; expiresAt: string } | null;
      checkedInStudentIds: string[];
      activePoll: {
        id: string;
        question: string;
        options: Array<{ key: string; label: string }>;
        isActive: boolean;
        expiresAt: string;
        votes: { A: number; B: number; C: number; D: number; total: number };
      } | null;
    }>(`/teacher/classrooms/${classroomId}/live-state`),
  launchLivePoll: (classroomId: string, payload: { question: string; options: Array<{ key: string; label: string }>; durationSeconds?: number }) =>
    request<any>(`/teacher/classrooms/${classroomId}/poll`, { method: "POST", body: JSON.stringify(payload) }),
  closeLivePoll: (classroomId: string) =>
    request<{ closed: boolean }>(`/teacher/classrooms/${classroomId}/poll/close`, { method: "POST" }),
  getSlideAnnotations: (materialId: string) =>
    request<{ materialId: string; drawings: Record<number, any[]> }>(`/teacher/materials/${materialId}/annotations`),
  saveSlideAnnotations: (materialId: string, payload: { classroomId?: string; drawings: Record<number, any[]> }) =>
    request<any>(`/teacher/materials/${materialId}/annotations`, { method: "PUT", body: JSON.stringify(payload) }),
  getStudentClassroomLiveState: (classroomId: string) =>
    request<{
      checkinOpen: boolean;
      checkinTopic: string | null;
      checkinExpiresAt: string | null;
      alreadyCheckedIn: boolean;
      activePoll: {
        id: string;
        question: string;
        options: Array<{ key: string; label: string }>;
        expiresAt: string;
        myVote: string | null;
        votes: { A: number; B: number; C: number; D: number; total: number };
      } | null;
      liveSlide: {
        materialId: string;
        materialTitle: string;
        lastSlide: number;
        totalSlides: number;
        updatedAt: string;
      } | null;
    }>(`/student/classrooms/${classroomId}/live`),
  studentPinCheckin: (classroomId: string, pinCode: string) =>
    request<{ checkedIn: boolean; sessionId: string; topic: string; status: string }>(
      `/student/classrooms/${classroomId}/checkin`,
      { method: "POST", body: JSON.stringify({ pinCode }) }
    ),
  submitStudentPollVote: (pollId: string, optionKey: "A" | "B" | "C" | "D") =>
    request<{ pollId: string; optionKey: string }>(`/student/polls/${pollId}/vote`, {
      method: "POST",
      body: JSON.stringify({ optionKey }),
    }),

  // ── Announcements ──
  getAnnouncements: async (): Promise<Announcement[]> => {
    const rows = await request<any[]>("/admin/announcements");
    return rows.map(r => ({
      id: r.id,
      title: r.title,
      content: r.content,
      date: r.date,
      authorId: r.author_id,
      authorName: r.author_name,
      authorRole: r.author_role,
      audienceType: r.audience_type,
      programId: r.program_id || undefined,
      batchId: r.batch_id || undefined,
      courseId: r.course_id || undefined,
      status: r.status,
      priority: r.priority,
      attachment: r.attachment_name && r.attachment_url ? {
        name: r.attachment_name,
        type: (r.attachment_name.toLowerCase().endsWith(".pdf") || r.attachment_url.startsWith("data:application/pdf"))
          ? "application/pdf"
          : "application/octet-stream",
        dataUrl: resolveFileUrl(r.attachment_url),
      } : undefined,
    }));
  },
  createAnnouncement: (data: Omit<Announcement, "id">) =>
    request<Announcement>("/admin/announcements", {
      method: "POST",
      body: JSON.stringify({
        ...data,
        attachmentName: data.attachment?.name,
        attachmentUrl: data.attachment?.dataUrl,
      }),
    }),
  updateAnnouncement: (id: string, data: Partial<Announcement>) =>
    request<Announcement>(`/admin/announcements/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        ...data,
        attachmentName: data.attachment?.name,
        attachmentUrl: data.attachment?.dataUrl,
      }),
    }),
  deleteAnnouncement: (id: string) =>
    request<{ message: string }>(`/admin/announcements/${id}`, { method: "DELETE" }),

  // ── Course Materials ──
  getMaterials: async (classroomId?: string): Promise<any[]> => {
    const url = classroomId ? `/admin/activities/materials?classroomId=${classroomId}` : "/admin/activities/materials";
    const rows = await request<any[]>(url);
    return rows.map(r => ({
      id: r.id,
      classroomId: r.classroom_id,
      courseId: r.course_id,
      title: r.title,
      description: r.description || "",
      fileName: r.file_name,
      fileType: r.file_type,
      fileData: r.file_data,
      fileSize: r.file_size,
      uploadedAt: r.uploaded_at,
      lastSlide: r.last_slide || 1,
      totalSlides: r.total_slides || 1,
    }));
  },
  uploadFile: async (file: File): Promise<{
    fileName: string;
    originalName: string;
    fileUrl: string;
    relativeUrl: string;
    fileSize: string;
    fileType: string;
    category: string;
    sizeBytes: number;
  }> => {
    const formData = new FormData();
    formData.append("file", file);
    return request<any>("/upload", {
      method: "POST",
      body: formData,
    });
  },
  createMaterial: (data: any) =>
    request<any>("/admin/activities/materials", { method: "POST", body: JSON.stringify(data) }),
  deleteMaterial: (id: string) =>
    request<{ message: string }>(`/admin/activities/materials/${id}`, { method: "DELETE" }),

  // ── Persistent Slide Deck Presentation State (PostgreSQL) ──
  getSlideStates: () =>
    request<Record<string, { lastSlide: number; totalSlides: number; materialTitle: string; updatedAt: string }>>("/admin/activities/materials/slide-states"),
  getSlideState: (materialId: string) =>
    request<{ materialId: string; lastSlide: number; totalSlides: number; materialTitle: string; updatedAt: string }>(`/admin/activities/materials/slide-state/${materialId}`),
  saveSlideState: (materialId: string, data: { lastSlide: number; totalSlides: number; classroomId?: string; teacherId?: string; materialTitle?: string }) =>
    request<any>(`/admin/activities/materials/slide-state/${materialId}`, { method: "PUT", body: JSON.stringify(data) }),

  // ── Class Rescheduling & Teacher Slot Exchange ──
  getReschedules: () => request<ClassReschedule[]>("/teacher/reschedules"),
  createReschedule: (data: Partial<ClassReschedule>) =>
    request<ClassReschedule>("/teacher/reschedules", { method: "POST", body: JSON.stringify(data) }),
  updateRescheduleStatus: (id: string, status: "Approved" | "Rejected" | "Cancelled") =>
    request<ClassReschedule>(`/teacher/reschedules/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) }),
  getRescheduleAvailability: (classroomId: string, date: string) =>
    request<{
      date: string;
      dayName: string;
      slots: Array<{
        label: string;
        startTime: string;
        endTime: string;
        isConflictFree: boolean;
        conflictReason: string | null;
        suggestedRoom: string;
        freeRooms: string[];
      }>;
    }>(`/teacher/reschedules/availability?classroomId=${encodeURIComponent(classroomId)}&date=${encodeURIComponent(date)}`),

  // ── Consolidated Dashboard API ──
  getAdminDashboard: () => request<AdminDashboardData>("/admin/dashboard"),
  getTeacherDashboard: () => request<TeacherDashboardData>("/teacher/dashboard"),
  getStudentDashboard: () => request<StudentDashboardData>("/student/dashboard"),

  // ── Student Portal Dedicated APIs ──
  getStudentClassrooms: () => request<any[]>("/student/classrooms"),
  getStudentSchedules: () => request<any[]>("/student/schedules"),
  getStudentMaterials: () => request<any[]>("/student/materials"),
  getStudentAssignments: () => request<any[]>("/student/assignments"),
  submitStudentAssignment: (
    assignmentId: string,
    classroomId: string,
    submissionText: string,
    attachmentUrls?: Array<{ name: string; url: string; size: string; type?: string }>,
    githubUrl?: string
  ) =>
    request<any>(`/student/assignments/${assignmentId}/submit`, {
      method: "POST",
      body: JSON.stringify({ assignmentId, classroomId, submissionText, attachmentUrls, githubUrl }),
    }),
  getStudentTests: () => request<any[]>("/student/tests"),
  getStudentAttendance: () => request<any>("/student/attendance"),
  getStudentResults: () => request<any>("/student/results"),
  getStudentProfile: () => request<any>("/student/profile"),
  updateStudentProfile: (payload: { phone?: string; emergencyContact?: string; address?: string }) =>
    request<any>("/student/profile", { method: "PUT", body: JSON.stringify(payload) }),
  getStudentAnnouncements: () => request<any[]>("/student/announcements"),
  getStudentClassroomDetail: (classroomId: string) => request<any>(`/student/classrooms/${classroomId}`),
  getStudentCourses: () => request<any[]>("/student/courses"),
  getStudentReschedules: () => request<any[]>("/student/reschedules"),

  // ── Reports API ──
  getStudentTranscript: (studentId: string) => request<any>(`/admin/reports/transcripts/${studentId}`),
  getSessionSemesterResults: (sessionId: string, batchId: string, semester: string) =>
    request<any>(`/admin/reports/session-semester-results?sessionId=${sessionId}&batchId=${batchId}&semester=${encodeURIComponent(semester)}`),

  // ── Public Web & E-Recruitment / Student Onboarding ──
  getPublicLandingData: () => request<any>("/public/landing-data"),
  lookupStudentAdmission: (data: { rollNo: string; email: string; phone?: string }) =>
    request<any>("/public/onboarding/lookup", { method: "POST", body: JSON.stringify(data) }),
  verifyStudentOtp: (data: { rollNo: string; otp: string }) =>
    request<any>("/public/onboarding/verify-otp", { method: "POST", body: JSON.stringify(data) }),
  submitStudentOnboarding: (data: any) =>
    request<any>("/public/onboarding/submit", { method: "POST", body: JSON.stringify(data) }),
};


export interface AdminDashboardData {
  metrics: {
    totalStudents: number;
    totalTeachers: number;
    ongoingClassrooms: number;
    totalCourses: number;
    totalBatches: number;
    avgAttendanceRate: number;
  };
  departmentDistribution: Array<{
    id?: string;
    name: string;
    fullName?: string;
    rawCount?: number;
    value: number;
  }>;
  trendData: Array<{
    month: string;
    enrollment: number;
    attendance: number;
  }>;
  recentActivities: Array<{
    id: string;
    user: string;
    action: string;
    target: string;
    time: string;
    color: string;
    timestamp?: string;
  }>;
  ongoingClassrooms: Array<{
    id: string;
    room: string;
    status: string;
    classes_completed: number;
    total_classes: number;
    color_index: number;
    course_title: string;
    course_code: string;
    batch_name: string;
    batch_code: string;
    teacher_name: string;
    student_count: number;
    progress: number;
  }>;
}

export interface TeacherDashboardData {
  teacher: {
    id: string;
    name: string;
  };
  metrics: {
    totalClassrooms: number;
    totalStudents: number;
    totalSessionsConducted: number;
    totalAssignments: number;
    totalTests: number;
    avgAttendanceRate: number;
    todayClassesCount: number;
  };
  myClassrooms: Array<{
    id: string;
    room: string;
    status: string;
    classes_completed: number;
    total_classes: number;
    color_index: number;
    course_id: string;
    course_title: string;
    course_code: string;
    credits: number;
    batch_name: string;
    batch_code: string;
    student_count: number;
    progress: number;
  }>;
  todaySchedules: Array<{
    id: string;
    day: string;
    start_time: string;
    end_time: string;
    room: string;
    course_title: string;
    course_code: string;
    batch_name: string;
  }>;
  syllabusProgress: Array<{
    courseId: string;
    courseCode: string;
    courseTitle: string;
    totalTopics: number;
    completedTopics: number;
    progress: number;
    attendanceRate?: number;
  }>;
  recentSessions: Array<{
    id: string;
    topic_covered: string;
    duration: string;
    date: string;
    course_title: string;
    course_code: string;
    batch_name: string;
    present_count: number;
    total_attendance_count: number;
  }>;
}

export interface StudentDashboardData {
  student: {
    id: string;
    name: string;
    roll_no: string;
    email: string;
    batch_name?: string;
    batch_code?: string;
    program_name?: string;
    program_code?: string;
    phone?: string;
    cgpa?: number;
    total_credits?: number;
  };
  metrics: {
    enrolledClassroomsCount: number;
    upcomingAssignmentsCount: number;
    upcomingTestsCount: number;
    todayClassesCount: number;
    weeklyClassesCount?: number;
    avgAttendanceRate: number;
    totalSessions?: number;
    presentCount?: number;
    lateCount?: number;
    absentCount?: number;
    cgpa?: number;
    totalCredits?: number;
  };
  enrolledClassrooms: Array<{
    id: string;
    room: string;
    status: string;
    classes_completed: number;
    total_classes: number;
    course_title: string;
    course_code: string;
    credits?: number;
    batch_name: string;
    teacher_name: string;
    student_count: number;
    total_topics?: number;
    completed_topics?: number;
    progress?: number;
  }>;
  todaySchedules: Array<{
    id: string;
    day: string;
    start_time: string;
    end_time: string;
    room: string;
    classroom_room?: string;
    course_title: string;
    course_code: string;
    teacher_name: string;
    color_index?: number;
  }>;
  weeklySchedules?: Array<{
    id: string;
    day: string;
    start_time: string;
    end_time: string;
    room: string;
    classroom_room?: string;
    course_title: string;
    course_code: string;
    teacher_name: string;
    color_index?: number;
  }>;
  upcomingAssignments: Array<{
    id: string;
    title: string;
    due_date: string;
    total_marks: number;
    course_code: string;
    course_title: string;
    submission_id?: string;
    submission_status?: string;
    obtained_marks?: number;
  }>;
  upcomingTests: Array<{
    id: string;
    title: string;
    test_date: string;
    duration?: string;
    room?: string;
    total_marks: number;
    course_code: string;
    course_title: string;
    obtained_marks?: number;
    feedback?: string;
  }>;
  recentSessions: Array<{
    id: string;
    topic_covered: string;
    conducted_at: string;
    course_code: string;
    course_title: string;
    teacher_name: string;
    my_attendance_status?: string;
  }>;
  announcements?: Array<{
    id: string;
    title: string;
    content: string;
    date: string;
    author_name: string;
    priority: string;
  }>;
}
