import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {useState} from "react";
import {Link, useNavigate} from "react-router-dom";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Link2,
  Lock,
  Flame,
  QrCode,
  Zap,
  ArrowRight,
  ShieldCheck,
  BarChart3,
  Sparkles,
  Gauge,
  CheckCircle2,
  Terminal,
  Megaphone,
  FileLock2,
  SlidersHorizontal,
} from "lucide-react";

const TRUST_METRICS = [
  {
    value: "<15ms",
    label: "Redirect Latency",
    icon: Zap,
    tone: "text-emerald-600 bg-emerald-50 border-emerald-100",
  },
  {
    value: "100k+ RPM",
    label: "Non-Blocking Architecture",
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
      "Lock confidential URLs behind a secret passcode protected with salted one-way encryption. Visitors verify on a clean unlock gate before redirection.",
    highlight: "Interactive /unlock/:id gate with rate-limited verification",
    icon: Lock,
    iconBox: "bg-indigo-50 border-indigo-100 text-indigo-600",
    tagStyle: "bg-indigo-50 text-indigo-700 border-indigo-100",
    accentIcon: "text-indigo-600",
  },
  {
    title: "Self-Destruct Links",
    tag: "Burner & Expiry",
    description:
      "Set a maximum click cap or a local-timezone expiration timestamp. Once either threshold is hit, the platform automatically deactivates the short link.",
    highlight: "1-click secret handoffs, promo caps & timezone-synced expiry",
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
    highlight: "High-contrast 250px to 500px PNGs ready for print & packaging",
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
    highlight: "Non-blocking redirect pipeline built for 100k+ RPM scale",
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
    subtitle: "Custom Alias, Passcode, Timeline, Burner Cap",
    description:
      "Drop in any destination URL, choose a readable trim/ alias, and optionally attach a secret passcode, scheduled expiration date, or click limit.",
    icon: SlidersHorizontal,
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-100",
  },
  {
    step: "02",
    title: "Generate Branded QR",
    subtitle: "Live Custom Color Matrix",
    description:
      "Preview your QR code with custom foreground and background hex colors, selectable output size, and instant 300 DPI PNG downloads.",
    icon: QrCode,
    badgeClass: "bg-violet-50 text-violet-700 border-violet-100",
  },
  {
    step: "03",
    title: "Share & Monitor",
    subtitle: "Real-Time Analytics & Sub-15ms Redirects",
    description:
      "Distribute your link anywhere and track visit totals, top visitor locations, and device distributions in real time from your dashboard.",
    icon: BarChart3,
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
];

const TEAM_USE_CASES = [
  {
    team: "Engineering & Security",
    summary: "Controlled access for staging builds, docs, and one-time handoffs.",
    example:
      "Share internal release previews or temporary onboarding credentials with a 1-click burner cap and automatic 24-hour expiration.",
    icon: Terminal,
    iconClass: "bg-slate-900 text-white",
    borderAccent: "hover:border-slate-300",
    points: ["Single-use burner links", "Instant pause & kill switch"],
  },
  {
    team: "Marketing & QR Campaigns",
    summary: "On-brand QR codes and attribution across print and digital.",
    example:
      "Print high-resolution branded QR codes on event banners, flyers, and product inserts while monitoring city-level and mobile traffic.",
    icon: Megaphone,
    iconClass: "bg-violet-600 text-white",
    borderAccent: "hover:border-violet-300",
    points: ["Custom brand hex palettes", "Live device & geo breakdown"],
  },
  {
    team: "Confidential Documents",
    summary: "Gate sensitive decks, contracts, and client portals cleanly.",
    example:
      "Protect investor pitch decks, NDAs, or private Notion portals with encrypted passcodes so forwarded links stay safe from unintended viewers.",
    icon: FileLock2,
    iconClass: "bg-indigo-600 text-white",
    borderAccent: "hover:border-indigo-300",
    points: ["Encrypted passcode unlock screen", "Scheduled link sunsetting"],
  },
];

const LandingPage = () => {
  const [longUrl, setLongUrl] = useState("");
  const navigate = useNavigate();

  const handleShorten = (e) => {
    e.preventDefault();
    if (longUrl.trim()) {
      navigate(`/auth?createNew=${encodeURIComponent(longUrl.trim())}`);
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setLongUrl(text);
    } catch (err) {
      console.log("Clipboard read not permitted:", err);
    }
  };

  return (
    <div className="flex flex-col items-center pt-8 sm:pt-14 pb-20">
      {/* Top Highlight Badge */}
      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50/90 border border-indigo-100 text-indigo-700 text-xs sm:text-sm font-semibold mb-6 shadow-xs transition hover:bg-indigo-100/70">
        <Sparkles className="w-4 h-4 text-indigo-600" />
        <span>Enterprise URL Platform &bull; Built for Speed &amp; Security</span>
      </div>

      {/* Hero Headline */}
      <h1 className="text-4xl sm:text-6xl lg:text-7xl text-slate-900 text-center font-black tracking-tight max-w-4xl leading-[1.08] mb-5">
        Shorten Links with <br />
        <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-rose-500 bg-clip-text text-transparent">
          Superpowers &amp; Security
        </span>
      </h1>

      <p className="text-base sm:text-lg text-slate-600 text-center max-w-2xl mb-8 leading-relaxed px-2">
        Create fast, customizable short URLs with passcode protection,
        self-destruct click limits, branded QR code styling, and non-blocking
        real-time analytics.
      </p>

      {/* Main Shortening Input Card */}
      <form
        onSubmit={handleShorten}
        className="w-full max-w-2xl bg-white p-2 sm:p-2.5 rounded-2xl border border-slate-200 shadow-xl shadow-slate-100/80 flex flex-col sm:flex-row gap-2 transition-all hover:border-indigo-300"
      >
        <div className="relative flex-1 flex items-center">
          <Link2 className="absolute left-3.5 w-5 h-5 text-slate-400" />
          <Input
            type="url"
            required
            placeholder="Paste your long link here (e.g. https://...)"
            value={longUrl}
            onChange={(e) => setLongUrl(e.target.value)}
            className="pl-11 pr-16 py-3 h-12 text-sm sm:text-base border-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent text-slate-900 placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={handlePaste}
            className="absolute right-2 text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
          >
            Paste
          </button>
        </div>
        <Button
          type="submit"
          className="h-12 px-6 rounded-xl font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-100 transition-all gap-2"
        >
          Shorten Link <ArrowRight className="w-4 h-4" />
        </Button>
      </form>

      {/* Performance & Trust Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 w-full max-w-4xl mt-8">
        {TRUST_METRICS.map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className="flex items-center gap-3 px-4 py-3.5 rounded-xl bg-white border border-slate-200/80 shadow-xs"
            >
              <div
                className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${metric.tone}`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-extrabold text-slate-900 tabular-nums leading-tight">
                  {metric.value}
                </div>
                <div className="text-[11px] font-medium text-slate-500 truncate">
                  {metric.label}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2x2 Feature Value Pillars */}
      <section className="w-full max-w-5xl mt-20">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Core Capabilities
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mt-1.5">
            Security, Speed, and Brand Control
          </h2>
          <p className="text-sm sm:text-base text-slate-500 mt-2">
            Every short link is backed by production-grade controls built for privacy and high throughput.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {FEATURE_PILLARS.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="p-6 sm:p-7 rounded-2xl border border-slate-200/90 bg-white shadow-xs hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center ${feature.iconBox}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${feature.tagStyle}`}
                    >
                      {feature.tag}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-lg mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {feature.description}
                  </p>
                </div>

                <div className="pt-3.5 border-t border-slate-100 flex items-center gap-2 text-xs font-medium text-slate-700">
                  <CheckCircle2 className={`w-4 h-4 shrink-0 ${feature.accentIcon}`} />
                  <span>{feature.highlight}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works (3-Step Workflow) */}
      <section className="w-full max-w-5xl mt-24">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-violet-600">
            How It Works
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mt-1.5">
            From Long URL to Tracked Asset in 3 Steps
          </h2>
          <p className="text-sm sm:text-base text-slate-500 mt-2">
            Configure access rules, generate branded QR matrices, and track live visitor telemetry in one workflow.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="p-6 rounded-2xl border border-slate-200/90 bg-white shadow-xs flex flex-col gap-4"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold tabular-nums ${item.badgeClass}`}
                  >
                    Step {item.step}
                  </span>
                  <Icon className="w-5 h-5 text-slate-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="text-xs font-semibold text-indigo-600 mt-0.5">
                    {item.subtitle}
                  </p>
                  <p className="text-sm text-slate-600 leading-relaxed mt-2.5">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
          <Link to="/qr-studio">
            <Button className="h-11 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-sm gap-2">
              <QrCode className="w-4 h-4" /> Open QR Studio
            </Button>
          </Link>
          <Link to="/features">
            <Button
              variant="outline"
              className="h-11 px-5 rounded-xl border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold gap-2"
            >
              Explore Features &amp; Architecture <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Built for Real Teams (Use Cases) */}
      <section className="w-full max-w-5xl mt-24">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Use Cases
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mt-1.5">
            Built for Real Teams
          </h2>
          <p className="text-sm sm:text-base text-slate-500 mt-2">
            Whether you ship software, run offline campaigns, or share confidential files, Trimrr keeps every link under your control.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TEAM_USE_CASES.map((useCase) => {
            const Icon = useCase.icon;
            return (
              <div
                key={useCase.team}
                className={`p-6 rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all flex flex-col justify-between gap-5 ${useCase.borderAccent}`}
              >
                <div>
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 shadow-xs ${useCase.iconClass}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {useCase.team}
                  </h3>
                  <p className="text-xs font-medium text-slate-500 mt-1">
                    {useCase.summary}
                  </p>
                  <p className="text-sm text-slate-600 leading-relaxed mt-3">
                    {useCase.example}
                  </p>
                </div>

                <ul className="pt-3.5 border-t border-slate-100 space-y-2">
                  {useCase.points.map((point) => (
                    <li
                      key={point}
                      className="flex items-center gap-2 text-xs font-medium text-slate-700"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* FAQ Section */}
      <section className="w-full max-w-4xl mt-24">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Everything you need to know about the architecture &amp; features
          </p>
        </div>

        <Accordion type="multiple" className="w-full space-y-3">
          <AccordionItem
            value="item-1"
            className="border border-slate-200/80 rounded-xl px-5 bg-white shadow-xs"
          >
            <AccordionTrigger className="text-slate-900 font-semibold hover:no-underline py-4 text-left">
              How do Password-Protected URLs work?
            </AccordionTrigger>
            <AccordionContent className="text-slate-600 text-sm leading-relaxed pb-4">
              When creating a short link, you can provide an optional passcode. It is stored with salted one-way encryption before saving. When a visitor opens the link, they are prompted for the passcode on a secure unlock screen before being redirected to the target URL.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem
            value="item-2"
            className="border border-slate-200/80 rounded-xl px-5 bg-white shadow-xs"
          >
            <AccordionTrigger className="text-slate-900 font-semibold hover:no-underline py-4 text-left">
              What is a Self-Destruct / Burner Link?
            </AccordionTrigger>
            <AccordionContent className="text-slate-600 text-sm leading-relaxed pb-4">
              You can configure a link with a maximum click limit (e.g., 1 click for a one-time secret, or 50 clicks for a limited promo) or an expiration timestamp. Once the limit is reached, the link automatically deactivates and shows a polite expired notice.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem
            value="item-3"
            className="border border-slate-200/80 rounded-xl px-5 bg-white shadow-xs"
          >
            <AccordionTrigger className="text-slate-900 font-semibold hover:no-underline py-4 text-left">
              How fast and reliable are redirects under high traffic?
            </AccordionTrigger>
            <AccordionContent className="text-slate-600 text-sm leading-relaxed pb-4">
              Trimrr is engineered with non-blocking asynchronous click telemetry, in-memory hot-link caching, atomic usage counters, and per-IP rate limiting to sustain <strong>100k+ requests per minute</strong> while keeping redirect latency under <strong>15ms</strong>.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem
            value="item-4"
            className="border border-slate-200/80 rounded-xl px-5 bg-white shadow-xs"
          >
            <AccordionTrigger className="text-slate-900 font-semibold hover:no-underline py-4 text-left">
              How does the QR Code customization work?
            </AccordionTrigger>
            <AccordionContent className="text-slate-600 text-sm leading-relaxed pb-4">
              Every short link and QR Studio export supports custom foreground and background hex colors, selectable dimensions up to 500px, and configurable L/M/Q/H error correction to guarantee crisp scanning across print and digital campaigns.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </section>
    </div>
  );
};

export default LandingPage;
