# Scholaris — Complete Feature Catalog & Unique Differentiators

**System Name:** Scholaris Academic & Classroom Management System (Jahangirnagar University — Dept. of CSE)  
**Architecture:** Full-Stack Monorepo (`frontend` Next.js LMS on `:3000` • `publicweb` Next.js Admissions & Public Portal on `:3001` • `backend` Express.js REST API on `:5001` • PostgreSQL Relational Database)

---

## Table of Contents

1. [What Is Unique & Focusable (Key Differentiators)](#1-what-is-unique--focusable-key-differentiators)
2. [Recommended Demo & Presentation Spotlight Sequence](#2-recommended-demo--presentation-spotlight-sequence)
3. [Authentication, RBAC & Security Architecture](#3-authentication-rbac--security-architecture)
4. [Public Web Portal (`publicweb` — Port `3001`)](#4-public-web-portal-publicweb--port-3001)
5. [Admin / Registrar Portal (`/dashboard/admin`)](#5-admin--registrar-portal-dashboardadmin)
6. [Teacher / Faculty Portal (`/dashboard/teacher`)](#6-teacher--faculty-portal-dashboardteacher)
7. [Student Portal (`/dashboard/student`)](#7-student-portal-dashboardstudent)
8. [Shared Platform Modules & Developer Infrastructure](#8-shared-platform-modules--developer-infrastructure)

---

## 1. What Is Unique & Focusable (Key Differentiators)

Most classroom management clones stop at basic CRUD (create course, post assignment, upload PDF). **Scholaris** includes **11 high-impact, domain-specific academic workflows** that directly address real university operations, faculty teaching continuity, and verifiable credentials:

### 1.1 Zero-Exit In-App PPTX/PDF Slide Presenter with Resume Memory & Persisted Whiteboard Ink
- **Why it stands out:** Faculty do not need to download `.pptx` or `.pdf` files and switch to PowerPoint/Keynote. Lectures run directly inside the browser (`SlideDeckPresenterModal`), powered by `jszip` (`parsePptx`) for PowerPoint slides and `pdfjs-dist` (`PdfCanvasViewer`) for PDFs.
- **Teaching Continuity Memory:** Every slide transition is synced to PostgreSQL (`material_slide_states`), so if an instructor stops at Slide `14 of 20` on Monday, resuming on Wednesday opens directly at Slide `14` and updates syllabus topic completion telemetry (`completed_slides / total_slides`).
- **Persisted Freehand Whiteboard Ink:** Pen strokes, highlights, and eraser edits drawn over any slide are persisted per material in PostgreSQL (`slide_annotations`) so annotations survive page refreshes and restarts.
- **Student Study Mode Isolation:** Students opening the same deck in `/dashboard/student/materials` get a clean read-only study view—instructor-only controls (live polling, whiteboard broadcasting, publishing quizzes) are strictly excluded.

### 1.2 Live Classroom Engine: 6-Digit Self-Check-In Attendance PIN & Real-Time Polls
- **Why it stands out:** Replaces slow roll-call with a live instructor-triggered classroom pulse (`live.controller.ts`, `LiveClassroomWorkspace.tsx`).
- **Time-Bounded PIN Check-In:** Teachers generate a 6-digit numeric PIN (`POST /api/teacher/classrooms/:id/checkin-pin`, configurable `2–60` minutes, default `15` min). Generating a PIN automatically binds to or creates today's `class_sessions` row.
- **Instant Student Attendance & Live Polls:** Students in `StudentClassroomDetail` enter the PIN (`POST /api/student/classrooms/:id/checkin`) to mark themselves `present` in `attendance_records`, and vote (`A / B / C / D`) on active MCQ concept-check polls (`live_polls` / `live_poll_votes`), with live tally updates polled every 6 seconds.

### 1.3 Cryptographically Signed Public Transcript Verification (`SC-<ROLL>-<HMAC>`)
- **Why it stands out:** Employers and external institutions can verify official transcripts with **zero login** at `/verify/transcript/[code]` (`GET /api/public/verify-transcript/:code`).
- **How it works (`verify.controller.ts`):** Deterministic HMAC-SHA256 verification codes (`SC-<ROLL_NO>-<10_HEX_SIG>`) are computed server-side using `JWT_SECRET` and matched against live `student_transcripts` rows in PostgreSQL—preventing forged PDFs or manipulated GPAs while printing/sharing QR-verifiable academic records.

### 1.4 Conflict-Free Class Reschedule Recommender & Peer Slot Swapping
- **Why it stands out:** Rescheduling a university lecture usually causes double-booked rooms, batch timetable collisions, or instructor overlaps.
- **Collision Analyzer (`GET /api/teacher/reschedules/availability`):** Given a classroom and target date, the backend analyzes recurring `class_schedules` **and** approved `class_reschedules` to compute batch availability, instructor availability, and free rooms across standard university time slots (`08:30–17:00`), returning `isConflictFree`, `conflictReason`, and `suggestedRoom`.
- **Two Workflows:** Supports standalone `Reschedule` (single-instructor time/room move) and cross-faculty `Swap` requests (`Pending` → `Approved` / `Rejected` / `Cancelled`) that propagate automatically into student and teacher calendars.

### 1.5 Early-Warning At-Risk Student Radar
- **Why it stands out:** Proactive academic intervention before final exam debarment (`GET /api/admin/reports/at-risk` & `GET /api/teacher/at-risk`).
- **PostgreSQL CTE Engine (`getAtRiskRadar`):** Continuously evaluates attendance and continuous assessment averages across classrooms, flagging students under **75% attendance eligibility** (`<60%` Critical, `60–74%` Warning) or below **45% continuous coursework average** (`<35%` Critical), scoped to a teacher's own cohorts or university-wide for Admin.

### 1.6 Dynamic Per-Course Evaluation Policy Engine (`Best-N` Rules + Thresholds)
- **Why it stands out:** Different courses evaluate differently (e.g., Best 3 of 5 Class Tests vs. Best 2 of 3 Assignments + Term Project + Mid-Term + Final).
- **Configurable Matrix (`TeacherEvaluation.tsx`):** Teachers configure component weights, enable/disable components, pick `Best-N` / `Avg All` / `Best 1` rules, set minimum attendance thresholds (`75%`) and late submission penalties, apply institutional presets (`Standard UGC / University`), and publish final letter grades (`total_score`, `letter_grade`, `grade_point`) directly into `student_transcripts`.

### 1.7 Four-Stage Public Student E-Onboarding & Statutory 6-Document Pipeline
- **Why it stands out:** Separates public candidate onboarding (`publicweb`, port `3001`) from authenticated LMS access (`frontend`, port `3000`).
- **Structured Verification Flow:** Candidate Admission Lookup (with roll-number padding normalization like `SP26A1 ↔ SP26A001`) → 6-Digit OTP Verification (`student_otps`) → Family & Emergency Bio-Data (`father_name`, `mother_name`, `blood_group`, `dob`, `nid_birth_cert`, `address`, `emergency_contact`) → 6 Statutory Document Uploads → Registrar Review Queue (`Approve` / `Reject` in `AdminStudents`).

### 1.8 Official Vertical PVC Digital Student ID Card (Front & Back)
- **Why it stands out:** Instead of a generic user badge, `/dashboard/student/profile` (`StudentProfile.tsx`) renders a realistic Bangladeshi university portrait PVC ID card with lanyard punch slot, institutional crest, verified passport portrait (`aspect-[5/6]`), crimson Blood Group badge, dual Student/Registrar SVG signatures, Code-128 style barcode (`JU-{batchCode}-{rollNo}`), and a **Front / Back flip toggle** showing parent info, NID, permanent address, and campus Lost & Found return instructions.

### 1.9 Five-Outcome Batch Semester Promotion & Audit Engine
- **Why it stands out:** Real university progression isn't binary pass/fail.
- **Cohort Progression (`executeBatchPromotion`):** Admins advance entire batches (`batches.semester_count`) while tagging individual students into five academic states: `Active` (`promote`), `On Hold` (`hold`), `Improvement` (`improvement`), `Semester Gap` (`gap`), and `Dropped` (`drop`). Supports later improvement mark submission (`submit-improvement-marks`), reintegration (`reintegrate-student`), and writes immutable audit rows to `batch_promotion_logs`.

### 1.10 Side-by-Side Assignment PDF Grading Studio
- **Why it stands out:** Replaces tedious file downloads while grading (`AssignmentPdfGradingStudio.tsx`). Instructors inspect a student's uploaded PDF solution directly on the left pane while entering marks and written feedback on the right pane, with rapid student-to-student navigation.

### 1.11 Spatial 3D Interactive Entry Experience (`publicweb` + Login)
- **Why it stands out:** Goes beyond flat templates with pointer-reactive 3D geodesic canvas (`Interactive3DOrbitalCanvas.tsx`) that dynamically shifts accents by selected role (`Admin`, `Teacher`, `Student`), paired with scroll-driven 3D campus stages (`Campus3DMonumentCanvas.tsx`, `CampusScrollStage.tsx`, `SpatialTiltCard.tsx`) and automatic `prefers-reduced-motion` pause support.

---

## 2. Recommended Demo & Presentation Spotlight Sequence

If presenting **Scholaris** to a client, supervisor, or viva defense panel, focus on this **6-minute high-impact walkthrough**:

1. **Public Web & Onboarding (`localhost:3001`)** — Showcase the interactive 3D campus showcase and step through the 4-stage E-Onboarding Lookup → OTP → Bio-Data → 6-Document upload flow.
2. **Interactive 3D Login (`localhost:3000/auth/login`)** — Toggle between `Admin`, `Teacher`, and `Student` to show role-adaptive 3D orbital canvas and instant demo credential fills.
3. **Admin Onboarding Queue & Batch Promotion (`/dashboard/admin/users/students` & `/dashboard/admin/academic/promotions`)** — Show 6-document verification approval and 5-outcome batch semester promotion with immutable logs.
4. **Live Teacher Classroom & Slide Presenter (`/dashboard/teacher/classrooms/[id]`)** — Open a lecture PPTX/PDF inside `SlideDeckPresenterModal`, draw whiteboard ink, advance slides (auto-saved to DB), generate a 6-digit check-in PIN, and trigger a live classroom poll.
5. **Student Live Check-In, PVC ID Card & Curriculum Roadmap (`/dashboard/student/classrooms/[id]` & `/profile` & `/courses`)** — Enter the live attendance PIN, vote in the poll, inspect the vertical Front/Back PVC Digital ID Card, and view the 8-semester course roadmap.
6. **Dynamic Grading Policy → Cryptographic Transcript Verification (`/dashboard/teacher/evaluation` → `/verify/transcript/[code]`)** — Publish final grades using `Best-N` policy rules and immediately verify the student's `SC-...` HMAC code on the zero-login public verification page.

---

## 3. Authentication, RBAC & Security Architecture

- **JWT Bearer Authentication (`auth.controller.ts`, `middleware/auth.ts`):** Stateless HMAC-signed JWT tokens issued on `POST /api/auth/login` and validated across protected routes (`GET /api/auth/me`, `POST /api/auth/logout`).
- **Strict Role-Based Access Control (`authorizeRoles(...)`):** Separate authorization guards for `admin`, `teacher`, and `student` across route groups and dashboard layouts.
- **Row-Level Resource Ownership Checks (`utils/ownership.ts`):** Teachers can only open live check-ins, manage grades, upload materials, or reschedule for classrooms they teach; students can only view their own transcripts, submit their own assignments, and check into their enrolled batch's classrooms.
- **Password Hashing & Self-Service Password Rotation (`utils/password.ts`, `POST /api/auth/change-password`):** Automatic `bcryptjs` hashing (including startup migration in `init.ts` that upgrades any legacy plaintext passwords to bcrypt hashes) plus authenticated password change verifying current password before update.
- **Secure File Upload Engine (`upload.routes.ts`):** Multer disk storage persisting PDFs, PPTX decks, images, and attachments under `backend/uploads/` and serving via `/uploads`.
- **Interactive API Documentation (`swagger.ts`):** Live Swagger UI documentation exposed at `/api/docs` (and `/docs`) with OpenAPI JSON spec at `/api/docs.json`.

---

## 4. Public Web Portal (`publicweb` — Port `3001`)

| Module | Route / Component | Capabilities |
|---|---|---|
| **Spatial University Landing Page** | `/` (`page.tsx`, `Campus3DMonumentCanvas`, `CampusScrollStage`, `SpatialTiltCard`) | Live university landing metrics fetched from `GET /api/public/landing-data`, faculty/program explorer (`Engineering & Computing`, `Science`, `Business` tracks), categorized Academic/Admission notice filters, scroll-animated 3D stage, and direct SSO portal links. |
| **4-Step Student E-Onboarding Portal** | `/onboarding` (`StudentOnboardingPortal.tsx`, `StepLookup`, `OtpVerificationModal`, `StepBioData`, `StepDocuments`, `StepConfirmed`) | Step 1: Roll/Email/Phone admission lookup; Step 2: 6-digit OTP challenge; Step 3: Family, Blood Group, DOB, NID/Birth Cert & Emergency Contact capture; Step 4: Upload & preview (`DocumentPreviewModal`) 6 mandatory statutory documents and finalize onboarding. |
| **Transcript Verification Page** | `/verify/transcript/[code]` (Frontend App `:3000`) | Zero-login verification portal validating `SC-<ROLL>-<HMAC>` codes against PostgreSQL `student_transcripts` and displaying verified student identity, CGPA, credits, and course grades. |

---

## 5. Admin / Registrar Portal (`/dashboard/admin`)

### 5.1 Dashboard & Analytics
- **Executive Dashboard (`/dashboard/admin`):** Institution-wide counts (`totalStudents`, `totalTeachers`, `ongoingClassrooms`, `totalBatches`, `avgAttendanceRate`) and activity feed.
- **Reports & Analytics (`/dashboard/admin/reports/*`):**
  - **Student Transcripts (`/reports/transcripts` & `/[studentId]`):** Full multi-semester GPA/CGPA transcript generator with printable view and HMAC verification code.
  - **Semester Results & GPA (`/reports/results`):** Session + batch + semester cohort matrix calculating pass percentages, average GPA, and academic standing.
  - **Attendance Analytics (`/reports/attendance`):** Classroom-by-classroom attendance percentages across sessions.
  - **Test Performance (`/reports/tests`):** Cohort class test performance breakdowns.
  - **At-Risk Radar (`GET /api/admin/reports/at-risk`):** Institution-wide early warning table of students below 75% attendance or 45% coursework marks.

### 5.2 User & Verification Management
- **Students Directory & Onboarding Approval (`/users/students`):** Full CRUD for student profiles, search/batch filter, inspection of 6 statutory onboarding documents, and one-click `Approve` / `Reject` (`POST /api/admin/users/students/:id/approve|reject`).
- **Teachers Directory (`/users/teachers`):** Full CRUD for faculty profiles, department links, and designations.
- **System Admins (`/users/admins`):** Manage administrative accounts (`Super Admin`).

### 5.3 Academic Structure & Cohort Lifecycle
- **Departments & Programs (`/academic/departments`, `/academic/programs`):** Full CRUD for degrees (`12` seeded programs including `B.Sc. CSE`, `SWE`, `EEE`, `BBA`, `PGDIT`, etc.) and `15` departments.
- **Academic Sessions & Batches (`/academic/sessions`, `/academic/batches`):** Manage terms (`Active`, `Upcoming`, `Completed`), batch codes (`SP26-A`, `FA25-A`, `SP25-A`, `FA24-A`, `SP24-A`), sections, and semester counters.
- **Batch Promotion & Progression Engine (`/academic/promotions`):** Preview cohort promotion queue, classify `Promoted / Held / Improvement / Gap / Dropped`, reintegrate non-promoted students, record improvement exam marks, and audit `batch_promotion_logs`.
- **Courses & Curriculum + Syllabus Management (`/academic/courses`, `/academic/syllabus`):** Manage multi-semester degree courses (`credits`, `semester`) and weekly syllabus topics (`week`, `sub_topics[]`, `admin_status`, `teacher_status`, linked slide decks).

### 5.4 Classroom Operations, Monitors & Institutional Settings
- **All Classrooms & Routine (`/academic/classrooms`, `/academic/schedules`):** Create/assign classrooms (course + batch + teacher + room + dates + status), manage weekly class timetable slots, and manage campus rooms (`GET/PATCH /api/admin/academic/rooms`).
- **Class Sessions, Attendance, Assignments, Tests & Results Monitors (`/academic/class-sessions`, `/attendance`, `/assignments`, `/tests`, `/results`):** Centralized oversight across all conducted sessions, attendance logs, assignments, tests, and gradebook entries.
- **Reschedule Requests Monitor:** Review and update status of faculty reschedule/swap requests (`PATCH /api/admin/academic/reschedules/:id`).
- **Announcements & Academic Calendar (`/announcements`, `/calendar`):** Publish `Global`, `Program`, `Batch`, or `Course`-targeted notices with optional file attachments (`attachment_url`) and manage the unified calendar.
- **Settings & Profile (`/settings`, `/profile`):** Update institution name and custom logo (`app_settings.school_name`, `logo_base64`) plus admin account profile/password.

---

## 6. Teacher / Faculty Portal (`/dashboard/teacher`)

### 6.1 Teacher Dashboard & Live Classroom Hub
- **Teacher Dashboard (`/dashboard/teacher`):** Direct active classroom list, teaching workload KPIs, upcoming schedules, and quick access to live classroom tools.
- **My Classrooms & Live Classroom Workspace (`/classrooms`, `/classrooms/[id]` — `LiveClassroomWorkspace`):**
  - Integrated command center displaying course syllabus topics (`WK 1, WK 2...` with `Pending / Current / Done` status), attached slide decks, slide progress (`Slide X of Y`), live class session launcher, and tabbed companion panel (`Roster`, `Topics`, `Notes`, `Sessions`).
  - **Live Attendance PIN Generator:** Launch a time-bounded 6-digit self-check-in PIN and watch checked-in students stream in live.
  - **Live Classroom Polling:** Launch 4-option (`A/B/C/D`) polls during lecture, monitor live bar tallies, and close polls when finished.
  - **In-App Slide Presenter (`SlideDeckPresenterModal`):** Full-screen `.pptx` / `.pdf` presentation viewer with zoom controls, timer, quick quiz/poll creation, DB slide resume memory, and persisted freehand whiteboard pen/highlighter/eraser annotations.

### 6.2 Materials, Syllabus Continuity & Students
- **Course Materials Repository (`/materials`, `/materials/[courseId]`):** Upload PDFs/PPTX/lecture files, delete or attach decks to classrooms/syllabus topics, and view saved slide resume progress across decks.
- **Syllabus & Continuity Tracking (`/syllabus` API, continuity views):** Add, edit, reorder, reset, and mark syllabus topics done while syncing completed slide counts.
- **Students Directory & Early-Warning Radar (`/students`, `/students/[courseId]`, `GET /api/teacher/at-risk`):** View enrolled students per course/batch and inspect flagged at-risk students below 75% attendance or 45% coursework scores.

### 6.3 Attendance, Assessments, Grading Studio & Final Evaluation
- **Attendance (`/attendance`, `/attendance/[courseId]`):** Conduct class sessions (`date`, `topic_covered`, `notes`, `duration`, `slide_summary`) and record/update per-student status (`present`, `absent`, `late`).
- **Assignments & Side-by-Side PDF Grading Studio (`/assignments`, `/assignments/[courseId]/evaluate/[assignmentId]`):** Create/edit/delete assignments, view student text + uploaded PDF attachments + GitHub links in `assignment_submissions`, and grade side-by-side inside `AssignmentPdfGradingStudio`.
- **Class Tests (`/tests`, `/tests/[courseId]/evaluate/[testId]`):** Schedule tests (`test_date`, `duration`, `total_marks`), manage status, and enter per-student marks + remarks.
- **Final Evaluation & Results (`TeacherEvaluation.tsx`, `/evaluation`, `/results`, `/results/[courseId]`):** Configure per-course `evaluation_policy` JSONB (`Best-N` counts, component weights, `75%` attendance eligibility check, late penalties), preview automated letter grades & grade points, and publish official grades to `student_transcripts`.

### 6.4 Scheduling, Notices & Account
- **Conflict-Free Class Reschedules & Slot Swaps (`/reschedules`, `TeacherRescheduleModal`):** Check date-specific conflict-free slots (`GET /api/teacher/reschedules/availability`), submit `Reschedule` requests, or propose/accept/reject peer `Swap` requests with fellow faculty.
- **Calendar, Announcements, Profile & Settings (`/calendar`, `/announcements`, `/profile`, `/settings`):** View weekly timetable merged with approved reschedules, post Course/Batch/Program announcements, edit faculty bio/phone/designation, and update notification preferences or password.

---

## 7. Student Portal (`/dashboard/student`)

### 7.1 Student Dashboard & Classroom Experience
- **Student Dashboard (`/dashboard/student`):** Summarized academic overview with enrolled classrooms, latest announcement banner, upcoming deadlines/tests, and attendance/GPA highlights.
- **My Classrooms & Classroom Detail (`/classrooms`, `/classrooms/[id]` — `StudentClassroomDetail`):**
  - **Class-Wise Academic Timeline:** Chronological log of every conducted session (`date`, `topic_covered`, `duration`, `notes`, `slide_summary`) paired with the student's personal attendance status (`present / absent / late`) for that class.
  - **Live Self-Check-In & Polling Widget:** Enter the instructor's active 6-digit PIN to mark attendance in real time and vote in active lecture polls.
  - **Classroom Tabs:** Dedicated tabs for `Timeline`, `Syllabus` (completion progress), `Materials`, `Assignments`, and `Tests`.

### 7.2 Curriculum, Study Materials, Assessments & Performance
- **My Courses — 8-Semester Curriculum Roadmap (`/courses` — `StudentCoursesRoadmap`):** Distinct from My Classrooms; groups the student's entire degree curriculum across Semesters 1–8 with `Completed`, `Running`, and `Upcoming` status badges and credit totals.
- **Course Materials — Read-Only Study Mode (`/materials` — `StudentMaterials`):** Course-filtered material browser with a distraction-free read-only slide/PDF study viewer (tracking saved slide position without exposing teacher polling/editing tools).
- **Assignments (`/assignments` — `StudentAssignments`):** View active/past assignments, attach real uploaded files via `/api/upload` (persisted on server) plus submission text & GitHub repository URL (`POST /api/student/assignments/:id/submit`), and view graded marks & instructor feedback.
- **Class Tests (`/tests` — `StudentTests`):** View upcoming/completed class tests with linked classroom room, date, duration, total marks, and obtained scores.
- **Attendance Tracker (`/attendance` — `StudentAttendance`):** Course-wise attendance breakdown, percentage calculation, and 75% eligibility standing.
- **Academic Performance & Visual Charts (`/results` — `StudentResults`):** Semester-by-semester GPA progression & coursework visualization powered by `recharts`, accurate `0.00` CGPA handling for fresh Semester 1 cohorts, and print-ready transcript formatting.

### 7.3 Official Identity, Notices, Schedule & Settings
- **My Profile & Official Digital PVC ID Card (`/profile` — `StudentProfile`):**
  - Printable portrait Bangladeshi university PVC Identity Card (Front & Back views) with verified passport portrait, Blood Group badge, dual signatures, and Code-128 style barcode.
  - Complete statutory bio-data & previews of all 6 verified onboarding documents (`resolveFileUrl`-backed), plus self-service update of phone/emergency contact (`PUT /api/student/profile`).
- **Notice Board (`/announcements` — `StudentAnnouncements`):** Dedicated searchable and filterable notice board combining `Global`, `Program`, `Batch`, and `Course` announcements with attachment download/preview links.
- **Dynamic Academic Calendar (`/calendar` — `CalendarView`):** Automatically bound to the logged-in student's real `batchId`, rendering weekly class schedules merged with `class_reschedules`.
- **Settings (`/settings` — `StudentSettings`):** Password change (`POST /api/auth/change-password`), emergency contact updates, and notification preferences (`emailNotifs`, `classAlerts`, `gradeAlerts`).

---

## 8. Shared Platform Modules & Developer Infrastructure

- **Navigation & Shell (`Sidebar.tsx`, `Topbar.tsx`, `menus.ts`, `ClientProviders.tsx`):** Role-specific dynamic sidebar menus (`adminMenu`, `teacherMenu`, `studentMenu`), topbar search/notification/profile interactions, and toast/modal dialog providers.
- **Reusable UI Toolkit (`frontend/src/components/ui/*`):** `DataTable`, `Modal`, `ModalDialog`, `PageHeader`, `PdfCanvasViewer`, `SearchInput`, `SearchableSelect`, `Skeleton` (`TableSkeleton`), `StatusBadge`.
- **Database Seeding & Self-Healing Schema (`backend/src/db/schema.sql`, `backend/src/db/init.ts`):**
  - 30 PostgreSQL tables + performance indexes (`idx_student_transcripts_*`, `idx_students_batch`, `idx_classrooms_batch`, `idx_class_reschedules_*`, etc.).
  - Automatic schema verification and migration at server boot (`initDatabase()`).
  - Pre-seeded realistic academic dataset: `12` Programs, `15` Departments, `5` Academic Sessions, `5` Batches across Semesters 1–8 (`SP26-A` through `SP24-A`), `100` Bangladeshi student profiles with onboarding/transcript history, `3` faculty members, `20` CSE courses, classrooms, syllabi, materials, and schedules.
- **Monorepo Orchestration & E2E Tests (`package.json`, `start.sh`, `backend/tests/e2e_full_flow.mjs`):**
  - Single-command startup via `npm run dev` (`./start.sh`), stop/status (`./start.sh stop|status`), per-app builds (`build:frontend`, `build:backend`, `build:publicweb`), and end-to-end API flow test (`npm run test:e2e`).
