import DeviceStats from "@/components/device-stats";
import Location from "@/components/location-stats";
import {Button} from "@/components/ui/button";
import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card";
import {UrlState} from "@/context";
import {getClicksForUrl} from "@/db/apiClicks";
import {deleteUrl, getUrl} from "@/db/apiUrls";
import useFetch from "@/hooks/use-fetch";
import {
  Copy,
  Check,
  Download,
  LinkIcon,
  Trash2,
  Lock,
  Flame,
  ExternalLink,
  Calendar,
  BarChart2,
  ArrowLeft,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import {useEffect, useState} from "react";
import {useNavigate, useParams, Link} from "react-router-dom";
import {BarLoader, BeatLoader} from "react-spinners";

const LinkPage = () => {
  const navigate = useNavigate();
  const {user} = UrlState();
  const {id} = useParams();
  const [copied, setCopied] = useState(false);

  const {
    loading,
    data: url,
    fn,
    error,
  } = useFetch(getUrl, {id, user_id: user?.id});

  const {
    loading: loadingStats,
    data: stats,
    fn: fnStats,
  } = useFetch(getClicksForUrl, id);

  const {loading: loadingDelete, fn: fnDelete} = useFetch(deleteUrl, id);

  useEffect(() => {
    fn();
  }, []);

  useEffect(() => {
    if (!error && loading === false) fnStats();
  }, [loading, error]);

  if (error) {
    navigate("/dashboard");
  }

  const downloadImage = () => {
    const imageUrl = url?.qr;
    const fileName = url?.title || "short-url-qr";

    if (!imageUrl) return;

    const anchor = document.createElement("a");
    anchor.href = imageUrl;
    anchor.download = `${fileName.replace(/[^a-zA-Z0-9_-]/g, "_")}-qr.png`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const linkCode = url?.custom_url ? url?.custom_url : url?.short_url;
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const host = typeof window !== "undefined" ? window.location.host : "trimr.link";
  const fullShortLink = `${origin}/${linkCode}`;
  const displayShortLink = `${host}/${linkCode}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(fullShortLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-8 pt-6 pb-16">
      {(loading || loadingStats) && (
        <BarLoader className="mb-2" width={"100%"} color="#4F46E5" />
      )}

      {/* Back to Dashboard */}
      <div>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Link Metadata & QR Card */}
        <div className="lg:col-span-5 flex flex-col gap-6 bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  url?.is_active && !url?.is_expired
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-rose-50 text-rose-700 border border-rose-200"
                }`}
              >
                {url?.is_expired ? "Expired" : url?.is_active ? "Active" : "Paused"}
              </span>

              {url?.has_password && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
                  <Lock className="w-3 h-3" /> Password Protected
                </span>
              )}

              {url?.max_clicks && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                  <Flame className="w-3 h-3 text-amber-600" /> Max {url.max_clicks} Clicks
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 break-words">
              {url?.title}
            </h1>
          </div>

