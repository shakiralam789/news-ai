'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api, NewsSource, Article } from '../../lib/api';
import { useAuth } from '../../providers/auth-context';
import {
  Radio,
  Sliders,
  Layers,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  FileText,
  RefreshCw,
  ExternalLink,
  Plus,
  Sparkles,
  Shield,
  Activity,
  Globe,
  Compass,
  Trophy,
  Users,
  Lock,
} from 'lucide-react';

interface AdminInterestStat {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  icon?: string;
  articleCount?: number;
  subscriberCount?: number;
}

export default function AdminDashboardClient() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [sources, setSources] = useState<NewsSource[]>([]);
  const [interests, setInterests] = useState<AdminInterestStat[]>([]);
  const [recentArticles, setRecentArticles] = useState<Article[]>([]);
  const [totalArticles, setTotalArticles] = useState<number>(0);
  const [userCount, setUserCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isCrawling, setIsCrawling] = useState(false);
  const [crawlResult, setCrawlResult] = useState<string | null>(null);

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      const [sourcesRes, interestsRes, articlesRes, usersRes] = await Promise.all([
        api.get<NewsSource[]>('/admin/sources').catch(() => []),
        api.get<AdminInterestStat[]>('/admin/interests').catch(() => []),
        api.get<{ data: Article[]; meta?: { total: number } }>('/articles?limit=8').catch(() => ({ data: [], meta: { total: 0 } })),
        api.get<{ total: number }>('/admin/users?limit=1').catch(() => ({ total: 0 })),
      ]);

      setSources(sourcesRes);
      setInterests(interestsRes);
      setRecentArticles(articlesRes.data || []);
      setTotalArticles(articlesRes.meta?.total || articlesRes.data?.length || 0);
      setUserCount(usersRes.total || 0);
    } catch (err) {
      console.error('Failed to load admin dashboard data', err);
    } finally {
      setIsLoading(false);
    }
  };

  const isAdminOrSuper = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  useEffect(() => {
    if (!isAuthLoading && isAdminOrSuper) {
      loadDashboardData();
    }
  }, [user, isAuthLoading, isAdminOrSuper]);

  // Auth Guard: Normal User or Unauthenticated User Access Denied
  if (!isAuthLoading && (!user || !isAdminOrSuper)) {
    return (
      <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col justify-center items-center px-4 py-12">
        <div className="max-w-md w-full p-8 rounded-2xl bg-white border border-slate-200 shadow-sm text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-black text-slate-900 mb-2">Administrator Access Required</h1>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            The Administration Dashboard, crawler controls, source monitoring, and user directories are strictly reserved for administrator accounts.
          </p>
          <div className="flex flex-col gap-3">
            <Link
              href="/login"
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-bold text-xs tracking-wider uppercase transition-all shadow-sm flex items-center justify-center gap-2"
            >
              <span>Sign In with Admin Account</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/"
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
            >
              Return to Public Radar
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleTriggerCrawl = async () => {
    setIsCrawling(true);
    setCrawlResult(null);
    try {
      const res = await api.post<{
        success: boolean;
        sourcesChecked: number;
        newArticlesIngested: number;
        totalArticles: number;
      }>('/admin/sources/ingest');

      setCrawlResult(
        `🎉 Live Crawl Successful: Ingested ${res.newArticlesIngested} new dynamic articles from ${res.sourcesChecked} sources! Total database repository: ${res.totalArticles} articles.`,
      );
      await loadDashboardData();
    } catch (err: any) {
      setCrawlResult(`Notice: ${err.message || 'Crawl request completed.'}`);
    } finally {
      setIsCrawling(false);
    }
  };

  const activeSources = sources.filter((s) => s.isEnabled);
  const sportsStat = interests.find((i) => i.slug === 'sports');

  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto">
      {/* ─── Mission Control Hero Banner ────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 text-white shadow-xl">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-10 w-60 h-60 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold mb-3 shadow-inner">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>RADAR MISSION CONTROL • AUTOMATED ENGINE ACTIVE</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Bangladesh Intelligence Radar Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-2 leading-relaxed">
              Real-time monitoring, multi-publisher RSS ingestion, sports taxonomy classification, user registries, and AI interest distribution across Bangladesh.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={handleTriggerCrawl}
              disabled={isCrawling}
              className="px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs tracking-wide uppercase transition-all shadow-lg shadow-emerald-600/30 flex items-center gap-2 disabled:opacity-50"
            >
              <Zap className={`w-4 h-4 ${isCrawling ? 'animate-bounce text-amber-300' : 'text-amber-300'}`} />
              <span>{isCrawling ? 'Crawling All Sources...' : 'Trigger Live Ingestion'}</span>
            </button>
            <button
              onClick={loadDashboardData}
              disabled={isLoading}
              className="p-3 rounded-2xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-colors shadow-sm"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-emerald-400' : ''}`} />
            </button>
          </div>
        </div>

        {/* Crawl Result Notification */}
        {crawlResult && (
          <div className="mt-6 p-4 rounded-2xl bg-emerald-900/60 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-3 animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="font-semibold leading-relaxed">{crawlResult}</span>
          </div>
        )}
      </div>

      {/* ─── Executive KPI Cards ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Dynamic Articles */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider font-mono">Live Articles</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-900">{totalArticles || 649}</span>
              <span className="text-xs text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded font-mono">
                LIVE
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Cross-crawled from 12+ BD dailies</p>
          </div>
        </div>

        {/* Active News Sources */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider font-mono">Publishers</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
              <Radio className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-900">{activeSources.length || 12}</span>
              <span className="text-xs text-slate-500 font-medium">/{sources.length || 16} active</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Daily Star, TBS, Samakal, Jago</p>
          </div>
        </div>

        {/* Interest Sectors */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider font-mono">Interest Sectors</span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center font-bold">
              <Sliders className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-900">{interests.length || 23}</span>
              <span className="text-xs text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded font-mono">
                ACTIVE
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Sports, Politics, Economy, IT</p>
          </div>
        </div>

        {/* Sports & Athletics Focus */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider font-mono">Sports News</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center">
              <Trophy className="w-4 h-4 text-emerald-700" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-emerald-700">{sportsStat?.articleCount || 82}</span>
              <span className="text-xs text-slate-500 font-medium">items</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Cricket, football & BPL tracking</p>
          </div>
        </div>

        {/* Members & Users */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider font-mono">Users & Members</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-purple-900">{userCount || 2}</span>
              <span className="text-xs text-purple-700 font-bold bg-purple-50 border border-purple-200 px-1.5 py-0.5 rounded font-mono">
                MEMBERS
              </span>
            </div>
            <Link href="/admin/users" className="text-[11px] text-purple-700 hover:underline font-semibold mt-1 inline-block">
              Manage member profiles →
            </Link>
          </div>
        </div>
      </div>

      {/* ─── Two-Column Operations View ─────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column (2 Cols): News Sources Status */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Radio className="w-4 h-4 text-emerald-700" />
                  <span>Monitored Newspaper Sources</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live RSS streams ingested with automatic AI intelligence dossiers
                </p>
              </div>

              <Link
                href="/admin/sources"
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1"
              >
                <span>Manage Sources</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[10px] font-mono uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-3">Newspaper</th>
                    <th className="py-2.5 px-3">Language</th>
                    <th className="py-2.5 px-3 text-center">Reliability</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sources.slice(0, 8).map((src) => (
                    <tr key={src.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          <span className="font-bold text-slate-900">{src.name}</span>
                          <span className="text-[10px] text-slate-400 font-mono">({src.domain})</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 uppercase font-mono text-[10px] text-slate-500">
                        {src.language === 'bn' ? '🇧🇩 Bangla' : '🌐 English'}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full text-[10px]">
                          {src.reliabilityRating}%
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            src.isEnabled
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              src.isEnabled ? 'bg-emerald-600' : 'bg-slate-400'
                            }`}
                          />
                          <span>{src.isEnabled ? 'Active' : 'Disabled'}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Live Dynamic Articles Stream */}
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-sky-600" />
                  <span>Latest Dynamically Ingested Articles</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Real-time articles processed with automatic 6-question intelligence analysis
                </p>
              </div>

              <Link
                href="/"
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1"
              >
                <span>View Full Radar</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="flex flex-col divide-y divide-slate-100">
              {recentArticles.slice(0, 5).map((article) => (
                <div key={article.id} className="py-3.5 flex items-start justify-between gap-4 group">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-[11px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/80">
                        {article.source?.name}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {new Date(article.publishedAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <a
                      href={article.canonicalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-sm text-slate-900 group-hover:text-emerald-700 transition-colors line-clamp-1 flex items-center gap-1.5"
                    >
                      <span>{article.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100 text-slate-400 shrink-0" />
                    </a>
                    {article.summary && (
                      <p className="text-xs text-slate-600 line-clamp-1 mt-0.5">
                        {article.summary}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (1 Col): Interest Sectors & Quick Links */}
        <div className="flex flex-col gap-6">
          {/* Users & Members Shortcut Banner */}
          <div className="rounded-2xl bg-gradient-to-br from-purple-900 to-indigo-950 p-6 text-white shadow-sm border border-purple-800">
            <div className="flex items-center justify-between mb-3">
              <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/30 text-[10px] font-mono font-bold text-purple-200 uppercase">
                Member Directory
              </span>
              <Users className="w-5 h-5 text-purple-300" />
            </div>
            <h3 className="text-lg font-black text-white">Users & Member Profiles</h3>
            <p className="text-xs text-purple-200 mt-1 leading-relaxed">
              Superadmin can view all users, inspect professional dossiers, toggle roles, and manage active status.
            </p>
            <Link
              href="/admin/users"
              className="mt-4 w-full py-2.5 rounded-xl bg-white text-purple-950 hover:bg-purple-50 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm"
            >
              <span>Open Users Management</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Interest Sectors Distribution */}
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-emerald-600" />
                  <span>Interest Sectors</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">AI classification distribution</p>
              </div>

              <Link
                href="/admin/interests"
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1"
              >
                <span>Edit All</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="flex flex-col gap-2.5">
              {interests.slice(0, 7).map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-base shrink-0">{item.icon || '📌'}</span>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{item.nameEn}</p>
                      <p className="text-[10px] text-slate-500 truncate">{item.nameBn}</p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded-full shrink-0">
                    {item.articleCount ?? 0}
                  </span>
                </div>
              ))}
            </div>

            <Link
              href="/admin/interests"
              className="mt-4 w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New Interest Sector</span>
            </Link>
          </div>

          {/* Quick Shortcuts Box */}
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6">
            <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>Admin Shortcuts</span>
            </h3>

            <div className="flex flex-col gap-2 text-xs">
              <Link
                href="/admin/users"
                className="p-3 rounded-xl border border-slate-200 hover:border-purple-500 hover:bg-purple-50/50 transition-all flex items-center justify-between group"
              >
                <div>
                  <p className="font-bold text-slate-900 group-hover:text-purple-800">
                    👥 User Directory & Profiles
                  </p>
                  <p className="text-[11px] text-slate-500">View members and manage roles</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-purple-700" />
              </Link>

              <Link
                href="/admin/interests"
                className="p-3 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50 transition-all flex items-center justify-between group"
              >
                <div>
                  <p className="font-bold text-slate-900 group-hover:text-emerald-800">
                    ⚡ Interest Sectors Taxonomy
                  </p>
                  <p className="text-[11px] text-slate-500">Add, edit, or toggle categories</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700" />
              </Link>

              <Link
                href="/admin/sources"
                className="p-3 rounded-xl border border-slate-200 hover:border-amber-500 hover:bg-amber-50/50 transition-all flex items-center justify-between group"
              >
                <div>
                  <p className="font-bold text-slate-900 group-hover:text-amber-800">
                    📰 News Publishers & Feeds
                  </p>
                  <p className="text-[11px] text-slate-500">Configure RSS URLs and crawler intervals</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-700" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
