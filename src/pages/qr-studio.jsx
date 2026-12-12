import {useCallback, useEffect, useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Download, Copy, Check, Palette, RefreshCw, SlidersHorizontal, Link2, Save} from "lucide-react";
import {getUrls, previewQr, updateUrl} from "@/db/apiUrls";
import {UrlState} from "@/context";

const QR_PALETTES = [
  {name: "Indigo Modern", fg: "#4F46E5", bg: "#FFFFFF"},
  {name: "Emerald Green", fg: "#059669", bg: "#FFFFFF"},
  {name: "Sunset Purple", fg: "#7C3AED", bg: "#FDF4FF"},
  {name: "Cyber Black", fg: "#0F172A", bg: "#FFFFFF"},
  {name: "Rose Pink", fg: "#E11D48", bg: "#FFF1F2"},
  {name: "Ocean Blue", fg: "#0284C7", bg: "#F0F9FF"},
];

const QR_SIZES = [
  {label: "250px", value: 250},
  {label: "350px", value: 350},
  {label: "500px", value: 500},
];

const ECC_LEVELS = [
  {label: "L - 7%", value: "L"},
  {label: "M - 15%", value: "M"},
  {label: "Q - 25%", value: "Q"},
  {label: "H - 30%", value: "H"},
];

const QrStudioPage = () => {
  const {isAuthenticated} = UrlState();
  const [userLinks, setUserLinks] = useState([]);
  const [selectedLinkId, setSelectedLinkId] = useState("");
  const [savingToLink, setSavingToLink] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [text, setText] = useState("https://github.com");
  const [fgColor, setFgColor] = useState("#4F46E5");
  const [bgColor, setBgColor] = useState("#FFFFFF");
  const [size, setSize] = useState(350);
  const [ecc, setEcc] = useState("M");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) {
      setUserLinks([]);
      return;
    }
    getUrls()
      .then((urls) => {
        if (active && Array.isArray(urls)) {
          setUserLinks(urls);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleSelectLink = (linkId) => {
    setSelectedLinkId(linkId);
    setSavedNotice(false);
    const chosen = userLinks.find((u) => String(u.id) === String(linkId));
    if (chosen) {
      const code = chosen.custom_url || chosen.short_url;
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      setText(`${origin}/${code}`);
      setFgColor(chosen.qr_fg_color || "#0F172A");
      setBgColor(chosen.qr_bg_color || "#FFFFFF");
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
      setError(err?.message || "Unable to save colors to link.");
    } finally {
      setSavingToLink(false);
    }
  };

  const generateQR = useCallback(async () => {
    if (!text.trim()) {
      setQrDataUrl("");
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const base64 = await previewQr({text, fgColor, bgColor, size, ecc});
      if (base64) {
        setQrDataUrl(base64);
      }
    } catch (err) {
      setError(err?.message || "Unable to render QR preview.");
    } finally {
      setLoading(false);
    }
  }, [text, fgColor, bgColor, size, ecc]);

  useEffect(() => {
    const timer = setTimeout(() => {
      generateQR();
    }, 250);
    return () => clearTimeout(timer);
  }, [generateQR]);

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const anchor = document.createElement("a");
    anchor.href = qrDataUrl;
    anchor.download = `branded-qr-${size}px.png`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="pt-8 pb-20 max-w-6xl mx-auto px-4">
      <div className="text-center max-w-3xl mx-auto mb-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-50 border border-violet-100 text-violet-700 text-xs sm:text-sm font-semibold mb-4 shadow-xs">
          <Palette className="w-4 h-4 text-violet-600" />
          <span>Branded QR Code Studio &bull; High-Res Vector Engine</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight mb-4">
          Design Custom, High-Res <br />
          <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-pink-500 bg-clip-text text-transparent">
            Branded QR Codes
          </span>
        </h1>
        <p className="text-slate-600 text-base sm:text-lg">
          Generate pixel-perfect QR codes matching your exact brand palette. Customize dimensions, contrast, and error correction with instant 300 DPI PNG exports.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 flex flex-col gap-6 bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-xs">
          {isAuthenticated && userLinks.length > 0 && (
            <div className="flex flex-col gap-2 pb-4 border-b border-slate-100">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-indigo-600" />
                Connect to My Short Link (Syncs Limits &amp; Password Shield)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={selectedLinkId}
                  onChange={(e) => handleSelectLink(e.target.value)}
                  className="flex-1 h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Custom URL / Free Text</option>
                  {userLinks.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title} ({item.custom_url || item.short_url})
                      {item.is_expired || !item.is_active ? " — Inactive" : ""}
                    </option>
                  ))}
                </select>
                {selectedLinkId && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSaveColorsToLink}
                    disabled={savingToLink}
                    className="h-11 px-4 rounded-xl border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs gap-1.5 shrink-0"
                  >
                    {savedNotice ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" /> Saved
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" /> Save Colors to Link
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Target URL or Text Content
            </label>
            <div className="flex items-center gap-2">
              <Input
                type="text"
                placeholder="https://your-portfolio.com"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  if (selectedLinkId) setSelectedLinkId("");
                }}
                className="h-12 border-slate-200 focus-visible:ring-indigo-500 text-slate-900"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyLink}
                className="h-12 px-3 text-xs text-slate-600"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
            <p className="text-[11px] text-slate-400">
              Use your shortened Trimrr URL above so QR scans respect click limits, expiration timelines, and passcode locks.
            </p>
          </div>

          <div className="flex flex-col gap-3 pt-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-indigo-600" /> Custom Color Scheme
            </label>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50">
                <input
                  type="color"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  className="w-10 h-10 rounded-lg cursor-pointer border-0 bg-transparent"
                />
                <div>
                  <span className="block text-xs font-bold text-slate-700">QR Pattern</span>
                  <span className="text-[11px] font-mono text-slate-400">{fgColor.toUpperCase()}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50">
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="w-10 h-10 rounded-lg cursor-pointer border-0 bg-transparent"
                />
                <div>
                  <span className="block text-xs font-bold text-slate-700">Background</span>
                  <span className="text-[11px] font-mono text-slate-400">{bgColor.toUpperCase()}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" /> QR Size
              </span>
              <div className="grid grid-cols-3 gap-2">
                {QR_SIZES.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setSize(option.value)}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition ${
                      size === option.value
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700 shadow-xs"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {option.label}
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
                    className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition ${
                      ecc === level.value
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700 shadow-xs"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {level.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Preset Palette Styles
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {QR_PALETTES.map((palette) => (
                <button
                  key={palette.name}
                  type="button"
                  onClick={() => {
                    setFgColor(palette.fg);
                    setBgColor(palette.bg);
                  }}
                  className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 text-left transition text-xs font-medium text-slate-700"
                >
                  <span
                    className="w-4 h-4 rounded-full border border-slate-300 shadow-xs shrink-0"
                    style={{backgroundColor: palette.fg}}
                  />
                  <span className="truncate">{palette.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col items-center gap-6 bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-xs text-center">
          <div className="w-full pb-3 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Live Preview &bull; {size}x{size} &bull; ECC {ecc}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
              Studio Vector Engine
            </span>
          </div>

          <div
            className="p-4 rounded-2xl border border-slate-200 shadow-inner flex items-center justify-center transition-all min-h-[250px]"
            style={{backgroundColor: bgColor}}
          >
            {loading ? (
              <div className="text-xs font-medium text-slate-400 flex items-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
                Generating QR code...
              </div>
            ) : error ? (
              <div className="w-56 h-56 flex flex-col items-center justify-center text-rose-600 text-xs px-3 gap-2">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={generateQR}
                  className="text-indigo-600 font-semibold hover:underline"
                >
                  Retry
                </button>
              </div>
            ) : qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Branded QR Code"
                className="w-56 h-56 object-contain rounded-lg"
              />
            ) : (
              <div className="w-56 h-56 flex items-center justify-center text-slate-400 text-xs">
                Enter text to preview
              </div>
            )}
          </div>

          <div className="w-full flex flex-col gap-2.5">
            <Button
              onClick={handleDownload}
              disabled={!qrDataUrl || loading}
              className="w-full h-12 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md shadow-indigo-100 transition-all gap-2"
            >
              <Download className="w-4 h-4" /> Download High-Resolution PNG
            </Button>
            <p className="text-[11px] text-slate-400">
              High-resolution 300 DPI PNG ready for digital &amp; print campaigns.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QrStudioPage;
