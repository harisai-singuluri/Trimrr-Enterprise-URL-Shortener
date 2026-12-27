"use client";

import Link from "next/link";
import {useState} from "react";
import {
  BarChart2,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Flame,
  Lock,
  Trash2,
} from "lucide-react";
import {deleteUrl, toggleUrlStatus} from "@/services/urlService";
import {downloadQrPng} from "@/lib/qr";
import type {ShortUrl} from "@/types/url";
import {Badge} from "@/components/ui/badge";
import {Button} from "@/components/ui/button";
import {ErrorBanner} from "@/components/ui/error-banner";

interface LinkTableProps {
  urls: ShortUrl[];
  onRefresh: () => Promise<unknown> | void;
  onStatusUpdated: (updated: ShortUrl) => void;
}

export function LinkTable({urls, onRefresh, onStatusUpdated}: LinkTableProps) {
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const host = typeof window !== "undefined" ? window.location.host : "trimrr.app";

  const copyUrl = (item: ShortUrl) => {
    const code = item.customUrl || item.shortUrl;
    void navigator.clipboard.writeText(`${origin}/${code}`);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleToggle = async (item: ShortUrl) => {
    setBusyId(item.id);
    setActionError(null);
    try {
      const updated = await toggleUrlStatus({
        id: item.id,
        isActive: !item.isActive,
      });
      onStatusUpdated(updated);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to update link status."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: ShortUrl) => {
    setBusyId(item.id);
    setActionError(null);
    try {
      await deleteUrl(item.id);
      await onRefresh();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to delete link."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <ErrorBanner message={actionError} />
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">QR</th>
                <th className="px-4 py-3">Link &amp; Destination</th>
                <th className="px-4 py-3">Short URL</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Visits</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {urls.map((item) => {
                const code = item.customUrl || item.shortUrl;
                const isBusy = busyId === item.id;
                return (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="px-4 py-3.5 align-middle">
                      <button
                        type="button"
                        onClick={() => downloadQrPng(item.qrCode, item.title)}
                        disabled={!item.qrCode}
                        title="Download QR PNG"
                        className="group relative flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white p-1 transition hover:border-indigo-300"
                      >
                        {item.qrCode ? (
                          <img
                            src={item.qrCode}
                            alt={`QR for ${item.title}`}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="text-[10px] text-slate-400">QR</span>
                        )}
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg bg-slate-900/60 opacity-0 transition group-hover:opacity-100">
                          <Download className="h-3.5 w-3.5 text-white" />
                        </span>
                      </button>
                    </td>

                    <td className="max-w-[240px] px-4 py-3.5 align-middle">
                      <Link
                        href={`/link/${item.id}`}
                        className="block truncate font-bold text-slate-900 hover:text-indigo-600"
                      >
                        {item.title}
                      </Link>
                      <span className="block truncate text-xs text-slate-400">
                        {item.originalUrl}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 align-middle">
                      <div className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-100 bg-indigo-50/70 px-2.5 py-1">
                        <a
                          href={`${origin}/${code}`}
                          target="_blank"
                          rel="noreferrer"
                          className="max-w-[140px] truncate font-mono text-xs font-semibold text-indigo-700 hover:underline"
                        >
                          {host}/{code}
                        </a>
                        <button
                          type="button"
                          onClick={() => copyUrl(item)}
                          aria-label={`Copy ${item.title}`}
                          className="rounded p-0.5 text-indigo-500 hover:bg-indigo-100"
                        >
                          {copiedId === item.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-middle">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge
                          variant={item.isActive && !item.isExpired ? "emerald" : "rose"}
                        >
                          {item.isExpired ? "Expired" : item.isActive ? "Active" : "Paused"}
                        </Badge>
                        {item.hasPassword && (
                          <Badge variant="indigo">
                            <Lock className="h-3 w-3" />
                            Lock
                          </Badge>
                        )}
                        {item.maxClicks && (
                          <Badge variant="amber">
                            <Flame className="h-3 w-3 text-amber-600" />
                            {item.clickCount}/{item.maxClicks}
                          </Badge>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-right align-middle font-bold tabular-nums text-slate-800">
                      {item.clickCount || 0}
                    </td>

                    <td className="px-4 py-3.5 text-right align-middle">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="h-8 px-2.5 text-xs"
                        >
                          <Link href={`/link/${item.id}`} title="Analytics">
                            <BarChart2 className="h-3.5 w-3.5 text-indigo-600" />
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy || item.isExpired}
                          onClick={() => handleToggle(item)}
                          title={item.isActive ? "Pause Link" : "Resume Link"}
                          className="h-8 px-2.5 text-xs"
                        >
                          {item.isActive ? (
                            <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                          ) : (
                            <Eye className="h-3.5 w-3.5 text-emerald-600" />
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleDelete(item)}
                          title="Delete Link"
                          className="h-8 border-rose-200 px-2.5 text-xs text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
