'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Compass,
  Trophy,
  Zap,
  TrendingUp,
  BrainCircuit,
  Briefcase,
  Layers,
  Sliders,
} from 'lucide-react';
import { api, InterestCategory } from '../../lib/api';
import { useAuth } from '../../providers/auth-context';
import { useLanguage } from '../../providers/language-context';

interface MobileCategoryBarProps {
  activeFilter?: string;
  onSelectFilter?: (slug: string) => void;
  lang?: 'en' | 'bn';
}

export function MobileCategoryBar({
  activeFilter = 'all',
  onSelectFilter,
  lang: propLang,
}: MobileCategoryBarProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { lang: globalLang, t } = useLanguage();
  const lang = propLang || globalLang;
  const [categories, setCategories] = useState<InterestCategory[]>([]);

  const handleSelect = (slug: string) => {
    if (slug === 'all' && !user) {
      router.push(`/login?redirect=${encodeURIComponent('/?filter=for-you')}`);
      return;
    }
    onSelectFilter?.(slug);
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

  const primaryItems = [
    { slug: 'all', label: 'For you', icon: Compass },
    { slug: 'sports', label: 'Sports', icon: Trophy },
    { slug: 'politics-governance', label: 'Politics', icon: Zap },
    { slug: 'economy-inflation', label: 'Economy', icon: TrendingUp },
    { slug: 'banking-finance', label: 'Banking', icon: Layers },
    { slug: 'software-engineering', label: 'Tech & AI', icon: BrainCircuit },
    { slug: 'jobs-recruitment', label: 'Jobs', icon: Briefcase },
  ];

  return (
    <div className="md:hidden w-full -mt-2 mb-2">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-2 px-1 -mx-1 text-xs">
        {primaryItems.map((item) => {
          const isActive = activeFilter === item.slug;
          const IconComponent = item.icon;
          return (
            <button
              key={item.slug}
              type="button"
              onClick={() => handleSelect(item.slug)}
              className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold transition-all cursor-pointer text-xs ${
                isActive
                  ? 'bg-emerald-700 text-white shadow-2xs border border-emerald-700'
                  : 'bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-50 hover:text-slate-900 active:scale-95'
              }`}
            >
              {IconComponent && (
                <IconComponent
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isActive ? 'text-white' : 'text-slate-500'
                  }`}
                />
              )}
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}

        {/* Dynamic DB categories */}
        {categories
          .filter(
            (c) =>
              ![
                'all',
                'sports',
                'politics-governance',
                'economy-inflation',
                'banking-finance',
                'software-engineering',
                'jobs-recruitment',
              ].includes(c.slug),
          )
          .slice(0, 8)
          .map((c) => {
            const isActive = activeFilter === c.slug;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectFilter?.(c.slug)}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold transition-all cursor-pointer text-xs ${
                  isActive
                    ? 'bg-emerald-700 text-white shadow-2xs border border-emerald-700'
                    : 'bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-50 hover:text-slate-900 active:scale-95'
                }`}
              >
                <span className="text-xs shrink-0">{c.icon || '📌'}</span>
                <span className="whitespace-nowrap">
                  {lang === 'en' ? (c.nameEn || c.nameBn) : (c.nameBn || c.nameEn)}
                </span>
              </button>
            );
          })}

        {/* Manage Interests Quick Pill */}
        <Link
          href={user?.role === 'ADMIN' ? '/admin/interests' : '/onboarding'}
          className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full font-bold transition-all text-xs bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 whitespace-nowrap active:scale-95 shadow-2xs"
        >
          <Sliders className="w-3.5 h-3.5 text-emerald-700" />
          <span>{t('manageInterests') || 'Manage Interests'}</span>
        </Link>
      </div>
    </div>
  );
}
