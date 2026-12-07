import LoginWorkspace from "@/components/auth/LoginWorkspace";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Login | Jahangirnagar University Academic & Classroom Management",
  description: "Sign in to your Academic Workspace for Jahangirnagar University",
};

export default function LoginPage() {
  return <LoginWorkspace />;
}
