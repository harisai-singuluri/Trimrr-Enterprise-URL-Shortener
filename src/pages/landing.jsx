import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {useState} from "react";
import {useNavigate} from "react-router-dom";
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
  Copy,
  Sparkles,
} from "lucide-react";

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
        <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse" />
        <span>Enterprise URL Shortener &bull; Java Spring Boot & React</span>
      </div>

      {/* Hero Headline */}
      <h1 className="text-4xl sm:text-6xl lg:text-7xl text-slate-900 text-center font-black tracking-tight max-w-4xl leading-[1.1] mb-5">
        Shorten Links with <br />
        <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-500 bg-clip-text text-transparent">
          Superpowers & Security
        </span>
      </h1>

      <p className="text-base sm:text-lg text-slate-600 text-center max-w-2xl mb-8 leading-relaxed">
        Create fast, customizable short URLs with password protection, self-destruct click limits, branded QR code styling, and non-blocking real-time analytics.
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
            className="pl-11 pr-14 py-3 h-12 text-sm sm:text-base border-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent text-slate-900 placeholder:text-slate-400"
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

