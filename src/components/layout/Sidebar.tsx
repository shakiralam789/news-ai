'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  Compass,
  Trophy,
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
  Dot,
  Ellipsis,
  ShieldCheck,
} from 'lucide-react';
import { api, InterestCategory } from '../../lib/api';
import { useAuth } from '../../providers/auth-context';
import { useLanguage } from '../../providers/language-context';

interface SidebarProps {
  lang?: 'en' | 'bn';
  activeFilter?: string;
  onSelectFilter?: (slug: string) => void;
}

export function Sidebar({ lang: propLang, activeFilter = 'all', onSelectFilter }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const { lang: globalLang, t } = useLanguage();
  const lang = propLang || globalLang;
  const [categories, setCategories] = useState<InterestCategory[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleSelect = (slug: string) => {
    if (slug === 'all' && !user) {
      router.push(`/login?redirect=${encodeURIComponent('/?filter=for-you')}`);
      return;
    }
    if (onSelectFilter) {
      onSelectFilter(slug);
    } else {
      router.push(slug === 'all' ? '/' : `/?topic=${slug}`);
    }
  };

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
    <aside className="w-64 xl:w-72 shrink-0 hidden md:flex flex-col gap-6 py-2 pr-5 border-r border-slate-200 sticky top-20 self-start max-h-[calc(100vh-5.5rem)] overflow-y-auto pb-6">
      {/* 1. Intelligence Feeds */}
      <div className="flex flex-col gap-1.5">
        <h3 className="text-[11px] uppercase font-mono font-bold tracking-wider text-slate-400 px-3">
          Intelligence Feeds
        </h3>
        <div className="flex flex-col gap-1">
          {/* Personalized Radar */}
          <button
            onClick={() => handleSelect('all')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
              activeFilter === 'all'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2.5 truncate">
              <Compass className={`w-4 h-4 shrink-0 ${activeFilter === 'all' ? 'text-emerald-700' : 'text-slate-500'}`} />
              <span className="truncate">For you</span>
            </div>
            {!user && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-normal text-slate-400 bg-slate-100 border border-slate-200">
                Sign In
              </span>
            )}
          </button>

          {/* Sports & Athletics */}
          <button
            onClick={() => handleSelect('sports')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
              activeFilter === 'sports'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2.5 truncate">
              <Trophy className={`w-4 h-4 shrink-0 ${activeFilter === 'sports' ? 'text-emerald-700' : 'text-slate-500'}`} />
              <span className="truncate">Sports & Athletics</span>
            </div>
          </button>

          {/* Politics & Governance */}
          <button
            onClick={() => handleSelect('politics-governance')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
              activeFilter === 'politics-governance'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2.5 truncate">
              <Zap className={`w-4 h-4 shrink-0 ${activeFilter === 'politics-governance' ? 'text-emerald-700' : 'text-slate-500'}`} />
              <span className="truncate">National & Politics</span>
            </div>
          </button>

          {/* Economy & Inflation */}
          <button
            onClick={() => handleSelect('economy-inflation')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
              activeFilter === 'economy-inflation'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2.5 truncate">
              <TrendingUp className={`w-4 h-4 shrink-0 ${activeFilter === 'economy-inflation' ? 'text-emerald-700' : 'text-slate-500'}`} />
              <span className="truncate">Macro & Inflation</span>
            </div>
          </button>

          {/* Banking & Finance */}
          <button
            onClick={() => handleSelect('banking-finance')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
              activeFilter === 'banking-finance'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2.5 truncate">
              <Layers className={`w-4 h-4 shrink-0 ${activeFilter === 'banking-finance' ? 'text-emerald-700' : 'text-slate-500'}`} />
              <span className="truncate">Banking & Forex</span>
            </div>
          </button>

          {/* Software & Tech */}
          <button
            onClick={() => handleSelect('software-engineering')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
              activeFilter === 'software-engineering'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2.5 truncate">
              <BrainCircuit className={`w-4 h-4 shrink-0 ${activeFilter === 'software-engineering' ? 'text-emerald-700' : 'text-slate-500'}`} />
              <span className="truncate">Software & Web Dev</span>
            </div>
          </button>

          {/* Jobs & Recruitment */}
          <button
            onClick={() => handleSelect('jobs-recruitment')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
              activeFilter === 'jobs-recruitment'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2.5 truncate">
              <Briefcase className={`w-4 h-4 shrink-0 ${activeFilter === 'jobs-recruitment' ? 'text-emerald-700' : 'text-slate-500'}`} />
              <span className="truncate">Jobs & Opportunities</span>
            </div>
          </button>

          {/* Expandable Other Sectors from DB */}
          {isExpanded &&
            otherCategories.map((c) => (
              <button
                key={c.id}
                onClick={() => handleSelect(c.slug)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
                  activeFilter === c.slug
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <span className="text-sm shrink-0">{c.icon || '📌'}</span>
                  <span className="truncate">{c.nameEn || c.nameBn}</span>
                </div>
              </button>
            ))}

          {otherCategories.length > 0 && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="ml-3 flex items-center gap-1.5 py-1.5 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 transition-colors"
            >
              <Ellipsis className="w-3.5 h-3.5" />
              <span className='ml-2'>{isExpanded ? 'Show Less' : `+${otherCategories.length} More`}</span>
              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* Manage Interests with Border Top */}
      <div className="pt-3 border-t border-slate-200 flex flex-col gap-1.5">
        <Link
          href={(user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') ? '/admin/interests' : '/onboarding'}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all group shadow-2xs ${
            pathname === '/onboarding' || pathname === '/admin/interests'
              ? 'bg-emerald-100 text-emerald-950 border border-emerald-400 font-bold'
              : 'text-emerald-800 bg-emerald-50/70 hover:bg-emerald-100/90 border border-emerald-200/80 hover:border-emerald-300'
          }`}
        >
          <div className="flex items-center gap-2.5 truncate">
            <Sliders className="w-4 h-4 text-emerald-700 shrink-0 group-hover:rotate-45 transition-transform" />
            <span className="truncate">{t('manageInterests')}</span>
          </div>
          <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-200/70 px-1.5 py-0.5 rounded shrink-0">
            {(user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') ? 'ADMIN' : (categories.length || 23)}
          </span>
        </Link>

        {(user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') && (
          <Link
            href="/onboarding"
            className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all group ${
              pathname === '/onboarding'
                ? 'bg-slate-100 text-emerald-900 font-semibold'
                : 'text-slate-600 hover:text-emerald-800 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              <span className="text-xs">🎯</span>
              <span className="truncate">{t('calibrateInterest')}</span>
            </div>
            <span className="text-[10px] text-slate-400 group-hover:text-emerald-600">Personal</span>
          </Link>
        )}
      </div>

      {/* 2. Verification & Governance (Admin / Super Admin Only) */}
      {(user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') && (
        <div className="flex flex-col gap-1.5">
          <h3 className="text-[11px] uppercase font-mono font-bold tracking-wider text-slate-400 px-3">
            {t('verificationSources')}
          </h3>
          <div className="flex flex-col gap-1">
            <Link
              href="/admin/sources"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all group"
            >
              <div className="flex items-center gap-2.5">
                <Database className="w-4 h-4 text-slate-500 group-hover:text-emerald-700 transition-colors" />
                <span>{t('newsSourcesHealth')}</span>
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
                PRO
              </span>
            </Link>

            <Link
              href="/admin"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all"
            >
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Control Console</span>
              </div>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-slate-900 text-white">
                ADMIN
              </span>
            </Link>
          </div>
        </div>
      )}
    </aside>
  );
}
