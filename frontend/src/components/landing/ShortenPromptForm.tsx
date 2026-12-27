"use client";

import {useState, type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {ArrowRight, Link2} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";

export function ShortenPromptForm() {
  const [longUrl, setLongUrl] = useState("");
  const router = useRouter();
  const {isAuthenticated} = useAuth();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const target = longUrl.trim();
    if (!target) return;

    const encoded = encodeURIComponent(target);
    router.push(
      isAuthenticated ? `/dashboard?createNew=${encoded}` : `/auth?createNew=${encoded}`
    );
  };

  const handlePaste = async () => {
    try {
      const clipboardText = await navigator.clipboard.readText();
      if (clipboardText) {
        setLongUrl(clipboardText.trim());
      }
    } catch {
      // Clipboard access requires browser permission in some contexts.
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full max-w-2xl flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-100/80 transition-colors hover:border-indigo-300 sm:flex-row sm:p-2.5"
    >
      <div className="relative flex flex-1 items-center">
        <Link2 className="pointer-events-none absolute left-3.5 h-5 w-5 text-slate-400" />
        <Input
          type="url"
          required
          aria-label="Long destination URL"
          placeholder="Paste your long link here (e.g. https://...)"
          value={longUrl}
          onChange={(e) => setLongUrl(e.target.value)}
          className="h-12 border-0 bg-transparent pl-11 pr-16 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:ring-0 sm:text-base"
        />
        <button
          type="button"
          onClick={handlePaste}
          className="absolute right-2 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-200"
        >
          Paste
        </button>
      </div>
      <Button
        type="submit"
        className="h-12 gap-2 rounded-xl px-6 text-sm font-semibold shadow-md shadow-indigo-100"
      >
        Shorten Link
        <ArrowRight className="h-4 w-4" />
      </Button>
    </form>
  );
}
