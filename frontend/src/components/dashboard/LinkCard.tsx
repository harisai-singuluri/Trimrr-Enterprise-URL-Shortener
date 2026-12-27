"use client";

import Link from "next/link";
import {useEffect, useState} from "react";
import {
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Link as LinkIcon,
  Lock,
  Trash2,
} from "lucide-react";
import {deleteUrl, toggleUrlStatus} from "@/services/urlService";
import {useAsyncAction} from "@/hooks/useAsyncAction";
import {downloadQrPng} from "@/lib/qr";
import type {ShortUrl} from "@/types/url";
import {Badge} from "@/components/ui/badge";
import {Button} from "@/components/ui/button";
import {ErrorBanner} from "@/components/ui/error-banner";

interface LinkCardProps {
  url: ShortUrl;
  onRefresh: () => Promise<unknown> | void;
}

export function LinkCard({url: initialUrl, onRefresh}: LinkCardProps) {
  const [url, setUrl] = useState<ShortUrl>(initialUrl);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setUrl(initialUrl);
  }, [initialUrl]);

  const {loading: deleting, error: deleteError, execute: runDelete} = useAsyncAction(deleteUrl);
  const {loading: toggling, error: toggleError, execute: runToggle} = useAsyncAction(toggleUrlStatus);

  const linkCode = url.customUrl || url.shortUrl;
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const host = typeof window !== "undefined" ? window.location.host : "trimrr.app";
  const fullShortUrl = `${origin}/${linkCode}`;
  const displayShortUrl = `${host}/${linkCode}`;

  const handleCopy = () => {
    void navigator.clipboard.writeText(fullShortUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggle = async () => {
    const updated = await runToggle({id: url.id, isActive: !url.isActive});
    if (updated) {
      setUrl(updated);
    }
  };

  const handleDelete = async () => {
    const deletedId = await runDelete(url.id);
    if (deletedId !== null) {
      await onRefresh();
    }
  };

  return (
    <article className="flex flex-col gap-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md md:flex-row">
      <div className="flex shrink-0 flex-col items-center justify-center self-start rounded-xl border border-slate-100 bg-slate-50 p-3">
        {url.qrCode ? (
          <img
            src={url.qrCode}
            alt={`QR code for ${url.title}`}
            className="h-28 w-28 rounded-md object-contain"
          />
        ) : (
          <div className="flex h-28 w-28 items-center justify-center rounded-md bg-white text-xs text-slate-400">
            No QR
          </div>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!url.qrCode}
          onClick={() => downloadQrPng(url.qrCode, url.title)}
          className="mt-2 h-7 px-2.5 text-xs"
        >
          <Download className="mr-1 h-3 w-3 text-slate-500" />
          Save QR
        </Button>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/link/${url.id}`}
            className="truncate text-xl font-bold text-slate-900 transition hover:text-indigo-600 sm:text-2xl"
          >
            {url.title}
          </Link>

          <Badge variant={url.isActive && !url.isExpired ? "emerald" : "rose"}>
            {url.isExpired ? "Expired" : url.isActive ? "Active" : "Paused"}
          </Badge>

          {url.hasPassword && (
            <Badge variant="indigo">
              <Lock className="h-3 w-3" />
              Protected
            </Badge>
          )}

          {url.maxClicks && (
            <Badge variant="amber">
              <Flame className="h-3 w-3 text-amber-600" />
              {url.clickCount || 0}/{url.maxClicks} Clicks
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-1.5 transition hover:bg-indigo-50">
            <LinkIcon className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
            <a
              href={fullShortUrl}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-bold text-indigo-600 hover:text-indigo-800 hover:underline sm:text-base"
            >
              {displayShortUrl}
            </a>
            <button
              type="button"
              onClick={handleCopy}
              title="Copy Short Link"
              className="ml-1 shrink-0 rounded-md p-1 text-indigo-500 transition hover:bg-indigo-100 hover:text-indigo-700"
            >
              {copied ? (
                <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </span>
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        <a
          href={url.originalUrl}
          target="_blank"
          rel="noreferrer"
          className="flex max-w-xl items-center gap-1 truncate text-xs text-slate-500 hover:text-slate-700 hover:underline"
        >
          <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" />
          <span className="truncate">{url.originalUrl}</span>
        </a>

        <div className="mt-auto flex flex-wrap items-center gap-4 border-t border-slate-100 pt-2 text-xs text-slate-400">
          <span>Created: {new Date(url.createdAt).toLocaleDateString()}</span>
          <span>&bull;</span>
          <span className="font-medium tabular-nums text-slate-600">
            Total Visits: {url.clickCount || 0}
          </span>
          {url.expiresAt && (
            <>
              <span>&bull;</span>
              <span className="flex items-center gap-1 text-amber-600">
                <Calendar className="h-3 w-3" />
                Expires: {new Date(url.expiresAt).toLocaleDateString()}
              </span>
            </>
          )}
        </div>

        <ErrorBanner message={deleteError?.message || toggleError?.message} />
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 pt-2 md:flex-col md:pt-0">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleToggle}
          disabled={toggling || url.isExpired}
          className={`h-9 gap-1.5 rounded-lg px-3 text-xs font-semibold ${
            url.isActive
              ? "text-slate-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
          }`}
        >
          {toggling ? (
            <span>Updating...</span>
          ) : url.isActive ? (
            <>
              <EyeOff className="h-3.5 w-3.5 text-slate-500" />
              Pause
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5 text-emerald-600" />
              Enable
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleDelete}
          disabled={deleting}
          className="h-9 gap-1.5 rounded-lg border-rose-200 px-3 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
        >
          {deleting ? (
            <span>Removing...</span>
          ) : (
            <>
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </>
          )}
        </Button>
      </div>
    </article>
  );
}
