import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {logout} from "@/db/apiAuth";
import useFetch from "@/hooks/use-fetch";
import {Avatar, AvatarFallback, AvatarImage} from "@radix-ui/react-avatar";
import {Link2, LinkIcon, LogOut, LayoutDashboard, QrCode, Layers, Home, Sparkles} from "lucide-react";
import {Link, useLocation, useNavigate} from "react-router-dom";
import {BarLoader} from "react-spinners";
import {Button} from "./ui/button";
import {UrlState} from "@/context";

const Header = () => {
  const {loading, fn: fnLogout} = useFetch(logout);
  const navigate = useNavigate();
  const location = useLocation();
  const {user, fetchUser} = UrlState();

  const userInitials = (user?.user_metadata?.name || user?.name || "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const isActive = (path) => location.pathname === path;

  return (
    <>
      <nav className="py-4 border-b border-slate-100 flex items-center justify-between mb-6 sm:mb-8">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-100 group-hover:bg-indigo-700 transition">
            <Link2 className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-black text-slate-900 tracking-tight leading-none">
              Trimrr<span className="text-indigo-600">.</span>
            </span>
            <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">
              URL Platform
            </span>
          </div>
        </Link>

        {/* Center Nav Links */}
        <div className="hidden md:flex items-center gap-1 bg-slate-50/80 border border-slate-200/80 p-1 rounded-xl">
          <Link
            to="/"
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              isActive("/")
                ? "bg-white text-indigo-600 shadow-xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/60"
            }`}
          >
            Home
          </Link>
          <Link
            to="/qr-studio"
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              isActive("/qr-studio")
                ? "bg-white text-indigo-600 shadow-xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/60"
            }`}
          >
            <QrCode className="w-3.5 h-3.5 text-violet-600" />
            QR Studio
          </Link>
          <Link
            to="/features"
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              isActive("/features")
                ? "bg-white text-indigo-600 shadow-xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/60"
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            Features & Docs
          </Link>
          {user && (
            <Link
              to="/dashboard"
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                isActive("/dashboard")
                  ? "bg-white text-indigo-600 shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/60"
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-emerald-600" />
              Dashboard
            </Link>
          )}
        </div>

