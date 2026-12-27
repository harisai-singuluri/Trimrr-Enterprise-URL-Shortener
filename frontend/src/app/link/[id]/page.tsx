"use client";

import Link from "next/link";
import {useParams, useRouter} from "next/navigation";
import {useCallback, useEffect, useState} from "react";
import {
  ArrowLeft,
  BarChart2,
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Lock,
  QrCode,
  Trash2,
} from "lucide-react";
import {
  deleteUrl,
  getUrlById,
  toggleUrlStatus,
} from "@/services/urlService";
import {getClicksForUrl} from "@/services/clickService";
import {useAsyncAction} from "@/hooks/useAsyncAction";
import {downloadQrPng} from "@/lib/qr";
import type {ShortUrl} from "@/types/url";
import {AuthGuard} from "@/components/auth/AuthGuard";
import {DeviceBreakdownChart} from "@/components/analytics/DeviceBreakdownChart";
import {LocationClicksChart} from "@/components/analytics/LocationClicksChart";
import {EditLinkDialog} from "@/components/dashboard/EditLinkDialog";
import {WorkspaceShell} from "@/components/dashboard/WorkspaceShell";
import {Badge} from "@/components/ui/badge";
import {Button} from "@/components/ui/button";
import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card";
import {ErrorBanner} from "@/components/ui/error-banner";

