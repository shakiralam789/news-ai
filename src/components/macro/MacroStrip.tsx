'use client';

import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Activity, Percent, Fuel, BarChart3, ExternalLink } from 'lucide-react';
import { api } from '../../lib/api';
import { useLanguage } from '../../providers/language-context';

interface DynamicIndicator {
  slug: string;
  name: string;
  nameBn?: string;
  unit: string;
  category: string;
  source: string;
  sourceUrl?: string;
  currentValue: number;
  displayValue: string;
  changeText: string;
  isUp: boolean;
  trend: 'good' | 'warning' | 'neutral';
  referencePeriod: string;
  note: string;
}

export function MacroStrip() {
  const { lang, t } = useLanguage();
  const [indicators, setIndicators] = useState<DynamicIndicator[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadIndicators() {
      try {
        const res = await api.get<{ data: DynamicIndicator[] }>('/indicators');
        if (isMounted && res.data && res.data.length > 0) {
          setIndicators(res.data);
        }
      } catch (err) {
        console.error('Failed to load dynamic indicators, using fallback', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    loadIndicators();
    return () => {
      isMounted = false;
    };
  }, []);

  const getIcon = (category: string) => {
    switch (category) {
      case 'forex':
        return DollarSign;
      case 'banking':
        return Activity;
      case 'inflation':
        return Percent;
      case 'remittance':
        return TrendingUp;
      case 'energy':
        return Fuel;
      default:
        return BarChart3;
    }
  };

  return (
    <div className="w-full bg-white border-b border-slate-200 px-4 py-2.5 overflow-x-auto no-scrollbar shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-6 min-w-max text-xs">
        <div className="flex items-center gap-2 pr-4 border-r border-slate-200 shrink-0">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
          </span>
          <span className="font-bold tracking-wider uppercase text-[11px] text-slate-800 font-mono">
            {t('macroRadar')}
          </span>
        </div>

        <div className="flex items-center gap-8">
          {isLoading && indicators.length === 0 ? (
            <div className="flex items-center gap-6">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-6 w-32 bg-slate-100 rounded-md animate-pulse" />
              ))}
            </div>
          ) : (
            indicators.map((item) => {
              const Icon = getIcon(item.category);
              const displayName = lang === 'bn' && item.nameBn ? item.nameBn : item.name;
              return (
                <a
                  key={item.slug}
                  href={item.sourceUrl || 'https://www.bb.org.bd/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`${t('officialSource')}: ${item.source} (${item.referencePeriod}) - ${t('inspectBulletin')}`}
                  className="flex items-center gap-2 group cursor-pointer hover:bg-slate-50 p-1.5 rounded-lg border border-transparent hover:border-slate-200 transition-all"
                >
                  <div className="p-1.5 rounded-md bg-slate-100 text-slate-600 group-hover:bg-slate-200 group-hover:text-emerald-700 transition-colors">
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-500 text-[11px] font-medium group-hover:text-slate-900 transition-colors flex items-center gap-1">
                        <span>{displayName}</span>
                        <ExternalLink className="w-2.5 h-2.5 text-slate-400 group-hover:text-emerald-600 opacity-60" />
                      </span>
                      <span className="font-bold text-slate-900 font-mono text-xs">{item.displayValue}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span
                        className={`text-[10px] font-mono font-semibold flex items-center gap-0.5 ${
                          item.trend === 'good'
                            ? 'text-emerald-700'
                            : item.trend === 'warning'
                            ? 'text-amber-700'
                            : 'text-sky-700'
                        }`}
                      >
                        {item.isUp ? (
                          <TrendingUp className="w-2.5 h-2.5" />
                        ) : (
                          <TrendingDown className="w-2.5 h-2.5" />
                        )}
                        {item.changeText}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate max-w-[130px]">({item.note})</span>
                    </div>
                  </div>
                </a>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
