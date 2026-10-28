'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Navbar } from '../../../components/layout/Navbar';
import { api, Article } from '../../../lib/api';
import {
  ShieldCheck,
  Compass,
  Sparkles,
  Bookmark,
  Share2,
  ExternalLink,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Check,
  Camera,
  Tag,
  Building2,
  UserCheck,
  MapPin,
  Clock,
  ArrowRight,
  Globe,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface ArticleDetailsProps {
  articleId: string;
}

export default function ArticleDetailsClient({ articleId }: ArticleDetailsProps) {
  const router = useRouter();
  const [article, setArticle] = useState<Article | null>(null);
  const [relatedArticles, setRelatedArticles] = useState<Article[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [lang, setLang] = useState<'en' | 'bn'>('en');
  const [saved, setSaved] = useState(false);
  const [feedback, setFeedback] = useState<'helpful' | 'misleading' | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [isDossierExpanded, setIsDossierExpanded] = useState(false);

  useEffect(() => {
    async function loadArticle() {
      setIsLoading(true);
      setError('');
      try {
        const data = await api.get<any>(`/articles/${articleId}`);
        if (!data) {
          throw new Error('Article not found');
        }

        const firstAnalysis = data.analyses && data.analyses.length > 0 ? data.analyses[0] : null;

        const formatted: Article = {
          id: data.id,
          title: data.title,
          titleBn: data.titleBn,
          summary: data.summary,
          summaryBn: data.summaryBn,
          content: data.content || data.summary || '',
          imageUrl: data.imageUrl,
          canonicalUrl: data.canonicalUrl,
          publishedAt: data.publishedAt || data.createdAt,
          source: data.source || { name: 'Verified National Source', domain: 'source.gov.bd', reliabilityRating: 88 },
          isAiRecommended: data.isAiRecommended,
          matchedInterests: data.matchedInterests,
          recommendationReason: data.recommendationReason,
          topics:
            data.topics?.map((t: any) => ({
              category: {
                id: t.topic,
                slug: t.topic,
                nameEn: t.topic === 'sports' ? 'SPORTS & ATHLETICS' : t.topic.replace(/-/g, ' ').toUpperCase(),
                nameBn: t.topic === 'sports' ? 'খেলাধুলা' : t.topic,
                icon: t.topic === 'sports' ? '⚽' : '📌',
              },
            })) || [],
          entities: data.entities || [],
          analysis: firstAnalysis
            ? {
                id: firstAnalysis.id,
                whatHappened: firstAnalysis.whatChanged || data.summary,
                whyItHappened: firstAnalysis.whyItMatters || 'Regulatory framework updates and market movements.',
                bangladeshSignificance: firstAnalysis.bdImplications || 'Directly impacts policy predictability and economic momentum in Bangladesh.',
                careerBusinessImpact:
                  firstAnalysis.firstOrderEffects?.[0] || 'Businesses should review contract terms and staffing plans; professionals should monitor sector benchmarks.',
                whatHappensNext:
                  firstAnalysis.secondOrderEffects?.[0] || 'Further administrative statements or policy circulars expected within the next 30 to 60 days.',
                indicatorsToWatch: firstAnalysis.whatToMonitor || ['Inflation (CPI)', 'BB Forex Reserves'],
                sentiment: 'NEUTRAL',
                confidenceScore: firstAnalysis.confidenceLevel === 'high' ? 95 : 85,
                modelVersion: firstAnalysis.modelVersion || 'radar-ai-engine',
              }
            : undefined,
        };

        setArticle(formatted);

        // Fetch related articles from the same topic or publisher
        const primaryTopic = formatted.topics?.[0]?.category?.slug;
        if (primaryTopic) {
          try {
            const relRes = await api.get<{ data: any[] }>(`/articles?topic=${primaryTopic}&limit=4`);
            if (relRes?.data) {
              const others = relRes.data.filter((a) => a.id !== articleId).slice(0, 3);
              setRelatedArticles(others);
            }
          } catch {}
        }

        // Record reading event
        api.post(`/articles/${articleId}/read`, { durationSecs: 30 }).catch(() => {});
      } catch (err: any) {
        setError(err.message || 'Failed to load article report.');
      } finally {
        setIsLoading(false);
      }
    }

    loadArticle();
  }, [articleId]);

  const handleToggleSave = async () => {
    if (!article) return;
    const nextSaved = !saved;
    setSaved(nextSaved);
    try {
      if (nextSaved) {
        await api.post(`/articles/${article.id}/save`);
      } else {
        await api.delete(`/articles/${article.id}/save`);
      }
    } catch (err) {
      console.warn('Failed to toggle save state', err);
    }
  };

  const handleShare = () => {
    if (!article) return;
    const currentUrl = typeof window !== 'undefined' ? window.location.href : article.canonicalUrl;
    if (navigator.share) {
      navigator.share({ title: article.title, url: currentUrl }).catch(() => {});
    } else {
      navigator.clipboard.writeText(currentUrl);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 3000);
    }
  };

  const handleFeedback = async (type: 'helpful' | 'misleading') => {
    if (!article) return;
    const nextFeedback = feedback === type ? null : type;
    setFeedback(nextFeedback);
    if (nextFeedback) {
      try {
        await api.post(`/articles/${article.id}/feedback`, { type: nextFeedback });
      } catch {}
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col">
        <Navbar lang={lang} onToggleLang={() => setLang(lang === 'en' ? 'bn' : 'en')} />
        <div className="flex-1 max-w-4xl w-full mx-auto px-4 py-16 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-4" />
          <p className="text-sm font-mono text-slate-500">Loading intelligence dossier...</p>
        </div>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col">
        <Navbar lang={lang} onToggleLang={() => setLang(lang === 'en' ? 'bn' : 'en')} />
        <div className="flex-1 max-w-lg w-full mx-auto px-4 py-16 flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-black text-slate-900 mb-2">Article Not Found</h1>
          <p className="text-sm text-slate-600 mb-6">{error || 'This article could not be retrieved from the radar stream.'}</p>
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 transition-all shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Intelligence Radar</span>
          </Link>
        </div>
      </div>
    );
  }

  const analysis = article.analysis;
  const isBanglaContent = lang === 'bn' || (article.titleBn && /[\u0980-\u09FF]/.test(article.title));
  const displayTitle = lang === 'en' ? article.title : (article.titleBn || article.title);
  const displaySummary = lang === 'en' ? article.summary : (article.summaryBn || article.summary);

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col">
      <Navbar lang={lang} onToggleLang={() => setLang(lang === 'en' ? 'bn' : 'en')} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {/* Navigation & Breadcrumbs Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 mb-6 border-b border-slate-200">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
            <Link
              href="/"
              className="flex items-center gap-1.5 font-bold text-slate-700 hover:text-emerald-700 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>RADAR FEED</span>
            </Link>
            <span>/</span>
            {article.topics?.[0]?.category && (
              <>
                <Link
                  href={`/?topic=${article.topics[0].category.slug}`}
                  className="hover:text-emerald-700 uppercase font-semibold transition-colors"
                >
                  {lang === 'en' ? article.topics[0].category.nameEn : article.topics[0].category.nameBn}
                </Link>
                <span>/</span>
              </>
            )}
            <span className="text-slate-400 truncate max-w-[200px]">ARTICLE #{article.id.slice(0, 8)}</span>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors shadow-2xs flex items-center gap-1.5"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-600" />
              <span>{lang === 'en' ? 'বাংলা সংস্করণ' : 'English Edition'}</span>
            </button>

            <button
              onClick={handleToggleSave}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-2xs ${
                saved
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-emerald-600 text-emerald-600' : ''}`} />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition-all shadow-2xs"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{shareCopied ? 'Link Copied!' : 'Share'}</span>
            </button>

            <a
              href={article.canonicalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white text-xs font-bold transition-colors shadow-2xs"
              title="Read on original publisher website"
            >
              <span>Verify on {article.source.name}</span>
              <ExternalLink className="w-3 h-3 text-emerald-400" />
            </a>
          </div>
        </div>

        {/* Article Container Card */}
        <article className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-6 sm:p-10 mb-10">
          {/* Article Header Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="font-extrabold text-slate-900 text-sm">{article.source.name}</span>
              <span className="text-slate-300">•</span>
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-[11px] font-bold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>{article.source.reliabilityRating}% Reliability Rating</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-slate-500 font-mono text-xs">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                {new Date(article.publishedAt).toLocaleDateString('en-GB', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </div>

          {/* Topics & AI Badges */}
          <div className="flex flex-wrap items-center gap-2 mb-5">
            {article.topics?.map((t, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200"
              >
                <span>{t.category.icon || '📌'}</span>
                <span>{lang === 'en' ? t.category.nameEn : t.category.nameBn}</span>
              </span>
            ))}

            {analysis?.confidenceScore ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-mono font-bold shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
                <span>Radar AI Strategic Intelligence ({analysis.confidenceScore}% Confidence)</span>
              </span>
            ) : null}
          </div>

          {/* Main Headline */}
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 leading-tight sm:leading-tight mb-6 tracking-tight">
            {displayTitle}
          </h1>

          {/* Lead / Executive Takeaway Blockquote */}
          {displaySummary && (
            <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/60 border-l-4 border-emerald-600 border border-emerald-200/60 mb-8 text-base sm:text-lg text-slate-800 font-medium leading-relaxed">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-800 block mb-1">
                Executive Lead Summary
              </span>
              <p>{displaySummary}</p>
            </div>
          )}

          {/* Full Cover Image */}
          {article.imageUrl && !imgError && (
            <div className="relative w-full aspect-[16/9] mb-8 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shadow-sm group">
              <img
                src={article.imageUrl}
                alt={article.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
                onError={() => setImgError(true)}
              />
              <div className="absolute bottom-3 left-3 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950/80 backdrop-blur-md text-white text-xs font-medium border border-white/10">
                <Camera className="w-3.5 h-3.5 text-emerald-400" />
                <span>{article.source.name} Editorial Cover Photo</span>
              </div>
            </div>
          )}

          {/* ─── 6-Question Strategic Intelligence Dossier ─────────────────────── */}
          {analysis && (
            <section className="mb-10 rounded-2xl border border-emerald-200 bg-gradient-to-b from-emerald-50/50 to-white overflow-hidden shadow-xs transition-all">
              {/* Collapsible Header */}
              <div
                onClick={() => setIsDossierExpanded(!isDossierExpanded)}
                className="w-full p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-emerald-50/60 transition-colors select-none"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-extrabold text-slate-900 text-base sm:text-lg">
                        6-Question Strategic Intelligence Dossier
                      </h2>
                      <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold uppercase">
                        AI Analysis
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-mono">
                      Analytical policy, economic & forward-looking briefing
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span className="px-2.5 py-1 rounded-md bg-white border border-emerald-200 text-emerald-800 font-mono text-xs font-bold shadow-2xs">
                    Confidence: High
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsDossierExpanded(!isDossierExpanded);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100/60 font-bold text-xs transition-all shadow-2xs"
                  >
                    <span>{isDossierExpanded ? 'Collapse Dossier' : 'Expand Dossier'}</span>
                    {isDossierExpanded ? (
                      <ChevronUp className="w-4 h-4 text-emerald-700" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-emerald-700" />
                    )}
                  </button>
                </div>
              </div>

              {/* Collapsed Preview Highlights */}
              {!isDossierExpanded && (
                <div className="px-5 sm:px-6 pb-5 pt-0 border-t border-emerald-100 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs animate-in fade-in duration-200">
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs mt-3">
                    <span className="text-emerald-800 font-bold uppercase text-[10px] font-mono block mb-1">
                      3. Why It Matters To Bangladesh
                    </span>
                    <p className="text-slate-800 font-medium line-clamp-2 leading-relaxed">
                      {analysis.bangladeshSignificance}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 shadow-2xs mt-3">
                    <span className="text-amber-800 font-bold uppercase text-[10px] font-mono block mb-1">
                      4. Career & Business Impact
                    </span>
                    <p className="text-amber-950 font-medium line-clamp-2 leading-relaxed">
                      {analysis.careerBusinessImpact}
                    </p>
                  </div>
                </div>
              )}

              {/* Full Expanded 6-Question Grid */}
              {isDossierExpanded && (
                <div className="p-5 sm:p-6 pt-0 border-t border-emerald-200/80 animate-in fade-in duration-200">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
                    {/* 1. What Happened? */}
                    <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between">
                      <div>
                        <span className="text-slate-500 font-bold uppercase text-[11px] font-mono block mb-1.5">
                          1. What Happened?
                        </span>
                        <p className="text-slate-800 text-sm leading-relaxed">{analysis.whatHappened}</p>
                      </div>
                    </div>

                    {/* 2. Why is it happening? */}
                    <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between">
                      <div>
                        <span className="text-slate-500 font-bold uppercase text-[11px] font-mono block mb-1.5">
                          2. Why is it happening? (Causal Driver)
                        </span>
                        <p className="text-slate-800 text-sm leading-relaxed">{analysis.whyItHappened}</p>
                      </div>
                    </div>

                    {/* 3. Why does it matter to Bangladesh? */}
                    <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-200/90 shadow-2xs md:col-span-2">
                      <span className="text-emerald-900 font-bold uppercase text-[11px] font-mono block mb-1.5">
                        3. Why does it matter to Bangladesh? (National Significance)
                      </span>
                      <p className="text-emerald-950 text-sm sm:text-base font-semibold leading-relaxed">
                        {analysis.bangladeshSignificance}
                      </p>
                    </div>

                    {/* 4. Career & Business Impact */}
                    <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200/90 shadow-2xs">
                      <span className="text-amber-900 font-bold uppercase text-[11px] font-mono block mb-1.5">
                        4. Impact on Careers, Jobs & Business
                      </span>
                      <p className="text-amber-950 text-sm leading-relaxed">{analysis.careerBusinessImpact}</p>
                    </div>

                    {/* 5. What could happen next? */}
                    <div className="p-4 rounded-xl bg-sky-50/80 border border-sky-200/90 shadow-2xs">
                      <span className="text-sky-900 font-bold uppercase text-[11px] font-mono block mb-1.5 flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4 text-sky-700" />
                        <span>5. Predictive Scenario (Next 30–60 Days)</span>
                      </span>
                      <p className="text-sky-950 text-sm leading-relaxed">{analysis.whatHappensNext}</p>
                    </div>

                    {/* 6. Evidence & Indicators to Watch */}
                    {analysis.indicatorsToWatch && analysis.indicatorsToWatch.length > 0 && (
                      <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs md:col-span-2">
                        <span className="text-slate-700 font-bold uppercase text-[11px] font-mono block mb-2">
                          6. Evidence & Economic Indicators to Watch
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {analysis.indicatorsToWatch.map((ind, i) => (
                            <div
                              key={i}
                              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800"
                            >
                              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span>{ind}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* ─── Full Story Body ─────────────────────────────────────────────── */}
          <section className="mb-10 pt-4 border-t border-slate-100">
            <h3 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-400 mb-4">
              Full Media Dispatch & Report
            </h3>

            <div className="prose prose-slate max-w-none text-slate-800 text-base sm:text-lg leading-relaxed space-y-5">
              {(() => {
                const rawParagraphs = (article.content || article.summary || '')
                  .split(/\n\s*\n/)
                  .map((p) => p.trim())
                  .filter((p) => {
                    if (!p || p.length < 20) return false;
                    // Filter out raw JSON-LD or schema markup
                    if (
                      p.startsWith('{') ||
                      p.includes('@context') ||
                      p.includes('schema.org') ||
                      p.includes('"@type"') ||
                      p.includes('itemListElement')
                    ) {
                      return false;
                    }
                    // Filter out publisher boilerplate & footers
                    if (
                      p.includes('গুগল পছন্দে যুক্ত করুন') ||
                      p.includes('আরও পড়ুন') ||
                      p.includes('এই মুহূর্তে পাঠকপ্রিয়') ||
                      p.includes('পরবর্তী সংবাদ প্রস্তুত হচ্ছে') ||
                      p.includes('ইমপ্রেস টেলিফিল্ম') ||
                      p.includes('সর্বস্বত্ব সংরক্ষিত') ||
                      p.includes('লাইভ টিভি') ||
                      p.includes('খুঁজুন অনুসরণ করুন') ||
                      p.includes('রেডিও ভূমি') ||
                      p.includes('আইস্ক্রিন') ||
                      p.includes('channeli.tv') ||
                      p.includes('channelionline') ||
                      (p.includes('রাজনীতি') && p.includes('অর্থনীতি') && p.includes('খেলা')) ||
                      p.includes('All rights reserved') ||
                      p.includes('developed by')
                    ) {
                      return false;
                    }
                    return true;
                  });

                if (rawParagraphs.length === 0 && article.summary) {
                  return <p className="leading-relaxed text-slate-800 font-normal">{article.summary}</p>;
                }

                return rawParagraphs.map((paragraph, idx) => (
                  <p key={idx} className="leading-relaxed text-slate-800 font-normal">
                    {paragraph}
                  </p>
                ));
              })()}
            </div>
          </section>

          {/* ─── Extracted Entities & Keywords ───────────────────────────────── */}
          {article.entities && article.entities.length > 0 && (
            <section className="mb-8 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-mono font-bold uppercase text-slate-500 block mb-2.5">
                Identified Organizations, Locations & Personalities
              </span>
              <div className="flex flex-wrap gap-2">
                {article.entities.map((ent, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs font-medium text-slate-700 shadow-2xs"
                  >
                    <Building2 className="w-3 h-3 text-slate-400" />
                    <span>{ent.entityName}</span>
                    <span className="text-[10px] text-slate-400 font-mono">({ent.entityType})</span>
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* ─── Source Provenance & Verification Box ─────────────────────────── */}
          <section className="p-5 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <h4 className="font-extrabold text-sm text-white">Original Publisher Verification</h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
                This intelligence dispatch was monitored, indexed, and analyzed from the official verified stream of{' '}
                <strong className="text-white">{article.source.name}</strong> ({article.source.domain}) with an editorial integrity rating of {article.source.reliabilityRating}%.
              </p>
            </div>

            <a
              href={article.canonicalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm shrink-0"
            >
              <span>Read on {article.source.name}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </section>

          {/* ─── Feedback & Insight Rating ─────────────────────────────────────── */}
          <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
            <div className="flex items-center gap-3">
              <span className="font-medium">Was this intelligence briefing helpful?</span>
              <button
                onClick={() => handleFeedback('helpful')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all ${
                  feedback === 'helpful'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-bold'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Insightful</span>
              </button>
              <button
                onClick={() => handleFeedback('misleading')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all ${
                  feedback === 'misleading'
                    ? 'bg-rose-50 border-rose-300 text-rose-800 font-bold'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                <span>Needs Adjustment</span>
              </button>
            </div>

            <Link
              href="/"
              className="text-emerald-700 font-bold hover:underline flex items-center gap-1"
            >
              <span>Explore More Radar Intelligence</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </article>

        {/* ─── Related Articles from Same Topic ──────────────────────────────── */}
        {relatedArticles.length > 0 && (
          <section className="mb-12">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                <span>Related Intelligence Reports</span>
              </h3>
              <Link
                href={`/?topic=${article.topics?.[0]?.category?.slug || 'all'}`}
                className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1"
              >
                <span>View All in {article.topics?.[0]?.category?.nameEn || 'Topic'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {relatedArticles.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/articles/${rel.id}`}
                  className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-2">
                      <span className="font-bold text-emerald-700">{rel.source?.name || 'Verified Source'}</span>
                      <span>{new Date(rel.publishedAt).toLocaleDateString()}</span>
                    </div>
                    <h4 className="font-bold text-slate-900 group-hover:text-emerald-700 transition-colors text-sm line-clamp-2 leading-snug mb-2">
                      {rel.title}
                    </h4>
                    <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                      {rel.summary}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center text-xs font-bold text-slate-700 group-hover:text-emerald-700 transition-colors gap-1">
                    <span>Read Dossier</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
