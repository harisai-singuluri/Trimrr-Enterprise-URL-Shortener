import Link from "next/link";
import {Suspense} from "react";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileLock2,
  Flame,
  Gauge,
  Lock,
  Megaphone,
  QrCode,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import {ShortenPromptForm} from "@/components/landing/ShortenPromptForm";
import {StatusQueryBanner} from "@/components/landing/StatusQueryBanner";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {Button} from "@/components/ui/button";
import {
  FadeIn,
  RevealOnScroll,
  StaggerContainer,
  StaggerItem,
} from "@/components/ui/motion";

const TRUST_METRICS = [
  {
    value: "<15ms",
    label: "Redirect Latency",
    icon: Zap,
    tone: "text-emerald-600 bg-emerald-50 border-emerald-100",
  },
  {
    value: "100k+ RPM",
    label: "Non-Blocking Pipeline",
    icon: Gauge,
    tone: "text-indigo-600 bg-indigo-50 border-indigo-100",
  },
  {
    value: "Encrypted",
    label: "Passcode Shield",
    icon: ShieldCheck,
    tone: "text-violet-600 bg-violet-50 border-violet-100",
  },
  {
    value: "300 DPI",
    label: "Custom Branded QR",
    icon: QrCode,
    tone: "text-rose-600 bg-rose-50 border-rose-100",
  },
];

