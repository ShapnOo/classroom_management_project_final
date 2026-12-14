export interface OfficialTranscriptCourse {
  courseCode: string;
  courseTitle: string;
  credits: number;
  letterGrade: string;
  gradePoint: number;
  semester?: string;
}

export interface OfficialStudentDocumentInfo {
  name: string;
  rollNo: string;
  degreeName: string;
  sessionName: string;
  registrationNo?: string;
  issueDate?: string;
  publishedDate?: string;
  cgpa: string;
  completedCredits: number;
  requiredCredits?: number;
  verificationCode?: string;
}

/**
 * Injects an explicit @page size rule (A4 portrait or landscape) immediately before printing
 * and removes it after print completes so landscape certificates and portrait transcripts
 * never clip or wrap onto unintended paper orientations.
 */
export function printWithOrientation(orientation: "portrait" | "landscape") {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const existing = document.getElementById("ju-print-page-orientation");
  if (existing) existing.remove();

  const styleEl = document.createElement("style");
  styleEl.id = "ju-print-page-orientation";
  styleEl.media = "print";
  styleEl.textContent =
    orientation === "landscape"
      ? `@page { size: A4 landscape; margin: 7mm; }`
      : `@page { size: A4 portrait; margin: 10mm; }`;
  document.head.appendChild(styleEl);

  const cleanup = () => {
    const el = document.getElementById("ju-print-page-orientation");
    if (el) el.remove();
    window.removeEventListener("afterprint", cleanup);
  };

  window.addEventListener("afterprint", cleanup);
  setTimeout(() => {
    window.print();
  }, 60);
}
