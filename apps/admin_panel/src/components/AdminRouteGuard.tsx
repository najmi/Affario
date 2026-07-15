"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { readAdminSession } from "@/lib/api";

const publicPaths = new Set(["/", "/login"]);

export function AdminRouteGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const isPublic = publicPaths.has(pathname);

  useEffect(() => {
    if (isPublic) {
      setAllowed(true);
      return;
    }

    if (!readAdminSession()?.accessToken) {
      setAllowed(false);
      router.replace("/login");
      return;
    }

    setAllowed(true);
  }, [isPublic, pathname, router]);

  return allowed ? <>{children}</> : null;
}
