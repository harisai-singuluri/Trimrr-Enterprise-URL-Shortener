"use client";

import {useEffect, type ReactNode} from "react";
import {useRouter} from "next/navigation";
import {useAuth} from "@/context/AuthContext";

export function AuthGuard({children}: {children: ReactNode}) {
  const {authReady, loading, isAuthenticated} = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (authReady && !loading && !isAuthenticated) {
      router.replace("/auth");
    }
  }, [authReady, loading, isAuthenticated, router]);

  if (!authReady || loading || !isAuthenticated) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[55vh] flex-col items-center justify-center gap-3"
      >
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
        <p className="text-xs font-medium text-slate-400">
          Verifying workspace session...
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
