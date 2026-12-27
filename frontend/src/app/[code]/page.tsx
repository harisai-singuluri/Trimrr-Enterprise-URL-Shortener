"use client";

import Link from "next/link";
import {useParams, useRouter} from "next/navigation";
import {useEffect, useRef, useState} from "react";
import {ArrowLeft, ShieldAlert} from "lucide-react";
import {resolveShortCode} from "@/services/urlService";
import {recordClickAndRedirect} from "@/services/clickService";
import {Button} from "@/components/ui/button";

export default function RedirectPage() {
  const params = useParams<{code: string}>();
  const code = params.code;
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const handledCodeRef = useRef<string | null>(null);

  useEffect(() => {
    if (!code) {
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrorMessage(null);

    resolveShortCode(code)
      .then(async (resolved) => {
        if (cancelled) return;

        if (resolved.hasPassword) {
          router.replace(`/unlock/${encodeURIComponent(code)}`);
          return;
        }

        if (!resolved.isActive || resolved.isExpired) {
          setErrorMessage(
            "This link has reached its self-destruct click limit, passed its expiration timestamp, or was paused by its owner."
          );
          setLoading(false);
          return;
        }

        if (handledCodeRef.current === code) {
          return;
        }
        handledCodeRef.current = code;

        await recordClickAndRedirect({
          urlId: resolved.id,
          originalUrl: resolved.originalUrl,
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "This link has reached its usage limit or is no longer available."
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [code, router]);

  if (loading && !errorMessage) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
        <p className="animate-pulse text-sm font-medium text-slate-500">
          Redirecting you securely...
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-600 shadow-sm">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <h1 className="mb-2 text-2xl font-bold text-slate-900">
        Link Unavailable or Expired
      </h1>
      <p className="mb-6 max-w-md text-sm text-slate-600">
        {errorMessage ||
          "This link has reached its self-destruct click limit, passed its expiration timestamp, or was paused by its owner."}
      </p>
      <Button asChild variant="outline" className="gap-2 rounded-xl">
        <Link href="/">
          <ArrowLeft className="h-4 w-4" />
          Go to Homepage
        </Link>
      </Button>
    </div>
  );
}
