"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { loadMerchantSession } from "@/lib/session";

const publicPaths = new Set(["/", "/login"]);

export function MerchantRouteGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const isPublic = publicPaths.has(pathname);

  useEffect(() => {
    if (isPublic) {
      setAllowed(true);
      return;
    }
    if (!loadMerchantSession()?.accessToken) {
      setAllowed(false);
      router.replace("/login");
      return;
    }
    setAllowed(true);
  }, [isPublic, pathname, router]);

  return allowed ? <>{children}</> : null;
}
