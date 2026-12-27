"use client";

import Link from "next/link";
import {useParams} from "next/navigation";
import {useState, type FormEvent} from "react";
import {ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Lock} from "lucide-react";
import {unlockProtectedUrl} from "@/services/urlService";
import {normalizeDestinationUrl} from "@/services/clickService";
import {Button} from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {Input} from "@/components/ui/input";

export default function UnlockPage() {
  const params = useParams<{code: string}>();
  const code = params.code;

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!code) return;
    if (!password.trim()) {
      setError("Please enter the passcode.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await unlockProtectedUrl({code, password});
      if (response?.originalUrl) {
        window.location.href = normalizeDestinationUrl(response.originalUrl);
        return;
      }
      throw new Error("Unable to resolve destination URL.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Incorrect passcode. Please try again."
      );
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="pb-2 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-600 shadow-inner">
            <Lock className="h-7 w-7" />
          </div>
          <CardTitle className="text-2xl">Protected Link</CardTitle>
          <CardDescription className="mt-1">
            This short link is locked with a passcode. Enter the secret key to proceed.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
              >
                <KeyRound className="h-4 w-4 shrink-0 text-rose-500" />
                <span>{error}</span>
              </div>
            )}

            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                aria-label="Passcode"
                placeholder="Enter passcode..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                className="h-12 pr-10 text-base"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide passcode" : "Show passcode"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="h-12 w-full gap-2 rounded-xl text-base shadow-md shadow-indigo-100"
            >
              {loading ? (
                <span>Unlocking...</span>
              ) : (
                <>
                  Unlock &amp; Redirect
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>

            <div className="pt-2 text-center">
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-600"
              >
                <ArrowLeft className="h-3 w-3" />
                Back to Homepage
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
