"use client";

import {Suspense, useEffect} from "react";
import {useRouter, useSearchParams} from "next/navigation";
import {Link2} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import {LoginForm} from "@/components/auth/LoginForm";
import {SignupForm} from "@/components/auth/SignupForm";
import {Tabs, TabsContent, TabsList, TabsTrigger} from "@/components/ui/tabs";

function AuthView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const {isAuthenticated, loading, authReady, refreshUser} = useAuth();
  const pendingLink = searchParams.get("createNew");

  const nextDestination = pendingLink
    ? `/dashboard?createNew=${encodeURIComponent(pendingLink)}`
    : "/dashboard";

  useEffect(() => {
    if (authReady && isAuthenticated && !loading) {
      router.replace(nextDestination);
    }
  }, [authReady, isAuthenticated, loading, router, nextDestination]);

  const handleAuthSuccess = async () => {
    await refreshUser();
    router.push(nextDestination);
  };

  return (
    <div className="flex flex-col items-center pb-20 pt-10">
      <div className="flex w-full max-w-md flex-col items-center gap-6">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-600 shadow-sm">
            <Link2 className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            {pendingLink ? "Sign in to Shorten Link" : "Welcome Back"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Access your secure dashboard, analytics, and custom QR codes
          </p>
        </div>

        <Tabs defaultValue="login" className="w-full">
          <TabsList className="mb-3 grid w-full grid-cols-2">
            <TabsTrigger value="login">Sign In</TabsTrigger>
            <TabsTrigger value="signup">Create Account</TabsTrigger>
          </TabsList>
          <TabsContent value="login">
            <LoginForm onSuccess={handleAuthSuccess} />
          </TabsContent>
          <TabsContent value="signup">
            <SignupForm onSuccess={handleAuthSuccess} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center text-xs text-slate-400">
          Loading authentication...
        </div>
      }
    >
      <AuthView />
    </Suspense>
  );
}
