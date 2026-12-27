import Link from "next/link";
import {ArrowLeft, ShieldAlert} from "lucide-react";
import {Button} from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-600">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <h1 className="mb-2 text-2xl font-bold text-slate-900">Page Not Found</h1>
      <p className="mb-6 max-w-md text-sm text-slate-600">
        The page or short link you requested could not be found. Verify the URL or return to the homepage.
      </p>
      <Button asChild variant="outline" className="gap-2 rounded-xl">
        <Link href="/">
          <ArrowLeft className="h-4 w-4" />
          Back to Homepage
        </Link>
      </Button>
    </div>
  );
}
