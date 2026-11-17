/* eslint-disable react/prop-types */
import {Copy, Check, Download, LinkIcon, Trash2, Eye, EyeOff, Lock, Flame, ExternalLink, Calendar} from "lucide-react";
import {Link} from "react-router-dom";
import {Button} from "./ui/button";
import useFetch from "@/hooks/use-fetch";
import {deleteUrl, toggleUrlStatus} from "@/db/apiUrls";
import {BeatLoader} from "react-spinners";
import {useState} from "react";

const LinkCard = ({url: initialUrl, fetchUrls}) => {
  const [url, setUrl] = useState(initialUrl);
  const [copied, setCopied] = useState(false);

  const downloadImage = () => {
    const imageUrl = url?.qr;
    const fileName = url?.title || "short-url";

    if (!imageUrl) return;

    const anchor = document.createElement("a");
    anchor.href = imageUrl;
    anchor.download = `${fileName.replace(/[^a-zA-Z0-9_-]/g, "_")}-qr.png`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const {loading: loadingDelete, fn: fnDelete} = useFetch(deleteUrl, url.id);
  const {loading: loadingToggle, fn: fnToggle} = useFetch(
    toggleUrlStatus,
    {id: url.id}
  );

  const handleToggleStatus = async () => {
    try {
      const newStatus = !url.is_active;
      const res = await fnToggle({id: url.id, isActive: newStatus});
      if (res) {
        setUrl({ ...url, is_active: newStatus });
      }
    } catch (err) {
      console.error("Failed to toggle status:", err);
    }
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
    <div className="flex flex-col md:flex-row gap-5 border border-slate-200/90 p-5 bg-white rounded-2xl transition duration-200 hover:border-indigo-300 hover:shadow-md shadow-xs">
      {/* QR Code Container */}
      <div className="flex flex-col items-center justify-center p-3 bg-slate-50 border border-slate-100 rounded-xl self-start shrink-0">
        <img
          src={url?.qr}
          className="h-28 w-28 object-contain rounded-md"
          alt="QR code"
        />
        <Button
          variant="outline"
          size="sm"
          onClick={downloadImage}
          className="mt-2 text-xs h-7 px-2.5 bg-white border-slate-200 hover:bg-slate-100 text-slate-700"
        >
          <Download className="h-3 w-3 mr-1 text-slate-500" /> Save QR
        </Button>
      </div>

      {/* Main Info */}
      <div className="flex flex-col flex-1 gap-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/link/${url?.id}`}
            className="text-xl sm:text-2xl font-bold text-slate-900 hover:text-indigo-600 transition truncate"
          >
            {url?.title}
          </Link>

          {/* Status Badge */}
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
              url.is_active && !url.is_expired
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-rose-50 text-rose-700 border border-rose-200"
            }`}
          >
            {url.is_expired ? "Expired" : url.is_active ? "Active" : "Paused"}
          </span>

          {/* Password Badge */}
          {url.has_password && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
              <Lock className="w-3 h-3" /> Protected
            </span>
          )}

