"use client";

import { StoreProvider } from "@/lib/store";
import { authStorage } from "@/lib/api";
import { ReactNode, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

export default function ClientProviders({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const token = authStorage.getToken();
    const user = authStorage.getUser();

    if (!token || !user?.role) {
      setAuthorized(false);
      router.replace("/auth/login");
      return;
    }

    const role = String(user.role).toLowerCase();
    const expectedPrefix =
      role === "admin"
        ? "/dashboard/admin"
        : role === "teacher"
        ? "/dashboard/teacher"
        : "/dashboard/student";

    if (
      pathname.startsWith("/dashboard/admin") ||
      pathname.startsWith("/dashboard/teacher") ||
      pathname.startsWith("/dashboard/student")
    ) {
      if (!pathname.startsWith(expectedPrefix)) {
        setAuthorized(false);
        router.replace(expectedPrefix);
        return;
      }
    } else if (pathname === "/dashboard") {
      setAuthorized(false);
      router.replace(expectedPrefix);
      return;
    }

    setAuthorized(true);
  }, [pathname, router]);

  if (!authorized) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-50 text-slate-600 text-xs font-semibold">
        Verifying session...
      </div>
    );
  }

  return <StoreProvider>{children}</StoreProvider>;
}
