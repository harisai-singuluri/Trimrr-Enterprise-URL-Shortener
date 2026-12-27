"use client";

import Link from "next/link";
import {usePathname, useRouter} from "next/navigation";
import {useEffect, useState} from "react";
import {AnimatePresence, motion} from "framer-motion";
import {
  LayoutDashboard,
  Layers,
  Link2,
  Link as LinkIcon,
  LogOut,
  Menu,
  QrCode,
  X,
} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import {resolveAssetUrl} from "@/services/apiClient";
import {Button} from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {user, isAuthenticated, signOut} = useAuth();
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const avatarSrc = resolveAssetUrl(user?.profilePic);

  useEffect(() => {
    setAvatarFailed(false);
  }, [avatarSrc]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const initials = (user?.name || "U")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const navLinkClass = (path: string) =>
    `flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
      pathname === path
        ? "bg-white text-indigo-600 shadow-sm"
        : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900"
    }`;

  const handleLogout = () => {
    signOut();
    router.push("/auth");
  };

  return (
    <header className="mb-6 border-b border-slate-100 py-4 sm:mb-8">
      <nav
        aria-label="Primary"
        className="flex items-center justify-between gap-4"
      >
        <Link href="/" className="group flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm transition-colors group-hover:bg-indigo-700">
            <Link2 className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-display text-xl font-extrabold leading-none tracking-tight text-slate-900">
              Trimrr<span className="text-indigo-600">.</span>
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              URL Platform
            </span>
          </div>
        </Link>

        <div className="hidden items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-50/80 p-1 md:flex">
          <Link href="/" className={navLinkClass("/")}>
            Home
          </Link>
          <Link href="/qr-studio" className={navLinkClass("/qr-studio")}>
            <QrCode className="h-3.5 w-3.5 text-violet-600" />
            QR Studio
          </Link>
          <Link href="/features" className={navLinkClass("/features")}>
            <Layers className="h-3.5 w-3.5 text-indigo-600" />
            Features
          </Link>
          {isAuthenticated && (
            <Link href="/dashboard" className={navLinkClass("/dashboard")}>
              <LayoutDashboard className="h-3.5 w-3.5 text-emerald-600" />
              Dashboard
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          {!isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/auth")}
                className="hidden h-10 rounded-xl px-4 text-xs sm:inline-flex"
              >
                Sign In
              </Button>
              <Button
                size="sm"
                onClick={() => router.push("/auth")}
                className="h-10 rounded-xl px-4 text-xs"
              >
                Get Started
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Button
                asChild
                variant="outline"
                size="sm"
                className="hidden h-10 rounded-xl px-4 text-xs sm:inline-flex"
              >
                <Link href="/dashboard">
                  <LayoutDashboard className="mr-1.5 h-3.5 w-3.5 text-indigo-600" />
                  My Links
                </Link>
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label="Account menu"
                  className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-indigo-100 bg-indigo-50 text-xs font-bold text-indigo-700 outline-none transition hover:border-indigo-400"
                >
                  {avatarSrc && !avatarFailed ? (
                    <img
                      src={avatarSrc}
                      alt={user?.name || "Account avatar"}
                      onError={() => setAvatarFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {user?.name}
                    </p>
                    <p className="truncate text-xs font-normal text-slate-400">
                      {user?.email}
                    </p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push("/dashboard")}>
                    <LinkIcon className="h-3.5 w-3.5 text-indigo-600" />
                    <span>My Short Links</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/qr-studio")}>
                    <QrCode className="h-3.5 w-3.5 text-violet-600" />
                    <span>QR Studio</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/features")}>
                    <Layers className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Capabilities</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 focus:bg-rose-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      </nav>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{opacity: 0, height: 0}}
            animate={{opacity: 1, height: "auto"}}
            exit={{opacity: 0, height: 0}}
            transition={{duration: 0.2}}
            className="overflow-hidden md:hidden"
          >
            <div className="mt-3 flex flex-col gap-1 rounded-xl border border-slate-200 bg-slate-50/90 p-2">
              <Link href="/" className={navLinkClass("/")}>
                Home
              </Link>
              <Link href="/qr-studio" className={navLinkClass("/qr-studio")}>
                <QrCode className="h-3.5 w-3.5 text-violet-600" />
                QR Studio
              </Link>
              <Link href="/features" className={navLinkClass("/features")}>
                <Layers className="h-3.5 w-3.5 text-indigo-600" />
                Features
              </Link>
              {isAuthenticated ? (
                <Link href="/dashboard" className={navLinkClass("/dashboard")}>
                  <LayoutDashboard className="h-3.5 w-3.5 text-emerald-600" />
                  Dashboard
                </Link>
              ) : (
                <Link href="/auth" className={navLinkClass("/auth")}>
                  Sign In
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
