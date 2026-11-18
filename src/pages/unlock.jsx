import {useState} from "react";
import {useParams, Link} from "react-router-dom";
import {unlockUrl} from "@/db/apiUrls";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import {Lock, KeyRound, ArrowRight, ArrowLeft, ShieldCheck, Eye, EyeOff} from "lucide-react";

const UnlockPage = () => {
  const {id} = useParams();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleUnlock = async (e) => {
    e.preventDefault();
    if (!password.trim()) {
      setError("Please enter the passcode.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await unlockUrl({code: id, password});
      if (response && response.originalUrl) {
        window.location.href = response.originalUrl;
      } else {
        throw new Error("Unable to resolve destination.");
      }
    } catch (err) {
      setError(err?.message || "Incorrect passcode. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4">
      <Card className="w-full max-w-md border-slate-200/90 shadow-xl bg-white backdrop-blur-sm rounded-2xl">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-3 shadow-inner">
            <Lock className="w-7 h-7" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-slate-900">
            Protected Link
          </CardTitle>
          <CardDescription className="text-slate-500 text-sm mt-1">
            This short link is encrypted with a passcode. Enter the secret key to proceed.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUnlock} className="space-y-4 pt-2">
            {error && (
              <div className="p-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2">
                <KeyRound className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{error}</span>
              </div>
            )}

