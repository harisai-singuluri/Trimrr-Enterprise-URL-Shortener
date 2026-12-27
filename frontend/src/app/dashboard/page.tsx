"use client";

import {Suspense, useCallback, useEffect, useMemo, useState} from "react";
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Link2,
  MousePointerClick,
  Search,
  ShieldCheck,
  Sparkles,
  Table as TableIcon,
} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import {getUserUrls} from "@/services/urlService";
import {getClicksForUrls} from "@/services/clickService";
import {
  computeLinkFilterCounts,
  filterAndSortLinks,
  paginateList,
  type LinkSortOption,
  type LinkStatusFilter,
} from "@/lib/linkFilters";
import type {ShortUrl} from "@/types/url";
import {AuthGuard} from "@/components/auth/AuthGuard";
import {CreateLinkDialog} from "@/components/dashboard/CreateLinkDialog";
import {LinkCard} from "@/components/dashboard/LinkCard";
import {LinkTable} from "@/components/dashboard/LinkTable";
import {WorkspaceShell} from "@/components/dashboard/WorkspaceShell";
import {Button} from "@/components/ui/button";
import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card";
import {ErrorBanner} from "@/components/ui/error-banner";
import {Input} from "@/components/ui/input";

const PAGE_SIZE = 8;

const FILTER_TABS: Array<{id: LinkStatusFilter; label: string}> = [
  {id: "all", label: "All"},
  {id: "active", label: "Active"},
  {id: "protected", label: "Protected"},
  {id: "burner", label: "Burner"},
  {id: "inactive", label: "Paused / Expired"},
];

function DashboardContent() {
  const {user} = useAuth();
  const [urls, setUrls] = useState<ShortUrl[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingClicks, setLoadingClicks] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalClickEvents, setTotalClickEvents] = useState(0);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<LinkStatusFilter>("all");
  const [sortBy, setSortBy] = useState<LinkSortOption>("newest");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [page, setPage] = useState(1);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await getUserUrls();
      setUrls(list);
      if (list.length > 0) {
        setLoadingClicks(true);
        const clickRows = await getClicksForUrls(list.map((item) => item.id));
        setTotalClickEvents(clickRows.length);
      } else {
        setTotalClickEvents(0);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load links."
      );
    } finally {
      setLoading(false);
      setLoadingClicks(false);
    }
  }, []);

  useEffect(() => {
    if (user?.id) {
      void loadWorkspace();
    }
  }, [user?.id, loadWorkspace]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, sortBy]);

  const counts = useMemo(() => computeLinkFilterCounts(urls), [urls]);
  const processedUrls = useMemo(
    () =>
      filterAndSortLinks(urls, {
        searchQuery,
        filter: statusFilter,
        sort: sortBy,
      }),
    [urls, searchQuery, statusFilter, sortBy]
  );

  const {pageItems, totalPages, currentPage} = useMemo(
    () => paginateList(processedUrls, page, PAGE_SIZE),
    [processedUrls, page]
  );

  const aggregateClicks =
    urls.reduce((sum, item) => sum + (item.clickCount || 0), 0) || totalClickEvents;

  const handleStatusUpdated = (updated: ShortUrl) => {
    setUrls((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  return (
    <WorkspaceShell>
      <div className="flex flex-col gap-7">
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
                {counts.all}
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
                {aggregateClicks}
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Aggregate clicks across all links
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
                {counts.active}
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Live links ready for redirection
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900">
              Link Dashboard
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Manage shortened links, monitor traffic, and download branded QR codes.
            </p>
          </div>
          <Suspense fallback={null}>
            <CreateLinkDialog />
          </Suspense>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="text"
                aria-label="Filter links"
                placeholder="Search title, alias, or destination URL..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 bg-white pl-10"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Sort links"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as LinkSortOption)}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="newest">Sort: Newest</option>
                <option value="most_visited">Sort: Most Visited</option>
                <option value="title_asc">Sort: Title A–Z</option>
              </select>

              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  aria-label="Card view"
                  className={`rounded-lg p-1.5 transition ${
                    viewMode === "cards"
                      ? "bg-indigo-50 text-indigo-600"
                      : "text-slate-400 hover:text-slate-700"
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  aria-label="Table view"
                  className={`rounded-lg p-1.5 transition ${
                    viewMode === "table"
                      ? "bg-indigo-50 text-indigo-600"
                      : "text-slate-400 hover:text-slate-700"
                  }`}
                >
                  <TableIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FILTER_TABS.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                      active
                        ? "bg-indigo-500 text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {counts[tab.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <ErrorBanner message={error} />

        {pageItems.length > 0 ? (
          <>
            {viewMode === "cards" ? (
              <div className="flex flex-col gap-4">
                {pageItems.map((url) => (
                  <LinkCard key={url.id} url={url} onRefresh={loadWorkspace} />
                ))}
              </div>
            ) : (
              <LinkTable
                urls={pageItems}
                onRefresh={loadWorkspace}
                onStatusUpdated={handleStatusUpdated}
              />
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span className="tabular-nums">
                  Page {currentPage} of {totalPages} ({processedUrls.length} links)
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="h-8 gap-1 px-2.5"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="h-8 gap-1 px-2.5"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : !loading ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-16 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-600">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="text-base font-bold text-slate-900">No links found</h2>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
              {searchQuery || statusFilter !== "all"
                ? "No links matched the active search or filter criteria."
                : "You haven't shortened any links yet. Click 'Create Short Link' above to get started."}
            </p>
          </div>
        ) : null}
      </div>
    </WorkspaceShell>
  );
}

export default function DashboardPage() {
  return (
    <AuthGuard>
      <DashboardContent />
    </AuthGuard>
  );
}
