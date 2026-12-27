"use client";

import {useCallback, useEffect, useState} from "react";
import {
  Check,
  Copy,
  Download,
  Link2,
  Palette,
  RefreshCw,
  Save,
  SlidersHorizontal,
} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import {getUserUrls, previewQrCode, updateUrl} from "@/services/urlService";
import {downloadQrPng} from "@/lib/qr";
import type {QrPreviewParams, ShortUrl} from "@/types/url";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {FadeIn} from "@/components/ui/motion";

const QR_PALETTES = [
  {name: "Indigo Modern", fg: "#4F46E5", bg: "#FFFFFF"},
  {name: "Emerald Green", fg: "#059669", bg: "#FFFFFF"},
  {name: "Royal Violet", fg: "#7C3AED", bg: "#FDF4FF"},
  {name: "Slate Monochrome", fg: "#0F172A", bg: "#FFFFFF"},
  {name: "Crimson Brand", fg: "#E11D48", bg: "#FFF1F2"},
  {name: "Ocean Blue", fg: "#0284C7", bg: "#F0F9FF"},
] as const;

const QR_SIZES = [250, 350, 500] as const;
const ECC_LEVELS: Array<{label: string; value: NonNullable<QrPreviewParams["ecc"]>}> = [
  {label: "L - 7%", value: "L"},
  {label: "M - 15%", value: "M"},
  {label: "Q - 25%", value: "Q"},
  {label: "H - 30%", value: "H"},
];

