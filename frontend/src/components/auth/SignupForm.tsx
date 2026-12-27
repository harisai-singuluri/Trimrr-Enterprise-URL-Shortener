"use client";

import {useState, type ChangeEvent, type FormEvent} from "react";
import {ArrowRight, Lock, Mail, Upload, User as UserIcon} from "lucide-react";
import {register} from "@/services/authService";
import {useAsyncAction} from "@/hooks/useAsyncAction";
import {validateSignupForm, type ValidationErrors} from "@/lib/validation";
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

interface SignupFormProps {
  onSuccess: () => Promise<void> | void;
}

export function SignupForm({onSuccess}: SignupFormProps) {
  const [formData, setFormData] = useState<{
    name: string;
    email: string;
    password: string;
    profilePic: File | null;
  }>({
    name: "",
    email: "",
    password: "",
    profilePic: null,
  });

  const [fieldErrors, setFieldErrors] = useState<
    ValidationErrors<"name" | "email" | "password">
  >({});

  const {loading, error, execute} = useAsyncAction(register);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const {name, value, files} = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: files ? files[0] ?? null : value,
    }));
    if (fieldErrors[name as "name" | "email" | "password"]) {
      setFieldErrors((prev) => ({...prev, [name]: undefined}));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateSignupForm(formData);
    if (Object.keys(validation).length > 0) {
      setFieldErrors(validation);
      return;
    }

    const signedUp = await execute({
      name: formData.name.trim(),
      email: formData.email.trim(),
      password: formData.password,
      profilePic: formData.profilePic,
    });
    if (signedUp) {
      await onSuccess();
    }
  };

  return (
    <FadeIn>
      <Card className="shadow-xl shadow-slate-100">
        <CardHeader className="pb-3">
          <CardTitle>Create an Account</CardTitle>
          <CardDescription className="text-xs">
            Start shortening links with passcode shields and live analytics
          </CardDescription>
          <ErrorBanner message={error?.message} />
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <label
                htmlFor="signup-name"
                className="text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Full Name
              </label>
              <div className="relative">
                <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="signup-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Alex Johnson"
                  value={formData.name}
                  onChange={handleChange}
                  className="h-11 pl-10"
                />
              </div>
              <ErrorBanner message={fieldErrors.name} />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="signup-email"
                className="text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="signup-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="alex@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  className="h-11 pl-10"
                />
              </div>
              <ErrorBanner message={fieldErrors.email} />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="signup-password"
                className="text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <PasswordInput
                  id="signup-password"
                  name="password"
                  autoComplete="new-password"
                  placeholder="Minimum 6 characters"
                  value={formData.password}
                  onChange={handleChange}
                  className="h-11 pl-10"
                />
              </div>
              <ErrorBanner message={fieldErrors.password} />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="signup-avatar"
                className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                <Upload className="h-3.5 w-3.5 text-slate-400" />
                Profile Picture (Optional)
              </label>
              <Input
                id="signup-avatar"
                name="profilePic"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleChange}
                className="h-11 cursor-pointer pt-2 text-xs text-slate-500 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-indigo-600"
              />
              {formData.profilePic && (
                <p className="text-[11px] font-medium text-indigo-600">
                  Selected: {formData.profilePic.name}
                </p>
              )}
            </div>
          </CardContent>

          <CardFooter className="pt-2">
            <Button
              type="submit"
              disabled={loading}
              className="h-11 w-full gap-2 rounded-xl shadow-md shadow-indigo-100"
            >
              {loading ? (
                <span>Creating workspace...</span>
              ) : (
                <>
                  Create Account <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </FadeIn>
  );
}
