"use client";

import {useState, type ChangeEvent, type FormEvent} from "react";
import {ArrowRight, CheckCircle2, Lock, Mail} from "lucide-react";
import {login} from "@/services/authService";
import {useAsyncAction} from "@/hooks/useAsyncAction";
import {validateLoginForm, type ValidationErrors} from "@/lib/validation";
import {Button} from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {ErrorBanner} from "@/components/ui/error-banner";
import {Input} from "@/components/ui/input";
import {FadeIn} from "@/components/ui/motion";
import {PasswordInput} from "@/components/ui/password-input";

interface LoginFormProps {
  onSuccess: () => Promise<void> | void;
}

export function LoginForm({onSuccess}: LoginFormProps) {
  const [formData, setFormData] = useState({email: "", password: ""});
  const [demoNotice, setDemoNotice] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    ValidationErrors<"email" | "password">
  >({});

  const {loading, error, execute} = useAsyncAction(login);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const {name, value} = event.target;
    setFormData((prev) => ({...prev, [name]: value}));
    setDemoNotice(false);
    if (fieldErrors[name as "email" | "password"]) {
      setFieldErrors((prev) => ({...prev, [name]: undefined}));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateLoginForm(formData);
    if (Object.keys(validation).length > 0) {
      setFieldErrors(validation);
      return;
    }

    const authenticated = await execute({
      email: formData.email.trim(),
      password: formData.password,
    });
    if (authenticated) {
      await onSuccess();
    }
  };

  const fillDemoAccount = () => {
    setFormData({
      email: "demo@trimrr.com",
      password: "password123",
    });
    setFieldErrors({});
    setDemoNotice(true);
  };

  return (
    <FadeIn>
      <Card className="shadow-xl shadow-slate-100">
        <CardHeader className="pb-3">
          <CardTitle>Sign In</CardTitle>
          <CardDescription className="text-xs">
            Enter your email and password to access your dashboard
          </CardDescription>
          <ErrorBanner message={error?.message} />
          {demoNotice && !error && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>Demo credentials loaded. Click Sign In to continue.</span>
            </div>
          )}
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  className="h-11 pl-10"
                />
              </div>
              <ErrorBanner message={fieldErrors.email} />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <PasswordInput
                  id="login-password"
                  name="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  className="h-11 pl-10"
                />
              </div>
              <ErrorBanner message={fieldErrors.password} />
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-3 pt-2">
            <Button
              type="submit"
              disabled={loading}
              className="h-11 w-full gap-2 rounded-xl shadow-md shadow-indigo-100"
            >
              {loading ? (
                <span>Signing in...</span>
              ) : (
                <>
                  Sign In <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>

            <div className="relative my-1 flex w-full items-center justify-center">
              <div className="w-full border-t border-slate-200" />
              <span className="absolute bg-white px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                or try demo
              </span>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={fillDemoAccount}
              className="h-10 w-full rounded-xl text-xs text-slate-600"
            >
              Fill Demo Credentials (demo@trimrr.com)
            </Button>
          </CardFooter>
        </form>
      </Card>
    </FadeIn>
  );
}
