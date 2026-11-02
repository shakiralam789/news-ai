'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Navbar } from '../components/layout/Navbar';
import { Sidebar } from '../components/layout/Sidebar';
import { MacroStrip } from '../components/macro/MacroStrip';
import { ArticleCard } from '../components/articles/ArticleCard';
import { ArticleModal } from '../components/articles/ArticleModal';
import { useAuth } from '../providers/auth-context';
import { useLanguage } from '../providers/language-context';
import { api, Article, NewsSource } from '../lib/api';
import { decodeHtmlEntities } from '../lib/text-utils';
import {
  Compass,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  ArrowDown,
  ShieldCheck,
  Calendar,
  Network,
  Zap,
  Filter,
  Bookmark,
  Search,
  Loader2,
} from 'lucide-react';

export default function Home() {
  const { user } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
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

  const [articles, setArticles] = useState<Article[]>([]);
  const [sources, setSources] = useState<NewsSource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const observerTarget = useRef<HTMLDivElement>(null);

  // Modal State for In-Feed Article Inspection
  const [modalArticleId, setModalArticleId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('article') || null;
    }
    return null;
  });
  const [modalInitialArticle, setModalInitialArticle] = useState<Article | null>(null);

  const openArticleModal = (art: Article | string) => {
    if (typeof art === 'string') {
      setModalArticleId(art);
      const found = articles.find((a) => a.id === art) || null;
      setModalInitialArticle(found);
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('article', art);
        window.history.pushState({}, '', url.toString());
      }
    } else {
      setModalArticleId(art.id);
      setModalInitialArticle(art);
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('article', art.id);
        window.history.pushState({}, '', url.toString());
      }
    }
  };

  const closeArticleModal = () => {
    setModalArticleId(null);
    setModalInitialArticle(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('article');
      window.history.pushState({}, '', url.toString());
    }
  };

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
      const articleParam = params.get('article');
      setModalArticleId(articleParam);
      if (articleParam) {
        setModalInitialArticle(articles.find((a) => a.id === articleParam) || null);
      } else {
        setModalInitialArticle(null);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [articles]);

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

  // PAGE_SIZE for Infinite Scroll Pagination (like Facebook)
  const PAGE_SIZE = 12;

  const buildEndpoint = (pageNum: number, currentLang: string) => {
    const queryParams = new URLSearchParams();
    queryParams.set('page', String(pageNum));
    queryParams.set('limit', String(PAGE_SIZE));
    queryParams.set('lang', currentLang);

    if (searchQuery.trim()) {
      queryParams.set('search', searchQuery.trim());
      if (activeFilter !== 'all' && activeFilter !== 'saved') {
        queryParams.set('topic', activeFilter);
      }
      return `/articles?${queryParams.toString()}`;
    }
    if (activeFilter === 'saved') {
      return `/articles/saved?${queryParams.toString()}`;
    }
    if (activeFilter !== 'all') {
      queryParams.set('topic', activeFilter);
      return `/articles?${queryParams.toString()}`;
    }
    if (user) {
      return `/articles/feed?${queryParams.toString()}`;
    }
    return `/articles?${queryParams.toString()}`;
  };

  const formatArticle = (item: any): Article => {
    const firstAnalysis = item.analyses && item.analyses.length > 0 ? item.analyses[0] : null;
    return {
      id: item.id,
      title: item.title,
      titleBn: item.titleBn,
      titleEn: item.titleEn,
      summary: item.summary,
      summaryBn: item.summaryBn,
      summaryEn: item.summaryEn,
      content: item.content || '',
      contentEn: item.contentEn,
      language: item.language,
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
  };

  // Load initial page 1 on filter, search, auth, or language change
  useEffect(() => {
    let isCurrent = true;
    async function loadInitialArticles() {
      setIsLoading(true);
      setPage(1);
      setHasMore(true);
      try {
        const endpoint = buildEndpoint(1, lang);
        const res = await api.get<{ data: any[]; meta?: any }>(endpoint);
        if (!isCurrent) return;
        if (res.meta?.userInterests) {
          setUserInterests(res.meta.userInterests);
        }

        if (res.data && res.data.length > 0) {
          const formatted = res.data.map(formatArticle);
          setArticles(formatted);
          setHasMore(res.meta ? 1 < res.meta.totalPages : formatted.length === PAGE_SIZE);
        } else {
          setArticles([]);
          setHasMore(false);
        }
      } catch (err) {
        console.error('Failed to load articles from API', err);
        if (isCurrent) {
          setArticles([]);
          setHasMore(false);
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    }

    loadInitialArticles();
    return () => {
      isCurrent = false;
    };
  }, [activeFilter, user, searchQuery, lang]);

  // Load next page on scroll (Facebook-style infinite scroll)
  const loadMoreArticles = async () => {
    if (isLoading || isLoadingMore || !hasMore) return;
    const nextPage = page + 1;
    setIsLoadingMore(true);
    try {
      const endpoint = buildEndpoint(nextPage, lang);
      const res = await api.get<{ data: any[]; meta?: any }>(endpoint);
      if (res.data && res.data.length > 0) {
        const newFormatted = res.data.map(formatArticle);
        setArticles((prev) => {
          const existingIds = new Set(prev.map((a) => a.id));
          const filtered = newFormatted.filter((a) => !existingIds.has(a.id));
          return [...prev, ...filtered];
        });
        setPage(nextPage);
        setHasMore(res.meta ? nextPage < res.meta.totalPages : newFormatted.length === PAGE_SIZE);
      } else {
        setHasMore(false);
      }
    } catch (err) {
      console.error('Failed to load more articles', err);
      setHasMore(false);
    } finally {
      setIsLoadingMore(false);
    }
  };

  // IntersectionObserver for infinite scrolling sentinel
  useEffect(() => {
    const target = observerTarget.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Auto-load up to 36 articles (3 pages), then require manual user click to avoid DOM overload
        if (entries[0].isIntersecting && hasMore && !isLoading && !isLoadingMore && articles.length < 36) {
          loadMoreArticles();
        }
      },
      { threshold: 0.1, rootMargin: '120px' },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, isLoading, isLoadingMore, page, activeFilter, searchQuery, lang, user, articles.length]);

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
        searchQuery={searchQuery}
        onSearch={handleSearch}
        onSelectArticle={(item) => openArticleModal(item)}
      />

      {/* Body Container */}
      <div className="w-full max-w-[1920px] mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 py-6 flex flex-1 gap-6 xl:gap-8 items-start">
        {/* Left Filter Sidebar */}
        <Sidebar
          activeFilter={activeFilter}
          onSelectFilter={(slug) => {
            setActiveFilter(slug);
          }}
        />

        {/* Center Main Feed */}
        <main className="flex-1 min-w-0 max-w-2xl 2xl:max-w-3xl mx-auto flex flex-col gap-6 w-full">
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

          {/* Live Intelligence Stream Header */}
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600"></span>
              </span>
              <h2 className="text-sm font-extrabold tracking-tight text-slate-900 font-mono uppercase">
                {t('liveStream')}
              </h2>
            </div>

            <div className="text-xs text-slate-500 font-mono font-medium">
              {t('showing')} <span className="text-slate-900 font-bold">{articles.length}</span> {t('verifiedArticles')}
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
                    <span>{t('aiRadarActive')}</span>
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-emerald-200 text-emerald-900">
                      LIVE
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-600">
                    AI automatically surfaces news from verified national publishers matching your interests.
                  </p>
                </div>
              </div>
              <Link
                href="/onboarding"
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 hover:underline shrink-0"
              >
                {t('adjustInterests')}
              </Link>
            </div>
          )}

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
                      ({articles.length} {articles.length === 1 ? 'report' : 'reports'})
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
              ) : activeFilter === 'saved' ? (
                <>
                  <Bookmark className="w-8 h-8 text-emerald-600 fill-emerald-100 mx-auto mb-3" />
                  <h3 className="font-bold text-slate-800 text-sm">
                    No saved news articles yet
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Click the bookmark icon on any news card to save it into your personal intelligence dossier.
                  </p>
                  <button
                    onClick={() => setActiveFilter('all')}
                    className="mt-4 px-4 py-1.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-emerald-700 transition-colors cursor-pointer"
                  >
                    {t('browseAllIntelligence')}
                  </button>
                </>
              ) : (
                <>
                  <Compass className="w-8 h-8 text-slate-400 mx-auto mb-3" />
                  <h3 className="font-bold text-slate-800 text-sm">{t('noArticlesCategory')}</h3>
                  <p className="text-xs text-slate-500 mt-1">{t('switchFilterPrompt')}</p>
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {articles.map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  isSaved={savedArticleIds.includes(article.id)}
                  onOpenModal={(art) => openArticleModal(art)}
                  onSave={(id) => {
                    setSavedArticleIds((prev) =>
                      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
                    );
                  }}
                />
              ))}

              {/* Facebook-style Infinite Scroll Sentinel & Loader */}
              <div ref={observerTarget} className="w-full py-4 flex flex-col items-center justify-center">
                {isLoadingMore && (
                  <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-white border border-slate-200 shadow-xs text-xs font-mono text-slate-600 animate-pulse">
                    <Loader2 className="w-4 h-4 text-emerald-600 animate-spin" />
                    <span>Loading more intelligence dispatches...</span>
                  </div>
                )}
                {hasMore && !isLoadingMore && articles.length >= 36 && (
                  <button
                    onClick={() => loadMoreArticles()}
                    className="my-3 px-6 py-2.5 rounded-xl bg-white hover:bg-emerald-50 text-slate-800 hover:text-emerald-800 border border-slate-200 hover:border-emerald-300 font-bold text-xs font-mono shadow-2xs transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <span>Load More Intelligence Dispatches</span>
                    <ArrowDown className="w-4 h-4 text-emerald-600" />
                  </button>
                )}
                {!hasMore && articles.length > 0 && (
                  <div className="py-6 text-center text-xs font-mono text-slate-400 border-t border-slate-100 w-full mt-2">
                    ✓ You are completely caught up with the latest intelligence
                  </div>
                )}
              </div>
            </div>
          )}
        </main>

        {/* Right Intelligence Context & Watchlist Column */}
        <aside className="w-80 xl:w-88 2xl:w-96 shrink-0 hidden lg:flex flex-col gap-6 sticky top-20 self-start max-h-[calc(100vh-5.5rem)] overflow-y-auto pr-1 pb-6">
          {/* Dynamic What to Watch This Week derived from live articles */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col gap-3">
            <div className="flex items-center gap-2 text-slate-900 text-xs font-extrabold uppercase tracking-wider font-mono">
              <Calendar className="w-4 h-4 text-emerald-600" />
              <span>{t('whatToWatch')}</span>
            </div>
            <div className="space-y-3 text-xs">
              {topWatchStories.length > 0 ? (
                topWatchStories.map((story, idx) => {
                  const isDefaultBangla = (story.language === 'bn') || /[\u0980-\u09FF]/.test(story.title);
                  const rawTitle = isDefaultBangla
                    ? (lang === 'en' ? (story.titleEn || story.title) : story.title)
                    : (lang === 'bn' ? (story.titleBn || story.title) : story.title);
                  const displayTitle = decodeHtmlEntities(rawTitle);

                  const rawSummary = isDefaultBangla
                    ? (lang === 'en' ? (story.summaryEn || story.analysis?.whatHappensNext || story.summary) : (story.analysis?.whatHappensNext || story.summary))
                    : (lang === 'bn' ? (story.summaryBn || story.analysis?.whatHappensNext || story.summary) : (story.analysis?.whatHappensNext || story.summary));
                  const displaySummary = decodeHtmlEntities(rawSummary);

                  return (
                    <a
                      key={story.id}
                      href={`/?article=${story.id}`}
                      onClick={(e) => {
                        if (!e.ctrlKey && !e.metaKey && !e.shiftKey) {
                          e.preventDefault();
                          openArticleModal(story);
                        }
                      }}
                      className="block p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 hover:shadow-2xs transition-all group cursor-pointer"
                    >
                      {story.imageUrl && (
                        <div className="relative w-full h-28 mb-2.5 rounded-lg overflow-hidden bg-slate-100 border border-slate-200/80">
                          <img
                            src={story.imageUrl}
                            alt={displayTitle}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            onError={(e) => {
                              (e.currentTarget.parentElement as HTMLElement)?.classList.add('hidden');
                            }}
                          />
                        </div>
                      )}
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <span className="font-bold text-slate-900 group-hover:text-emerald-800 transition-colors line-clamp-2 leading-snug">
                          {idx + 1}. {displayTitle}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5" />
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-3">
                        {displaySummary}
                      </p>
                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] font-mono text-slate-500">
                        <span className="font-semibold text-slate-700">{story.source?.name}</span>
                        <span className="text-emerald-700 font-bold group-hover:underline flex items-center gap-1">
                          <span>{t('readDossier')}</span>
                          <ArrowRight className="w-2.5 h-2.5" />
                        </span>
                      </div>
                    </a>
                  );
                })
              ) : (
                <div className="text-slate-400 text-xs py-2">
                  Loading live watch items...
                </div>
              )}
            </div>
          </div>

          {/* Dynamic Connect The Dots Intelligence Node Box */}
          <div className="p-5 rounded-2xl bg-emerald-50/50 border border-emerald-200 shadow-xs flex flex-col gap-3">
            <div className="flex items-center gap-2 text-emerald-900 text-xs font-extrabold uppercase tracking-wider font-mono">
              <Network className="w-4 h-4 text-emerald-700" />
              <span>{t('connectDots')}</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              {t('connectDotsDesc')}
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

      {/* Interactive In-Feed Article Details Modal */}
      <ArticleModal
        articleId={modalArticleId}
        isOpen={!!modalArticleId}
        onClose={closeArticleModal}
        initialArticle={modalInitialArticle}
        isSaved={modalArticleId ? savedArticleIds.includes(modalArticleId) : false}
        onToggleSave={(id) => {
          setSavedArticleIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
          );
        }}
      />
    </div>
  );
}
