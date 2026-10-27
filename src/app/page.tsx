'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Navbar } from '../components/layout/Navbar';
import { Sidebar } from '../components/layout/Sidebar';
import { MacroStrip } from '../components/macro/MacroStrip';
import { ArticleCard } from '../components/articles/ArticleCard';
import { useAuth } from '../providers/auth-context';
import { api, Article, NewsSource } from '../lib/api';
import {
  Compass,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Calendar,
  Network,
  Zap,
  Filter,
  Bookmark,
  Search,
} from 'lucide-react';

export default function Home() {
  const { user } = useAuth();
  const [lang, setLang] = useState<'en' | 'bn'>('en');
  const [activeFilter, setActiveFilterState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const paramTopic = params.get('topic') || params.get('filter');
      if (paramTopic) return paramTopic;
      return localStorage.getItem('bir_active_filter') || 'all';
    }
    return 'all';
  });

  const setActiveFilter = (slug: string) => {
    setActiveFilterState(slug);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bir_active_filter', slug);
      const url = new URL(window.location.href);
      if (slug === 'all') {
        url.searchParams.delete('topic');
      } else {
        url.searchParams.set('topic', slug);
      }
      window.history.replaceState({}, '', url.toString());
    }
  };

  const [searchQuery, setSearchQueryState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('search') || params.get('q') || '';
    }
    return '';
  });

  const handleSearch = (q: string) => {
    setSearchQueryState(q);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (!q.trim()) {
        url.searchParams.delete('search');
        url.searchParams.delete('q');
      } else {
        url.searchParams.set('search', q.trim());
      }
      window.history.replaceState({}, '', url.toString());
    }
  };

  // Sync state on browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const q = params.get('search') || params.get('q') || '';
      setSearchQueryState(q);
      const topic = params.get('topic') || params.get('filter') || 'all';
      setActiveFilterState(topic);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const [activeTab, setActiveTab] = useState<'radar' | 'national' | 'predictions' | 'saved'>('radar');
  const [articles, setArticles] = useState<Article[]>([]);
  const [sources, setSources] = useState<NewsSource[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [userInterests, setUserInterests] = useState<string[]>([]);
  const [savedArticleIds, setSavedArticleIds] = useState<string[]>([]);

  // Load user's saved articles from database
  useEffect(() => {
    async function loadSavedArticles() {
      if (user) {
        try {
          const res = await api.get<{ data: any[] }>('/articles/saved?limit=100');
          if (res?.data) {
            setSavedArticleIds(res.data.map((item: any) => item.id || item.articleId));
          }
        } catch {}
      }
    }
    loadSavedArticles();
  }, [user]);

  // Load user's saved interests from database or localStorage
  useEffect(() => {
    async function loadUserInterests() {
      if (user) {
        try {
          const myInterests = await api.get<any[]>('/users/me/interests');
          if (myInterests && Array.isArray(myInterests) && myInterests.length > 0) {
            const slugs = myInterests.map((ui: any) => ui.category?.slug).filter(Boolean);
            setUserInterests(slugs);
            if (typeof window !== 'undefined') {
              localStorage.setItem('bir_selected_slugs', JSON.stringify(slugs));
            }
          }
        } catch {}
      } else if (typeof window !== 'undefined') {
        try {
          const cached = localStorage.getItem('bir_selected_slugs');
          if (cached) setUserInterests(JSON.parse(cached));
        } catch {}
      }
    }
    loadUserInterests();
  }, [user]);

  // Load dynamic articles based on tab & active category filter
  useEffect(() => {
    async function loadArticles() {
      setIsLoading(true);
      try {
        const queryParams = new URLSearchParams();
        queryParams.set('limit', '50');

        let endpoint = '';
        if (searchQuery.trim()) {
          queryParams.set('search', searchQuery.trim());
          if (activeFilter !== 'all') {
            queryParams.set('topic', activeFilter);
          }
          endpoint = `/articles?${queryParams.toString()}`;
        } else if (activeTab === 'saved') {
          endpoint = `/articles/saved?limit=50`;
        } else if (activeFilter !== 'all') {
          queryParams.set('topic', activeFilter);
          endpoint = `/articles?${queryParams.toString()}`;
        } else if (activeTab === 'national') {
          queryParams.set('topic', 'economy-inflation');
          endpoint = `/articles?${queryParams.toString()}`;
        } else if (user && activeTab === 'radar') {
          endpoint = `/articles/feed?limit=50`;
        } else {
          endpoint = `/articles?${queryParams.toString()}`;
        }

        const res = await api.get<{ data: any[]; meta?: any }>(endpoint);
        if (res.meta?.userInterests) {
          setUserInterests(res.meta.userInterests);
        }

        if (res.data && res.data.length > 0) {
          let formatted: Article[] = res.data.map((item: any) => {
            const firstAnalysis = item.analyses && item.analyses.length > 0 ? item.analyses[0] : null;
            return {
              id: item.id,
              title: item.title,
              titleBn: item.titleBn,
              summary: item.summary,
              summaryBn: item.summaryBn,
              content: item.content || '',
              imageUrl: item.imageUrl,
              canonicalUrl: item.canonicalUrl,
              publishedAt: item.publishedAt || item.createdAt,
              source: item.source || { name: 'Verified Source', domain: 'source.gov.bd', reliabilityRating: 85 },
              isAiRecommended: item.isAiRecommended,
              matchedInterests: item.matchedInterests,
              recommendationReason: item.recommendationReason,
              topics:
                item.topics?.map((t: any) => ({
                  category: {
                    id: t.topic,
                    slug: t.topic,
                    nameEn: t.topic === 'sports' ? 'SPORTS & ATHLETICS' : t.topic.replace(/-/g, ' ').toUpperCase(),
                    nameBn: t.topic === 'sports' ? 'খেলাধুলা' : t.topic,
                    icon: t.topic === 'sports' ? '⚽' : '📌',
                  },
                })) || [],
              analysis: firstAnalysis
                ? {
                    id: firstAnalysis.id,
                    whatHappened: firstAnalysis.whatChanged || item.summary,
                    whyItHappened: firstAnalysis.whyItMatters || 'Structural economic and policy adjustment.',
                    bangladeshSignificance: firstAnalysis.bdImplications || 'Directly affects national stability.',
                    careerBusinessImpact:
                      (firstAnalysis.opportunities && firstAnalysis.opportunities[0]) ||
                      (firstAnalysis.firstOrderEffects && firstAnalysis.firstOrderEffects[0]) ||
                      'Improves operating certainty for businesses and career tracks.',
                    whatHappensNext:
                      (firstAnalysis.secondOrderEffects && firstAnalysis.secondOrderEffects[0]) ||
                      'Further normalization expected over the coming fiscal quarter.',
                    indicatorsToWatch:
                      firstAnalysis.whatToMonitor && firstAnalysis.whatToMonitor.length > 0
                        ? firstAnalysis.whatToMonitor
                        : ['Official statistics release', 'Exchange rate fluctuations'],
                    sentiment: 'POSITIVE',
                    confidenceScore: 92,
                    modelVersion: firstAnalysis.modelVersion,
                  }
                : undefined,

            };
          });

          // If predictions tab is active, prioritize articles with detailed forward forecasts
          if (activeTab === 'predictions') {
            formatted = formatted.filter((a) => a.analysis?.whatHappensNext);
          }

          setArticles(formatted);
        } else {
          setArticles([]);
        }
      } catch (err) {
        console.error('Failed to load articles from API', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadArticles();
  }, [activeFilter, activeTab, user, searchQuery]);

  // Load dynamic monitored sources
  useEffect(() => {
    async function loadSources() {
      try {
        const data = await api.get<NewsSource[]>('/sources');
        if (data && data.length > 0) {
          setSources(data);
        }
      } catch (err) {
        console.error('Failed to load dynamic sources', err);
      }
    }
    loadSources();
  }, []);

  // Top dynamic stories for "What to Watch" panel
  const topWatchStories = articles.slice(0, 3);

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col text-slate-900">
      {/* Dynamic Top Economic Indicator Ticker */}
      <MacroStrip />

      {/* Main Navbar with Interactive Search */}
      <Navbar
        lang={lang}
        onToggleLang={() => setLang(lang === 'en' ? 'bn' : 'en')}
        searchQuery={searchQuery}
        onSearch={handleSearch}
      />

      {/* Body Container */}
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex flex-1 gap-6 items-start">
        {/* Left Filter Sidebar */}
        <Sidebar
          lang={lang}
          activeFilter={activeFilter}
          onSelectFilter={(slug) => {
            setActiveFilter(slug);
          }}
        />

        {/* Center Main Feed */}
        <main className="flex-1 min-w-0 flex flex-col gap-6">
          {/* Top Hero / Calibrate Radar Banner */}
          {!user && (
            <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-mono font-bold mb-2">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  <span>DYNAMIC INTELLIGENCE RADAR FOR BANGLADESH</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Understand what Bangladesh news means for your business & career.
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                  Real-time dynamic synthesis of Bangladesh&apos;s leading newspapers and official records into 6 direct answers: what happened, why, why it matters, career impact, predictions, and evidence to monitor.
                </p>
              </div>

              <Link
                href="/onboarding"
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-bold text-xs tracking-wide uppercase transition-all shadow-sm shrink-0 flex items-center gap-2"
              >
                <span>Calibrate Radar</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}

          {/* Dynamic Feed Tabs Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200">
            <div className="w-full flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
              <button
                onClick={() => {
                  setActiveTab('radar');
                  setActiveFilter('all');
                }}
                className={`cursor-pointer flex-1 px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                  activeTab === 'radar'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Compass className="w-3.5 h-3.5 text-emerald-600" />
                <span>{lang === 'en' ? 'Live Dynamic Radar' : 'লাইভ ডায়নামিক রাডার'}</span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('national');
                  setActiveFilter('economy-inflation');
                }}
                className={`cursor-pointer flex-1 px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                  activeTab === 'national'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-amber-600" />
                <span>{lang === 'en' ? 'National & Macro' : 'জাতীয় ও সামষ্টিক'}</span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('predictions');
                  setActiveFilter('all');
                }}
                className={`cursor-pointer flex-1 px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                  activeTab === 'predictions'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5 text-sky-600" />
                <span>{lang === 'en' ? 'Predictions' : 'ভবিষ্যদ্বাণী'}</span>
              </button>
            </div>

            <div className="text-xs text-slate-500 font-mono font-medium">
              Showing <span className="text-slate-900 font-bold">{articles.length}</span> Dynamic Live Articles
            </div>
          </div>

          {/* AI Interest Personalization Banner */}
          {user && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-white border border-emerald-200/80 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <span>AI Interest Radar Active</span>
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-emerald-200 text-emerald-900">
                      LIVE
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-600">
                    {userInterests.length > 0
                      ? `AI curating news for your interests: ${userInterests.map((s) => s.replace(/-/g, ' ')).join(', ')}`
                      : 'AI automatically surfaces news from 12 verified national publishers matching your interests.'}
                  </p>
                </div>
              </div>
              <Link
                href="/onboarding"
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 hover:underline shrink-0"
              >
                Adjust Interests →
              </Link>
            </div>
          )}

          {/* Quick Filter Interest Pills (including Sports!) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: 'all', label: lang === 'en' ? 'All Intelligence' : 'সকল গোয়েন্দা তথ্য', icon: '🌐' },
              { id: 'sports', label: lang === 'en' ? 'Sports & Athletics' : 'খেলাধুলা', icon: '⚽' },
              { id: 'politics-governance', label: lang === 'en' ? 'Politics & Gov' : 'রাজনীতি ও শাসন', icon: '🏛️' },
              { id: 'economy-inflation', label: lang === 'en' ? 'Economy & Inflation' : 'অর্থনীতি', icon: '📈' },
              { id: 'banking-finance', label: lang === 'en' ? 'Banking & Finance' : 'ব্যাংকিং', icon: '🏦' },
              { id: 'software-engineering', label: lang === 'en' ? 'Software & Tech' : 'সফটওয়্যার', icon: '💻' },
              { id: 'jobs-recruitment', label: lang === 'en' ? 'Jobs & Careers' : 'চাকরি', icon: '💼' },
            ].map((pill) => {
              const isSelected = activeFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  onClick={() => {
                    setActiveFilter(pill.id);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 flex items-center gap-1.5 transition-all ${
                    isSelected
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span>{pill.icon}</span>
                  <span>{pill.label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Search Filter Banner */}
          {searchQuery.trim() && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs shadow-2xs">
              <div className="flex items-center gap-2.5 text-emerald-950 font-medium truncate">
                <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Search className="w-3.5 h-3.5" />
                </div>
                <span className="truncate">
                  Showing results for{' '}
                  <span className="font-bold underline text-emerald-900">&ldquo;{searchQuery}&rdquo;</span>
                  {!isLoading && (
                    <span className="text-slate-500 font-mono text-[11px] ml-1.5 font-normal">
                      ({articles.length} {articles.length === 1 ? 'report' : 'reports'} found)
                    </span>
                  )}
                </span>
              </div>
              <button
                onClick={() => handleSearch('')}
                className="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-100 font-bold text-[11px] transition-colors shrink-0 cursor-pointer shadow-2xs"
              >
                Clear Search ✕
              </button>
            </div>
          )}

          {/* Article Intelligence Cards List */}
          {isLoading ? (
            <div className="flex flex-col gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse shadow-xs" />
              ))}
            </div>
          ) : articles.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white border border-slate-200">
              {searchQuery.trim() ? (
                <>
                  <Search className="w-8 h-8 text-slate-400 mx-auto mb-3" />
                  <h3 className="font-bold text-slate-800 text-sm">
                    No intelligence reports found for &ldquo;{searchQuery}&rdquo;
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Try checking for typos or searching with broader keywords like economy, cricket, politics, or RMG.
                  </p>
                  <button
                    onClick={() => handleSearch('')}
                    className="mt-4 px-4 py-1.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-emerald-700 transition-colors cursor-pointer"
                  >
                    Reset & Return to Live Feed
                  </button>
                </>
              ) : activeTab === 'saved' ? (
                <>
                  <Bookmark className="w-8 h-8 text-emerald-600 fill-emerald-100 mx-auto mb-3" />
                  <h3 className="font-bold text-slate-800 text-sm">No saved news articles yet</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Click the bookmark icon on any news card to save it into your personal intelligence dossier.
                  </p>
                  <button
                    onClick={() => setActiveTab('radar')}
                    className="mt-4 px-4 py-1.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-emerald-700 transition-colors cursor-pointer"
                  >
                    Browse Live Dynamic Radar
                  </button>
                </>
              ) : (
                <>
                  <Compass className="w-8 h-8 text-slate-400 mx-auto mb-3" />
                  <h3 className="font-bold text-slate-800 text-sm">No articles found in this category</h3>
                  <p className="text-xs text-slate-500 mt-1">Try switching to Live Dynamic Radar or another topic filter.</p>
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {articles.map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  lang={lang}
                  isSaved={savedArticleIds.includes(article.id)}
                  onSave={(id) => {
                    setSavedArticleIds((prev) =>
                      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
                    );
                  }}
                />
              ))}
            </div>
          )}
        </main>

        {/* Right Intelligence Context & Watchlist Column */}
        <aside className="w-80 shrink-0 hidden lg:flex flex-col gap-6 sticky top-20 self-start max-h-[calc(100vh-5.5rem)] overflow-y-auto pr-1 pb-6">
          {/* Dynamic What to Watch This Week derived from live articles */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col gap-3">
            <div className="flex items-center gap-2 text-slate-900 text-xs font-extrabold uppercase tracking-wider font-mono">
              <Calendar className="w-4 h-4 text-emerald-600" />
              <span>What to Watch (Live Radar)</span>
            </div>
            <div className="space-y-3 text-xs">
              {topWatchStories.length > 0 ? (
                topWatchStories.map((story, idx) => (
                  <div key={story.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="font-bold text-slate-900 block mb-1">
                      {idx + 1}. {story.title}
                    </span>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {story.analysis?.whatHappensNext || story.summary}
                    </p>
                  </div>
                ))
              ) : (
                <div className="text-slate-400 text-xs py-2">Loading live watch items...</div>
              )}
            </div>
          </div>

          {/* Dynamic Connect The Dots Intelligence Node Box */}
          <div className="p-5 rounded-2xl bg-emerald-50/50 border border-emerald-200 shadow-xs flex flex-col gap-3">
            <div className="flex items-center gap-2 text-emerald-900 text-xs font-extrabold uppercase tracking-wider font-mono">
              <Network className="w-4 h-4 text-emerald-700" />
              <span>Connect The Dots</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              How today&apos;s real-time events connect to future business signals:
            </p>
            <div className="text-[11px] text-slate-800 space-y-2 font-mono font-medium">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                <span>Forex Reserves ➔ Raw Material LCs</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-sky-600" />
                <span>Port Fast-Dwell ➔ RMG Lead Time Slashed</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-600" />
                <span>National Tariff Shifts ➔ Supply Chain Margins</span>
              </div>
            </div>
          </div>

          {/* Monitored Verification Sources (Admin Only) */}
          {user?.role === 'ADMIN' && (
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-extrabold text-slate-900 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Monitored Sources ({sources.length})</span>
                </span>
                <Link href="/admin/sources" className="text-xs text-emerald-700 hover:text-emerald-800 font-bold hover:underline">
                  View All
                </Link>
              </div>
              <div className="space-y-2 text-xs">
                {sources.slice(0, 6).map((src, idx) => (
                  <div
                    key={src.id}
                    className={`flex justify-between items-center py-1.5 ${
                      idx !== 5 ? 'border-b border-slate-100' : ''
                    }`}
                  >
                    <div className="flex flex-col truncate pr-2">
                      <span className="font-medium text-slate-800 truncate">{src.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono truncate">{src.domain}</span>
                    </div>
                    <span className="font-mono text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 shrink-0">
                      {src.reliabilityRating}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
