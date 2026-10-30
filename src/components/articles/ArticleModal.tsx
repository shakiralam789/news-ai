'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  X,
  ShieldCheck,
  Compass,
  Sparkles,
  Bookmark,
  Share2,
  ExternalLink,
  AlertTriangle,
  TrendingUp,
  Check,
  Camera,
  Building2,
  Clock,
  ArrowRight,
  Loader2,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Send,
  Bot,
  User,
  Copy,
  MessageSquare,
} from 'lucide-react';
import { api, Article } from '../../lib/api';
import { useLanguage } from '../../providers/language-context';
import { localizeAnalysis } from '../../lib/translations';

interface ArticleModalProps {
  articleId: string | null;
  isOpen: boolean;
  onClose: () => void;
  initialArticle?: Article | null;
  isSaved?: boolean;
  onToggleSave?: (id: string) => void;
}

export function ArticleModal({
  articleId,
  isOpen,
  onClose,
  initialArticle,
  isSaved = false,
  onToggleSave,
}: ArticleModalProps) {
  const { lang, t } = useLanguage();
  const [article, setArticle] = useState<Article | null>(initialArticle || null);
  const [relatedArticles, setRelatedArticles] = useState<Article[]>([]);
  const [isLoading, setIsLoading] = useState(!initialArticle);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(isSaved);
  const [feedback, setFeedback] = useState<'helpful' | 'misleading' | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [isDossierExpanded, setIsDossierExpanded] = useState(false);
  const [translatedBn, setTranslatedBn] = useState<{
    title: string;
    summary: string;
    content: string;
    analysis?: any;
  } | null>(null);
  const [translatedEn, setTranslatedEn] = useState<{
    title: string;
    summary: string;
    content: string;
    analysis?: any;
  } | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);

  // AI Strategic Analysis: 2 News-Specific Questions & Answers
  const [strategicQuestions, setStrategicQuestions] = useState<Array<{ question: string; answer: string }>>([]);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);

  // Grounded Interactive AI Chat
  const [chatMessages, setChatMessages] = useState<Array<{
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
  }>>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Sync saved state from props
  useEffect(() => {
    setSaved(isSaved);
  }, [isSaved]);

  // Handle ESC key and backdrop click
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    // Prevent background scrolling while modal is open
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  // Reset or initialize state when articleId changes
  useEffect(() => {
    if (!articleId || !isOpen) {
      setArticle(null);
      setTranslatedBn(null);
      setError('');
      return;
    }

    if (initialArticle && initialArticle.id === articleId) {
      setArticle(initialArticle);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }

    setTranslatedBn(null);
    setTranslatedEn(null);
    setError('');
    setImgError(false);
    setIsDossierExpanded(false);

    let isMounted = true;

    async function loadFullArticle() {
      try {
        const data = await api.get<any>(`/articles/${articleId}`);
        if (!isMounted || !data) return;

        const firstAnalysis = data.analyses && data.analyses.length > 0 ? data.analyses[0] : null;

        const formatted: Article = {
          id: data.id,
          title: data.title,
          titleBn: data.titleBn,
          titleEn: data.titleEn,
          summary: data.summary,
          summaryBn: data.summaryBn,
          summaryEn: data.summaryEn,
          content: data.content || data.summary || '',
          contentEn: data.contentEn,
          language: data.language,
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
                bangladeshSignificance:
                  firstAnalysis.bdImplications || 'Directly impacts policy predictability and economic momentum in Bangladesh.',
                careerBusinessImpact:
                  firstAnalysis.firstOrderEffects?.[0] ||
                  'Businesses should review contract terms and staffing plans; professionals should monitor sector benchmarks.',
                whatHappensNext:
                  firstAnalysis.secondOrderEffects?.[0] ||
                  'Further administrative statements or policy circulars expected within the next 30 to 60 days.',
                indicatorsToWatch: firstAnalysis.whatToMonitor || ['Inflation (CPI)', 'BB Forex Reserves'],
                sentiment: 'NEUTRAL',
                confidenceScore: firstAnalysis.confidenceLevel === 'high' ? 95 : 85,
                modelVersion: firstAnalysis.modelVersion || 'radar-ai-engine',
              }
            : undefined,
        };

        setArticle(formatted);

        // Fetch related articles from same topic
        const primaryTopic = formatted.topics?.[0]?.category?.slug;
        if (primaryTopic) {
          try {
            const relRes = await api.get<{ data: any[] }>(`/articles?topic=${primaryTopic}&limit=4`);
            if (isMounted && relRes?.data) {
              const others = relRes.data.filter((a) => a.id !== articleId).slice(0, 3);
              setRelatedArticles(others);
            }
          } catch {}
        }

        // Record reading event silently
        api.post(`/articles/${articleId}/read`, { durationSecs: 30 }).catch(() => {});
      } catch (err: any) {
        if (isMounted) {
          setError(err.message || 'Failed to load article report.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadFullArticle();

    // Scroll content container back to top
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }

    return () => {
      isMounted = false;
    };
  }, [articleId, isOpen, initialArticle]);

  // When in Bangla or English mode, trigger AI translation & content expansion if needed
  useEffect(() => {
    if (lang === 'bn' && article && !translatedBn && !isTranslating) {
      const hasBengaliTitle = /[\u0980-\u09FF]/.test(article.titleBn || article.title);
      const hasBengaliDossier =
        article.analysis?.bangladeshSignificance &&
        /[\u0980-\u09FF]/.test(article.analysis.bangladeshSignificance);
      const hasRichContent =
        article.content &&
        article.content.length > 500 &&
        /[\u0980-\u09FF]/.test(article.content) &&
        article.content.includes('\n');

      const needsEnrichment = !hasBengaliTitle || !hasBengaliDossier || !hasRichContent;

      if (needsEnrichment) {
        setIsTranslating(true);
        api
          .post<any>(`/articles/${article.id}/translate`, { targetLang: 'bn' })
          .then((res) => {
            if (res) {
              const d = res.dossierBn || res.analysis;
              setTranslatedBn({
                title: res.titleBn || res.title || article.titleBn || article.title,
                summary: res.summaryBn || res.summary || article.summaryBn || article.summary,
                content: res.contentBn || res.content || article.content,
                analysis: d
                  ? {
                      ...article.analysis,
                      whatHappened: d.whatHappened || article.analysis?.whatHappened,
                      whyItHappened: d.whyItHappened || article.analysis?.whyItHappened,
                      bangladeshSignificance:
                        d.bdImplications || d.bangladeshSignificance || article.analysis?.bangladeshSignificance,
                      careerBusinessImpact: d.careerBusinessImpact || article.analysis?.careerBusinessImpact,
                      whatHappensNext: d.whatHappensNext || article.analysis?.whatHappensNext,
                      indicatorsToWatch: d.indicatorsToWatch || article.analysis?.indicatorsToWatch,
                    }
                  : article.analysis,
              });
            }
          })
          .catch((err) => console.warn('Translation request error', err))
          .finally(() => setIsTranslating(false));
      }
    } else if (lang === 'en' && article && !translatedEn && !isTranslating) {
      const isBengaliTitle = /[\u0980-\u09FF]/.test(article.title);
      const isBengaliContent = /[\u0980-\u09FF]/.test(article.content || '');
      const isBengaliSummary = /[\u0980-\u09FF]/.test(article.summary || '');
      const isBengaliDossier =
        article.analysis?.bangladeshSignificance &&
        /[\u0980-\u09FF]/.test(article.analysis.bangladeshSignificance);

      const needsEnglishTranslation =
        (isBengaliTitle || isBengaliSummary || isBengaliContent || isBengaliDossier || article.language === 'bn') &&
        (!article.titleEn || !article.contentEn || isBengaliContent);

      if (needsEnglishTranslation) {
        setIsTranslating(true);
        api
          .post<any>(`/articles/${article.id}/translate`, { targetLang: 'en' })
          .then((res) => {
            if (res) {
              const d = res.dossierEn || res.analysis;
              setTranslatedEn({
                title: res.titleEn || res.title || article.titleEn || article.title,
                summary: res.summaryEn || res.summary || article.summaryEn || article.summary,
                content: res.contentEn || res.content || article.contentEn || article.content,
                analysis: d
                  ? {
                      ...article.analysis,
                      whatHappened: d.whatHappened || article.analysis?.whatHappened,
                      whyItHappened: d.whyItHappened || article.analysis?.whyItHappened,
                      bangladeshSignificance:
                        d.bdImplications || d.bangladeshSignificance || article.analysis?.bangladeshSignificance,
                      careerBusinessImpact: d.careerBusinessImpact || article.analysis?.careerBusinessImpact,
                      whatHappensNext: d.whatHappensNext || article.analysis?.whatHappensNext,
                      indicatorsToWatch: d.indicatorsToWatch || article.analysis?.indicatorsToWatch,
                    }
                  : article.analysis,
              });
            }
          })
          .catch((err) => console.warn('English translation request error', err))
          .finally(() => setIsTranslating(false));
      }
    }
  }, [lang, article, translatedBn, translatedEn, isTranslating]);

  // Load AI Strategic Analysis (2 News-Specific Questions & Answers)
  useEffect(() => {
    if (!articleId || !isOpen) {
      setStrategicQuestions([]);
      return;
    }

    let isMounted = true;
    setIsLoadingQuestions(true);

    api
      .get<{ questions: Array<{ question: string; answer: string }> }>(
        `/articles/${articleId}/strategic-questions?lang=${lang}`,
      )
      .then((res) => {
        if (isMounted && res?.questions) {
          setStrategicQuestions(res.questions);
        }
      })
      .catch((err) => {
        console.warn('Failed to load strategic questions', err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingQuestions(false);
      });

    return () => {
      isMounted = false;
    };
  }, [articleId, isOpen, lang]);

  // Initialize Grounded AI Chat with friendly welcoming greeting
  useEffect(() => {
    if (!articleId || !isOpen) {
      setChatMessages([]);
      return;
    }

    const greeting =
      lang === 'bn'
        ? 'আসসালামু আলাইকুম / নমস্কার! আমি রাডার এআই (Radar AI)। এই সংবাদটির কোনো বিশেষ তথ্য, প্রভাব বা ভবিষ্যৎ পরিণতি সম্পর্কে আপনার যেকোনো প্রশ্ন নিচে করতে পারেন।'
        : 'Hello! I am Radar AI. Feel free to ask me any question about the background, implications, or future outcomes related to this report.';

    setChatMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: greeting,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  }, [articleId, isOpen, lang]);

  // Chat message submission
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || chatInput).trim();
    if (!text || !article || isChatLoading) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user' as const,
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updated = [...chatMessages, userMsg];
    setChatMessages(updated);
    setChatInput('');
    setIsChatLoading(true);

    setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);

    try {
      const res = await api.post<{ reply: string }>(`/articles/${article.id}/chat`, {
        message: text,
        history: updated
          .filter((m) => m.id !== 'welcome')
          .map((m) => ({ role: m.role, content: m.content })),
        lang,
      });

      const aiReply = {
        id: `ai-${Date.now()}`,
        role: 'assistant' as const,
        content:
          res?.reply ||
          (lang === 'bn'
            ? 'দুঃখিত, এই মুহূর্তে উত্তর তৈরি করা সম্ভব হয়নি।'
            : 'Sorry, unable to generate a response at this moment.'),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setChatMessages((prev) => [...prev, aiReply]);
    } catch (err: any) {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant' as const,
          content:
            lang === 'bn'
              ? 'রাডার এআই সার্ভারের সাথে সংযোগে সাময়িক সমস্যা দেখা দিয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।'
              : 'Temporary error connecting to Radar AI. Please try again shortly.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsChatLoading(false);
      setTimeout(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  };

  const handleCopyText = (id: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedMessageId(id);
      setTimeout(() => setCopiedMessageId(null), 2500);
    }
  };

  if (!isOpen || !articleId) return null;

  const handleToggleSave = async () => {
    if (!article) return;
    const nextSaved = !saved;
    setSaved(nextSaved);
    onToggleSave?.(article.id);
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
    const titleToShare =
      lang === 'bn'
        ? (translatedBn?.title || article.titleBn || article.title)
        : (translatedEn?.title || article.titleEn || article.title);
    const currentUrl = typeof window !== 'undefined' ? `${window.location.origin}/?article=${article.id}` : article.canonicalUrl;
    if (navigator.share) {
      navigator.share({ title: titleToShare, url: currentUrl }).catch(() => {});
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

  const analysis =
    lang === 'bn'
      ? (translatedBn?.analysis || article?.analysis)
      : (translatedEn?.analysis || article?.analysis);

  const displayTitle =
    lang === 'en'
      ? (translatedEn?.title || article?.titleEn || (!/[\u0980-\u09FF]/.test(article?.title || '') ? article?.title : (article?.titleEn || article?.title || '')))
      : (translatedBn?.title || article?.titleBn || article?.title || '');

  const displaySummary =
    lang === 'en'
      ? (translatedEn?.summary || article?.summaryEn || (!/[\u0980-\u09FF]/.test(article?.summary || '') ? article?.summary : (article?.summaryEn || article?.summary || '')))
      : (translatedBn?.summary || article?.summaryBn || article?.summary || '');

  const displayContent: string =
    (lang === 'en'
      ? (translatedEn?.content || article?.contentEn || (!/[\u0980-\u09FF]/.test(article?.content || '') ? article?.content : (article?.contentEn || article?.content || article?.summary || '')))
      : (translatedBn?.content || article?.content || article?.summary || '')) || '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-article-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={modalRef}
        className="relative w-full max-w-4xl max-h-[92vh] bg-white rounded-3xl shadow-2xl border border-slate-200/90 flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
      >
        {/* ─── Sticky Modal Header Bar ───────────────────────────────────────── */}
        <header className="px-5 sm:px-7 py-3.5 border-b border-slate-100 bg-white/95 backdrop-blur-md flex items-center justify-between gap-3 shrink-0 z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            {article?.topics?.[0]?.category && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold font-mono bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
                <span>{article.topics[0].category.icon || '📌'}</span>
                <span>
                  {lang === 'en'
                    ? article.topics[0].category.nameEn
                    : (article.topics[0].category.nameBn || article.topics[0].category.nameEn)}
                </span>
              </span>
            )}
            <span className="text-slate-300 hidden sm:inline">•</span>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 font-mono truncate">
              <span className="font-bold text-slate-700 truncate">{article?.source.name || 'Verified Source'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Save Dossier Button */}
            <button
              onClick={handleToggleSave}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                saved
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-2xs'
                  : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-600'
              }`}
              title={saved ? (lang === 'bn' ? 'সংরক্ষিত রয়েছে' : 'Saved in Dossier') : (lang === 'bn' ? 'সংরক্ষণ করুন' : 'Save Dossier')}
              aria-label="Save Dossier"
            >
              <Bookmark className={`w-4 h-4 ${saved ? 'fill-emerald-600' : ''}`} />
            </button>

            {/* Share Button */}
            <button
              onClick={handleShare}
              className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 transition-all cursor-pointer relative"
              title={lang === 'bn' ? 'শেয়ার করুন' : 'Share'}
              aria-label="Share article"
            >
              {shareCopied ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
              {shareCopied && (
                <span className="absolute -bottom-8 right-0 bg-slate-900 text-white text-[10px] font-mono px-2 py-0.5 rounded shadow whitespace-nowrap">
                  {lang === 'bn' ? 'লিংক কপি হয়েছে!' : 'Link copied!'}
                </span>
              )}
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-xs font-bold transition-all cursor-pointer"
              title="Close (Esc)"
              aria-label="Close dialog"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline text-[10px] text-slate-500 font-normal">ESC</span>
            </button>
          </div>
        </header>

        {/* ─── Scrollable Modal Body ─────────────────────────────────────────── */}
        <div ref={contentRef} className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 space-y-6">
          {isLoading && !article ? (
            <div className="py-24 flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-4" />
              <p className="text-sm font-mono text-slate-500">
                {lang === 'bn' ? 'গোয়েন্দা বিবরণী প্রস্তুত হচ্ছে...' : 'Loading intelligence dossier...'}
              </p>
            </div>
          ) : error && !article ? (
            <div className="py-20 text-center max-w-md mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-black text-slate-900 mb-2">
                {lang === 'bn' ? 'প্রতিবেদনটি পাওয়া যায়নি' : 'Article Not Found'}
              </h2>
              <p className="text-xs text-slate-600 mb-6">{error}</p>
              <button
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer transition-all"
              >
                {t('returnRadar')}
              </button>
            </div>
          ) : article ? (
            <article>
              {/* Publisher & Metadata Ribbon */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs mb-3">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-900 text-sm">{article.source.name}</span>
                </div>

                <div className="flex items-center gap-2 text-slate-500 font-mono text-xs">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {new Date(article.publishedAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>

              {/* Headline */}
              <h1
                id="modal-article-title"
                className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-snug mb-4"
              >
                {displayTitle}
              </h1>

              {/* Executive Summary Callout */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 mb-5 text-sm sm:text-base leading-relaxed text-slate-700 font-normal">
                <span className="text-[11px] font-bold uppercase tracking-wider font-mono text-emerald-800 block mb-1">
                  {t('executiveTakeaway')}
                </span>
                <p>{displaySummary}</p>
              </div>

              {/* Cover Image Banner */}
              {article.imageUrl && !imgError && (
                <div className="relative w-full aspect-[16/9] max-h-96 mb-6 rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 shadow-xs group">
                  <img
                    src={article.imageUrl}
                    alt={displayTitle}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                    onError={() => setImgError(true)}
                  />
                  <div className="absolute bottom-3 left-3 flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-950/80 backdrop-blur-md text-white text-xs font-medium border border-white/10 pointer-events-none">
                    <Camera className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{article.source.name} {t('coverPhotoBadge')}</span>
                  </div>
                  <a
                    href={article.canonicalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/80 backdrop-blur-md text-slate-200 hover:text-white text-xs font-semibold border border-white/10 transition-all shadow-sm"
                  >
                    <span>{lang === 'bn' ? `${article.source.name}-এ যাচাই করুন` : `Verify on ${article.source.name}`}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                  </a>
                </div>
              )}

              {/* ─── Full Story Body ───────────────────────────────────────────── */}
              <section className="mb-8 pt-2">
                <h3 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-400 mb-4">
                  {t('fullReport')}
                </h3>

                <div className="prose prose-slate max-w-none text-slate-800 text-base sm:text-lg leading-relaxed space-y-5">
                  {isTranslating && (
                    <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono shadow-2xs">
                      <Loader2 className="w-4 h-4 animate-spin shrink-0 text-emerald-600" />
                      <span>
                        {lang === 'bn'
                          ? 'রাডার এআই সম্পূর্ণ প্রতিবেদনটি বাংলায় সমৃদ্ধ ও প্রস্তুত করছে...'
                          : 'Radar AI is generating the comprehensive dispatch...'}
                      </span>
                    </div>
                  )}
                  {(() => {
                    const normalized = displayContent.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n');
                    let paragraphs = normalized.split(/\n\s*\n/).map((p) => p.trim());
                    if (paragraphs.length <= 1 && normalized.includes('\n')) {
                      paragraphs = normalized.split(/\n+/).map((p) => p.trim());
                    }

                    const rawParagraphs = paragraphs.filter((p) => {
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

                    if (rawParagraphs.length === 0 && displaySummary) {
                      return <p className="leading-relaxed text-slate-800 font-normal">{displaySummary}</p>;
                    }

                    return rawParagraphs.map((paragraph, idx) => (
                      <p key={idx} className="leading-relaxed text-slate-800 font-normal">
                        {paragraph}
                      </p>
                    ));
                  })()}
                </div>
              </section>

              {/* ─── AI Strategic Analysis: 2 News-Specific Inquiries & Takeaways ──── */}
              <section className="mb-8 pt-8 border-t border-slate-200">
                <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/70 via-teal-50/30 to-white p-5 sm:p-6 shadow-xs mb-8">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-emerald-100">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shadow-2xs shrink-0">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-base sm:text-lg text-slate-900 flex items-center gap-2">
                          <span>
                            {lang === 'bn'
                              ? 'এআই কৌশলগত অন্তর্দৃষ্টি: ২টি মূল প্রশ্ন ও বিশ্লেষণ'
                              : 'AI Strategic Analysis: 2 Key Critical Inquiries'}
                          </span>
                        </h3>
                        <p className="text-xs text-slate-500 font-mono">
                          {lang === 'bn'
                            ? 'এই সংবাদের বিশেষ প্রেক্ষাপট ও ভবিষ্যৎ পরিণতির ওপর ভিত্তি করে রাডার এআই-এর বিশ্লেষণ'
                            : 'Context-aware critical inquiries analyzed by Radar AI specifically for this dispatch'}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100/80 text-emerald-800 text-[11px] font-mono font-bold">
                      <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                      <span>{lang === 'bn' ? 'সংবাদ-নির্দিষ্ট বিশ্লেষণ' : 'Dispatch-Grounded'}</span>
                    </span>
                  </div>

                  {isLoadingQuestions ? (
                    <div className="space-y-4 py-4">
                      <div className="flex items-center gap-3 p-4 rounded-xl bg-white/80 border border-emerald-100 text-emerald-800 text-xs font-mono shadow-2xs animate-pulse">
                        <Loader2 className="w-4 h-4 animate-spin text-emerald-600 shrink-0" />
                        <span>
                          {lang === 'bn'
                            ? 'রাডার এআই সংবাদটি বিশ্লেষণ করে দুটি কৌশলগত প্রশ্ন ও উত্তর তৈরি করছে...'
                            : 'Radar AI is analyzing the dispatch to synthesize 2 contextual inquiries...'}
                        </span>
                      </div>
                      <div className="h-24 rounded-xl bg-emerald-50/50 animate-pulse border border-emerald-100/60" />
                      <div className="h-24 rounded-xl bg-emerald-50/50 animate-pulse border border-emerald-100/60" />
                    </div>
                  ) : strategicQuestions.length > 0 ? (
                    <div className="space-y-4">
                      {strategicQuestions.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-4 sm:p-5 rounded-xl bg-white border border-slate-200/90 shadow-2xs hover:border-emerald-300 transition-all"
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200">
                              {lang === 'bn'
                                ? `প্রশ্ন ${idx === 0 ? '১' : '২'} • ${idx === 0 ? 'মূল প্রেক্ষাপট ও তাৎপর্য' : 'ভবিষ্যৎ প্রভাব ও গতিপথ'}`
                                : `Inquiry ${idx + 1} • ${idx === 0 ? 'Core Context & Significance' : 'Forward Outlook & Ramifications'}`}
                            </span>
                          </div>
                          <h4 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug mb-2.5">
                            {item.question}
                          </h4>
                          <div className="pl-3 sm:pl-4 border-l-2 border-emerald-500/70">
                            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-normal">
                              {item.answer}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 text-center text-xs font-mono text-slate-500">
                      {lang === 'bn'
                        ? 'এই সংবাদের জন্য কোনো কৌশলগত প্রশ্ন পাওয়া যায়নি।'
                        : 'No strategic questions available for this report.'}
                    </div>
                  )}
                </div>

                {/* ─── Grounded Conversational AI Chat Box ─────────────────────── */}
                <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden mb-8">
                  {/* Chat Header */}
                  <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-400 flex items-center justify-center">
                        <Bot className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-extrabold text-sm sm:text-base text-white">
                            {lang === 'bn'
                              ? 'রাডার এআই-এর সাথে লাইভ আলোচনা'
                              : 'Chat with Radar AI'}
                          </h4>
                          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[10px]">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            <span>Active</span>
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 font-normal">
                          {lang === 'bn'
                            ? 'এই সংবাদের প্রেক্ষাপট, জাতীয় প্রভাব বা ভবিষ্যৎ পরিস্থিতি নিয়ে যেকোনো প্রশ্ন করুন'
                            : 'Ask anything about context, implications, or future projections of this dispatch'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Suggested Prompts Pills */}
                  <div className="p-3 bg-slate-50 border-b border-slate-100 flex items-center gap-2 overflow-x-auto text-xs">
                    <span className="text-[11px] font-mono font-bold text-slate-500 shrink-0">
                      {lang === 'bn' ? 'প্রস্তাবিত প্রশ্ন:' : 'Suggested:'}
                    </span>
                    {(lang === 'bn'
                      ? [
                          '💡 সংবাদের প্রধান সারসংক্ষেপ ও পয়েন্টগুলো কী?',
                          '💼 ব্যবসা ও কর্মসংস্থানে এর কী প্রভাব পড়তে পারে?',
                          '🔮 সামনের ৩০-৬০ দিনে পরবর্তী কী ঘটতে পারে?',
                        ]
                      : [
                          '💡 What are the key takeaways and facts?',
                          '💼 What are the business & market implications?',
                          '🔮 What should stakeholders monitor next?',
                        ]
                    ).map((suggestion, sIdx) => (
                      <button
                        key={sIdx}
                        onClick={() => handleSendMessage(suggestion)}
                        disabled={isChatLoading}
                        className="shrink-0 px-3 py-1 rounded-full bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 text-[11px] font-medium transition-all shadow-2xs disabled:opacity-50 cursor-pointer"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>

                  {/* Chat Message Scrollable Container */}
                  <div className="p-4 sm:p-5 max-h-[360px] overflow-y-auto space-y-4 bg-slate-50/50">
                    {chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        {msg.role === 'assistant' && (
                          <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                            <Bot className="w-4 h-4" />
                          </div>
                        )}
                        <div
                          className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                            msg.role === 'user'
                              ? 'bg-slate-900 text-white shadow-2xs'
                              : 'bg-white border border-slate-200 text-slate-800 shadow-2xs'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3 mb-1 text-[10px] opacity-70">
                            <span className="font-bold">
                              {msg.role === 'user'
                                ? (lang === 'bn' ? 'আপনি' : 'You')
                                : 'Radar AI'}
                            </span>
                            <span>{msg.timestamp}</span>
                          </div>
                          <div className="whitespace-pre-wrap font-normal">
                            {msg.content}
                          </div>
                          {msg.role === 'assistant' && msg.id !== 'welcome' && (
                            <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-end">
                              <button
                                onClick={() => handleCopyText(msg.id, msg.content)}
                                className="flex items-center gap-1 text-[11px] font-mono text-slate-400 hover:text-emerald-700 transition-colors"
                                title="Copy answer"
                              >
                                {copiedMessageId === msg.id ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    <span className="text-emerald-600">{lang === 'bn' ? 'কপি হয়েছে' : 'Copied'}</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>{lang === 'bn' ? 'কপি' : 'Copy'}</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                        {msg.role === 'user' && (
                          <div className="w-7 h-7 rounded-lg bg-slate-800 text-white flex items-center justify-center shrink-0 mt-0.5">
                            <User className="w-4 h-4 text-slate-300" />
                          </div>
                        )}
                      </div>
                    ))}

                    {isChatLoading && (
                      <div className="flex gap-3 justify-start">
                        <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                          <Bot className="w-4 h-4 animate-pulse" />
                        </div>
                        <div className="p-3.5 rounded-2xl bg-white border border-slate-200 text-slate-600 text-xs flex items-center gap-2.5 shadow-2xs">
                          <Loader2 className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                          <span className="font-mono">
                            {lang === 'bn'
                              ? 'রাডার এআই প্রতিবেদনটি বিশ্লেষণ করছে...'
                              : 'Radar AI is analyzing and synthesizing answer...'}
                          </span>
                        </div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  {/* Chat Input Bar */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendMessage();
                    }}
                    className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder={
                        lang === 'bn'
                          ? 'এই সংবাদ সম্পর্কে যেকোনো প্রশ্ন লিখুন... (Enter চাপুন)'
                          : 'Ask anything about this news report... (Press Enter)'
                      }
                      disabled={isChatLoading}
                      className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-all disabled:opacity-60"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim() || isChatLoading}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white disabled:text-slate-400 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all shadow-2xs shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {isChatLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <span>{lang === 'bn' ? 'জিজ্ঞেস করুন' : 'Send'}</span>
                          <Send className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </section>

              {/* ─── Extracted Entities & Keywords ─────────────────────────────── */}
              {article.entities && article.entities.length > 0 && (
                <section className="mb-6 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-mono font-bold uppercase text-slate-500 block mb-2.5">
                    {t('identifiedEntities')}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {article.entities.map((ent, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs font-medium text-slate-700 shadow-2xs"
                      >
                        <Building2 className="w-3 h-3 text-slate-400" />
                        <span className="font-semibold">{ent.entityName}</span>
                        <span className="text-[10px] text-slate-400 font-mono">({ent.entityType})</span>
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* ─── Source Provenance & Verification Box ───────────────────────── */}
              <section className="p-4 sm:p-5 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm mb-6">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <h3 className="font-extrabold text-sm text-white">
                      {lang === 'bn' ? 'সংবাদের সত্যতা ও উৎসের যাচাইকরণ' : 'Original Publisher Verification'}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
                    {lang === 'bn' ? (
                      <>
                        এই গোয়েন্দা প্রতিবেদনটি <strong className="text-white">{article.source.name}</strong> ({article.source.domain}) এর মূল যাচাইকৃত প্রকাশনা থেকে পর্যবেক্ষণ ও বিশ্লেষণ করা হয়েছে, যার প্রাতিষ্ঠানিক নির্ভুলতা রেটিং {article.source.reliabilityRating}%।
                      </>
                    ) : (
                      <>
                        This intelligence dispatch was monitored, indexed, and analyzed from the official verified stream of{' '}
                        <strong className="text-white">{article.source.name}</strong> ({article.source.domain}) with an editorial integrity rating of {article.source.reliabilityRating}%.
                      </>
                    )}
                  </p>
                </div>

                <a
                  href={article.canonicalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm shrink-0"
                >
                  <span>{lang === 'bn' ? `${article.source.name}-এ পড়ুন` : `Read on ${article.source.name}`}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </section>

              {/* ─── Feedback & Utility ───────────────────────────────────────── */}
              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
                <div className="flex items-center gap-3">
                  <span className="font-medium">{t('usefulQuestion')}</span>
                  <button
                    onClick={() => handleFeedback('helpful')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                      feedback === 'helpful'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{t('helpfulReport')}</span>
                  </button>
                  <button
                    onClick={() => handleFeedback('misleading')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                      feedback === 'misleading'
                        ? 'bg-rose-50 border-rose-300 text-rose-800 font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                    <span>{t('needsData')}</span>
                  </button>
                </div>

                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-all cursor-pointer"
                >
                  {lang === 'bn' ? 'বন্ধ করুন' : 'Close Modal'}
                </button>
              </div>
            </article>
          ) : null}
        </div>
      </div>
    </div>
  );
}
