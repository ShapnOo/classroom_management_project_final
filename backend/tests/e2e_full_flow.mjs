/**
 * Scholaris Academic & Classroom Management System
 * Full System End-to-End Integration & Functional Test Suite (29 Test Cases)
 *
 * Covers:
 *  - Infrastructure, Health & Auth (Admin/Teacher/Student + Negative cases)
 *  - Admin Create: Program, Department, Session, Batch, Course, Syllabus
 *  - User Create: Teacher & Student + Public E-Onboarding + OTP + Gatekeeper + Approval
 *  - Classroom Create + Teacher Assignment + Student Batch Assignment + Schedule
 *  - Teacher Binary Material Upload (/api/upload) + Slide State Sync
 *  - Class Session Create + Attendance Marking + Syllabus Completion
 *  - Assignment Create + Student Upload & Submit + Teacher Assignment Marking
 *  - Class Test (CT) Create + Teacher CT Marking + Final Transcript Publishing
 *  - Announcements + Cross-Role Verification + Automatic Cleanup
 *
 * Run: npm run test:e2e --prefix backend
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, "../uploads");
const BASE = process.env.API_BASE_URL || "http://localhost:5001/api";

const results = [];
const created = {};
const uploadedFilesToClean = [];

async function apiReq(endpoint, { method = "GET", token = null, body = null, expectStatus = null } = {}) {
  const start = performance.now();
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const ms = Math.round(performance.now() - start);
  const json = await res.json().catch(() => ({}));

  if (expectStatus !== null) {
    if (res.status !== expectStatus) {
      throw new Error(`[${method} ${endpoint}] Expected HTTP ${expectStatus}, got ${res.status}: ${JSON.stringify(json)}`);
    }
    return { status: res.status, json, data: json.data ?? json, ms };
  }

  if (!res.ok || json.success === false) {
    throw new Error(`[${method} ${endpoint}] HTTP ${res.status}: ${json.error || json.message || JSON.stringify(json)}`);
  }
  return { status: res.status, data: json.data !== undefined ? json.data : json, json, ms };
}

async function uploadMultipart(token, fileName, content, mimeType) {
  const start = performance.now();
  const form = new FormData();
  const blob = new Blob([content], { type: mimeType });
  form.append("file", blob, fileName);

  const res = await fetch(`${BASE}/upload`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  const ms = Math.round(performance.now() - start);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(`[POST /upload] HTTP ${res.status}: ${json.error || JSON.stringify(json)}`);
  }
  if (json.data?.fileName) {
    uploadedFilesToClean.push(path.join(UPLOADS_DIR, json.data.fileName));
  }
  return { status: res.status, data: json.data, ms };
}

function assert(condition, msg) {
  if (!condition) throw new Error(`Assertion failed: ${msg}`);
}

function record(id, category, title, ms, details) {
  results.push({ id, category, title, status: "PASS", ms, details });
  console.log(`  [PASS] ${id} | ${category.padEnd(22)} | ${title} (${ms}ms) -> ${details}`);
}

async function main() {
  const suiteStart = performance.now();
  console.log("═══════════════════════════════════════════════════════════════════════════");
  console.log("  SCHOLARIS FULL SYSTEM E2E TEST SUITE (Create, Assign, Upload, Marking)");
  console.log("═══════════════════════════════════════════════════════════════════════════\n");

  let adminToken = "";
  let teacherToken = "";
  let studentToken = "";

  try {
    // ── SUITE A: INFRASTRUCTURE & AUTH ───────────────────────────────────────
    const r01 = await apiReq("/health");
    assert(r01.data.database === "PostgreSQL connected", "DB connected");
    record("TC-01", "Infrastructure", "Backend Health & PostgreSQL Connection", r01.ms, `HTTP ${r01.status} (${r01.data.database})`);

    const r02 = await apiReq("/auth/login", { method: "POST", body: { email: "admin@edu", password: "admin123" } });
    adminToken = r02.data.token;
    assert(!!adminToken && r02.data.user.role === "admin", "Admin token missing");
    record("TC-02", "Auth", "Admin Login & JWT Issuance", r02.ms, `HTTP ${r02.status} (admin@edu)`);

    const r03 = await apiReq("/auth/login", { method: "POST", body: { email: "admin@edu", password: "bad_password" }, expectStatus: 401 });
    record("TC-03", "Auth (Negative)", "Invalid Password Rejection", r03.ms, `HTTP ${r03.status} (${r03.json.error})`);

    const r04 = await apiReq("/auth/logout", { method: "POST" });
    assert(r04.data.loggedOut === true, "Logout without token failed");
    record("TC-04", "Auth", "Stateless Logout Without Bearer Header", r04.ms, `HTTP ${r04.status} (loggedOut=true)`);

    // ── SUITE B: ADMIN ACADEMIC CREATE (PROGRAM, DEPT, SESSION, BATCH, COURSE, SYLLABUS) ──
    const r05 = await apiReq("/admin/academic/programs", {
      method: "POST",
      token: adminToken,
      body: { name: "B.Sc. in Data Science & AI (QA)", code: "DSAI-QA", duration: "4 Years" },
    });
    created.programId = r05.data.id;
    const programsList = await apiReq("/admin/academic/programs", { token: adminToken });
    assert(programsList.data.some((p) => p.id === created.programId), "Program not found in directory");
    record("TC-05", "Admin: Create", "Program Create & Directory Persistence", r05.ms + programsList.ms, `Code: ${r05.data.code}`);

    const r06 = await apiReq("/admin/academic/departments", {
      method: "POST",
      token: adminToken,
      body: { programId: created.programId, name: "Department of Data Science (QA)", code: "DDS-QA" },
    });
    created.deptId = r06.data.id;
    record("TC-06", "Admin: Create", "Department Create (Linked to Program)", r06.ms, `Code: ${r06.data.code}`);

    const r07 = await apiReq("/admin/academic/sessions", {
      method: "POST",
      token: adminToken,
      body: { name: "Summer 2026 (QA)", startDate: "2026-06-01", endDate: "2026-11-30", status: "Active" },
    });
    created.sessionId = r07.data.id;
    record("TC-07", "Admin: Create", "Academic Session Create", r07.ms, `${r07.data.name}`);

    const r08 = await apiReq("/admin/academic/batches", {
      method: "POST",
      token: adminToken,
      body: {
        code: "SU26-QA",
        name: "Batch 53 (Summer 2026) — QA Section",
        programId: created.programId,
        sessionId: created.sessionId,
        section: "A",
        status: "Active",
        semesterCount: 8,
      },
    });
    created.batchId = r08.data.id;
    record("TC-08", "Admin: Create", "Batch Create (Linked to Program & Session)", r08.ms, `Code: ${r08.data.code}`);

    const r09Course = await apiReq("/admin/academic/courses", {
      method: "POST",
      token: adminToken,
      body: { code: "DSAI-101", title: "Applied Machine Learning", programId: created.programId, credits: 3.0, semester: "Semester 1" },
    });
    created.courseId = r09Course.data.id;
    const r09Syl = await apiReq("/admin/academic/syllabus", {
      method: "POST",
      token: adminToken,
      body: {
        courseId: created.courseId,
        topic: "Supervised Learning & Linear Regression",
        week: 1,
        subTopics: ["Cost Function", "Gradient Descent", "Feature Scaling"],
        adminStatus: "Published",
        totalSlides: 20,
        completedSlides: 0,
      },
    });
    created.syllabusId = r09Syl.data.id;
    record("TC-09", "Admin: Create", "Course & Syllabus Topic Create", r09Course.ms + r09Syl.ms, `${r09Course.data.code} + Week 1`);

    // ── SUITE C: USER CREATE (TEACHER & STUDENT) + ONBOARDING + APPROVAL ─────
    const r10 = await apiReq("/admin/users/teachers", {
      method: "POST",
      token: adminToken,
      body: { name: "Dr. Farhana Yasmin", email: "farhana.qa@juniv.edu", departmentId: created.deptId, designation: "Associate Professor" },
    });
    created.teacherId = r10.data.id;
    const teachersList = await apiReq("/admin/users/teachers", { token: adminToken });
    assert(teachersList.data.some((t) => t.id === created.teacherId), "Teacher missing from directory");
    record("TC-10", "User Create", "Admin Creates Teacher & Verifies in Directory", r10.ms + teachersList.ms, `${r10.data.email} (${r10.data.designation})`);

    const r11 = await apiReq("/admin/users/students", {
      method: "POST",
      token: adminToken,
      body: { rollNo: "SU26Q001", name: "Tanvir Hossain", email: "su26q1@edu", batchId: created.batchId, phone: "01712998877" },
    });
    created.studentId = r11.data.id;
    const studentsList = await apiReq(`/admin/users/students?batchId=${created.batchId}`, { token: adminToken });
    assert(studentsList.data.some((s) => s.id === created.studentId), "Student missing from batch directory");
    record("TC-11", "User Create", "Admin Creates Student & Assigns to Batch", r11.ms + studentsList.ms, `Roll: ${r11.data.rollNo} -> Batch SU26-QA`);

    const r12Lookup = await apiReq("/public/onboarding/lookup", {
      method: "POST",
      body: { rollNo: "su26q1", email: "su26q1@edu", phone: "01712998877" },
    });
    const r12BadOtp = await apiReq("/public/onboarding/verify-otp", {
      method: "POST",
      body: { rollNo: "SU26Q001", otp: "000000" },
      expectStatus: 400,
    });
    const r12GoodOtp = await apiReq("/public/onboarding/verify-otp", {
      method: "POST",
      body: { rollNo: "SU26Q001", otp: "123456" },
    });
    assert(r12Lookup.data.rollNo === "SU26Q001" && r12GoodOtp.data.verified === true, "OTP verification failed");
    record("TC-12", "Public Onboarding", "Candidate Lookup + OTP Negative/Positive Flow", r12Lookup.ms + r12BadOtp.ms + r12GoodOtp.ms, `Wrong OTP -> HTTP ${r12BadOtp.status}; Valid OTP -> Verified`);

    const r13Submit = await apiReq("/public/onboarding/submit", {
      method: "POST",
      body: {
        studentId: created.studentId,
        rollNo: "SU26Q001",
        password: "tanvir2026",
        fatherName: "Md. Anwar Hossain",
        motherName: "Rehana Parvin",
        bloodGroup: "O+",
        dob: "2004-05-12",
        nidBirthCert: "20042691234567890",
        emergencyContact: "01819887766",
        presentAddress: "Dhanmondi, Dhaka-1209",
        permanentAddress: "Savar, Dhaka-1342",
        documents: [
          { title: "Passport Photo", fileName: "photo.jpg", fileSize: "180 KB", fileUrl: "/uploads/JU_logo.png" },
          { title: "Signature", fileName: "sign.png", fileSize: "64 KB", fileUrl: "/uploads/JU_logo.png" },
          { title: "SSC Certificate", fileName: "ssc.pdf", fileSize: "620 KB", fileUrl: "/uploads/sample.pdf" },
          { title: "HSC Certificate", fileName: "hsc.pdf", fileSize: "640 KB", fileUrl: "/uploads/sample.pdf" },
          { title: "NID / Birth Cert", fileName: "nid.pdf", fileSize: "410 KB", fileUrl: "/uploads/sample.pdf" },
          { title: "Bank Challan", fileName: "challan.pdf", fileSize: "320 KB", fileUrl: "/uploads/sample.pdf" },
        ],
      },
    });
    const r13Blocked = await apiReq("/auth/login", {
      method: "POST",
      body: { email: "su26q1@edu", password: "tanvir2026" },
      expectStatus: 403,
    });
    const r13Approve = await apiReq(`/admin/users/students/${created.studentId}/approve`, {
      method: "POST",
      token: adminToken,
    });
    assert(r13Submit.data.verificationStatus === "Pending Approval" && r13Approve.data.verification_status === "Approved", "Approval state transition mismatch");
    record("TC-13", "Onboarding & Approval", "Submit 6 Docs + Password, Block Unapproved (403), Admin Approve", r13Submit.ms + r13Blocked.ms + r13Approve.ms, `Pending -> Blocked(403) -> Approved`);

    // ── SUITE D: CLASSROOM CREATE + TEACHER ASSIGN + STUDENT ASSIGN ──────────
    const r14 = await apiReq("/admin/classrooms", {
      method: "POST",
      token: adminToken,
      body: {
        courseId: created.courseId,
        batchId: created.batchId,
        teacherId: created.teacherId,
        room: "Room 501, Academic Bldg",
        startDate: "2026-06-01",
        endDate: "2026-11-30",
        status: "ongoing",
        totalClasses: 24,
        semester: "Semester 1",
        schedules: [
          { day: "Monday", startTime: "10:00 AM", endTime: "11:30 AM", room: "Room 501, Academic Bldg" },
          { day: "Wednesday", startTime: "10:00 AM", endTime: "11:30 AM", room: "Room 501, Academic Bldg" },
        ],
      },
    });
    created.classroomId = r14.data.id;
    record("TC-14", "Admin: Assign", "Classroom Create + Assign Teacher + Assign Batch + Schedule", r14.ms, `Room 501 (${created.classroomId.slice(0, 8)}...)`);

    const r15Login = await apiReq("/auth/login", { method: "POST", body: { email: "farhana.qa@juniv.edu", password: "teacher123" } });
    teacherToken = r15Login.data.token;
    const r15Dash = await apiReq("/teacher/dashboard", { token: teacherToken });
    const r15Detail = await apiReq(`/teacher/classrooms/${created.classroomId}`, { token: teacherToken });
    assert(r15Dash.data.metrics.totalClassrooms === 1 && r15Detail.data.students.length === 1 && r15Detail.data.schedules.length === 2, "Teacher classroom/student assignment mismatch");
    record("TC-15", "Teacher Assignment", "New Teacher Login & Assigned Classroom/Student Roster Check", r15Login.ms + r15Dash.ms + r15Detail.ms, `Classrooms=1, Assigned Students=1, Schedules=2`);

    // ── SUITE E: MATERIAL UPLOAD (BINARY FILE + DB RECORD + SLIDE SYNC) ──────
    const r16Bin = await uploadMultipart(teacherToken, "ml_lecture_slides.pdf", "%PDF-1.4\n% Lecture 1 Test PDF\n", "application/pdf");
    const r16Mat = await apiReq("/teacher/materials", {
      method: "POST",
      token: teacherToken,
      body: {
        classroomId: created.classroomId,
        courseId: created.courseId,
        title: "Lecture 1: Linear Regression & Cost Function",
        description: "Week 1 Uploaded PDF Lecture Deck",
        fileName: r16Bin.data.fileName,
        fileType: "Slides",
        fileSize: r16Bin.data.fileSize,
        totalSlides: 20,
        lastSlide: 12,
      },
    });
    created.materialId = r16Mat.data.id;
    const r16Slide = await apiReq(`/teacher/materials/slide-state/${created.materialId}`, {
      method: "POST",
      token: teacherToken,
      body: { lastSlide: 12, totalSlides: 20, classroomId: created.classroomId, teacherId: created.teacherId, materialTitle: r16Mat.data.title },
    });
    assert(fs.existsSync(path.join(UPLOADS_DIR, r16Bin.data.fileName)), "Uploaded file missing on disk");
    record("TC-16", "Material Upload", "Binary Multipart Upload (/api/upload) + Material Create + Slide Sync", r16Bin.ms + r16Mat.ms + r16Slide.ms, `Disk saved: ${r16Bin.data.fileName} (Slide 12/20)`);

    // ── SUITE F: CLASS SESSION + ATTENDANCE MARKING ──────────────────────────
    const r17Sess = await apiReq("/teacher/sessions", {
      method: "POST",
      token: teacherToken,
      body: {
        id: "sess-qa-" + Date.now(),
        classroomId: created.classroomId,
        date: "2026-06-08",
        topicCovered: "Supervised Learning & Linear Regression",
        notes: "Covered MSE and gradient descent convergence",
        duration: "1h 30m",
      },
    });
    const r17Att = await apiReq("/teacher/attendance", {
      method: "POST",
      token: teacherToken,
      body: {
        records: [{ sessionId: r17Sess.data.id, classroomId: created.classroomId, studentId: created.studentId, status: "present" }],
      },
    });
    const r17Syl = await apiReq(`/teacher/syllabus/${created.syllabusId}`, {
      method: "PUT",
      token: teacherToken,
      body: { teacherStatus: "done", completedSlides: 20, totalSlides: 20 },
    });
    assert(r17Att.data.count === 1 && r17Syl.data.teacher_status === "done", "Session/attendance update failed");
    record("TC-17", "Session & Marking", "Create Class Session + Mark Attendance (Present) + Syllabus Done", r17Sess.ms + r17Att.ms + r17Syl.ms, `Present=1, Syllabus=done`);

    // ── SUITE G: ASSIGNMENT CREATE + STUDENT SUBMIT + TEACHER MARKING ────────
    const r18 = await apiReq("/teacher/assignments", {
      method: "POST",
      token: teacherToken,
      body: {
        classroomId: created.classroomId,
        title: "Assignment 1: Linear Regression in Python",
        description: "Implement vectorized gradient descent in NumPy",
        dueDate: "2026-12-28",
        totalMarks: 20,
        status: "Active",
      },
    });
    created.assignmentId = r18.data.id;
    const tAsgnList = await apiReq(`/teacher/assignments?classroomId=${created.classroomId}`, { token: teacherToken });
    assert(tAsgnList.data.some((a) => a.id === created.assignmentId), "Assignment missing in teacher list");
    record("TC-18", "Assignment Create", "Teacher Creates Assignment (20 Marks) & Verifies Persistence", r18.ms + tAsgnList.ms, `ID: ${created.assignmentId.slice(0, 8)}...`);

    // ── SUITE H: CT CREATE ───────────────────────────────────────────────────
    const r19 = await apiReq("/teacher/tests", {
      method: "POST",
      token: teacherToken,
      body: {
        classroomId: created.classroomId,
        title: "CT-1: Cost Functions & Normal Equations",
        description: "Written assessment on MSE & derivatives",
        testDate: "2026-12-22",
        duration: "45m",
        totalMarks: 25,
        status: "Active",
      },
    });
    created.testId = r19.data.id;
    const tTestsList = await apiReq(`/teacher/tests?classroomId=${created.classroomId}`, { token: teacherToken });
    assert(tTestsList.data.some((t) => t.id === created.testId), "CT missing in teacher list");
    record("TC-19", "CT Create", "Teacher Creates Class Test CT-1 (25 Marks)", r19.ms + tTestsList.ms, `ID: ${created.testId.slice(0, 8)}...`);

    // ── SUITE I: STUDENT PORTAL CONSUMPTION & ASSIGNMENT SUBMISSION ──────────
    const r20Login = await apiReq("/auth/login", { method: "POST", body: { email: "su26q1@edu", password: "tanvir2026" } });
    studentToken = r20Login.data.token;
    const r20Dash = await apiReq("/student/dashboard", { token: studentToken });
    const r20Mats = await apiReq("/student/materials", { token: studentToken });
    const r20Att = await apiReq("/student/attendance", { token: studentToken });
    assert(
      r20Dash.data.enrolledClassrooms.length === 1 &&
      r20Mats.data.length === 1 &&
      Number(r20Mats.data[0].current_slide) === 12 &&
      r20Att.data.stats.overallRate === 100,
      "Student dashboard/material/attendance mismatch"
    );
    record("TC-20", "Student Portal", "Approved Student Login (Custom Password) + Material & Attendance Check", r20Login.ms + r20Dash.ms + r20Mats.ms + r20Att.ms, `Courses=1, Slide=12/20, Attendance=100%`);

    const r21Upload = await uploadMultipart(studentToken, "tanvir_hw1_solution.pdf", "%PDF-1.4\n% Student Solution\n", "application/pdf");
    const r21Submit = await apiReq(`/student/assignments/${created.assignmentId}/submit`, {
      method: "POST",
      token: studentToken,
      body: {
        assignmentId: created.assignmentId,
        classroomId: created.classroomId,
        submissionText: "Completed vectorized gradient descent with R2=0.96.",
        attachmentUrls: [{ id: "att-1", name: r21Upload.data.originalName, size: r21Upload.data.fileSize, type: r21Upload.data.fileType, url: r21Upload.data.relativeUrl }],
        githubUrl: "https://github.com/tanvir/ml-hw1",
      },
    });
    assert(r21Submit.data.status === "Submitted", "Student submission status mismatch");
    record("TC-21", "Student Submission", "Student Uploads Solution PDF & Submits Assignment", r21Upload.ms + r21Submit.ms, `File=${r21Upload.data.relativeUrl}, Status=Submitted`);

    // ── SUITE J: MARKING (ASSIGNMENT MARKING + CT MARKING + FINAL TRANSCRIPT) ─
    const r22Subs = await apiReq(`/teacher/assignments/${created.assignmentId}/submissions`, { token: teacherToken });
    assert(r22Subs.data.length === 1 && r22Subs.data[0].student_id === created.studentId, "Submission missing in teacher inbox");
    const r22Mark = await apiReq("/teacher/results", {
      method: "POST",
      token: teacherToken,
      body: {
        classroomId: created.classroomId,
        studentId: created.studentId,
        assignmentId: created.assignmentId,
        obtainedMarks: 18.5,
        totalMarks: 20,
        remarks: "Clean vectorized solution and convergence plot.",
      },
    });
    assert(Number(r22Mark.data.obtained_marks) === 18.5, "Assignment marks mismatch");
    record("TC-22", "Marking: Assignment", "Teacher Reviews Submission & Marks Assignment (18.5 / 20)", r22Subs.ms + r22Mark.ms, `Marks=18.5/20 + Feedback saved`);

    const r23CtMark = await apiReq("/teacher/results", {
      method: "POST",
      token: teacherToken,
      body: {
        classroomId: created.classroomId,
        studentId: created.studentId,
        testId: created.testId,
        obtainedMarks: 22,
        totalMarks: 25,
        remarks: "Accurate normal equation derivation.",
      },
    });
    assert(Number(r23CtMark.data.obtained_marks) === 22, "CT marks mismatch");
    record("TC-23", "Marking: Class Test", "Teacher Enters CT-1 Marks (22 / 25)", r23CtMark.ms, `CT-1 Marks=22/25 saved`);

    const r24Pub = await apiReq("/teacher/evaluation/publish", {
      method: "POST",
      token: teacherToken,
      body: {
        classroomId: created.classroomId,
        courseId: created.courseId,
        semester: "Semester 1",
        evaluations: [
          {
            studentId: created.studentId,
            ctMark: 13.2,
            assnMark: 9.25,
            projMark: 14,
            attMark: 10,
            midtermMark: 18,
            finalExamMark: 26.55,
            totalScore: 91,
            letterGrade: "A+",
            gradePoint: 4.0,
          },
        ],
      },
    });
    assert(r24Pub.data.savedCount === 1, "Transcript publish failed");
    record("TC-24", "Marking: Final Eval", "Teacher Publishes Final Semester Transcript (91/100, A+)", r24Pub.ms, `Saved=${r24Pub.data.savedCount} student transcript`);

    // ── SUITE K: CROSS-PORTAL RESULT VERIFICATION & ANNOUNCEMENTS ────────────
    const r25Assns = await apiReq("/student/assignments", { token: studentToken });
    const r25Tests = await apiReq("/student/tests", { token: studentToken });
    const r25Res = await apiReq("/student/results", { token: studentToken });
    const r25AdminTr = await apiReq(`/admin/reports/transcripts/${created.studentId}`, { token: adminToken });
    assert(
      r25Assns.data[0].student_submission_status === "Graded" &&
      Number(r25Assns.data[0].obtained_marks) === 18.5 &&
      Number(r25Tests.data[0].obtained_marks) === 22 &&
      r25Tests.data[0].room === "Room 501, Academic Bldg" &&
      r25Res.data.cgpa === 4 &&
      r25Res.data.transcripts[0].letter_grade === "A+" &&
      r25AdminTr.data.summary.cgpa === "4.00",
      "Cross-portal marks verification mismatch"
    );
    record("TC-25", "Cross-Portal Verify", "Student & Admin Verify Graded Assignment, CT-1 & CGPA 4.00", r25Assns.ms + r25Tests.ms + r25Res.ms + r25AdminTr.ms, `Assn=18.5/20, CT=22/25, CGPA=4.00 (Student & Admin match)`);

    // ── SUITE L: ANNOUNCEMENT CREATE & UPDATE/DELETE ─────────────────────────
    const r26Ann = await apiReq("/admin/announcements", {
      method: "POST",
      token: adminToken,
      body: {
        title: "QA Notice: DSAI-101 Results Published",
        content: "Final grades and CT-1 marks are now live.",
        date: new Date().toISOString(),
        authorId: r02.data.user.id,
        authorName: "System Admin",
        authorRole: "Admin",
        audienceType: "Batch",
        batchId: created.batchId,
        status: "Published",
        priority: "High",
      },
    });
    created.announcementId = r26Ann.data.id;
    const r26Dash = await apiReq("/student/dashboard", { token: studentToken });
    assert(r26Dash.data.announcements.some((a) => a.id === created.announcementId), "Announcement not visible on Student Dashboard");
    record("TC-26", "Announcements", "Create Batch Announcement & Verify Student Feed", r26Ann.ms + r26Dash.ms, `Notice delivered to Batch SU26-QA`);

    // ── SUITE M: UPDATE / EDIT FLOWS ─────────────────────────────────────────
    const r27Upd = await apiReq(`/admin/users/teachers/${created.teacherId}`, {
      method: "PUT",
      token: adminToken,
      body: { designation: "Professor" },
    });
    assert(r27Upd.data.designation === "Professor", "Teacher update failed");
    record("TC-27", "Update / Edit", "Update Teacher Designation (Associate -> Professor)", r27Upd.ms, `New designation: ${r27Upd.data.designation}`);

    // ── SUITE N: NEW STUDENT PORTAL ENDPOINTS & AUTH PASSWORD CHANGE ─────────
    const r30Get = await apiReq("/student/profile", { token: studentToken });
    const r30Put = await apiReq("/student/profile", {
      method: "PUT",
      token: studentToken,
      body: { phone: "+8801700999888", address: "Hall 4, JU Campus" },
    });
    assert(
      r30Get.data.id === created.studentId &&
      Array.isArray(r30Get.data.documents) &&
      r30Get.data.documents.length === 6 &&
      r30Put.data.phone === "+8801700999888",
      "Student profile get/update mismatch"
    );
    record("TC-30", "Student Profile", "Fetch Digital ID + 6 Documents & Update Contact Info", r30Get.ms + r30Put.ms, `Docs=${r30Get.data.documents.length}, Phone updated`);

    const r31Pwd = await apiReq("/auth/change-password", {
      method: "POST",
      token: studentToken,
      body: { currentPassword: "tanvir2026", newPassword: "tanvir2026new" },
    });
    const r31ReLogin = await apiReq("/auth/login", {
      method: "POST",
      body: { email: "su26q1@edu", password: "tanvir2026new" },
    });
    assert(r31Pwd.data.updated === true && Boolean(r31ReLogin.data.token), "Change password re-login failed");
    studentToken = r31ReLogin.data.token;
    record("TC-31", "Auth Password", "Change Student Password & Re-Authenticate", r31Pwd.ms + r31ReLogin.ms, `Password rotated & verified`);

    const r32Ann = await apiReq("/student/announcements", { token: studentToken });
    assert(Array.isArray(r32Ann.data) && r32Ann.data.some((a) => a.id === created.announcementId), "Student announcements missing notice");
    record("TC-32", "Student Notices", "Fetch Student Announcements & Verify QA Notice", r32Ann.ms, `Notices=${r32Ann.data.length}`);

    const r33ClsDetail = await apiReq(`/student/classrooms/${created.classroomId}`, { token: studentToken });
    assert(
      r33ClsDetail.data.classroom.id === created.classroomId &&
      r33ClsDetail.data.sessions.length === 1 &&
      r33ClsDetail.data.syllabusTopics.length === 1 &&
      r33ClsDetail.data.materials.length === 1 &&
      r33ClsDetail.data.assignments.length === 1 &&
      r33ClsDetail.data.tests.length === 1,
      "Student classroom detail payload incomplete"
    );
    record("TC-33", "Classroom Detail", "Fetch Classroom Timeline, Syllabus, Materials, Assn & Tests", r33ClsDetail.ms, `Sessions=1, Syllabus=1, Mats=1`);

    const r34Courses = await apiReq("/student/courses", { token: studentToken });
    const r34Resched = await apiReq("/student/reschedules", { token: studentToken });
    assert(
      Array.isArray(r34Courses.data) &&
      r34Courses.data.some((c) => c.id === created.courseId) &&
      Array.isArray(r34Resched.data),
      "Student courses roadmap or reschedules endpoint failed"
    );
    record("TC-34", "Curriculum Roadmap", "Fetch Program Courses Roadmap (Sem 1-8) & Reschedules", r34Courses.ms + r34Resched.ms, `Courses=${r34Courses.data.length}, Reschedules=${r34Resched.data.length}`);

    // ── SUITE O: CLEANUP & DELETE VERIFICATION ───────────────────────────────
    const r28Start = performance.now();
    await apiReq(`/admin/announcements/${created.announcementId}`, { method: "DELETE", token: adminToken });
    await apiReq(`/teacher/materials/${created.materialId}`, { method: "DELETE", token: teacherToken });
    await apiReq(`/teacher/assignments/${created.assignmentId}`, { method: "DELETE", token: teacherToken });
    await apiReq(`/teacher/tests/${created.testId}`, { method: "DELETE", token: teacherToken });
    await apiReq(`/admin/classrooms/${created.classroomId}`, { method: "DELETE", token: adminToken });
    await apiReq(`/admin/users/students/${created.studentId}`, { method: "DELETE", token: adminToken });
    await apiReq(`/admin/users/teachers/${created.teacherId}`, { method: "DELETE", token: adminToken });
    await apiReq(`/admin/academic/courses/${created.courseId}`, { method: "DELETE", token: adminToken });
    await apiReq(`/admin/academic/batches/${created.batchId}`, { method: "DELETE", token: adminToken });
    await apiReq(`/admin/academic/sessions/${created.sessionId}`, { method: "DELETE", token: adminToken });
    await apiReq(`/admin/academic/departments/${created.deptId}`, { method: "DELETE", token: adminToken });
    await apiReq(`/admin/academic/programs/${created.programId}`, { method: "DELETE", token: adminToken });
    for (const fPath of uploadedFilesToClean) {
      if (fs.existsSync(fPath)) fs.unlinkSync(fPath);
    }
    const r28Ms = Math.round(performance.now() - r28Start);
    record("TC-28", "Delete & Cleanup", "Cascade Delete All QA Records & Uploaded Temp Files", r28Ms, `All 12 created records & 2 temp PDFs deleted`);

    // Verify DB stats returned to exact baseline
    const r29Stats = await apiReq("/admin/reports/dashboard-stats", { token: adminToken });
    assert(r29Stats.data.totalTeachers === 3 && r29Stats.data.totalStudents === 100 && r29Stats.data.totalBatches === 5, "Baseline counts mismatch after cleanup");
    record("TC-29", "DB Baseline Check", "Verify Database Restored to Clean Production State", r29Stats.ms, `Teachers=${r29Stats.data.totalTeachers}, Students=${r29Stats.data.totalStudents}, Batches=${r29Stats.data.totalBatches}`);

    const totalMs = Math.round(performance.now() - suiteStart);
    console.log("\n═══════════════════════════════════════════════════════════════════════════");
    console.log(`  RESULT: ${results.length}/${results.length} TEST CASES PASSED in ${totalMs} ms`);
    console.log("═══════════════════════════════════════════════════════════════════════════");
  } catch (err) {
    console.error("\n❌ TEST SUITE FAILED:", err.message);
    // Best-effort cleanup on failure
    if (adminToken) {
      if (created.announcementId) await apiReq(`/admin/announcements/${created.announcementId}`, { method: "DELETE", token: adminToken }).catch(() => {});
      if (created.classroomId) await apiReq(`/admin/classrooms/${created.classroomId}`, { method: "DELETE", token: adminToken }).catch(() => {});
      if (created.studentId) await apiReq(`/admin/users/students/${created.studentId}`, { method: "DELETE", token: adminToken }).catch(() => {});
      if (created.teacherId) await apiReq(`/admin/users/teachers/${created.teacherId}`, { method: "DELETE", token: adminToken }).catch(() => {});
      if (created.courseId) await apiReq(`/admin/academic/courses/${created.courseId}`, { method: "DELETE", token: adminToken }).catch(() => {});
      if (created.batchId) await apiReq(`/admin/academic/batches/${created.batchId}`, { method: "DELETE", token: adminToken }).catch(() => {});
      if (created.sessionId) await apiReq(`/admin/academic/sessions/${created.sessionId}`, { method: "DELETE", token: adminToken }).catch(() => {});
      if (created.deptId) await apiReq(`/admin/academic/departments/${created.deptId}`, { method: "DELETE", token: adminToken }).catch(() => {});
      if (created.programId) await apiReq(`/admin/academic/programs/${created.programId}`, { method: "DELETE", token: adminToken }).catch(() => {});
    }
    for (const fPath of uploadedFilesToClean) {
      if (fs.existsSync(fPath)) fs.unlinkSync(fPath);
    }
    process.exit(1);
  }
}

main();
