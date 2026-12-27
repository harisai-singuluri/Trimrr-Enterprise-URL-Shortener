import type {Metadata} from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Lock,
  Palette,
  Sparkles,
  Zap,
} from "lucide-react";
import {Button} from "@/components/ui/button";
import {FadeIn, RevealOnScroll} from "@/components/ui/motion";

export const metadata: Metadata = {
  title: "Capabilities",
  description:
    "Explore Trimrr's Password Shield, Self-Destruct burner links, Custom QR Studio, and low-latency redirect architecture.",
};

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-8">
      <FadeIn className="mx-auto mb-16 max-w-3xl text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm sm:text-sm">
          <Sparkles className="h-4 w-4 text-indigo-600" />
          <span>Next.js App Router &bull; React 18 &bull; TypeScript Architecture</span>
        </div>
        <h1 className="mb-4 text-4xl font-extrabold leading-tight text-slate-900 sm:text-5xl lg:text-6xl">
          Under the Hood: <br />
          <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-rose-500 bg-clip-text text-transparent">
            4 Core Superpowers
          </span>
        </h1>
        <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
          Security controls, synchronized QR generation, and non-blocking click telemetry engineered for reliable production scale.
        </p>
      </FadeIn>

      {/* Password Shield */}
      <RevealOnScroll>
        <section className="grid grid-cols-1 items-center gap-8 border-b border-slate-100 py-10 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-600">
            <Lock className="h-6 w-6" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Access Control
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900">
            Password Shield with Salted Hashing
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            Confidential pitch decks, internal handoffs, and private documents stay locked behind a passcode gate instead of exposing destination URLs in open HTTP responses.
          </p>
          <ul className="space-y-2.5 pt-2 text-sm text-slate-700">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>Passcodes stored using salted one-way BCrypt hashing</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>Dedicated unlock gate before revealing destination URLs</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>Per-IP rate limiting to mitigate brute-force attempts</span>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-white shadow-xl">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-4 text-xs text-slate-400">
              <span className="inline-block h-3 w-3 rounded-full bg-rose-500" />
              <span className="inline-block h-3 w-3 rounded-full bg-amber-500" />
              <span className="inline-block h-3 w-3 rounded-full bg-emerald-500" />
              <span className="ml-2 font-mono">unlock-gate &bull; server verification</span>
            </div>
            <pre className="overflow-x-auto pt-4 font-mono text-xs leading-relaxed text-indigo-300">
              {`POST /api/urls/unlock/{code}
  -> Validate link active status, expiry & click limit
  -> Compare passcode against salted BCrypt digest
  -> Atomically claim click & return destination URL`}
            </pre>
          </div>
        </div>
      </section>
      </RevealOnScroll>

      {/* Self-Destruct Burner Links */}
      <RevealOnScroll>
      <section className="grid grid-cols-1 items-center gap-8 border-b border-slate-100 py-12 lg:grid-cols-12">
        <div className="order-2 lg:order-1 lg:col-span-6">
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-xs font-bold uppercase text-rose-600">
                Single-Use Burner Policy
              </span>
              <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                Max 5 Clicks
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 text-xs">
              <span className="font-mono text-slate-800">trim/briefing-pass</span>
              <span className="font-medium tabular-nums text-slate-500">5 / 5 Clicks Used</span>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
              Link and QR code deactivated cleanly upon reaching limit.
            </div>
          </div>
        </div>

        <div className="order-1 flex flex-col gap-4 lg:order-2 lg:col-span-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-100 bg-rose-50 text-rose-600">
            <Flame className="h-6 w-6" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
            Lifecycle Control
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900">
            Self-Destruct Links &amp; Usage Caps
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            Configure exact maximum click caps or UTC-normalized expiration schedules. Atomic database updates prevent race conditions even under concurrent traffic spikes.
          </p>
          <ul className="space-y-2.5 pt-2 text-sm text-slate-700">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>Consistent enforcement across both direct links and scanned QR codes</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>Optional expiration dates converted cleanly from your browser timezone</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>No-store cache headers ensure expired links never redirect offline copies</span>
            </li>
          </ul>
        </div>
      </section>
      </RevealOnScroll>

      {/* Branded QR Studio */}
      <RevealOnScroll>
      <section className="grid grid-cols-1 items-center gap-8 border-b border-slate-100 py-12 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-100 bg-violet-50 text-violet-600">
            <Palette className="h-6 w-6" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-violet-600">
            Brand Identity
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900">
            Server-Rendered Custom QR Studio
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            Customize foreground pattern hex codes, background contrast, output dimensions up to 500px, and error correction levels while syncing directly to your managed short URLs.
          </p>
        </div>

        <div className="lg:col-span-6">
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-md">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Zap className="h-4 w-4 text-emerald-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Redirect Latency Architecture
              </h3>
            </div>
            <div className="space-y-3">
              <div>
                <div className="mb-1 flex justify-between text-xs font-semibold">
                  <span className="text-rose-600">Synchronous Analytics Pipeline</span>
                  <span className="tabular-nums text-slate-500">~650 ms</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-full rounded-full bg-rose-500" />
                </div>
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs font-semibold">
                  <span className="font-bold text-emerald-600">
                    Async Telemetry &amp; Cache Pipeline
                  </span>
                  <span className="font-bold tabular-nums text-emerald-700">&lt; 15 ms</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-[12%] rounded-full bg-emerald-500" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      </RevealOnScroll>

      {/* Bottom CTA */}
      <RevealOnScroll>
        <section className="py-12">
          <div className="mb-8 text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Modern Web Architecture
            </span>
            <h2 className="mt-1.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Engineered with Next.js, React &amp; Strict TypeScript
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">Next.js App Router</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Server Components render landing and documentation routes fast while Client Components isolate interactive forms, modals, and charts.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">Strict TypeScript Contracts</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Shared interfaces across URLs, users, clicks, and API errors enforce compile-time safety between React views and REST endpoints.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">React Workspace State</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Centralized AuthContext, custom clipboard/async hooks, and accessible Radix primitives deliver fast, responsive workflows.
              </p>
            </div>
          </div>
        </section>
      </RevealOnScroll>

      {/* Bottom CTA */}
      <div className="mt-16 flex flex-col items-center rounded-3xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 p-8 text-center text-white shadow-2xl sm:p-12">
        <h2 className="mb-3 text-2xl font-extrabold sm:text-4xl">
          Ready to manage links at scale?
        </h2>
        <p className="mb-6 max-w-xl text-sm text-indigo-100 sm:text-base">
          Create short links, style high-resolution QR codes, and monitor traffic from your live dashboard.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            asChild
            className="h-11 gap-2 rounded-xl bg-white px-6 font-bold text-indigo-700 shadow-md hover:bg-slate-100"
          >
            <Link href="/auth">
              Create Free Account
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-11 rounded-xl border-white/30 bg-transparent px-6 font-semibold text-white hover:bg-white/10 hover:text-white"
          >
            <Link href="/qr-studio">Open QR Studio</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
