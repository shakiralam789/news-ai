'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Navbar } from '../components/layout/Navbar';
import { Sidebar } from '../components/layout/Sidebar';
import { MobileCategoryBar } from '../components/layout/MobileCategoryBar';
import { MacroStrip } from '../components/macro/MacroStrip';
import { ArticleCard } from '../components/articles/ArticleCard';
import { ArticleModal } from '../components/articles/ArticleModal';
import { useAuth } from '../providers/auth-context';
import { useLanguage } from '../providers/language-context';
import { api, Article, NewsSource } from '../lib/api';
import { decodeHtmlEntities } from '../lib/text-utils';
import { toArticle } from '../lib/article-mapper';
import { speakShort } from '../lib/browser-speech';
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
  Clock,
} from 'lucide-react';

export default function Home() {
  const { user } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
  const [activeFilter, setActiveFilterState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const paramTopic = params.get('topic') || params.get('filter');
      if (paramTopic) return paramTopic;
    }
    return 'all';
  });

  const setActiveFilter = (slug: string) => {
    setActiveFilterState(slug);
    setSearchQueryState('');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('search');
      url.searchParams.delete('q');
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

  // Live current date display
  const [formattedToday, setFormattedToday] = useState('Today');

  useEffect(() => {
    const now = new Date();
    const bstTime = new Date(now.getTime() + 6 * 60 * 60 * 1000);
    const y = bstTime.getUTCFullYear();
    const m = String(bstTime.getUTCMonth() + 1).padStart(2, '0');
    const d = String(bstTime.getUTCDate()).padStart(2, '0');
    const tStr = `${y}-${m}-${d}`;
    try {
      const td = new Date(`${tStr}T12:00:00Z`);
      setFormattedToday(td.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }));
    } catch {}
  }, [lang]);

  const [articles, setArticles] = useState<Article[]>([]);
  /** The search query the current `articles` were loaded for. */
  const [articlesQuery, setArticlesQuery] = useState<string | null>(null);
  /**
   * The query of the current results when they came from a voice search (else null).
   * Articles opened from these results are read aloud automatically; everything else waits
   * for the reader to press play. `listen=1` marks a voice search started on another page.
   */
  const [voiceSearchQuery, setVoiceSearchQuery] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    return params.get('listen') === '1' ? (params.get('search') || '').trim() || null : null;
  });
  /** The article opened from voice-search results, with a fresh token per opening. */
  const [autoListen, setAutoListen] = useState<{ id: string; token: number } | null>(null);
  const announcedEmptyRef = useRef<string | null>(null);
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

  const openArticleModal = (art: Article | string, options?: { fromVoiceSearch?: boolean }) => {
    const id = typeof art === 'string' ? art : art.id;
    setAutoListen(options?.fromVoiceSearch ? { id, token: Date.now() } : null);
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
    setAutoListen(null);
    setModalArticleId(null);
    setModalInitialArticle(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('article');
      window.history.pushState({}, '', url.toString());
    }
  };

  const handleSearch = (q: string, options?: { fromVoice?: boolean }) => {
    setSearchQueryState(q);
    setVoiceSearchQuery(options?.fromVoice && q.trim() ? q.trim() : null);
    if (q.trim()) {
      setActiveFilterState('all');
    }
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (!q.trim()) {
        url.searchParams.delete('search');
        url.searchParams.delete('q');
      } else {
        url.searchParams.set('search', q.trim());
        url.searchParams.delete('topic');
        url.searchParams.delete('filter');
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

  const formatArticle = toArticle;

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

        setArticlesQuery(searchQuery.trim());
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
          setArticlesQuery(searchQuery.trim());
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

  const isVoiceResults = voiceSearchQuery !== null && voiceSearchQuery === searchQuery.trim();

  // The `listen=1` marker has done its job once read; keep the address clean.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('listen')) return;
    url.searchParams.delete('listen');
    window.history.replaceState({}, '', url.toString());
  }, []);

  // A voice search that found nothing says so out loud (once per search).
  useEffect(() => {
    // Spoken replies are for signed-in users, like article reading.
    if (!user || !isVoiceResults || isLoading || articlesQuery !== voiceSearchQuery || articles.length > 0) return;
    if (announcedEmptyRef.current === voiceSearchQuery) return;
    announcedEmptyRef.current = voiceSearchQuery;
    const query = voiceSearchQuery;
    void speakShort(lang === 'bn' ? `"${query}" নিয়ে কোনো খবর পাওয়া যায়নি।` : `No news found for ${query}.`, lang);
  }, [user, isVoiceResults, isLoading, articlesQuery, voiceSearchQuery, articles.length, lang]);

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

  // IntersectionObserver for continuous infinite scrolling
  useEffect(() => {
    const target = observerTarget.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoading && !isLoadingMore) {
          loadMoreArticles();
        }
      },
      { threshold: 0.1, rootMargin: '350px' },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, isLoading, isLoadingMore, page, activeFilter, searchQuery, lang, user]);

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
        <main className="flex-1 min-w-0 flex flex-col gap-6 max-w-2xl 2xl:max-w-3xl mx-auto">
          {/* Mobile Category Pill Bar */}
          <MobileCategoryBar
            activeFilter={activeFilter}
            onSelectFilter={(slug) => setActiveFilter(slug)}
          />

          {/* Today's News Status Bar */}
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs text-xs">
            <div className="flex items-center gap-2 text-slate-800 font-semibold">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
              </span>
              <span className="font-bold text-slate-900">Live Intelligence Feed</span>
              <span className="text-slate-300">•</span>
              <span className="font-mono text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/70">
                {formattedToday}
              </span>
            </div>

            <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Dispatches</span>
              {!isLoading && (
                <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                  {articles.length} {articles.length === 1 ? 'dispatch' : 'dispatches'}
                </span>
              )}
            </div>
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
                      ({articles.length} {articles.length === 1 ? 'report' : 'reports'})
                    </span>
                  )}
                  {user && isVoiceResults && !isLoading && articles.length > 0 && (
                    <span className="text-emerald-700 text-[11px] ml-1.5 font-normal">· open a story to hear it</span>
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
                  <Calendar className="w-8 h-8 text-slate-400 mx-auto mb-3" />
                  <h3 className="font-bold text-slate-800 text-sm">
                    No intelligence reports available at this moment
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Dispatches will appear here automatically as they are verified and published throughout the day.
                  </p>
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
                  onOpenModal={(art) => openArticleModal(art, { fromVoiceSearch: isVoiceResults })}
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
                  const hasBengaliTitle = story.titleBn && /[\u0980-\u09FF]/.test(story.titleBn);
                  const hasBengaliSummary = story.summaryBn && /[\u0980-\u09FF]/.test(story.summaryBn);

                  const rawTitle = isDefaultBangla
                    ? (lang === 'en' ? (story.titleEn || story.title) : story.title)
                    : (lang === 'bn' ? (hasBengaliTitle ? story.titleBn! : (story.titleBn || story.title)) : story.title);
                  const displayTitle = decodeHtmlEntities(rawTitle);

                  // Always show the article's own summary, never the AI's forward-looking prediction.
                  const rawSummary = isDefaultBangla
                    ? (lang === 'en' ? (story.summaryEn || story.summary) : story.summary)
                    : (lang === 'bn' ? (hasBengaliSummary ? story.summaryBn! : (story.summaryBn || story.summary)) : story.summary);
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
        autoListenToken={autoListen && autoListen.id === modalArticleId ? autoListen.token : null}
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
