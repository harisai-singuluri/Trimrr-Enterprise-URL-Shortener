"use client";

import Link from "next/link";
import {usePathname} from "next/navigation";
import {
  LayoutDashboard,
  Layers,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import type {ReactNode} from "react";
import {useAuth} from "@/context/AuthContext";
import {FadeIn} from "@/components/ui/motion";

const WORKSPACE_LINKS = [
  {
    href: "/dashboard",
    label: "All Short Links",
    icon: LayoutDashboard,
    match: (pathname: string) =>
      pathname === "/dashboard" || pathname.startsWith("/link/"),
  },
  {
    href: "/qr-studio",
    label: "Branded QR Studio",
    icon: QrCode,
    match: (pathname: string) => pathname === "/qr-studio",
  },
  {
    href: "/features",
    label: "Capabilities",
    icon: Layers,
    match: (pathname: string) => pathname === "/features",
  },
] as const;

export function WorkspaceShell({children}: {children: ReactNode}) {
  const pathname = usePathname();
  const {user} = useAuth();

  return (
    <div className="grid grid-cols-1 gap-8 pb-16 pt-2 lg:grid-cols-12">
      <aside className="lg:col-span-3">
        <div className="sticky top-6 flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-200/80 pb-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-xs font-bold text-white shadow-sm">
              {(user?.name || "U").slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">
                {user?.name || "Workspace"}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                {user?.email || "Authenticated session"}
              </p>
            </div>
          </div>

          <nav aria-label="Workspace" className="flex flex-row flex-wrap gap-1 lg:flex-col">
            {WORKSPACE_LINKS.map((item) => {
              const Icon = item.icon;
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                    active
                      ? "bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/80"
                      : "text-slate-600 hover:bg-white/70 hover:text-slate-900"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-indigo-600" : "text-slate-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="hidden rounded-xl border border-indigo-100 bg-indigo-50/70 p-3 text-xs lg:block">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-indigo-900">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
              Link Consistency Active
            </div>
            <p className="leading-relaxed text-indigo-700/80">
              Every short URL and its QR code share identical expiry, passcode locks, and burner click caps.
            </p>
          </div>
        </div>
      </aside>

      <div className="lg:col-span-9">
        <FadeIn>{children}</FadeIn>
      </div>
    </div>
  );
}
