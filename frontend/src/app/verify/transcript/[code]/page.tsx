"use client";

import { useParams } from "next/navigation";
import TranscriptVerifier from "@/components/verify/TranscriptVerifier";

export default function VerifyTranscriptCodePage() {
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params?.code || "");

  return <TranscriptVerifier initialCode={code} />;
}