const FEATURE_PILLARS = [
  {
    title: "Password Shield",
    tag: "Access Control",
    description:
      "Lock confidential URLs behind a secret passcode protected with salted one-way encryption. Visitors verify on a dedicated unlock gate before redirection.",
    highlight: "Rate-limited passcode verification screen before redirect",
    icon: Lock,
    iconBox: "bg-indigo-50 border-indigo-100 text-indigo-600",
    tagStyle: "bg-indigo-50 text-indigo-700 border-indigo-100",
    accentIcon: "text-indigo-600",
  },
  {
    title: "Self-Destruct Links",
    tag: "Burner & Expiry",
    description:
      "Set a maximum click cap or a local-timezone expiration timestamp. Once either threshold is hit, both short links and QR codes stop automatically.",
    highlight: "Atomic click limits, promo caps & timezone-synced expiry",
    icon: Flame,
    iconBox: "bg-rose-50 border-rose-100 text-rose-600",
    tagStyle: "bg-rose-50 text-rose-700 border-rose-100",
    accentIcon: "text-rose-600",
  },
  {
    title: "Custom QR Studio",
    tag: "Brand Identity",
    description:
      "Style foreground dots and backgrounds with custom hex colors or curated palettes. Export crisp 300 DPI PNG QR codes with tunable error correction.",
    highlight: "Synced directly with your managed links, caps & passcodes",
    icon: QrCode,
    iconBox: "bg-violet-50 border-violet-100 text-violet-600",
    tagStyle: "bg-violet-50 text-violet-700 border-violet-100",
    accentIcon: "text-violet-600",
  },
  {
    title: "Sub-15ms Redirection",
    tag: "Ultra-Low Latency",
    description:
      "Analytics telemetry—device type, OS, browser, and location—runs asynchronously off the critical redirect path so visitors never wait on logging.",
    highlight: "High-throughput redirect caching built for 100k+ RPM scale",
    icon: Zap,
    iconBox: "bg-emerald-50 border-emerald-100 text-emerald-600",
    tagStyle: "bg-emerald-50 text-emerald-700 border-emerald-100",
    accentIcon: "text-emerald-600",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Paste & Customize",
    subtitle: "Alias, Passcode, Timeline & Burner Cap",
    description:
      "Drop in any destination URL, choose a readable alias, and optionally attach a secret passcode, scheduled expiration date, or click limit.",
    icon: SlidersHorizontal,
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-100",
  },
  {
    step: "02",
    title: "Generate Branded QR",
    subtitle: "Live Custom Color Matrix",
    description:
      "Preview your QR code with custom foreground and background hex colors, selectable output size, and instant 300 DPI PNG exports.",
    icon: QrCode,
    badgeClass: "bg-violet-50 text-violet-700 border-violet-100",
  },
  {
    step: "03",
    title: "Share & Monitor",
    subtitle: "Real-Time Analytics & Instant Control",
    description:
      "Distribute links across campaigns and monitor visit totals, top visitor locations, and device distributions in real time from your dashboard.",
    icon: BarChart3,
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
];

const TEAM_USE_CASES = [
  {
    team: "Engineering & Security",
    summary: "Controlled access for staging builds, docs, and one-time handoffs.",
    example:
      "Share release previews or temporary onboarding credentials with a single-use burner cap and automatic expiration.",
    icon: Terminal,
    iconClass: "bg-slate-900 text-white",
    points: ["Single-use burner links", "Instant pause & kill switch"],
  },
  {
    team: "Marketing & QR Campaigns",
    summary: "On-brand QR codes and attribution across print and digital.",
    example:
      "Print high-resolution branded QR codes on event banners, flyers, and packaging while monitoring live mobile and desktop traffic.",
    icon: Megaphone,
    iconClass: "bg-violet-600 text-white",
    points: ["Custom brand hex palettes", "Live device & city breakdown"],
  },
  {
    team: "Confidential Documents",
    summary: "Gate sensitive decks, contracts, and client portals cleanly.",
    example:
      "Protect pitch decks, NDAs, or private workspaces with encrypted passcodes so forwarded links remain protected.",
    icon: FileLock2,
    iconClass: "bg-indigo-600 text-white",
    points: ["Encrypted passcode unlock screen", "Scheduled link sunsetting"],
  },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col items-center pb-20 pt-8 sm:pt-14">
      <Suspense fallback={null}>
        <StatusQueryBanner />
      </Suspense>

      <FadeIn className="flex flex-col items-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/90 px-4 py-2 text-xs font-semibold text-indigo-700 shadow-sm sm:text-sm">
          <Sparkles className="h-4 w-4 text-indigo-600" />
          <span>Enterprise URL Platform &bull; Built for Speed &amp; Security</span>
        </div>

        <h1 className="mb-5 max-w-4xl text-center text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-6xl lg:text-7xl">
          Shorten Links with <br />
          <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-rose-500 bg-clip-text text-transparent">
            Superpowers &amp; Security
          </span>
        </h1>

        <p className="mb-8 max-w-2xl px-2 text-center text-base leading-relaxed text-slate-600 sm:text-lg">
          Create fast, customizable short URLs with passcode protection,
          self-destruct click limits, branded QR code styling, and non-blocking
          real-time analytics.
        </p>

        <ShortenPromptForm />
      </FadeIn>

      <StaggerContainer className="mt-8 grid w-full max-w-4xl grid-cols-2 gap-3 lg:grid-cols-4">
        {TRUST_METRICS.map((metric) => {
          const Icon = metric.icon;
          return (
            <StaggerItem key={metric.label}>
              <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-sm transition hover:border-slate-300">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${metric.tone}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold leading-tight tabular-nums text-slate-900 sm:text-base">
                    {metric.value}
                  </div>
                  <div className="truncate text-[11px] font-medium text-slate-500">
                    {metric.label}
                  </div>
                </div>
              </div>
            </StaggerItem>
          );
        })}
      </StaggerContainer>

      <section className="mt-20 w-full max-w-5xl">
        <RevealOnScroll className="mx-auto mb-10 max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Core Capabilities
          </span>
          <h2 className="mt-1.5 text-2xl font-extrabold text-slate-900 sm:text-4xl">
            Security, Speed, and Brand Control
          </h2>
          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Every short link is backed by production controls built for privacy and high throughput.
          </p>
        </RevealOnScroll>

        <StaggerContainer className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {FEATURE_PILLARS.map((feature) => {
            const Icon = feature.icon;
            return (
              <StaggerItem key={feature.title}>
                <div className="flex h-full flex-col justify-between gap-5 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md sm:p-7">
                  <div>
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl border ${feature.iconBox}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${feature.tagStyle}`}
                      >
                        {feature.tag}
                      </span>
                    </div>
                    <h3 className="mb-2 text-lg font-bold text-slate-900">
                      {feature.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-600">
                      {feature.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 border-t border-slate-100 pt-3.5 text-xs font-medium text-slate-700">
                    <CheckCircle2 className={`h-4 w-4 shrink-0 ${feature.accentIcon}`} />
                    <span>{feature.highlight}</span>
                  </div>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </section>

      <section className="mt-24 w-full max-w-5xl">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-violet-600">
            How It Works
          </span>
          <h2 className="mt-1.5 text-2xl font-extrabold text-slate-900 sm:text-4xl">
            From Long URL to Tracked Asset in 3 Steps
          </h2>
          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Configure access rules, generate branded QR matrices, and track live visitor telemetry in one workflow.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold tabular-nums ${item.badgeClass}`}
                  >
                    Step {item.step}
                  </span>
                  <Icon className="h-5 w-5 text-slate-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-0.5 text-xs font-semibold text-indigo-600">
                    {item.subtitle}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild className="h-11 gap-2 rounded-xl px-5 shadow-sm">
            <Link href="/qr-studio">
              <QrCode className="h-4 w-4" />
              Open QR Studio
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-11 gap-2 rounded-xl px-5"
          >
            <Link href="/features">
              Explore Capabilities
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      <section className="mt-24 w-full max-w-5xl">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Use Cases
          </span>
          <h2 className="mt-1.5 text-2xl font-extrabold text-slate-900 sm:text-4xl">
            Built for Real Teams
          </h2>
          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Whether you ship software, run print campaigns, or share confidential decks, every link stays under your control.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {TEAM_USE_CASES.map((useCase) => {
            const Icon = useCase.icon;
            return (
              <div
                key={useCase.team}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition hover:border-slate-300"
              >
                <div>
                  <div
                    className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl shadow-sm ${useCase.iconClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {useCase.team}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {useCase.summary}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {useCase.example}
                  </p>
                </div>

                <ul className="space-y-2 border-t border-slate-100 pt-3.5">
                  {useCase.points.map((point) => (
                    <li
                      key={point}
                      className="flex items-center gap-2 text-xs font-medium text-slate-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-24 w-full max-w-4xl">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Everything you need to know about security controls, click caps, and analytics
          </p>
        </div>

        <Accordion type="multiple" className="w-full space-y-3">
          <AccordionItem value="item-1">
            <AccordionTrigger>How do Password-Protected URLs work?</AccordionTrigger>
            <AccordionContent>
              When creating a short link, you can attach an optional passcode stored with salted one-way encryption. Visitors are directed to an unlock screen to verify the secret key before redirection.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-2">
            <AccordionTrigger>What is a Self-Destruct / Burner Link?</AccordionTrigger>
            <AccordionContent>
              You can set a maximum click limit (such as 1 click for a one-time handoff or 50 clicks for a timed campaign) or an expiration timestamp. Once the threshold is reached, both direct short links and QR codes stop working automatically.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-3">
            <AccordionTrigger>How fast are redirects under heavy traffic?</AccordionTrigger>
            <AccordionContent>
              Hot short links resolve from an in-memory cache with atomic click claiming and non-blocking background analytics so redirects dispatch under 15ms even at high concurrency.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-4">
            <AccordionTrigger>How does QR code customization stay synced with my link?</AccordionTrigger>
            <AccordionContent>
              Every shortened link has a branded QR code generated with custom foreground and background hex colors, and changes made in QR Studio can be saved straight back to your existing short link while preserving click limits and passcodes.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </section>
    </div>
  );
}