function LinkDetailContent() {
  const params = useParams<{id: string}>();
  const linkId = params.id;
  const router = useRouter();

  const [url, setUrl] = useState<ShortUrl | null>(null);
  const [copied, setCopied] = useState(false);

  const {loading, error, execute: fetchUrl} = useAsyncAction(getUrlById);
  const {
    loading: loadingStats,
    data: stats,
    execute: fetchStats,
  } = useAsyncAction(getClicksForUrl);
  const {
    loading: deleting,
    error: deleteError,
    execute: runDelete,
  } = useAsyncAction(deleteUrl);
  const {
    loading: toggling,
    error: toggleError,
    execute: runToggle,
  } = useAsyncAction(toggleUrlStatus);

  const loadLinkAndStats = useCallback(async () => {
    if (!linkId) return;
    const loaded = await fetchUrl(linkId);
    if (loaded) {
      setUrl(loaded);
      await fetchStats(linkId);
    }
  }, [linkId, fetchUrl, fetchStats]);

  useEffect(() => {
    void loadLinkAndStats();
  }, [loadLinkAndStats]);

  useEffect(() => {
    if (error) {
      router.replace("/dashboard");
    }
  }, [error, router]);

  const handleToggleStatus = async () => {
    if (!url) return;
    const updated = await runToggle({id: url.id, isActive: !url.isActive});
    if (updated) {
      setUrl(updated);
    }
  };

  const handleDelete = async () => {
    if (!url) return;
    const deletedId = await runDelete(url.id);
    if (deletedId !== null) {
      router.push("/dashboard");
    }
  };

  const linkCode = url?.customUrl || url?.shortUrl || "";
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const host = typeof window !== "undefined" ? window.location.host : "trimrr.app";
  const fullShortUrl = `${origin}/${linkCode}`;
  const displayShortUrl = `${host}/${linkCode}`;

  const copyShortLink = () => {
    if (!linkCode) return;
    void navigator.clipboard.writeText(fullShortUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const clickList = stats || [];
  const totalClicks = Math.max(clickList.length, url?.clickCount || 0);

  return (
    <WorkspaceShell>
      <div className="flex flex-col gap-6">
        {(loading || loadingStats) && (
          <div className="h-1 w-full overflow-hidden rounded-full bg-indigo-100">
            <div className="h-full w-1/3 animate-pulse rounded-full bg-indigo-600" />
          </div>
        )}

        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-12">
          <div className="flex flex-col gap-6 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm xl:col-span-5">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {url && (
                <Badge variant={url.isActive && !url.isExpired ? "emerald" : "rose"}>
                  {url.isExpired ? "Expired" : url.isActive ? "Active" : "Paused"}
                </Badge>
              )}

              {url?.hasPassword && (
                <Badge variant="indigo">
                  <Lock className="h-3 w-3" />
                  Password Protected
                </Badge>
              )}

              {url?.maxClicks && (
                <Badge variant="amber">
                  <Flame className="h-3 w-3 text-amber-600" />
                  Max {url.maxClicks} Clicks
                </Badge>
              )}
            </div>

            <h1 className="break-words text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {url?.title || "Loading link..."}
            </h1>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5">
            <a
              href={fullShortUrl}
              target="_blank"
              rel="noreferrer"
              className="truncate text-base font-bold text-indigo-700 hover:underline sm:text-lg"
            >
              {displayShortUrl}
            </a>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={copyShortLink}
              className="h-8 shrink-0 gap-1.5 border-indigo-200 bg-white px-3 text-xs text-indigo-700 hover:bg-indigo-50"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-indigo-600" />
                  Copy Link
                </>
              )}
            </Button>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Destination URL
            </span>
            <a
              href={url?.originalUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 break-all text-sm text-slate-600 hover:text-slate-900 hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>{url?.originalUrl}</span>
            </a>
          </div>

          <div className="flex flex-col gap-1 border-t border-slate-100 pt-3 text-xs text-slate-400">
            <span>
              Created on{" "}
              {url?.createdAt ? new Date(url.createdAt).toLocaleString() : "-"}
            </span>
            {url?.expiresAt && (
              <span className="mt-0.5 flex items-center gap-1 text-amber-600">
                <Calendar className="h-3 w-3" />
                Expires: {new Date(url.expiresAt).toLocaleString()}
              </span>
            )}
          </div>

          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <QrCode className="h-3.5 w-3.5 text-indigo-600" />
              Dynamic Branded QR Code
            </div>
            {url?.qrCode ? (
              <img
                src={url.qrCode}
                alt="Link QR code"
                className="h-44 w-44 rounded-lg border border-slate-200 bg-white p-2 object-contain shadow-sm"
              />
            ) : (
              <div className="flex h-44 w-44 items-center justify-center rounded-lg border border-slate-200 bg-white text-xs text-slate-400">
                QR preview unavailable
              </div>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!url?.qrCode}
              onClick={() => downloadQrPng(url?.qrCode, url?.title || "short-url")}
              className="mt-3 h-9 gap-1.5 rounded-xl px-4 text-xs"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              Download High-Res PNG
            </Button>
          </div>

          <div className="flex flex-col gap-2.5 pt-2">
            <div className="grid grid-cols-2 gap-2.5">
              <EditLinkDialog
                url={url}
                onUpdated={(updated) => setUrl(updated)}
              />

              <Button
                type="button"
                variant="outline"
                onClick={handleToggleStatus}
                disabled={toggling || !url || url.isExpired}
                className={`h-10 gap-2 rounded-xl text-xs font-semibold ${
                  url?.isActive
                    ? "text-slate-700"
                    : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                }`}
              >
                {toggling ? (
                  <span>Updating...</span>
                ) : url?.isActive ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                    Pause Link
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5 text-emerald-600" />
                    Resume Link
                  </>
                )}
              </Button>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleDelete}
              disabled={deleting || !url}
              className="h-10 w-full gap-2 rounded-xl border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            >
              {deleting ? (
                <span>Deleting...</span>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  Delete this link
                </>
              )}
            </Button>

            <ErrorBanner message={deleteError?.message || toggleError?.message} />
          </div>
        </div>

        <div className="flex flex-col gap-6 xl:col-span-7">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <BarChart2 className="h-5 w-5 text-indigo-600" />
                  Performance Analytics
                </CardTitle>
                <p className="mt-0.5 text-xs text-slate-400">
                  Real-time breakdown of traffic, devices, and visitor locations
                </p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-extrabold tabular-nums text-slate-900">
                  {totalClicks}
                </span>
                <span className="block text-[11px] font-medium text-slate-400">
                  Total Clicks
                </span>
              </div>
            </CardHeader>

            <CardContent className="flex flex-col gap-8 pt-6">
              {clickList.length > 0 ? (
                <>
                  <div>
                    <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                      Visitor Top Locations
                    </h2>
                    <LocationClicksChart clicks={clickList} />
                  </div>

                  <div className="border-t border-slate-100 pt-5">
                    <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                      Device Type Distribution
                    </h2>
                    <DeviceBreakdownChart clicks={clickList} />
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-sm text-slate-400">
                  {loadingStats
                    ? "Fetching traffic analytics..."
                    : "No visits recorded yet for this link. Share your short link or QR code to start tracking."}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      </div>
    </WorkspaceShell>
  );
}

export default function LinkDetailPage() {
  return (
    <AuthGuard>
      <LinkDetailContent />
    </AuthGuard>
  );
}
