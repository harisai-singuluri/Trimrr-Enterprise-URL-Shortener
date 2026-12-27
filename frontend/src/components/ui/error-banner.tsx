import {AlertCircle} from "lucide-react";

interface ErrorBannerProps {
  message?: string | null;
}

export function ErrorBanner({message}: ErrorBannerProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
    >
      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
      <span>{message}</span>
    </div>
  );
}
