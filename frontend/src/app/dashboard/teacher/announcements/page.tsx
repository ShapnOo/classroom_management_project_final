"use client";

import { useEffect, useState } from "react";
import AnnouncementsManager from "@/components/dashboard/shared/AnnouncementsManager";
import { authStorage } from "@/lib/api";

export default function TeacherAnnouncementsPage() {
  const [user, setUser] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    const u = authStorage.getUser();
    if (u) setUser({ id: u.id, name: u.name });
  }, []);

  return (
    <AnnouncementsManager
      role="Teacher"
      authorId={user?.id || ""}
      authorName={user?.name || "Faculty Member"}
    />
  );
}
