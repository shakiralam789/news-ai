'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bookmark,
  Compass,
  Search,
  ArrowLeft,
  Sliders,
  Sparkles,
  ShieldCheck,
  Calendar,
  Layers,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { ArticleCard } from '../../components/articles/ArticleCard';
import { ArticleModal } from '../../components/articles/ArticleModal';
import { api, Article } from '../../lib/api';
import { useAuth } from '../../providers/auth-context';

export default function SavedArticlesClient() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [lang, setLang] = useState<'en' | 'bn'>('en');
  const [savedArticles, setSavedArticles] = useState<Article[]>([]);
  const [savedArticleIds, setSavedArticleIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [modalArticleId, setModalArticleId] = useState<string | null>(null);
  const [modalInitialArticle, setModalInitialArticle] = useState<Article | null>(null);

  const openArticleModal = (art: Article) => {
    setModalArticleId(art.id);
    setModalInitialArticle(art);
  };

  const closeArticleModal = () => {
    setModalArticleId(null);
    setModalInitialArticle(null);
  };

  const fetchSavedNews = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const res = await api.get<{ data: any[]; meta: any }>('/articles/saved?page=1&limit=50');
      if (res && res.data) {
        const formatted: Article[] = res.data.map((item: any) => {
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
                }
              : undefined,
          };
        });

        setSavedArticles(formatted);
        setSavedArticleIds(formatted.map((a) => a.id));
      }
    } catch (err) {
      console.error('Failed to load saved articles', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthLoading) {
      if (user) {
        fetchSavedNews();
      } else {
        setIsLoading(false);
      }
    }
  }, [user, isAuthLoading]);

  const handleToggleSave = (id: string) => {
    // When an article is unsaved, update savedArticleIds and optionally remove from view
    setSavedArticleIds((prev) => {
      const next = prev.filter((item) => item !== id);
      return next;
    });
  };

  // Filter articles by search query and topic
  const filteredArticles = savedArticles.filter((a) => {
    const isSaved = savedArticleIds.includes(a.id);
    if (!isSaved) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (a.title && a.title.toLowerCase().includes(q)) || (a.titleBn && a.titleBn.includes(q));
      const matchSummary = (a.summary && a.summary.toLowerCase().includes(q)) || (a.summaryBn && a.summaryBn.includes(q));
      const matchSource = a.source?.name.toLowerCase().includes(q);
      if (!matchTitle && !matchSummary && !matchSource) return false;
    }

    if (selectedTopic !== 'all') {
      const hasTopic = a.topics?.some((t) => t.category.slug === selectedTopic || t.category.id === selectedTopic);
      if (!hasTopic) return false;
    }

    return true;
  });

  // Extract distinct topics present in saved articles
  const availableTopics = Array.from(
    new Set(
      savedArticles
        .flatMap((a) => a.topics?.map((t) => t.category.slug) || [])
        .filter(Boolean)
    )
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar lang={lang} onToggleLang={() => setLang(lang === 'en' ? 'bn' : 'en')} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full flex-1">
        <div className="flex gap-8 items-start">
          {/* Left Navigation Sidebar */}
          <Sidebar lang={lang} activeFilter="saved" />

          {/* Main Saved Content Column */}
          <main className="flex-1 min-w-0 flex flex-col gap-6">
            {/* Header Breadcrumb & Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <Link
                  href="/"
                  className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors shadow-2xs"
                  title="Back to Live Radar"
                >
                  <ArrowLeft className="w-4 h-4" />
                </Link>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                      <Bookmark className="w-6 h-6 text-emerald-600 fill-emerald-100" />
                      <span>{lang === 'en' ? 'Saved News Dossiers' : 'সংরক্ষিত গোয়েন্দা ও সংবাদ'}</span>
                    </h1>
                    <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      {filteredArticles.length}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {lang === 'en'
                      ? 'Your curated repository of strategic Bangladesh intelligence, articles, and foresight.'
                      : 'আপনার ব্যক্তিগতভাবে বুকমার্ক করা কৌশলগত বিশ্লেষণ ও পূর্বাভাস ফাইল।'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/"
                  className="px-3.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-xs font-bold text-slate-700 hover:text-slate-900 transition-colors flex items-center gap-1.5 shadow-2xs"
                >
                  <Compass className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{lang === 'en' ? 'Explore Radar' : 'লাইভ রাডার'}</span>
                </Link>
              </div>
            </div>

            {/* If user is not logged in */}
            {!isAuthLoading && !user && (
              <div className="p-8 rounded-2xl bg-white border border-slate-200 shadow-sm text-center flex flex-col items-center max-w-md mx-auto my-8">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mb-3">
                  <Bookmark className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Sign in to view your saved news</h3>
                <p className="text-xs text-slate-500 mt-1.5 mb-5 leading-relaxed">
                  Your saved articles, intelligence dossiers, and sector impact forecasts are saved securely to your account.
                </p>
                <div className="flex items-center gap-3">
                  <Link
                    href="/login"
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-bold text-xs transition-colors shadow-sm"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors"
                  >
                    Create Free Account
                  </Link>
                </div>
              </div>
            )}

            {/* Filter and Search Bar */}
            {user && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
                {/* Search */}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={lang === 'en' ? 'Search within your saved news...' : 'সংরক্ষিত সংবাদের মাঝে খুঁজুন...'}
                    className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 hover:text-slate-600"
                    >
                      CLEAR
                    </button>
                  )}
                </div>

                {/* Topic Pills */}
                {availableTopics.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                    <button
                      onClick={() => setSelectedTopic('all')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                        selectedTopic === 'all'
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                      }`}
                    >
                      All Topics ({savedArticleIds.length})
                    </button>
                    {availableTopics.map((topic) => (
                      <button
                        key={topic}
                        onClick={() => setSelectedTopic(topic)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap capitalize transition-colors ${
                          selectedTopic === topic
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                        }`}
                      >
                        {topic.replace(/-/g, ' ')}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Articles List / States */}
            {user && (
              <>
                {isLoading ? (
                  <div className="flex flex-col gap-4">
                    {[...Array(3)].map((_, i) => (
                      <div
                        key={i}
                        className="h-60 rounded-2xl bg-white border border-slate-200 animate-pulse shadow-2xs"
                      />
                    ))}
                  </div>
                ) : filteredArticles.length === 0 ? (
                  <div className="p-12 text-center rounded-2xl bg-white border border-slate-200 shadow-2xs">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto mb-4">
                      <Bookmark className="w-7 h-7" />
                    </div>
                    <h3 className="font-black text-slate-900 text-base">
                      {searchQuery
                        ? 'No saved news match your search'
                        : 'No saved news articles yet'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto leading-relaxed">
                      {searchQuery
                        ? 'Try clearing the search query or selecting a different topic filter.'
                        : 'When reading news on the Live Radar, click the bookmark icon on any card to save it into your personal intelligence dossier.'}
                    </p>
                    <div className="mt-5 flex items-center justify-center gap-3">
                      <Link
                        href="/"
                        className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-bold text-xs transition-colors shadow-sm flex items-center gap-2"
                      >
                        <Compass className="w-4 h-4" />
                        <span>Explore Live Dynamic Radar</span>
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-5">
                    {filteredArticles.map((article) => (
                      <ArticleCard
                        key={article.id}
                        article={article}
                        lang={lang}
                        isSaved={savedArticleIds.includes(article.id)}
                        onSave={handleToggleSave}
                        onOpenModal={(art) => openArticleModal(art)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </main>

          {/* Right Column Context */}
          <aside className="w-80 shrink-0 hidden lg:flex flex-col gap-6 sticky top-20 self-start max-h-[calc(100vh-5.5rem)] overflow-y-auto pr-1 pb-6">
            {/* Vault Summary Card */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col gap-3">
              <div className="flex items-center gap-2 text-slate-900 text-xs font-extrabold uppercase tracking-wider font-mono">
                <Bookmark className="w-4 h-4 text-emerald-600 fill-emerald-100" />
                <span>Personal Vault Summary</span>
              </div>
              <div className="grid grid-cols-2 gap-2 my-1">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <span className="block text-xl font-black text-slate-900">{savedArticleIds.length}</span>
                  <span className="text-[10px] uppercase font-mono font-bold text-slate-500">Saved News</span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                  <span className="block text-xl font-black text-emerald-800">{availableTopics.length}</span>
                  <span className="text-[10px] uppercase font-mono font-bold text-emerald-700">Sectors</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Articles saved here preserve full 6-question AI intelligence answers (what happened, why, career impacts, and future predictions).
              </p>
            </div>

            {/* Quick Calibrate Box */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200/80 shadow-xs flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-emerald-900 text-xs font-bold font-mono">
                <Sparkles className="w-4 h-4 text-emerald-700" />
                <span>AI Recommendation Engine</span>
              </div>
              <p className="text-[11px] text-slate-700 leading-relaxed">
                Need more news tailored to your career and business? Calibrate your 23 interest sectors at any time.
              </p>
              <Link
                href="/onboarding"
                className="mt-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs text-center transition-colors shadow-2xs"
              >
                Adjust Your Interests
              </Link>
            </div>
          </aside>
        </div>
      </div>

      {/* In-Page Article Details Modal */}
      <ArticleModal
        articleId={modalArticleId}
        isOpen={!!modalArticleId}
        onClose={closeArticleModal}
        initialArticle={modalInitialArticle}
        isSaved={modalArticleId ? savedArticleIds.includes(modalArticleId) : false}
        onToggleSave={handleToggleSave}
      />
    </div>
  );
}