export default function QrStudioPage() {
  const {isAuthenticated} = useAuth();
  const [userLinks, setUserLinks] = useState<ShortUrl[]>([]);
  const [selectedLinkId, setSelectedLinkId] = useState("");
  const [savingToLink, setSavingToLink] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [text, setText] = useState("https://trimrr-urlshortner.vercel.app");
  const [fgColor, setFgColor] = useState("#4F46E5");
  const [bgColor, setBgColor] = useState("#FFFFFF");
  const [size, setSize] = useState<number>(350);
  const [ecc, setEcc] = useState<NonNullable<QrPreviewParams["ecc"]>>("M");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) {
      setUserLinks([]);
      return;
    }

    getUserUrls()
      .then((list) => {
        if (active) {
          setUserLinks(list);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const generatePreview = useCallback(async () => {
    if (!text.trim()) {
      setQrDataUrl("");
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const qr = await previewQrCode({text, fgColor, bgColor, size, ecc});
      if (qr) {
        setQrDataUrl(qr);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to render QR preview.");
    } finally {
      setLoading(false);
    }
  }, [text, fgColor, bgColor, size, ecc]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void generatePreview();
    }, 250);
    return () => clearTimeout(timer);
  }, [generatePreview]);

  const handleSelectLink = (linkId: string) => {
    setSelectedLinkId(linkId);
    setSavedNotice(false);
    const chosen = userLinks.find((item) => String(item.id) === linkId);
    if (chosen) {
      const code = chosen.customUrl || chosen.shortUrl;
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      setText(`${origin}/${code}`);
      setFgColor(chosen.qrForegroundColor || "#0F172A");
      setBgColor(chosen.qrBackgroundColor || "#FFFFFF");
    }
  };

  const handleSaveColorsToLink = async () => {
    if (!selectedLinkId) return;
    setSavingToLink(true);
    setError(null);
    setSavedNotice(false);
    try {
      const updated = await updateUrl({
        id: Number(selectedLinkId),
        qrForegroundColor: fgColor,
        qrBackgroundColor: bgColor,
      });
      setUserLinks((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save colors to link."
      );
    } finally {
      setSavingToLink(false);
    }
  };

  const handleCopyText = () => {
    void navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-8">
      <FadeIn className="mx-auto mb-12 max-w-3xl text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3.5 py-1.5 text-xs font-semibold text-violet-700 shadow-sm sm:text-sm">
          <Palette className="h-4 w-4 text-violet-600" />
          <span>Branded QR Code Studio</span>
        </div>
        <h1 className="mb-4 text-4xl font-extrabold leading-tight text-slate-900 sm:text-5xl">
          Design Custom, High-Res <br />
          <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-rose-500 bg-clip-text text-transparent">
            Branded QR Codes
          </span>
        </h1>
        <p className="text-base text-slate-600 sm:text-lg">
          Style QR matrices to match your brand palette with configurable contrast, dimensions, error correction, and instant 300 DPI PNG export.
        </p>
      </FadeIn>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="flex flex-col gap-6 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
          {isAuthenticated && userLinks.length > 0 && (
            <div className="flex flex-col gap-2 border-b border-slate-100 pb-4">
              <label
                htmlFor="qr-link-picker"
                className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                <Link2 className="h-3.5 w-3.5 text-indigo-600" />
                Connect to My Short Link (Syncs Limits &amp; Password Shield)
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <select
                  id="qr-link-picker"
                  value={selectedLinkId}
                  onChange={(e) => handleSelectLink(e.target.value)}
                  className="h-11 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Custom URL / Free Text</option>
                  {userLinks.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title} ({item.customUrl || item.shortUrl})
                      {item.isExpired || !item.isActive ? " — Inactive" : ""}
                    </option>
                  ))}
                </select>
                {selectedLinkId && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSaveColorsToLink}
                    disabled={savingToLink}
                    className="h-11 shrink-0 gap-1.5 rounded-xl border-indigo-200 bg-indigo-50/70 px-4 text-xs text-indigo-700 hover:bg-indigo-100"
                  >
                    {savedNotice ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Saved
                      </>
                    ) : (
                      <>
                        <Save className="h-3.5 w-3.5" />
                        Save Colors to Link
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label
              htmlFor="qr-target-text"
              className="text-xs font-bold uppercase tracking-wider text-slate-600"
            >
              Target URL or Text Content
            </label>
            <div className="flex items-center gap-2">
              <Input
                id="qr-target-text"
                type="text"
                placeholder="https://your-domain.com"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  if (selectedLinkId) setSelectedLinkId("");
                }}
                className="h-12"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyText}
                aria-label="Copy target text"
                className="h-12 px-3 text-xs text-slate-600"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-[11px] text-slate-400">
              Select or paste your shortened Trimrr URL so scans enforce click limits, expiration schedules, and passcode locks.
            </p>
          </div>

          <div className="flex flex-col gap-3 pt-1">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <Palette className="h-3.5 w-3.5 text-indigo-600" />
              Custom Color Scheme
            </span>
            <div className="grid grid-cols-2 gap-4">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <input
                  type="color"
                  aria-label="QR Foreground Color"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  className="h-10 w-10 cursor-pointer rounded-lg border-0 bg-transparent"
                />
                <div>
                  <span className="block text-xs font-bold text-slate-700">
                    QR Pattern
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {fgColor.toUpperCase()}
                  </span>
                </div>
              </label>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <input
                  type="color"
                  aria-label="QR Background Color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-10 w-10 cursor-pointer rounded-lg border-0 bg-transparent"
                />
                <div>
                  <span className="block text-xs font-bold text-slate-700">
                    Background
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {bgColor.toUpperCase()}
                  </span>
                </div>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-600" />
                QR Size
              </span>
              <div className="grid grid-cols-3 gap-2">
                {QR_SIZES.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSize(option)}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                      size === option
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {option}px
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Error Correction Level
              </span>
              <div className="grid grid-cols-2 gap-2">
                {ECC_LEVELS.map((level) => (
                  <button
                    key={level.value}
                    type="button"
                    onClick={() => setEcc(level.value)}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                      ecc === level.value
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {level.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Preset Palette Styles
            </span>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {QR_PALETTES.map((palette) => (
                <button
                  key={palette.name}
                  type="button"
                  onClick={() => {
                    setFgColor(palette.fg);
                    setBgColor(palette.bg);
                  }}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 p-2.5 text-left text-xs font-medium text-slate-700 transition hover:border-indigo-400 hover:bg-indigo-50/40"
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border border-slate-300"
                    style={{backgroundColor: palette.fg}}
                  />
                  <span className="truncate">{palette.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-6 rounded-2xl border border-slate-200/90 bg-white p-6 text-center shadow-sm sm:p-8 lg:col-span-5">
          <div className="flex w-full items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider tabular-nums text-slate-500">
              Live Preview &bull; {size}x{size} &bull; ECC {ecc}
            </span>
            <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
              Ready to Export
            </span>
          </div>

          <div
            className="flex min-h-[250px] items-center justify-center rounded-2xl border border-slate-200 p-4 shadow-inner transition-colors"
            style={{backgroundColor: bgColor}}
          >
            {loading ? (
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <RefreshCw className="h-4 w-4 animate-spin text-indigo-600" />
                Generating QR code...
              </div>
            ) : error ? (
              <div className="flex h-56 w-56 flex-col items-center justify-center gap-2 px-3 text-xs text-rose-600">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => void generatePreview()}
                  className="font-semibold text-indigo-600 hover:underline"
                >
                  Retry
                </button>
              </div>
            ) : qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Custom QR preview"
                className="h-56 w-56 rounded-lg object-contain"
              />
            ) : (
              <div className="flex h-56 w-56 items-center justify-center text-xs text-slate-400">
                Enter URL or text to preview
              </div>
            )}
          </div>

          <div className="flex w-full flex-col gap-2.5">
            <Button
              type="button"
              disabled={!qrDataUrl || loading}
              onClick={() => downloadQrPng(qrDataUrl, `branded-qr-${size}px`)}
              className="h-12 w-full gap-2 rounded-xl shadow-md shadow-indigo-100"
            >
              <Download className="h-4 w-4" />
              Download High-Resolution PNG
            </Button>
            <p className="text-[11px] text-slate-400">
              High-resolution 300 DPI PNG export ready for print and digital campaigns.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
