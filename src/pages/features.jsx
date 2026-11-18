import {Link} from "react-router-dom";
import {Button} from "@/components/ui/button";
import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card";
import {
  Lock,
  Flame,
  Zap,
  QrCode,
  ShieldCheck,
  Cpu,
  BarChart3,
  Server,
  ArrowRight,
  CheckCircle2,
  Layers,
  Sparkles,
} from "lucide-react";

const FeaturesPage = () => {
  return (
    <div className="pt-8 pb-24 max-w-6xl mx-auto px-4">
      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto mb-16">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs sm:text-sm font-semibold mb-4 shadow-xs">
          <Sparkles className="w-4 h-4 text-indigo-600" />
          <span>Enterprise Technical Deep Dive</span>
        </div>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-tight mb-4">
          Under the Hood: <br />
          <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-500 bg-clip-text text-transparent">
            4 Standout Superpowers
          </span>
        </h1>
        <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
          Explore the architecture, security mechanisms, and modern Java 21 features that elevate this URL platform beyond ordinary shorteners.
        </p>
      </div>

      {/* Feature 1: Password Shield */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-10 border-b border-slate-100">
        <div className="lg:col-span-6 flex flex-col gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-xs">
            <Lock className="w-6 h-6" />
          </div>
          <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
            Security & Encryption
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900">
            Password Shield with BCrypt Hashing
          </h2>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            Standard shorteners expose destination URLs to anyone who guesses or receives the short link. Password Shield allows creators to lock confidential documents, investor pitch decks, or private links with a secret key.
          </p>
          <ul className="space-y-2.5 pt-2 text-sm text-slate-700">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Passcode stored securely using Spring Security BCrypt encryption</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Interactive unlock interstitial screen at <code>/unlock/:id</code></span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Protection against brute force via rate-limiting</span>
            </li>
          </ul>
        </div>
        <div className="lg:col-span-6">
          <div className="p-6 rounded-2xl bg-slate-900 text-white shadow-xl border border-slate-800">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-800 text-xs text-slate-400">
              <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
              <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
              <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
              <span className="ml-2 font-mono">UrlService.java &bull; Password Verification</span>
            </div>
            <pre className="text-xs font-mono text-indigo-300 pt-4 overflow-x-auto leading-relaxed">
{`public Url verifyPasswordAndResolve(String code, String rawPassword) {
    Url url = resolveUrl(code);
    if (url.getPassword() != null) {
        if (!passwordEncoder.matches(rawPassword, url.getPassword())) {
            throw new BadRequestException("Incorrect password");
        }
    }
    return incrementClick(url);
}`}
            </pre>
          </div>
        </div>
      </div>

      {/* Feature 2: Self-Destruct Links */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-12 border-b border-slate-100">
        <div className="lg:col-span-6 order-2 lg:order-1">
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <span className="text-xs font-bold text-rose-600 uppercase">One-Time Secret Link</span>
              <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-xs font-bold">
                Max 1 Click
              </span>
            </div>
            <div className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between text-xs">
              <span className="font-mono text-slate-800">trim/one-time-token-44</span>
              <span className="text-slate-400">1 / 1 Clicks Used</span>
            </div>
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              ⚠️ Link reached max click limit and automatically self-destructed.
            </div>
          </div>
        </div>

