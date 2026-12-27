"use client";

import {useEffect, useMemo, useState, type ChangeEvent} from "react";
import {Calendar, Flame, Pencil, QrCode} from "lucide-react";
import {updateUrl} from "@/services/urlService";
import {
  getLocalDateTimeMin,
  getLocalTimeZone,
  toLocalDateTimeInput,
  toUtcIsoString,
} from "@/lib/date";
import {validateLinkForm, type ValidationErrors} from "@/lib/validation";
import type {ShortUrl} from "@/types/url";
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

interface EditLinkDialogProps {
  url: ShortUrl | null;
  onUpdated?: (updated: ShortUrl) => void;
}

interface EditFormState {
  title: string;
  originalUrl: string;
  expiresAt: string;
  maxClicks: string;
  qrForegroundColor: string;
  qrBackgroundColor: string;
}

const buildFormState = (url: ShortUrl | null): EditFormState => ({
  title: url?.title || "",
  originalUrl: url?.originalUrl || "",
  expiresAt: toLocalDateTimeInput(url?.expiresAt),
  maxClicks: url?.maxClicks ? String(url.maxClicks) : "",
  qrForegroundColor: url?.qrForegroundColor || "#0F172A",
  qrBackgroundColor: url?.qrBackgroundColor || "#FFFFFF",
});

export function EditLinkDialog({url, onUpdated}: EditLinkDialogProps) {
  const [open, setOpen] = useState(false);
  const [minDateTime, setMinDateTime] = useState(getLocalDateTimeMin);
  const [formValues, setFormValues] = useState<EditFormState>(() => buildFormState(url));
  const [fieldErrors, setFieldErrors] = useState<
    ValidationErrors<"title" | "destinationUrl" | "expiresAt" | "maxClicks">
  >({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const localTimeZone = useMemo(() => getLocalTimeZone(), []);
  const initialExpiresAt = useMemo(
    () => toLocalDateTimeInput(url?.expiresAt),
    [url?.expiresAt]
  );

  useEffect(() => {
    if (open && url) {
      setFormValues(buildFormState(url));
      setMinDateTime(getLocalDateTimeMin());
      setFieldErrors({});
      setApiError(null);
    }
  }, [open, url]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const {id, value} = event.target;
    setFormValues((prev) => ({...prev, [id]: value}));
    const key = id === "originalUrl" ? "destinationUrl" : id;
    if (fieldErrors[key as keyof typeof fieldErrors]) {
      setFieldErrors((prev) => ({...prev, [key]: undefined}));
    }
  };

  const handleSave = async () => {
    if (!url) return;
    setApiError(null);

    const validation = validateLinkForm({
      title: formValues.title,
      destinationUrl: formValues.originalUrl,
      expiresAt: formValues.expiresAt,
      initialExpiresAt,
      maxClicks: formValues.maxClicks,
    });

    if (Object.keys(validation).length > 0) {
      setFieldErrors(validation);
      return;
    }

    setSaving(true);
    try {
      const hasClearedExpiry = Boolean(url.expiresAt && !formValues.expiresAt);
      const hasClearedMaxClicks = Boolean(url.maxClicks && !formValues.maxClicks);

      const updated = await updateUrl({
        id: url.id,
        title: formValues.title.trim(),
        originalUrl: formValues.originalUrl.trim(),
        expiresAt: formValues.expiresAt ? toUtcIsoString(formValues.expiresAt) : null,
        clearExpiresAt: hasClearedExpiry,
        maxClicks: formValues.maxClicks ? parseInt(formValues.maxClicks, 10) : null,
        clearMaxClicks: hasClearedMaxClicks,
        qrForegroundColor: formValues.qrForegroundColor,
        qrBackgroundColor: formValues.qrBackgroundColor,
      });

      setOpen(false);
      onUpdated?.(updated);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to update link.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          disabled={!url}
          className="h-10 gap-2 rounded-xl border-indigo-200 bg-indigo-50/50 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit Link
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader className="border-b border-slate-100 pb-3">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Pencil className="h-4 w-4 text-indigo-600" />
            Edit Short Link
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
              value={formValues.title}
              onChange={handleChange}
            />
            <ErrorBanner message={fieldErrors.title} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="originalUrl"
              className="text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Destination URL *
            </label>
            <Input
              id="originalUrl"
              value={formValues.originalUrl}
              onChange={handleChange}
            />
            <ErrorBanner message={fieldErrors.destinationUrl} />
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

          <div className="flex flex-col gap-2 rounded-xl border border-rose-100 bg-rose-50/50 p-3.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="maxClicks"
                className="flex items-center gap-1.5 text-xs font-semibold text-rose-900"
              >
                <Flame className="h-3.5 w-3.5 text-rose-600" />
                Self-Destruct Click Limit (Optional)
              </label>
              {formValues.maxClicks && (
                <button
                  type="button"
                  onClick={() => setFormValues((prev) => ({...prev, maxClicks: ""}))}
                  className="text-[11px] font-semibold text-rose-400 hover:text-rose-600"
                >
                  Clear
                </button>
              )}
            </div>
            <Input
              id="maxClicks"
              type="number"
              min="1"
              step="1"
              placeholder="Leave blank for unlimited clicks"
              value={formValues.maxClicks}
              onChange={handleChange}
              className="border-rose-200 bg-white"
            />
            <ErrorBanner message={fieldErrors.maxClicks} />
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-violet-100 bg-violet-50/50 p-3.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-violet-900">
              <QrCode className="h-3.5 w-3.5 text-violet-600" />
              QR Code Colors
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

          <ErrorBanner message={apiError} />
        </div>

        <DialogFooter className="border-t border-slate-100 pt-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={saving}
            className="h-11 rounded-xl"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="h-11 rounded-xl px-6 shadow-md shadow-indigo-100"
          >
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
