"use client";

import {Suspense, useCallback, useEffect, useState} from "react";
import {
  Link2,
  MousePointerClick,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import {getUserUrls} from "@/services/urlService";
import {getClicksForUrls} from "@/services/clickService";
import {useAsyncAction} from "@/hooks/useAsyncAction";
import {AuthGuard} from "@/components/auth/AuthGuard";
import {CreateLinkDialog} from "@/components/dashboard/CreateLinkDialog";
import {LinkCard} from "@/components/dashboard/LinkCard";
import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card";
import {ErrorBanner} from "@/components/ui/error-banner";
import {Input} from "@/components/ui/input";

function DashboardContent() {
  const [searchQuery, setSearchQuery] = useState("");
  const {user} = useAuth();

  const {
    loading,
    error,
    data: urls,
    execute: fetchUrls,
  } = useAsyncAction(getUserUrls);

  const {
    loading: loadingClicks,
    data: clicks,
    execute: fetchClicks,
  } = useAsyncAction(getClicksForUrls);

  const loadWorkspace = useCallback(async () => {
    const list = await fetchUrls();
    if (list && list.length > 0) {
      await fetchClicks(list.map((item) => item.id));
    }
  }, [fetchUrls, fetchClicks]);

  useEffect(() => {
    if (user?.id) {
      void loadWorkspace();
    }
  }, [user?.id, loadWorkspace]);

  const urlList = urls || [];
  const query = searchQuery.trim().toLowerCase();
  const filteredUrls = urlList.filter(
    (item) =>
      item.title.toLowerCase().includes(query) ||
      item.shortUrl.toLowerCase().includes(query) ||
      Boolean(item.customUrl && item.customUrl.toLowerCase().includes(query))
  );

  const totalVisits =
    urlList.reduce((sum, item) => sum + (item.clickCount || 0), 0) ||
    clicks?.length ||
    0;
  const activeCount = urlList.filter(
    (item) => item.isActive && !item.isExpired
  ).length;

  return (
    <div className="flex flex-col gap-8 pb-16 pt-4">
      {(loading || loadingClicks) && (
        <div className="h-1 w-full overflow-hidden rounded-full bg-indigo-100">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-indigo-600" />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Links Created
            </CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600">
              <Link2 className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold tabular-nums text-slate-900">
              {urlList.length}
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Short links in your workspace
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Visits
            </CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-600">
              <MousePointerClick className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold tabular-nums text-slate-900">
              {totalVisits}
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Aggregate clicks across your links
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Links
            </CardTitle>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-100 bg-violet-50 text-violet-600">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold tabular-nums text-slate-900">
              {activeCount}
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Live links ready for redirection
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col items-start justify-between gap-4 pt-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Link Dashboard
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Manage shortened links, monitor click traffic, and download branded QR codes.
          </p>
        </div>
        <Suspense fallback={null}>
          <CreateLinkDialog />
        </Suspense>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          type="text"
          aria-label="Filter links"
          placeholder="Search by title, short code, or custom alias..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-11 pl-10"
        />
      </div>

      <ErrorBanner message={error?.message} />

      <div className="flex flex-col gap-4">
        {filteredUrls.length > 0 ? (
          filteredUrls.map((url) => (
            <LinkCard key={url.id} url={url} onRefresh={loadWorkspace} />
          ))
        ) : !loading ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-16 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-600">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="text-base font-bold text-slate-900">No links found</h2>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
              {searchQuery
                ? "No links matched your search term. Try a different query."
                : "You haven't shortened any links yet. Click 'Create Short Link' above to get started."}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AuthGuard>
      <DashboardContent />
    </AuthGuard>
  );
}
