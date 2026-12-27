import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-100 bg-slate-50/70 py-7 text-slate-500">
      <div className="container mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs sm:flex-row">
        <div className="flex items-center gap-2.5">
          <p className="font-semibold text-slate-700">
            Trimrr &bull; Enterprise URL Platform
          </p>
          <span className="hidden text-slate-300 sm:inline">|</span>
          <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-600">
            Next.js &bull; React &bull; TypeScript
          </span>
        </div>

        <div className="flex items-center gap-5 font-medium text-slate-500">
          <Link href="/features" className="transition-colors hover:text-slate-800">
            Capabilities
          </Link>
          <Link href="/qr-studio" className="transition-colors hover:text-slate-800">
            QR Studio
          </Link>
          <Link href="/dashboard" className="transition-colors hover:text-slate-800">
            Dashboard
          </Link>
        </div>

        <p className="text-slate-400">
          Fast, secure link management &amp; branded QR analytics
        </p>
      </div>
    </footer>
  );
}
