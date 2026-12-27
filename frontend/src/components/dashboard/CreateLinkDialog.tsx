"use client";

import {useEffect, useMemo, useState, type ChangeEvent} from "react";
import {useRouter, useSearchParams} from "next/navigation";
import {Calendar, Flame, Lock, Plus, QrCode, Sparkles} from "lucide-react";
import {createUrl} from "@/services/urlService";
import {useAsyncAction} from "@/hooks/useAsyncAction";
import {
  getLocalDateTimeMin,
  getLocalTimeZone,
  toUtcIsoString,
} from "@/lib/date";
import {validateLinkForm, type LinkValidationField, type ValidationErrors} from "@/lib/validation";
import {Button} from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {ErrorBanner} from "@/components/ui/error-banner";
import {Input} from "@/components/ui/input";
import {PasswordInput} from "@/components/ui/password-input";

interface FormState {
  title: string;
  longUrl: string;
  customUrl: string;
  expiresAt: string;
  password: string;
  maxClicks: string;
  qrForegroundColor: string;
  qrBackgroundColor: string;
}

const initialFormState = (prefillUrl = ""): FormState => ({
  title: "",
  longUrl: prefillUrl,
  customUrl: "",
  expiresAt: "",
  password: "",
  maxClicks: "",
  qrForegroundColor: "#0F172A",
  qrBackgroundColor: "#FFFFFF",
});

