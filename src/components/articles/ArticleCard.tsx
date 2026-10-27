'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Bookmark,
  Share2,
  ExternalLink,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Compass,
  ArrowRight,
  TrendingUp,
  HelpCircle,
  Eye,
  Check,
  Camera,
} from 'lucide-react';
import { Article, api } from '../../lib/api';

interface ArticleCardProps {
  article: Article;
  lang: 'en' | 'bn';
  onSave?: (id: string) => void;
  isSaved?: boolean;
}

export function ArticleCard({ article, lang, onSave, isSaved = false }: ArticleCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [feedback, setFeedback] = useState<'helpful' | 'misleading' | null>(null);
  const [saved, setSaved] = useState(isSaved);
  const [imgError, setImgError] = useState(false);

  React.useEffect(() => {
    setSaved(isSaved);
  }, [isSaved]);

  const handleToggleSave = async () => {
    const nextSaved = !saved;
    setSaved(nextSaved);
    onSave?.(article.id);
    try {
      if (nextSaved) {
        await api.post(`/articles/${article.id}/save`);
      } else {
        await api.delete(`/articles/${article.id}/save`);
      }
    } catch (err) {
      console.warn('Failed to sync save state to backend', err);
    }
  };

  const analysis = article.analysis;

  return (
    <article className="editorial-card rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm transition-all duration-200">
      {/* Header bar: Source + Verification Score + Time */}
      <div className="px-6 pt-5 pb-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="font-bold text-slate-800 text-sm">{article.source.name}</span>
          <span className="text-slate-300">•</span>
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono text-[11px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>{article.source.reliabilityRating}% Reliability Score</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-slate-500 font-mono text-xs">
          <span>{new Date(article.publishedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="p-6">
        {/* Topic tags */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          {article.isAiRecommended && (
            <span
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-900 border border-emerald-300 text-[11px] font-bold font-mono shadow-2xs"
              title={article.recommendationReason}
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
              <span>🎯 Matched Interest</span>
            </span>
          )}
          {article.topics?.map((t, idx) => (
            <span
              key={idx}
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                t.category.slug === 'sports'
                  ? 'bg-amber-50 text-amber-900 border border-amber-200'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              <span>{t.category.icon || (t.category.slug === 'sports' ? '⚽' : '📌')}</span>
              <span>{lang === 'en' ? t.category.nameEn : t.category.nameBn}</span>
            </span>
          ))}
          {analysis?.confidenceScore ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-300 text-[11px] font-mono font-bold ml-auto shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
              <span>AI Strategic Intelligence</span>
            </span>
          ) : null}
        </div>

        {/* Article Image Banner */}
        {article.imageUrl && !imgError && (
          <div className="relative w-full aspect-[16/9] mb-4 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/80 shadow-2xs group">
            <Link href={`/articles/${article.id}`} className="block w-full h-full">
              <img
                src={article.imageUrl}
                alt={article.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain group-hover:scale-[1.02] transition-transform duration-300"
                onError={() => setImgError(true)}
              />
            </Link>
            {/* Publisher Editorial Photo attribution badge */}
            <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-950/75 backdrop-blur-md text-white text-[11px] font-medium border border-white/10 opacity-90 group-hover:opacity-100 transition-opacity pointer-events-none">
              <Camera className="w-3.5 h-3.5 text-emerald-400" />
              <span>{article.source.name} Editorial Cover Photo</span>
            </div>
            <a
              href={article.canonicalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute top-2.5 right-2.5 flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-950/75 backdrop-blur-md text-slate-200 hover:text-white text-[11px] font-medium border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity"
              title="Open verified article on publisher site"
            >
              <span>Verify on {article.source.name}</span>
              <ExternalLink className="w-3 h-3 text-emerald-400" />
            </a>
          </div>
        )}

        {/* Headline */}
        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 hover:text-emerald-700 transition-colors leading-snug mb-3">
          <Link href={`/articles/${article.id}`} className="flex items-start gap-2 group">
            <span>{lang === 'en' ? article.title : (article.titleBn || article.title)}</span>
          </Link>
        </h2>

        {/* Executive Takeaway */}
        <p className="text-sm sm:text-base text-slate-700 leading-relaxed mb-5 font-normal">
          {lang === 'en' ? article.summary : (article.summaryBn || article.summary)}
        </p>

        {/* 6-Question Strategic Intelligence Dossier Box */}
        {analysis && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 mb-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2 flex-wrap">
                <Compass className="w-4 h-4 text-emerald-600" />
                <span>6-Question Strategic Intelligence Dossier</span>
                {analysis?.confidenceScore && (
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-mono font-medium">
                    {analysis.confidenceScore}% confidence
                  </span>
                )}
              </span>
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-white border border-emerald-200 px-3 py-1.5 rounded-lg shadow-2xs hover:bg-emerald-50 flex items-center gap-1.5 transition-all"
              >
                <span>{isExpanded ? 'Hide Details' : 'View Full 6-Question Analysis'}</span>
                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            {/* Collapsed Highlights */}
            {!isExpanded && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-200 text-xs">
                <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                  <span className="text-slate-500 font-bold uppercase text-[10px] block mb-0.5">Why It Matters</span>
                  <span className="text-slate-800 font-medium line-clamp-2 leading-relaxed">{analysis.bangladeshSignificance}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-amber-50/60 border border-amber-200">
                  <span className="text-amber-800 font-bold uppercase text-[10px] block mb-0.5">Career & Business Impact</span>
                  <span className="text-amber-950 font-medium line-clamp-2 leading-relaxed">{analysis.careerBusinessImpact}</span>
                </div>
              </div>
            )}

            {/* Expanded 6 Core Questions Dossier */}
            {isExpanded && (
              <div className="flex flex-col gap-3 pt-3 border-t border-slate-200 text-xs animate-in fade-in duration-200">
                {/* 1. What is happening? */}
                <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                  <span className="text-slate-500 font-bold uppercase text-[11px] font-mono block mb-1">
                    1. What is happening?
                  </span>
                  <p className="text-slate-800 text-sm leading-relaxed">{analysis.whatHappened}</p>
                </div>

                {/* 2. Why is it happening? */}
                <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                  <span className="text-slate-500 font-bold uppercase text-[11px] font-mono block mb-1">
                    2. Why is it happening?
                  </span>
                  <p className="text-slate-800 text-sm leading-relaxed">{analysis.whyItHappened}</p>
                </div>

                {/* 3. Why does it matter to Bangladesh? */}
                <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200">
                  <span className="text-emerald-800 font-bold uppercase text-[11px] font-mono block mb-1">
                    3. Why does it matter to Bangladesh?
                  </span>
                  <p className="text-emerald-950 text-sm font-medium leading-relaxed">{analysis.bangladeshSignificance}</p>
                </div>

                {/* 4. How might it affect me, my career, or my business? */}
                <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200">
                  <span className="text-amber-900 font-bold uppercase text-[11px] font-mono block mb-1">
                    4. Impact on Careers & Businesses
                  </span>
                  <p className="text-amber-950 text-sm font-medium leading-relaxed">{analysis.careerBusinessImpact}</p>
                </div>

                {/* 5. What could happen next? */}
                <div className="p-3.5 rounded-xl bg-sky-50/80 border border-sky-200">
                  <span className="text-sky-900 font-bold uppercase text-[11px] font-mono block mb-1 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-sky-700" />
                    <span>5. What could happen next? (Predictive Scenario)</span>
                  </span>
                  <p className="text-sky-950 text-sm font-medium leading-relaxed">{analysis.whatHappensNext}</p>
                </div>

                {/* 6. What evidence should I monitor to prepare early? */}
                {analysis.indicatorsToWatch && analysis.indicatorsToWatch.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                    <span className="text-slate-600 font-bold uppercase text-[11px] font-mono block mb-2">
                      6. Evidence & Indicators to Watch
                    </span>
                    <ul className="space-y-1.5">
                      {analysis.indicatorsToWatch.map((ind, i) => (
                        <li key={i} className="flex items-start gap-2 text-slate-800 text-xs">
                          <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{ind}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer Actions: Bookmark, Share, Feedback */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Link
              href={`/articles/${article.id}`}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-2xs group"
            >
              <span>Full Report & Dossier</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>

            <button
              onClick={handleToggleSave}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                saved
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-emerald-600 text-emerald-600' : ''}`} />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              onClick={() => {
                if (navigator.share) {
                  navigator.share({ title: article.title, url: article.canonicalUrl });
                } else {
                  navigator.clipboard.writeText(article.canonicalUrl);
                  alert('Link copied to clipboard');
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-semibold transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
          </div>

          {/* Feedback buttons */}
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="hidden sm:inline font-medium">Was this useful?</span>
            <button
              onClick={() => setFeedback(feedback === 'helpful' ? null : 'helpful')}
              className={`p-1.5 rounded-lg border transition-all ${
                feedback === 'helpful'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                  : 'border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-emerald-700'
              }`}
              title="Helpful analysis"
            >
              <CheckCircle2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setFeedback(feedback === 'misleading' ? null : 'misleading')}
              className={`p-1.5 rounded-lg border transition-all ${
                feedback === 'misleading'
                  ? 'bg-rose-50 border-rose-300 text-rose-700'
                  : 'border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-rose-700'
              }`}
              title="Report inaccuracy"
            >
              <AlertTriangle className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
