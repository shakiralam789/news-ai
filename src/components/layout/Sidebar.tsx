'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Compass,
  Zap,
  TrendingUp,
  BrainCircuit,
  Briefcase,
  Layers,
  Database,
  Sliders,
  FileText,
  AlertCircle,
  Network,
  ChevronDown,
  ChevronUp,
  Bookmark,
} from 'lucide-react';
import { api, InterestCategory } from '../../lib/api';
import { useAuth } from '../../providers/auth-context';

interface SidebarProps {
  lang: 'en' | 'bn';
  activeFilter?: string;
  onSelectFilter?: (slug: string) => void;
}

export function Sidebar({ lang, activeFilter = 'all', onSelectFilter }: SidebarProps) {
  const { user } = useAuth();
  const [categories, setCategories] = useState<InterestCategory[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    async function loadCategories() {
      try {
        const data = await api.get<InterestCategory[]>('/interests/categories');
        setCategories(data);
      } catch (e) {
        // Fallback default
      }
    }
    loadCategories();
  }, []);

  // Primary top sectors featured in sidebar
  const primarySlugs = [
    'all',
    'sports',
    'politics-governance',
    'economy-inflation',
    'banking-finance',
    'software-engineering',
    'jobs-recruitment',
  ];

  // Other sectors from DB
  const otherCategories = categories.filter((c) => !primarySlugs.includes(c.slug));

  return (
    <aside className="w-64 shrink-0 hidden md:flex flex-col gap-6 py-2 pr-5 border-r border-slate-200 sticky top-20 self-start max-h-[calc(100vh-5.5rem)] overflow-y-auto pb-6">
      {/* 1. Intelligence Feeds */}
      <div className="flex flex-col gap-1.5">
        <h3 className="text-[11px] uppercase font-mono font-bold tracking-wider text-slate-400 px-3">
          {lang === 'en' ? 'Intelligence Feeds' : 'গোয়েন্দা ও সংবাদ ফিড'}
        </h3>
        <div className="flex flex-col gap-1">
          {/* Personalized Radar */}
          <button
            onClick={() => onSelectFilter?.('all')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
              activeFilter === 'all'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2.5 truncate">
              <Compass className={`w-4 h-4 shrink-0 ${activeFilter === 'all' ? 'text-emerald-700' : 'text-slate-500'}`} />
              <span className="truncate">{lang === 'en' ? 'Personalized Radar' : 'ব্যক্তিগত রাডার'}</span>
            </div>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-200 text-emerald-900">
              AI
            </span>
          </button>

          {/* Sports & Athletics */}
          <button
            onClick={() => onSelectFilter?.('sports')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
              activeFilter === 'sports'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2.5 truncate">
              <span className="text-sm shrink-0">⚽</span>
              <span className="truncate">{lang === 'en' ? 'Sports & Athletics' : 'খেলাধুলা ও ক্রিকেট'}</span>
            </div>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-100 text-amber-800 border border-amber-200">
              LIVE
            </span>
          </button>

          {/* Politics & Governance */}
          <button
            onClick={() => onSelectFilter?.('politics-governance')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
              activeFilter === 'politics-governance'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2.5 truncate">
              <Zap className={`w-4 h-4 shrink-0 ${activeFilter === 'politics-governance' ? 'text-emerald-700' : 'text-slate-500'}`} />
              <span className="truncate">{lang === 'en' ? 'National & Politics' : 'জাতীয় ও রাজনীতি'}</span>
            </div>
          </button>

          {/* Economy & Inflation */}
          <button
            onClick={() => onSelectFilter?.('economy-inflation')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
              activeFilter === 'economy-inflation'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2.5 truncate">
              <TrendingUp className={`w-4 h-4 shrink-0 ${activeFilter === 'economy-inflation' ? 'text-emerald-700' : 'text-slate-500'}`} />
              <span className="truncate">{lang === 'en' ? 'Macro & Inflation' : 'অর্থনীতি ও মুদ্রাস্ফীতি'}</span>
            </div>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-600 border border-slate-200">
              9.8%
            </span>
          </button>

          {/* Banking & Finance */}
          <button
            onClick={() => onSelectFilter?.('banking-finance')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
              activeFilter === 'banking-finance'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2.5 truncate">
              <Layers className={`w-4 h-4 shrink-0 ${activeFilter === 'banking-finance' ? 'text-emerald-700' : 'text-slate-500'}`} />
              <span className="truncate">{lang === 'en' ? 'Banking & Forex' : 'ব্যাংকিং ও রেমিট্যান্স'}</span>
            </div>
          </button>

          {/* Software & Tech */}
          <button
            onClick={() => onSelectFilter?.('software-engineering')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
              activeFilter === 'software-engineering'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2.5 truncate">
              <BrainCircuit className={`w-4 h-4 shrink-0 ${activeFilter === 'software-engineering' ? 'text-emerald-700' : 'text-slate-500'}`} />
              <span className="truncate">{lang === 'en' ? 'Software & Web Dev' : 'সফটওয়্যার ও আইটি'}</span>
            </div>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-50 text-rose-700 border border-rose-200">
              Hot
            </span>
          </button>

          {/* Jobs & Recruitment */}
          <button
            onClick={() => onSelectFilter?.('jobs-recruitment')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
              activeFilter === 'jobs-recruitment'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2.5 truncate">
              <Briefcase className={`w-4 h-4 shrink-0 ${activeFilter === 'jobs-recruitment' ? 'text-emerald-700' : 'text-slate-500'}`} />
              <span className="truncate">{lang === 'en' ? 'Jobs & Opportunities' : 'চাকরি ও ক্যারিয়ার'}</span>
            </div>
          </button>

          {/* Expandable Other Sectors from DB */}
          {isExpanded &&
            otherCategories.map((c) => (
              <button
                key={c.id}
                onClick={() => onSelectFilter?.(c.slug)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
                  activeFilter === c.slug
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <span className="text-sm shrink-0">{c.icon || '📌'}</span>
                  <span className="truncate">{lang === 'en' ? c.nameEn : (c.nameBn || c.nameEn)}</span>
                </div>
              </button>
            ))}

          {otherCategories.length > 0 && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 transition-colors"
            >
              <span>{isExpanded ? 'Show Less' : `+${otherCategories.length} More Sectors`}</span>
              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* 2. Intelligence Vault & Saved */}
      <div className="flex flex-col gap-1.5">
        <h3 className="text-[11px] uppercase font-mono font-bold tracking-wider text-slate-400 px-3">
          {lang === 'en' ? 'Personal Vault' : 'ব্যক্তিগত সংগ্রহ'}
        </h3>
        <div className="flex flex-col gap-1">
          <Link
            href="/saved"
            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:text-emerald-900 bg-slate-50 hover:bg-emerald-50/80 transition-all border border-slate-200/80 hover:border-emerald-300 group shadow-2xs"
          >
            <div className="flex items-center gap-2.5">
              <Bookmark className="w-4 h-4 text-emerald-600 fill-emerald-100 group-hover:scale-110 transition-transform" />
              <span>{lang === 'en' ? 'Saved News Dossiers' : 'সংরক্ষিত সংবাদ'}</span>
            </div>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              SAVED
            </span>
          </Link>
        </div>
      </div>

      {/* 3. Analysis & Predictions */}
      <div className="flex flex-col gap-1.5">
        <h3 className="text-[11px] uppercase font-mono font-bold tracking-wider text-slate-400 px-3">
          {lang === 'en' ? 'Analysis & Predictions' : 'বিশ্লেষণ ও পূর্বাভাস'}
        </h3>
        <div className="flex flex-col gap-1">
          <Link
            href="/#future"
            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all group"
          >
            <div className="flex items-center gap-2.5">
              <Network className="w-4 h-4 text-slate-500 group-hover:text-emerald-700 transition-colors" />
              <span>{lang === 'en' ? 'Future Prediction Radar' : 'ভবিষ্যতের পূর্বাভাস রাডার'}</span>
            </div>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-600 border border-slate-200">
              NEW
            </span>
          </Link>

          <Link
            href="/#reports"
            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all group"
          >
            <div className="flex items-center gap-2.5">
              <FileText className="w-4 h-4 text-slate-500 group-hover:text-emerald-700 transition-colors" />
              <span>{lang === 'en' ? 'Daily Intelligence Brief' : 'দৈনিক গোয়েন্দা ব্রিফ'}</span>
            </div>
          </Link>
        </div>
      </div>

      {/* 3. Verification & Governance (Admin Only) */}
      {user?.role === 'ADMIN' && (
        <div className="flex flex-col gap-1.5">
          <h3 className="text-[11px] uppercase font-mono font-bold tracking-wider text-slate-400 px-3">
            {lang === 'en' ? 'Verification & Sources' : 'উৎস ও সেটিংস'}
          </h3>
          <div className="flex flex-col gap-1">
            <Link
              href="/admin/sources"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all group"
            >
              <div className="flex items-center gap-2.5">
                <Database className="w-4 h-4 text-slate-500 group-hover:text-emerald-700 transition-colors" />
                <span>{lang === 'en' ? 'News Sources (Health)' : 'সংবাদ উৎস ও রেটিং'}</span>
              </div>
            </Link>

            <Link
              href="/onboarding"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all group"
            >
              <div className="flex items-center gap-2.5">
                <Sliders className="w-4 h-4 text-slate-500 group-hover:text-emerald-700 transition-colors" />
                <span>
                  {lang === 'en'
                    ? `${categories.length || 23} Interest Sectors`
                    : `${categories.length || 23}টি পছন্দের বিষয়`}
                </span>
              </div>
            </Link>

            <Link
              href="/admin/interests"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-emerald-800 bg-emerald-50/60 hover:bg-emerald-100/80 transition-all border border-emerald-200/60"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-xs">⚡</span>
                <span>Manage Interests</span>
              </div>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-200 text-emerald-900">
                ADMIN
              </span>
            </Link>
          </div>
        </div>
      )}

      {/* Active Verification Callout Box */}
      <div className="mt-auto p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold mb-1.5">
          <AlertCircle className="w-4 h-4" />
          <span>Active Cross-Ingestion</span>
        </div>
        <p className="text-[11px] text-slate-600 leading-relaxed font-normal">
          AI continuously cross-references 12 Bangladesh news publishers and central bank releases with your calibrated interests.
        </p>
      </div>
    </aside>
  );
}