export function CreateLinkDialog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefillLink = searchParams.get("createNew");

  const [open, setOpen] = useState(Boolean(prefillLink));
  const [minDateTime, setMinDateTime] = useState(getLocalDateTimeMin);
  const [formValues, setFormValues] = useState<FormState>(() =>
    initialFormState(prefillLink || "")
  );
  const [fieldErrors, setFieldErrors] = useState<
    ValidationErrors<LinkValidationField>
  >({});

  const localTimeZone = useMemo(() => getLocalTimeZone(), []);
  const {loading, error, execute} = useAsyncAction(createUrl);

  useEffect(() => {
    if (prefillLink) {
      setOpen(true);
      setFormValues((prev) => ({...prev, longUrl: prefillLink}));
    }
  }, [prefillLink]);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      setMinDateTime(getLocalDateTimeMin());
      return;
    }

    setFieldErrors({});
    setFormValues(initialFormState(""));
    if (prefillLink) {
      router.replace("/dashboard");
    }
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const {id, value} = event.target;
    setFormValues((prev) => ({...prev, [id]: value}));
    const errorKey = id === "longUrl" ? "destinationUrl" : id;
    if (fieldErrors[errorKey as keyof typeof fieldErrors]) {
      setFieldErrors((prev) => ({...prev, [errorKey]: undefined}));
    }
  };

  const handleSubmit = async () => {
    const validation = validateLinkForm({
      title: formValues.title,
      destinationUrl: formValues.longUrl,
      customUrl: formValues.customUrl,
      expiresAt: formValues.expiresAt,
      password: formValues.password,
      maxClicks: formValues.maxClicks,
    });

    if (Object.keys(validation).length > 0) {
      setFieldErrors(validation);
      return;
    }

    const created = await execute({
      title: formValues.title.trim(),
      originalUrl: formValues.longUrl.trim(),
      customUrl: formValues.customUrl.trim() || null,
      expiresAt: toUtcIsoString(formValues.expiresAt),
      password: formValues.password || null,
      maxClicks: formValues.maxClicks ? parseInt(formValues.maxClicks, 10) : null,
      qrForegroundColor: formValues.qrForegroundColor,
      qrBackgroundColor: formValues.qrBackgroundColor,
    });

    if (created) {
      setOpen(false);
      router.push(`/link/${created.id}`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="h-11 gap-2 rounded-xl px-5 shadow-md shadow-indigo-100">
          <Plus className="h-4 w-4" />
          Create Short Link
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader className="border-b border-slate-100 pb-3">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Sparkles className="h-5 w-5 text-indigo-600" />
            Create Secure Short Link
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="title"
              className="text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Link Title *
            </label>
            <Input
              id="title"
              placeholder="e.g. Portfolio Website or Q3 Presentation"
              value={formValues.title}
              onChange={handleChange}
            />
            <ErrorBanner message={fieldErrors.title} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="longUrl"
              className="text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Destination URL *
            </label>
            <Input
              id="longUrl"
              placeholder="https://example.com/very-long-original-url"
              value={formValues.longUrl}
              onChange={handleChange}
            />
            <ErrorBanner message={fieldErrors.destinationUrl} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="customUrl"
              className="text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Custom Alias (Optional)
            </label>
            <div className="flex items-center gap-2">
              <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-500">
                trim/
              </span>
              <Input
                id="customUrl"
                placeholder="my-cool-link"
                value={formValues.customUrl}
                onChange={handleChange}
              />
            </div>
            <ErrorBanner message={fieldErrors.customUrl} />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="expiresAt"
                className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Expiration Date (Optional)
              </label>
              {formValues.expiresAt && (
                <button
                  type="button"
                  onClick={() => setFormValues((prev) => ({...prev, expiresAt: ""}))}
                  className="text-[11px] font-semibold text-slate-400 hover:text-slate-600"
                >
                  Clear
                </button>
              )}
            </div>
            <Input
              id="expiresAt"
              type="datetime-local"
              min={minDateTime}
              value={formValues.expiresAt}
              onChange={handleChange}
            />
            <p className="text-[11px] text-slate-400">
              Uses your local timezone ({localTimeZone}) and converts cleanly to UTC.
            </p>
            <ErrorBanner message={fieldErrors.expiresAt} />
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5">
            <label
              htmlFor="password"
              className="flex items-center gap-1.5 text-xs font-semibold text-indigo-900"
            >
              <Lock className="h-3.5 w-3.5 text-indigo-600" />
              Passcode Protection (Optional)
            </label>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              placeholder="Set a secret passcode (min 4 chars)"
              value={formValues.password}
              onChange={handleChange}
              className="border-indigo-200 bg-white"
            />
            <p className="text-[11px] text-indigo-600/80">
              Visitors must enter this passcode before being redirected.
            </p>
            <ErrorBanner message={fieldErrors.password} />
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-rose-100 bg-rose-50/50 p-3.5">
            <label
              htmlFor="maxClicks"
              className="flex items-center gap-1.5 text-xs font-semibold text-rose-900"
            >
              <Flame className="h-3.5 w-3.5 text-rose-600" />
              Self-Destruct Click Limit (Optional)
            </label>
            <Input
              id="maxClicks"
              type="number"
              min="1"
              step="1"
              placeholder="e.g. 1 for single-use burner link, or 50"
              value={formValues.maxClicks}
              onChange={handleChange}
              className="border-rose-200 bg-white"
            />
            <p className="text-[11px] text-rose-600/80">
              The link automatically self-destructs after reaching this many clicks.
            </p>
            <ErrorBanner message={fieldErrors.maxClicks} />
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-violet-100 bg-violet-50/50 p-3.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-violet-900">
              <QrCode className="h-3.5 w-3.5 text-violet-600" />
              Custom QR Studio Colors
            </span>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-violet-200 bg-white p-2">
                <input
                  type="color"
                  id="qrForegroundColor"
                  value={formValues.qrForegroundColor}
                  onChange={handleChange}
                  className="h-7 w-7 cursor-pointer rounded border-0"
                />
                <div className="text-xs text-slate-600">
                  <span className="block font-medium">QR Dots</span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {formValues.qrForegroundColor}
                  </span>
                </div>
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-violet-200 bg-white p-2">
                <input
                  type="color"
                  id="qrBackgroundColor"
                  value={formValues.qrBackgroundColor}
                  onChange={handleChange}
                  className="h-7 w-7 cursor-pointer rounded border-0"
                />
                <div className="text-xs text-slate-600">
                  <span className="block font-medium">Background</span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {formValues.qrBackgroundColor}
                  </span>
                </div>
              </label>
            </div>
          </div>

          <ErrorBanner message={error?.message} />
        </div>

        <DialogFooter className="border-t border-slate-100 pt-3">
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            className="h-11 w-full rounded-xl px-6 shadow-md shadow-indigo-100 sm:w-auto"
          >
            {loading ? "Generating..." : "Generate Short Link"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
