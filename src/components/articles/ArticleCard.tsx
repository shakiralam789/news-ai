'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Bookmark,
  Share2,
  ExternalLink,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Compass,
  ArrowRight,
  HelpCircle,
  Eye,
  Camera,
} from 'lucide-react';
import { Article, api } from '../../lib/api';
import { useLanguage } from '../../providers/language-context';

interface ArticleCardProps {
  article: Article;
  lang?: 'en' | 'bn';
  onSave?: (id: string) => void;
  isSaved?: boolean;
  onOpenModal?: (article: Article) => void;
}

export function ArticleCard({
  article,
  lang: propLang,
  onSave,
  isSaved = false,
  onOpenModal,
}: ArticleCardProps) {
  const { lang: globalLang, t } = useLanguage();
  const lang = propLang || globalLang;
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
            <span>{article.source.reliabilityRating}% {lang === 'bn' ? 'নির্ভরযোগ্যতা রেটিং' : 'Reliability Score'}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-slate-500 font-mono text-xs">
          <span>{new Date(article.publishedAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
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
              <span>{lang === 'bn' ? '🎯 পছন্দের বিষয়' : '🎯 Matched Interest'}</span>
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
              <span>{lang === 'en' ? t.category.nameEn : (t.category.nameBn || t.category.nameEn)}</span>
            </span>
          ))}
          {analysis?.confidenceScore ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-300 text-[11px] font-mono font-bold ml-auto shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
              <span>{lang === 'bn' ? 'এআই কৌশলগত বিশ্লেষণ' : 'AI Strategic Intelligence'}</span>
            </span>
          ) : null}
        </div>

        {/* Article Image Banner */}
        {article.imageUrl && !imgError && (
          <div className="relative w-full aspect-[16/9] mb-4 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/80 shadow-2xs group">
            <a
              href={`/?article=${article.id}`}
              onClick={(e) => {
                if (onOpenModal && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
                  e.preventDefault();
                  onOpenModal(article);
                }
              }}
              className="block w-full h-full cursor-pointer"
            >
              <img
                src={article.imageUrl}
                alt={article.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain group-hover:scale-[1.02] transition-transform duration-300"
                onError={() => setImgError(true)}
              />
            </a>
            {/* Publisher Editorial Photo attribution badge */}
            <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-950/75 backdrop-blur-md text-white text-[11px] font-medium border border-white/10 opacity-90 group-hover:opacity-100 transition-opacity pointer-events-none">
              <Camera className="w-3.5 h-3.5 text-emerald-400" />
              <span>{article.source.name} {lang === 'bn' ? 'সম্পাদকীয় কভার ফটো' : 'Editorial Cover Photo'}</span>
            </div>
            <a
              href={article.canonicalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute top-2.5 right-2.5 flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-950/75 backdrop-blur-md text-slate-200 hover:text-white text-[11px] font-medium border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity"
              title="Open verified article on publisher site"
            >
              <span>{lang === 'bn' ? `${article.source.name}-এ যাচাই করুন` : `Verify on ${article.source.name}`}</span>
              <ExternalLink className="w-3 h-3 text-emerald-400" />
            </a>
          </div>
        )}

        {/* Headline */}
        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 hover:text-emerald-700 transition-colors leading-snug mb-3">
          <a
            href={`/?article=${article.id}`}
            onClick={(e) => {
              if (onOpenModal && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
                e.preventDefault();
                onOpenModal(article);
              }
            }}
            className="flex items-start gap-2 group cursor-pointer"
          >
            <span>
              {lang === 'en'
                ? article.titleEn || (!/[\u0980-\u09FF]/.test(article.title) ? article.title : (article.titleBn || article.title))
                : (article.titleBn || article.title)}
            </span>
          </a>
        </h2>

        {/* Executive Takeaway */}
        <p className="text-sm sm:text-base text-slate-700 leading-relaxed mb-5 font-normal">
          {lang === 'en'
            ? article.summaryEn || (!/[\u0980-\u09FF]/.test(article.summary || '') ? article.summary : (article.summaryBn || article.summary))
            : (article.summaryBn || article.summary)}
        </p>

        {/* Footer Actions: Bookmark, Share, Feedback */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <a
              href={`/?article=${article.id}`}
              onClick={(e) => {
                if (onOpenModal && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
                  e.preventDefault();
                  onOpenModal(article);
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-2xs group cursor-pointer"
            >
              <span>{lang === 'bn' ? 'সম্পূর্ণ প্রতিবেদন ও ব্রিফিং' : 'Full Report & Dossier'}</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </a>

            <button
              onClick={handleToggleSave}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                saved
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-emerald-600 text-emerald-600' : ''}`} />
              <span>{saved ? t('saved') : t('save')}</span>
            </button>

            <button
              onClick={() => {
                const titleToShare = lang === 'bn' && article.titleBn ? article.titleBn : article.title;
                if (navigator.share) {
                  navigator.share({ title: titleToShare, url: article.canonicalUrl });
                } else {
                  navigator.clipboard.writeText(article.canonicalUrl);
                  alert(t('copiedUrl'));
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-semibold transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{t('share')}</span>
            </button>
          </div>

          {/* Feedback buttons */}
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="hidden sm:inline font-medium">{t('usefulQuestion')}</span>
            <button
              onClick={() => setFeedback(feedback === 'helpful' ? null : 'helpful')}
              className={`p-1.5 rounded-lg border transition-all ${
                feedback === 'helpful'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                  : 'border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-emerald-700'
              }`}
              title={t('helpfulReport')}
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
              title={t('needsData')}
            >
              <AlertTriangle className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
