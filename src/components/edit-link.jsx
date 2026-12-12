import {useEffect, useMemo, useState} from "react";
import * as yup from "yup";
import {BeatLoader} from "react-spinners";
import {Calendar, Flame, Pencil, QrCode} from "lucide-react";

import {Button} from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import Error from "./error";
import {updateUrl} from "@/db/apiUrls";
import {
  getLocalDateTimeMin,
  getLocalTimeZone,
  toLocalDateTimeInput,
  toUtcIsoString,
} from "@/lib/date-utils";

const buildFormValues = (url) => ({
  title: url?.title || "",
  originalUrl: url?.original_url || "",
  expiresAt: toLocalDateTimeInput(url?.expires_at),
  maxClicks: url?.max_clicks ? String(url.max_clicks) : "",
  qrForegroundColor: url?.qr_fg_color || "#0F172A",
  qrBackgroundColor: url?.qr_bg_color || "#FFFFFF",
});

export function EditLink({url, onUpdated}) {
  const [open, setOpen] = useState(false);
  const [minDateTime, setMinDateTime] = useState(getLocalDateTimeMin);
  const [formValues, setFormValues] = useState(() => buildFormValues(url));
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [saving, setSaving] = useState(false);

  const localTimeZone = useMemo(() => getLocalTimeZone(), []);
  const initialExpiresAt = useMemo(
    () => toLocalDateTimeInput(url?.expires_at),
    [url?.expires_at]
  );

  useEffect(() => {
    if (open && url) {
      setFormValues(buildFormValues(url));
      setMinDateTime(getLocalDateTimeMin());
      setErrors({});
      setApiError(null);
    }
  }, [open, url]);

  const schema = yup.object().shape({
    title: yup.string().trim().required("Title is required"),
    originalUrl: yup
      .string()
      .trim()
      .url("Must be a valid URL starting with http:// or https://")
      .required("Destination URL is required"),
    expiresAt: yup
      .string()
      .nullable()
      .test("is-future", "Expiration date must be in the future", (value) => {
        if (!value || value === initialExpiresAt) return true;
        const ts = new Date(value).getTime();
        return !Number.isNaN(ts) && ts > Date.now();
      }),
    maxClicks: yup
      .number()
      .transform((value, originalValue) =>
        originalValue === "" || originalValue === null || originalValue === undefined
          ? null
          : value
      )
      .typeError("Click limit must be a valid number")
      .nullable()
      .integer("Click limit must be a whole number")
      .min(1, "Click limit must be at least 1"),
    qrForegroundColor: yup.string().nullable(),
    qrBackgroundColor: yup.string().nullable(),
  });

  const handleChange = (e) => {
    const {id, value} = e.target;
    setFormValues((prev) => ({
      ...prev,
      [id]: value,
    }));
    if (errors[id]) {
      setErrors((prev) => ({...prev, [id]: undefined}));
    }
  };

  const handleSave = async () => {
    setErrors({});
    setApiError(null);

    try {
      await schema.validate(formValues, {abortEarly: false});
    } catch (e) {
      const validationErrors = {};
      if (e?.inner && e.inner.length > 0) {
        e.inner.forEach((err) => {
          if (err.path && !validationErrors[err.path]) {
            validationErrors[err.path] = err.message;
          }
        });
      }
      setErrors(validationErrors);
      return;
    }

    setSaving(true);
    try {
      const hasClearedExpiry = Boolean(url?.expires_at && !formValues.expiresAt);
      const hasClearedMaxClicks = Boolean(url?.max_clicks && !formValues.maxClicks);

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
      if (onUpdated) {
        onUpdated(updated);
      }
    } catch (err) {
      setApiError(err?.message || "Failed to update link.");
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
          className="text-xs font-semibold text-indigo-700 bg-indigo-50/50 hover:bg-indigo-50 border-indigo-200 h-10 rounded-xl gap-2 transition"
        >
          <Pencil className="w-3.5 h-3.5" /> Edit Link
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg bg-white border border-slate-200 text-slate-900 shadow-2xl rounded-2xl p-6 max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-2 border-b border-slate-100">
          <DialogTitle className="font-bold text-xl text-slate-900 flex items-center gap-2">
            <Pencil className="w-4 h-4 text-indigo-600" />
            Edit Short Link
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-600 font-semibold uppercase tracking-wider">
              Link Title *
            </label>
            <Input
              id="title"
              placeholder="e.g. Portfolio Website"
              value={formValues.title}
              onChange={handleChange}
              className="border-slate-200 focus-visible:ring-indigo-500 text-slate-900"
            />
            {errors.title && <Error message={errors.title} />}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-600 font-semibold uppercase tracking-wider">
              Destination URL *
            </label>
            <Input
              id="originalUrl"
              placeholder="https://example.com/updated-destination"
              value={formValues.originalUrl}
              onChange={handleChange}
              className="border-slate-200 focus-visible:ring-indigo-500 text-slate-900"
            />
            {errors.originalUrl && <Error message={errors.originalUrl} />}
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs text-slate-600 font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Expiration Date (Optional)
              </label>
              {formValues.expiresAt && (
                <button
                  type="button"
                  onClick={() =>
                    setFormValues((prev) => ({...prev, expiresAt: ""}))
                  }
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
              className="border-slate-200 focus-visible:ring-indigo-500 text-slate-900"
            />
            <p className="text-[11px] text-slate-400">
              Uses your local timezone ({localTimeZone}) and converts cleanly to UTC.
            </p>
            {errors.expiresAt && <Error message={errors.expiresAt} />}
          </div>

          <div className="p-3.5 rounded-xl border border-rose-100 bg-rose-50/50 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-xs text-rose-900 font-semibold flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-rose-600" />
                Self-Destruct Click Limit (Optional)
              </label>
              {formValues.maxClicks && (
                <button
                  type="button"
                  onClick={() =>
                    setFormValues((prev) => ({...prev, maxClicks: ""}))
                  }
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
              className="bg-white border-rose-200 focus-visible:ring-rose-500 text-slate-900 text-sm"
            />
            {errors.maxClicks && <Error message={errors.maxClicks} />}
          </div>

          <div className="p-3.5 rounded-xl border border-violet-100 bg-violet-50/50 flex flex-col gap-2">
            <label className="text-xs text-violet-900 font-semibold flex items-center gap-1.5">
              <QrCode className="w-3.5 h-3.5 text-violet-600" />
              QR Code Colors
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2 bg-white p-2 rounded-lg border border-violet-200">
                <input
                  type="color"
                  id="qrForegroundColor"
                  value={formValues.qrForegroundColor}
                  onChange={handleChange}
                  className="w-7 h-7 rounded border-0 cursor-pointer"
                />
                <div className="text-xs text-slate-600">
                  <span className="block font-medium">QR Dots</span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {formValues.qrForegroundColor}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-white p-2 rounded-lg border border-violet-200">
                <input
                  type="color"
                  id="qrBackgroundColor"
                  value={formValues.qrBackgroundColor}
                  onChange={handleChange}
                  className="w-7 h-7 rounded border-0 cursor-pointer"
                />
                <div className="text-xs text-slate-600">
                  <span className="block font-medium">Background</span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {formValues.qrBackgroundColor}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {apiError && <Error message={apiError} />}

        <DialogFooter className="sm:justify-end gap-2 pt-2 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={saving}
            className="rounded-xl h-11"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl px-6 h-11 shadow-md shadow-indigo-100 transition-all"
          >
            {saving ? <BeatLoader size={8} color="white" /> : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
