import {useEffect, useState} from "react";
import {BarLoader} from "react-spinners";
import {Filter, Link2, MousePointerClick, ShieldCheck, Sparkles, Search} from "lucide-react";

import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card";
import {Input} from "@/components/ui/input";
import {CreateLink} from "@/components/create-link";
import LinkCard from "@/components/link-card";
import Error from "@/components/error";

import useFetch from "@/hooks/use-fetch";
import {getUrls} from "@/db/apiUrls";
import {getClicksForUrls} from "@/db/apiClicks";
import {UrlState} from "@/context";

const Dashboard = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const {user} = UrlState();
  const {loading, error, data: urls, fn: fnUrls} = useFetch(getUrls, user?.id);
  const {
    loading: loadingClicks,
    data: clicks,
    fn: fnClicks,
  } = useFetch(
    getClicksForUrls,
    urls?.map((url) => url.id)
  );

  useEffect(() => {
    fnUrls();
  }, []);

  useEffect(() => {
    if (urls?.length) fnClicks();
  }, [urls?.length]);

  const filteredUrls = urls?.filter((url) =>
    url.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    url.short_url.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (url.custom_url && url.custom_url.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const totalClicksCount = urls?.reduce((sum, u) => sum + (u.click_count || 0), 0) || clicks?.length || 0;
  const activeLinksCount = urls?.filter((u) => u.is_active && !u.is_expired)?.length || 0;

  return (
    <div className="flex flex-col gap-8 pt-6 pb-16">
      {/* Loading bar */}
      {(loading || loadingClicks) && (
        <BarLoader width={"100%"} color="#4F46E5" />
      )}

      {/* Metric Cards Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Links */}
        <Card className="border border-slate-200/90 bg-white shadow-xs rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
              Links Created
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <Link2 className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900">{urls?.length || 0}</div>
            <p className="text-xs text-slate-400 mt-1">Short links in your workspace</p>
          </CardContent>
        </Card>

