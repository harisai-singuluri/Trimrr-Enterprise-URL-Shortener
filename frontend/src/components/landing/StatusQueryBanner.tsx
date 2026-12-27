"use client";

import {useRouter, useSearchParams} from "next/navigation";
import {AlertCircle, X} from "lucide-react";

export function StatusQueryBanner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const errorMessage = searchParams.get("error");

  if (!errorMessage) {
    return null;
  }

  return (
    <div
      role="alert"
      className="mb-6 flex w-full max-w-2xl items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 shadow-sm"
    >
      <div className="flex items-center gap-2.5">
        <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
        <span>{errorMessage}</span>
      </div>
      <button
        type="button"
        aria-label="Dismiss notice"
        onClick={() => router.replace("/")}
        className="rounded-lg p-1 text-rose-500 transition hover:bg-rose-100 hover:text-rose-800"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
