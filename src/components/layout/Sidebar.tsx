'use client';

import React from 'react';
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
} from 'lucide-react';

interface NavItem {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  href?: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

interface SidebarProps {
  lang: 'en' | 'bn';
  activeFilter?: string;
  onSelectFilter?: (slug: string) => void;
}

export function Sidebar({ lang, activeFilter = 'all', onSelectFilter }: SidebarProps) {
  const navigationSections: NavSection[] = [
    {
      title: lang === 'en' ? 'Intelligence Feeds' : 'গোয়েন্দা ও সংবাদ ফিড',
      items: [
        {
          id: 'all',
          name: lang === 'en' ? 'Personalized Radar' : 'ব্যক্তিগত রাডার',
          icon: Compass,
          badge: 'AI',
        },
        {
          id: 'politics-governance',
          name: lang === 'en' ? 'National & Politics' : 'জাতীয় ও রাজনীতি',
          icon: Zap,
        },
        {
          id: 'economy-inflation',
          name: lang === 'en' ? 'Macro & Inflation' : 'অর্থনীতি ও মুদ্রাস্ফীতি',
          icon: TrendingUp,
          badge: '9.8%',
        },
        {
          id: 'banking-finance',
          name: lang === 'en' ? 'Banking & Forex' : 'ব্যাংকিং ও রেমিট্যান্স',
          icon: Layers,
        },
        {
          id: 'software-engineering',
          name: lang === 'en' ? 'Software & Web Dev' : 'সফটওয়্যার ও আইটি',
          icon: BrainCircuit,
          badge: 'Hot',
        },
        {
          id: 'jobs-recruitment',
          name: lang === 'en' ? 'Jobs & Opportunities' : 'চাকরি ও ক্যারিয়ার',
          icon: Briefcase,
        },
      ],
    },
    {
      title: lang === 'en' ? 'Analysis & Predictions' : 'বিশ্লেষণ ও পূর্বাভাস',
      items: [
        {
          id: 'future-radar',
          name: lang === 'en' ? 'Future Prediction Radar' : 'ভবিষ্যতের পূর্বাভাস রাডার',
          icon: Network,
          href: '/#future',
          badge: 'NEW',
        },
        {
          id: 'daily-report',
          name: lang === 'en' ? 'Daily Intelligence Brief' : 'দৈনিক গোয়েন্দা ব্রিফ',
          icon: FileText,
          href: '/#reports',
        },
      ],
    },
    {
      title: lang === 'en' ? 'Verification & Sources' : 'উৎস ও সেটিংস',
      items: [
        {
          id: 'sources',
          name: lang === 'en' ? '10 News Sources (Health)' : '১০টি সংবাদ উৎস ও রেটিং',
          icon: Database,
          href: '/admin/sources',
        },
        {
          id: 'interests',
          name: lang === 'en' ? '22 Interest Categories' : '২২টি পছন্দের বিষয়',
          icon: Sliders,
          href: '/onboarding',
        },
      ],
    },
  ];

  return (
    <aside className="w-64 shrink-0 hidden md:flex flex-col gap-6 py-6 border-r border-slate-200 pr-5">
      {navigationSections.map((section, idx) => (
        <div key={idx} className="flex flex-col gap-1.5">
          <h3 className="text-[11px] uppercase font-mono font-bold tracking-wider text-slate-400 px-3">
            {section.title}
          </h3>
          <div className="flex flex-col gap-1">
            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeFilter === item.id;

              if (item.href) {
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all group"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-slate-500 group-hover:text-emerald-700 transition-colors" />
                      <span>{item.name}</span>
                    </div>
                    {item.badge && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-600 border border-slate-200">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              }

              return (
                <button
                  key={item.id}
                  onClick={() => onSelectFilter?.(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    />
                    <span className="truncate">{item.name}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 ${
                        isActive
                          ? 'bg-emerald-200 text-emerald-900'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Active Verification Callout Box */}
      <div className="mt-auto p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold mb-1.5">
          <AlertCircle className="w-4 h-4" />
          <span>Active Ingestion</span>
        </div>
        <p className="text-[11px] text-slate-600 leading-relaxed font-normal">
          AI cross-references macroeconomic releases from Bangladesh Bank with news flow from 10 verified national publishers.
        </p>
      </div>
    </aside>
  );
}
