export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[55vh] w-full flex-col items-center justify-center gap-3 px-4"
    >
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
      <span className="text-xs font-medium tracking-wide text-slate-400">
        Loading workspace...
      </span>
    </div>
  );
}
