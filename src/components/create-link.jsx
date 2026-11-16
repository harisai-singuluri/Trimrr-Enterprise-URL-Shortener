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
import {Card} from "./ui/card";
import {useNavigate, useSearchParams} from "react-router-dom";
import {useEffect, useState} from "react";
import Error from "./error";
import * as yup from "yup";
import useFetch from "@/hooks/use-fetch";
import {createUrl} from "@/db/apiUrls";
import {BeatLoader} from "react-spinners";
import {UrlState} from "@/context";
import {Lock, Flame, QrCode, Sparkles, Plus, Calendar} from "lucide-react";

export function CreateLink() {
  const {user} = UrlState();
  const navigate = useNavigate();

  let [searchParams, setSearchParams] = useSearchParams();
  const longLink = searchParams.get("createNew");

  const [errors, setErrors] = useState({});
  const [formValues, setFormValues] = useState({
    title: "",
    longUrl: longLink ? longLink : "",
    customUrl: "",
    expiresAt: "",
    password: "",
    maxClicks: "",
    qrForegroundColor: "#0F172A",
    qrBackgroundColor: "#FFFFFF",
  });

  const schema = yup.object().shape({
    title: yup.string().required("Title is required"),
    longUrl: yup
      .string()
      .url("Must be a valid URL starting with http:// or https://")
      .required("Destination URL is required"),
    customUrl: yup.string().nullable(),
    expiresAt: yup.string().nullable(),
    password: yup.string().nullable(),
    maxClicks: yup
      .number()
      .transform((value) => (isNaN(value) || value === "" ? null : value))
      .nullable()
      .min(1, "Click limit must be at least 1"),
    qrForegroundColor: yup.string().nullable(),
    qrBackgroundColor: yup.string().nullable(),
  });

  const handleChange = (e) => {
    setFormValues({
      ...formValues,
      [e.target.id]: e.target.value,
    });
  };

  const {
    loading,
    error,
    data,
    fn: fnCreateUrl,
  } = useFetch(createUrl, {
    ...formValues,
    expiresAt: formValues.expiresAt ? new Date(formValues.expiresAt).toISOString() : null,
    maxClicks: formValues.maxClicks ? parseInt(formValues.maxClicks, 10) : null,
  });

  useEffect(() => {
    if (error === null && data) {
      navigate(`/link/${data[0].id}`);
    }
  }, [error, data]);

  const createNewLink = async () => {
    setErrors({});
    try {
      await schema.validate(formValues, {abortEarly: false});
      await fnCreateUrl();
    } catch (e) {
      const newErrors = {};
      if (e?.inner) {
        e.inner.forEach((err) => {
          newErrors[err.path] = err.message;
        });
        setErrors(newErrors);
      } else {
        setErrors({api: e.message});
      }
    }
  };

  return (
    <Dialog
      defaultOpen={Boolean(longLink)}
      onOpenChange={(isOpen) => {
        if (!isOpen) setSearchParams({});
      }}
    >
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

