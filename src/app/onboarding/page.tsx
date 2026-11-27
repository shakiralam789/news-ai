'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, InterestCategory } from '../../lib/api';
import { useAuth } from '../../providers/auth-context';
import { Compass, Check, ArrowRight, ArrowLeft, Sparkles, Sliders, CheckCircle2, Trophy, Laptop, TrendingUp, X } from 'lucide-react';

function OnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect');
  const { user, isLoading: isAuthLoading } = useAuth();
  const [categories, setCategories] = useState<InterestCategory[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [profession, setProfession] = useState('Software Engineer');
  const [depth, setDepth] = useState<'BRIEF' | 'STANDARD' | 'DEEP'>('STANDARD');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Auth Guard: Redirect unauthenticated users immediately to sign in
  useEffect(() => {
    if (!isAuthLoading && !user) {
      const returnTarget = redirectUrl
        ? `/onboarding?redirect=${encodeURIComponent(redirectUrl)}`
        : '/onboarding';
      router.replace(`/login?redirect=${encodeURIComponent(returnTarget)}`);
    }
  }, [user, isAuthLoading, redirectUrl, router]);

  useEffect(() => {
    async function loadData() {
      if (!user) return;
      setIsLoading(true);
      try {
        const [categoriesData, myInterests, myProfile, myPrefs] = await Promise.all([
          api.get<InterestCategory[]>('/interests/categories'),
          api.get<any[]>('/users/me/interests').catch(() => []),
          api.get<any>('/users/me/profile').catch(() => null),
          api.get<any>('/users/me/preferences').catch(() => null),
        ]);

        setCategories(categoriesData);

        // 1. Check if user already has saved interests in database
        if (myInterests && Array.isArray(myInterests) && myInterests.length > 0) {
          const dbIds = myInterests
            .map((ui: any) => ui.categoryId || ui.category?.id)
            .filter(Boolean);
          setSelectedIds(dbIds);
          if (typeof window !== 'undefined') {
            localStorage.setItem('bir_selected_interests', JSON.stringify(dbIds));
          }
        } else {
          // 2. Check localStorage cache
          let cachedIds: string[] = [];
          if (typeof window !== 'undefined') {
            try {
              const raw = localStorage.getItem('bir_selected_interests');
              if (raw) cachedIds = JSON.parse(raw);
            } catch {}
          }

          if (cachedIds && cachedIds.length > 0) {
            setSelectedIds(cachedIds);
          } else {
            // 3. Initial default: Sports, Software, Economy, Banking, Politics
            const defaultSlugs = [
              'sports',
              'software-engineering',
              'economy-inflation',
              'banking-finance',
              'politics-governance',
            ];
            const preselected = categoriesData
              .filter((c) => defaultSlugs.includes(c.slug))
              .map((c) => c.id);
            setSelectedIds(preselected);
          }
        }

        // Restore profession and analysis depth
        if (myProfile?.profile?.profession) {
          setProfession(myProfile.profile.profession);
        }
        if (myPrefs?.analysisDepth) {
          setDepth(myPrefs.analysisDepth);
        }
      } catch (err) {
        console.error('Failed to load calibration data', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, [user]);

  const toggleCategory = (id: string) => {
    let updated: string[];
    if (selectedIds.includes(id)) {
      updated = selectedIds.filter((item) => item !== id);
    } else {
      updated = [...selectedIds, id];
    }
    setSelectedIds(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bir_selected_interests', JSON.stringify(updated));
    }
  };

  const isPresetActive = (preset: 'sports' | 'tech' | 'macro' | 'all') => {
    if (categories.length === 0 || selectedIds.length === 0) return false;
    let targetSlugs: string[] = [];
    if (preset === 'sports') targetSlugs = ['sports'];
    else if (preset === 'tech') targetSlugs = ['software-engineering', 'ai-automation', 'tech-startups', 'jobs-recruitment'];
    else if (preset === 'macro') targetSlugs = ['economy-inflation', 'banking-finance', 'forex-remittance', 'energy-fuel', 'imports-exports'];
    else if (preset === 'all') return selectedIds.length === categories.length && categories.length > 0;

    const targetIds = categories.filter((c) => targetSlugs.includes(c.slug)).map((c) => c.id);
    if (targetIds.length === 0 || selectedIds.length !== targetIds.length) return false;
    return targetIds.every((id) => selectedIds.includes(id));
  };

  const handleSelectPreset = (preset: string) => {
    let ids: string[] = [];
    if (preset === 'clear') {
      ids = [];
    } else if (preset === 'tech') {
      ids = categories
        .filter((c) =>
          ['software-engineering', 'ai-automation', 'tech-startups', 'jobs-recruitment'].includes(
            c.slug,
          ),
        )
        .map((c) => c.id);
    } else if (preset === 'macro') {
      ids = categories
        .filter((c) =>
          [
            'economy-inflation',
            'banking-finance',
            'forex-remittance',
            'energy-fuel',
            'imports-exports',
          ].includes(c.slug),
        )
        .map((c) => c.id);
    } else if (preset === 'sports') {
      ids = categories
        .filter((c) => ['sports'].includes(c.slug))
        .map((c) => c.id);
    } else if (preset === 'all') {
      ids = categories.map((c) => c.id);
    }

    setSelectedIds(ids);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bir_selected_interests', JSON.stringify(ids));
      const selectedCats = categories.filter((c) => ids.includes(c.id));
      const slugs = selectedCats.map((c) => c.slug);
      localStorage.setItem('bir_selected_slugs', JSON.stringify(slugs));
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSavedNotice(null);

    // Save synchronously to localStorage first
    if (typeof window !== 'undefined') {
      localStorage.setItem('bir_selected_interests', JSON.stringify(selectedIds));
      const selectedCats = categories.filter((c) => selectedIds.includes(c.id));
      const slugs = selectedCats.map((c) => c.slug);
      localStorage.setItem('bir_selected_slugs', JSON.stringify(slugs));
    }

    try {
      if (user) {
        await api.put('/users/me/interests', { categoryIds: selectedIds });
        await api.patch('/users/me/profile', { profession });
        await api.patch('/users/me/preferences', { analysisDepth: depth });
      }
      setSavedNotice('Calibration saved! Launching Radar...');
      setTimeout(() => {
        if (redirectUrl && redirectUrl.startsWith('/')) {
          router.push(redirectUrl);
        } else {
          router.push('/');
        }
      }, 500);
    } catch (err) {
      console.error('Failed to save preferences to server', err);
      if (redirectUrl && redirectUrl.startsWith('/')) {
        router.push(redirectUrl);
      } else {
        router.push('/');
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (isAuthLoading || !user) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center animate-pulse">
          <Compass className="w-5 h-5 text-emerald-600 animate-spin" />
        </div>
        <p className="text-xs font-mono text-slate-500">Authenticating Radar access...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col justify-between py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto w-full">
        {/* Top Navigation */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-emerald-700 border border-slate-200 text-xs font-bold transition-all shadow-2xs group"
          >
            <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to Feed</span>
          </Link>
          <span className="text-[11px] font-mono text-slate-400 font-medium">
            Calibration Settings
          </span>
        </div>

        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono font-bold mb-3">
            <Compass className="w-4 h-4 animate-spin text-emerald-600" />
            <span>RADAR CALIBRATION</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 mb-2">
            Calibrate Your <span className="text-emerald-700">Bangladesh Intelligence Radar</span>
          </h1>
          <p className="text-sm text-slate-600 max-w-xl mx-auto">
            Choose what you care about. Our AI synthesizes news from 12 national sources into clear answers for your profession and investments.
          </p>
        </div>

        {/* Feedback Alert */}
        {savedNotice && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2 shadow-2xs animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{savedNotice}</span>
          </div>
        )}

        {/* Quick Presets */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <Sliders className="w-4 h-4 text-emerald-600" />
            <span>Quick focus profiles:</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelectPreset('sports')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                isPresetActive('sports')
                  ? 'bg-emerald-600 text-white font-bold shadow-2xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold border border-slate-200'
              }`}
            >
              <Trophy className={`w-3.5 h-3.5 ${isPresetActive('sports') ? 'text-white' : 'text-amber-500'}`} />
              <span>Sports & Athletics</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset('tech')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                isPresetActive('tech')
                  ? 'bg-emerald-600 text-white font-bold shadow-2xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold border border-slate-200'
              }`}
            >
              <Laptop className={`w-3.5 h-3.5 ${isPresetActive('tech') ? 'text-white' : 'text-slate-500'}`} />
              <span>Tech & AI Engineering</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset('macro')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                isPresetActive('macro')
                  ? 'bg-emerald-600 text-white font-bold shadow-2xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold border border-slate-200'
              }`}
            >
              <TrendingUp className={`w-3.5 h-3.5 ${isPresetActive('macro') ? 'text-white' : 'text-slate-500'}`} />
              <span>Macro Economy & Forex</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset('all')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                isPresetActive('all')
                  ? 'bg-emerald-600 text-white font-bold shadow-2xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold border border-slate-200'
              }`}
            >
              <span>🌐 All ({categories.length || 0})</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset('clear')}
              disabled={selectedIds.length === 0}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                selectedIds.length === 0
                  ? 'bg-slate-100 text-slate-400 border border-slate-200/80 cursor-not-allowed opacity-60'
                  : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 shadow-2xs'
              }`}
              title="Clear all selected sectors"
            >
              <X className="w-3.5 h-3.5 text-rose-600" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* Interest Categories Grid */}
        <div className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">
              Select Interest Sectors ({selectedIds.length} of {categories.length} selected)
            </h2>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {[...Array(9)].map((_, i) => (
                <div key={i} className="h-20 rounded-xl bg-white border border-slate-200 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {categories.map((cat) => {
                const isSelected = selectedIds.includes(cat.id);
                return (
                  <div
                    key={cat.id}
                    onClick={() => toggleCategory(cat.id)}
                    className={`cursor-pointer p-4 rounded-xl border transition-all select-none flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'bg-emerald-50/70 border-emerald-400 shadow-xs ring-1 ring-emerald-500/20'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="text-2xl shrink-0">{cat.icon || '📌'}</span>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold text-slate-900 truncate">{cat.nameEn}</span>
                        <span className="text-xs text-slate-500 font-serif truncate">{cat.nameBn}</span>
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                        isSelected
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* User Role & Depth Customization */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs mb-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 font-mono mb-2">
              Your Professional Role
            </label>
            <p className="text-xs text-slate-500 mb-2">
              Personalizes the &quot;How it affects me&quot; section of each intelligence dossier:
            </p>
            <select
              value={profession}
              onChange={(e) => setProfession(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-600"
            >
              <option value="Software Engineer">Software Engineer / Tech Lead</option>
              <option value="Startup Founder">Startup Founder / Entrepreneur</option>
              <option value="Business Owner / Exporter">Business Owner / Exporter</option>
              <option value="Financial & Investment Analyst">Financial & Investment Analyst</option>
              <option value="Policy & Government Researcher">Policy & Government Researcher</option>
              <option value="Sports Journalist / Analyst">Sports Journalist / Analyst</option>
              <option value="University Student">University Student / Job Seeker</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 font-mono mb-2">
              Default Analysis Depth
            </label>
            <p className="text-xs text-slate-500 mb-2">
              Choose how deep you want the AI intelligence dossier to be:
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(['BRIEF', 'STANDARD', 'DEEP'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDepth(d)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                    depth === d
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Submit & Go to Radar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-slate-200">
          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200 text-xs font-bold transition-all shadow-2xs group"
            >
              <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 group-hover:-translate-x-0.5 transition-transform" />
              <span>Back to Feed</span>
            </Link>
            <span className="text-xs text-slate-500 font-medium hidden md:inline">
              You can modify these channels anytime in settings.
            </span>
          </div>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-bold text-xs tracking-wider uppercase transition-all shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <span>{isSaving ? 'Saving Calibration...' : 'Save & Launch Intelligence Radar'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fafc] flex items-center justify-center text-xs font-mono text-slate-400">Loading Calibration...</div>}>
      <OnboardingContent />
    </Suspense>
  );
}
