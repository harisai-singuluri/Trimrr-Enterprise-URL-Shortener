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
import {useNavigate, useSearchParams} from "react-router-dom";
import {useEffect, useMemo, useState} from "react";
import Error from "./error";
import * as yup from "yup";
import useFetch from "@/hooks/use-fetch";
import {createUrl} from "@/db/apiUrls";
import {BeatLoader} from "react-spinners";
import {Lock, Flame, QrCode, Sparkles, Plus, Calendar} from "lucide-react";

const getLocalDateTimeMin = () => {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
};

const toUtcIsoString = (localDateTime) => {
  if (!localDateTime) return null;
  const parsed = new Date(localDateTime);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
};

const createInitialValues = (longLink = "") => ({
  title: "",
  longUrl: longLink || "",
  customUrl: "",
  expiresAt: "",
  password: "",
  maxClicks: "",
  qrForegroundColor: "#0F172A",
  qrBackgroundColor: "#FFFFFF",
});

export function CreateLink() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const longLink = searchParams.get("createNew");

  const [open, setOpen] = useState(Boolean(longLink));
  const [minDateTime, setMinDateTime] = useState(getLocalDateTimeMin);
  const [errors, setErrors] = useState({});
  const [formValues, setFormValues] = useState(() =>
    createInitialValues(longLink)
  );

  const localTimeZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "local time";
    } catch {
      return "local time";
    }
  }, []);

  useEffect(() => {
    if (longLink) {
      setOpen(true);
      setFormValues((prev) => ({...prev, longUrl: longLink}));
    }
  }, [longLink]);

  const schema = yup.object().shape({
    title: yup.string().trim().required("Title is required"),
    longUrl: yup
      .string()
      .trim()
      .url("Must be a valid URL starting with http:// or https://")
      .required("Destination URL is required"),
    customUrl: yup.string().nullable(),
    expiresAt: yup
      .string()
      .nullable()
      .test("is-future", "Expiration date must be in the future", (value) => {
        if (!value) return true;
        const ts = new Date(value).getTime();
        return !Number.isNaN(ts) && ts > Date.now();
      }),
    password: yup
      .string()
      .nullable()
      .test(
        "min-length-if-present",
        "Passcode must be at least 4 characters",
        (value) => !value || value.length >= 4
      ),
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

  const {
    loading,
    error,
    data,
    fn: fnCreateUrl,
  } = useFetch(createUrl, {
    ...formValues,
    title: formValues.title.trim(),
    longUrl: formValues.longUrl.trim(),
    customUrl: formValues.customUrl.trim(),
    expiresAt: toUtcIsoString(formValues.expiresAt),
    password: formValues.password || null,
    maxClicks: formValues.maxClicks ? parseInt(formValues.maxClicks, 10) : null,
  });

  useEffect(() => {
    if (error === null && data) {
      setOpen(false);
      navigate(`/link/${data[0].id}`);
    }
  }, [error, data, navigate]);

  const handleOpenChange = (isOpen) => {
    setOpen(isOpen);
    if (isOpen) {
      setMinDateTime(getLocalDateTimeMin());
    } else {
      setErrors({});
      setFormValues(createInitialValues(""));
      if (longLink) {
        setSearchParams({});
      }
    }
  };

  const createNewLink = async () => {
    setErrors({});
    try {
      await schema.validate(formValues, {abortEarly: false});
      await fnCreateUrl();
    } catch (e) {
      const newErrors = {};
      if (e?.inner && e.inner.length > 0) {
        e.inner.forEach((err) => {
          if (err.path && !newErrors[err.path]) {
            newErrors[err.path] = err.message;
          }
        });
        setErrors(newErrors);
      } else {
        setErrors({api: e.message});
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-md shadow-indigo-100 rounded-xl px-5 h-11 gap-2 transition-all">
          <Plus className="w-4 h-4" /> Create Short Link
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg bg-white border border-slate-200 text-slate-900 shadow-2xl rounded-2xl p-6 max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-2 border-b border-slate-100">
          <DialogTitle className="font-bold text-xl text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            Create Secure Short Link
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-3">
          {/* Title */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-600 font-semibold uppercase tracking-wider">
              Link Title *
            </label>
            <Input
              id="title"
              placeholder="e.g. Portfolio Website or Q3 Presentation"
              value={formValues.title}
              onChange={handleChange}
              className="border-slate-200 focus-visible:ring-indigo-500 text-slate-900"
            />
            {errors.title && <Error message={errors.title} />}
          </div>

          {/* Long URL */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-600 font-semibold uppercase tracking-wider">
              Destination URL *
            </label>
            <Input
              id="longUrl"
              placeholder="https://example.com/very-long-original-url"
              value={formValues.longUrl}
              onChange={handleChange}
              className="border-slate-200 focus-visible:ring-indigo-500 text-slate-900"
            />
            {errors.longUrl && <Error message={errors.longUrl} />}
          </div>

          {/* Custom Alias */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-600 font-semibold uppercase tracking-wider">
              Custom Alias (Optional)
            </label>
            <div className="flex items-center gap-2">
              <span className="px-3 py-2 bg-slate-50 border border-slate-200 text-slate-500 text-xs rounded-lg font-mono">
                trim/
              </span>
              <Input
                id="customUrl"
                placeholder="my-cool-link"
                value={formValues.customUrl}
                onChange={handleChange}
                className="border-slate-200 focus-visible:ring-indigo-500 text-slate-900"
              />
            </div>
            {errors.customUrl && <Error message={errors.customUrl} />}
          </div>

          {/* Expiration Date */}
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

          {/* Password Protection */}
          <div className="p-3.5 rounded-xl border border-indigo-100 bg-indigo-50/50 flex flex-col gap-2">
            <label className="text-xs text-indigo-900 font-semibold flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-indigo-600" />
              Passcode Protection (Optional)
            </label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              placeholder="Set a secret passcode (min 4 chars)"
              value={formValues.password}
              onChange={handleChange}
              className="bg-white border-indigo-200 focus-visible:ring-indigo-500 text-slate-900 text-sm"
            />
            <p className="text-[11px] text-indigo-600/80">
              Visitors must enter this passcode before being redirected.
            </p>
            {errors.password && <Error message={errors.password} />}
          </div>

          {/* Burner / Click Limit */}
          <div className="p-3.5 rounded-xl border border-rose-100 bg-rose-50/50 flex flex-col gap-2">
            <label className="text-xs text-rose-900 font-semibold flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-rose-600" />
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
              className="bg-white border-rose-200 focus-visible:ring-rose-500 text-slate-900 text-sm"
            />
            <p className="text-[11px] text-rose-600/80">
              The link automatically self-destructs after reaching this many clicks.
            </p>
            {errors.maxClicks && <Error message={errors.maxClicks} />}
          </div>

          {/* Custom QR Code Colors */}
          <div className="p-3.5 rounded-xl border border-violet-100 bg-violet-50/50 flex flex-col gap-2">
            <label className="text-xs text-violet-900 font-semibold flex items-center gap-1.5">
              <QrCode className="w-3.5 h-3.5 text-violet-600" />
              Custom QR Studio Colors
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

        {(error || errors.api) && (
          <Error message={error?.message || errors.api} />
        )}

        <DialogFooter className="sm:justify-end gap-2 pt-2 border-t border-slate-100">
          <Button
            type="button"
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl px-6 h-11 w-full sm:w-auto shadow-md shadow-indigo-100 transition-all"
            onClick={createNewLink}
            disabled={loading}
          >
            {loading ? <BeatLoader size={8} color="white" /> : "Generate Short Link"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
