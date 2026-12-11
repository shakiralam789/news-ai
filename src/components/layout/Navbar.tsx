import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Radio,
  Globe,
  Shield,
  ShieldCheck,
  User,
  LogOut,
  Settings,
  Bookmark,
  CheckCircle2,
  X,
  Loader2,
  ArrowRight,
  Menu,
  Sliders,
  Compass,
  Trophy,
  Zap,
  TrendingUp,
  Layers,
  BrainCircuit,
  Briefcase,
  Mic,
} from 'lucide-react';
import { useAuth } from '../../providers/auth-context';
import { api, InterestCategory, resolveMediaUrl } from '../../lib/api';
import { useLanguage } from '../../providers/language-context';
import { useSpeechRecognition } from '../../hooks/use-speech-recognition';

export function Navbar({
  lang: propLang,
  onToggleLang: propOnToggleLang,
  searchQuery: externalSearchQuery,
  onSearch,
  onSelectArticle,
}: {
  lang?: 'en' | 'bn';
  onToggleLang?: () => void;
  searchQuery?: string;
  /** `fromVoice` is true when the query was spoken; its results are then read aloud when opened. */
  onSearch?: (query: string, options?: { fromVoice?: boolean }) => void;
  onSelectArticle?: (item: any) => void;
}) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { lang: globalLang, toggleLang: globalToggleLang, t } = useLanguage();
  const lang = propLang || globalLang;
  const onToggleLang = propOnToggleLang || globalToggleLang;
  const [showDropdown, setShowDropdown] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [categories, setCategories] = useState<InterestCategory[]>([]);
  const [searchQuery, setSearchQuery] = useState(externalSearchQuery || '');
  const [quickResults, setQuickResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showQuickResults, setShowQuickResults] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Load categories for mobile drawer
  useEffect(() => {
    api.get<InterestCategory[]>('/interests/categories')
      .then((data) => setCategories(data || []))
      .catch(() => {});
  }, []);

  // Sync external search query if provided
  useEffect(() => {
    if (externalSearchQuery !== undefined) {
      setSearchQuery(externalSearchQuery);
    }
  }, [externalSearchQuery]);

  // Global ⌘K / Ctrl+K keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
      if (e.key === 'Escape') {
        setShowQuickResults(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close quick results dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowQuickResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced live search preview for quick dropdown
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setQuickResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await api.get<{ data: any[] }>(
          `/articles?search=${encodeURIComponent(q)}&limit=4&lang=${encodeURIComponent(lang)}`,
        );
        if (res?.data) {
          setQuickResults(res.data);
        }
      } catch (err) {
        console.error('Quick search error', err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery, lang]);

  const runSearch = (query: string, fromVoice = false) => {
    setShowQuickResults(false);
    const q = query.trim();
    if (onSearch) {
      onSearch(q, { fromVoice });
    } else {
      router.push(`/?search=${encodeURIComponent(q)}${fromVoice && q ? '&listen=1' : ''}`);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    runSearch(searchQuery);
  };

  // Voice search: speak in the selected article language; searching starts when you stop
  // talking. Articles opened from these results are then read aloud automatically.
  const voiceSearch = useSpeechRecognition({
    lang,
    onFinal: (text) => {
      setSearchQuery(text);
      runSearch(text, true);
    },
  });

  const handleClear = () => {
    setSearchQuery('');
    setQuickResults([]);
    setShowQuickResults(false);
    if (onSearch) {
      onSearch('');
    }
  };

  const handleSelectArticle = (item: any) => {
    setShowQuickResults(false);
    if (onSelectArticle) {
      onSelectArticle(item);
    } else {
      router.push(`/?article=${item.id}`);
    }
  };

  return (
    <header className="sticky top-0 z-50 nav-blur">
      <div className="w-full max-w-[1920px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2 sm:gap-4">
          {/* Logo & Radar status */}
          <div className={`items-center gap-2.5 sm:gap-3 shrink-0 ${isMobileSearchOpen ? 'hidden sm:flex' : 'flex'}`}>
            <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-900 flex items-center justify-center shadow-md group-hover:bg-emerald-700 transition-colors">
                <Radio className="w-4 h-4 sm:w-5 sm:h-5 text-white animate-pulse" />
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="font-extrabold text-sm sm:text-base tracking-tight text-slate-900 flex items-center gap-1.5">
                  BANGLADESH <span className="text-emerald-700">RADAR</span>
                </span>
                <span className="hidden sm:inline text-[10px] text-slate-500 font-mono tracking-wider uppercase -mt-0.5">
                  {t('brandSubtitle')}
                </span>
              </div>
            </Link>
          </div>

          {/* Functional Search bar */}
          <div
            className={`flex-1 max-w-md lg:max-w-lg xl:max-w-xl relative ${
              isMobileSearchOpen ? 'flex' : 'hidden sm:block'
            }`}
            ref={searchContainerRef}
          >
            <form onSubmit={handleSubmit} className="relative w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder={
                  voiceSearch.listening
                    ? `Listening (${lang === 'bn' ? 'Bangla' : 'English'})... speak now`
                    : 'Search intelligence, sectors, entities, policies...'
                }
                value={voiceSearch.listening ? voiceSearch.transcript : searchQuery}
                onChange={(e) => {
                  voiceSearch.clearError();
                  setSearchQuery(e.target.value);
                  setShowQuickResults(true);
                }}
                onFocus={() => {
                  if (searchQuery.trim().length >= 2) setShowQuickResults(true);
                }}
                className="w-full pl-9 pr-20 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 transition-all font-sans"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {searchQuery && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="p-1 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
                    title="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                {voiceSearch.supported && (
                  <button
                    type="button"
                    onClick={() => (voiceSearch.listening ? voiceSearch.stop() : voiceSearch.start())}
                    className={`p-1 rounded transition-colors cursor-pointer ${
                      voiceSearch.listening
                        ? 'text-white bg-rose-500 animate-pulse'
                        : 'text-slate-400 hover:text-emerald-700 hover:bg-slate-200'
                    }`}
                    title={voiceSearch.listening ? 'Stop listening' : 'Search by voice'}
                    aria-label={voiceSearch.listening ? 'Stop listening' : 'Search by voice'}
                    aria-pressed={voiceSearch.listening}
                  >
                    <Mic className="w-3.5 h-3.5" />
                  </button>
                )}
                {isMobileSearchOpen && (
                  <button
                    type="button"
                    onClick={() => setIsMobileSearchOpen(false)}
                    className="sm:hidden p-1 rounded text-slate-500 hover:text-slate-700 cursor-pointer"
                    aria-label="Close search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => searchInputRef.current?.focus()}
                  className="hidden sm:inline-block text-[10px] text-slate-400 bg-white border border-slate-200 rounded px-1.5 py-0.5 font-mono shadow-xs hover:border-slate-300"
                  title="Press ⌘K or Ctrl+K to search"
                >
                  ⌘K
                </button>
              </div>
            </form>

            {voiceSearch.error && (
              <div
                role="alert"
                className="absolute top-full left-0 right-0 mt-2 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] shadow-sm z-50"
              >
                {voiceSearch.error}
              </div>
            )}

            {/* Quick Live Search Dropdown */}
            {showQuickResults && searchQuery.trim().length >= 2 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[11px] font-mono text-slate-500">
                  <span className="font-bold text-slate-700">{t('liveMatchingReports')}</span>
                  {isSearching ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                  ) : (
                    <span>{quickResults.length} found</span>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {quickResults.length > 0 ? (
                    quickResults.map((item) => (
                      <button
                        type="button"
                        key={item.id}
                        onClick={() => handleSelectArticle(item)}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-emerald-50/70 transition-colors flex flex-col gap-0.5 group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 truncate">
                            {item.source?.name || 'Verified Source'}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(item.publishedAt || item.createdAt).toLocaleDateString('en-US')}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-800 group-hover:text-emerald-900 line-clamp-1">
                          {((item.language === 'bn') || /[\u0980-\u09FF]/.test(item.title))
                            ? (lang === 'en' ? (item.titleEn || item.title) : item.title)
                            : (lang === 'bn' ? (item.titleBn || item.title) : item.title)}
                        </p>
                      </button>
                    ))
                  ) : !isSearching ? (
                    <div className="px-4 py-4 text-center text-xs text-slate-500">
                      No matching news found for &ldquo;{searchQuery}&rdquo;
                    </div>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => handleSubmit()}
                  className="w-full px-3.5 py-2 bg-slate-50 hover:bg-emerald-600 hover:text-white transition-colors text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 border-t border-slate-200 cursor-pointer"
                >
                  <span>{t('pressEnterToView')} &ldquo;{searchQuery}&rdquo;</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Mobile Search Icon (shown when search bar is hidden on mobile) */}
          {!isMobileSearchOpen && (
            <button
              type="button"
              onClick={() => {
                setIsMobileSearchOpen(true);
                setTimeout(() => mobileSearchInputRef.current?.focus(), 50);
              }}
              className="sm:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              aria-label="Open search"
            >
              <Search className="w-5 h-5" />
            </button>
          )}

          {/* Actions & Profile */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            {/* Articles Language Switcher */}
            <div
              className="flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200 shadow-2xs"
              title="Articles Translation Language"
            >
              <span className="flex items-center gap-1.5 pl-2.5 pr-1.5 text-[11px] font-mono font-bold text-slate-500 uppercase tracking-wider select-none">
                <Globe className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Articles:</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  if (lang !== 'bn' && onToggleLang) onToggleLang();
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  lang === 'bn'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
                title="বাংলা সংবাদ / Bengali Articles"
              >
                বাং
              </button>
              <button
                type="button"
                onClick={() => {
                  if (lang !== 'en' && onToggleLang) onToggleLang();
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  lang === 'en'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
                title="English Articles"
              >
                EN
              </button>
            </div>

            {/* Admin Badges */}
            {user?.role === 'ADMIN' && (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/admin/interests"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold hover:bg-emerald-100 transition-colors"
                >
                  <span className="text-xs">⚡</span>
                  <span>{t('interests')}</span>
                </Link>
                <Link
                  href="/admin/sources"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold hover:bg-amber-100 transition-colors"
                >
                  <Shield className="w-3.5 h-3.5 text-amber-700" />
                  <span>{t('sources')}</span>
                </Link>
              </div>
            )}

            {/* Auth status */}
            {user ? (
              <div className="hidden sm:flex items-center gap-2">

                <div className="relative">
                  <button
                    onClick={() => setShowDropdown(!showDropdown)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 text-xs text-slate-800 transition-colors shadow-xs"
                  >
                    <div className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[10px] overflow-hidden shrink-0">
                      {user.profile?.avatarUrl ? (
                        <img
                          src={resolveMediaUrl(user.profile.avatarUrl)}
                          alt={user.name || 'User'}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        user.name ? user.name[0].toUpperCase() : 'U'
                      )}
                    </div>
                    <span className="font-semibold max-w-[120px] truncate">{user.name || user.email}</span>
                  </button>

                  {showDropdown && (
                    <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-slate-200 shadow-xl py-1.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-100">
                      <div className="px-3.5 py-2.5 border-b border-slate-100">
                        <p className="font-bold text-slate-900 truncate">{user.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                        <div className="mt-1 flex items-center gap-1 text-[10px] text-emerald-700 font-mono">
                          {user.role === 'ADMIN' ? (
                            <>
                              <ShieldCheck className="w-3 h-3 text-emerald-600" />
                              <span className="font-bold">{t('superAdmin')}</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>{t('verifiedMember')}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <Link
                        href="/saved"
                        onClick={() => setShowDropdown(false)}
                        className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition-colors font-medium"
                      >
                        <Bookmark className="w-3.5 h-3.5 text-emerald-600 fill-emerald-100" />
                        <span>{t('savedDossiers')}</span>
                      </Link>
                      <Link
                        href="/profile"
                        onClick={() => setShowDropdown(false)}
                        className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition-colors font-medium"
                      >
                        <User className="w-3.5 h-3.5 text-slate-500" />
                        <span>{t('myProfileDossier')}</span>
                      </Link>
                      <Link
                        href="/onboarding"
                        onClick={() => setShowDropdown(false)}
                        className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition-colors"
                      >
                        <Settings className="w-3.5 h-3.5 text-slate-400" />
                        <span>{t('calibrateInterest')}</span>
                      </Link>

                      {(user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || user.role === 'EDITOR') && (
                        <>
                          <div className="px-3.5 py-1 text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider border-t border-slate-100 mt-1">
                            {t('adminManagement')}
                          </div>
                          <Link
                            href="/admin"
                            onClick={() => setShowDropdown(false)}
                            className="flex items-center gap-2 px-3.5 py-1.5 text-slate-700 hover:bg-slate-50 transition-colors font-medium text-xs"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{t('adminDashboard')}</span>
                          </Link>
                          {(user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') && (
                            <Link
                              href="/admin/users"
                              onClick={() => setShowDropdown(false)}
                              className="flex items-center gap-2 px-3.5 py-1.5 text-purple-800 hover:bg-purple-50 transition-colors font-medium text-xs"
                            >
                              <span className="text-xs">👥</span>
                              <span>{t('usersDirectory')}</span>
                            </Link>
                          )}
                          {user.role === 'SUPER_ADMIN' && (
                            <Link
                              href="/admin/team"
                              onClick={() => setShowDropdown(false)}
                              className="flex items-center gap-2 px-3.5 py-1.5 text-purple-800 hover:bg-purple-50 transition-colors font-medium text-xs"
                            >
                              <Shield className="w-3.5 h-3.5 text-purple-600" />
                              <span>Team & Permissions</span>
                            </Link>
                          )}
                          <Link
                            href="/admin/interests"
                            onClick={() => setShowDropdown(false)}
                            className="flex items-center gap-2 px-3.5 py-1.5 text-emerald-800 hover:bg-emerald-50 transition-colors font-medium text-xs"
                          >
                            <span className="text-xs">⚡</span>
                            <span>{t('manageInterests')}</span>
                          </Link>
                          <Link
                            href="/admin/sources"
                            onClick={() => setShowDropdown(false)}
                            className="flex items-center gap-2 px-3.5 py-1.5 text-amber-800 hover:bg-amber-50 transition-colors font-medium text-xs"
                          >
                            <Shield className="w-3.5 h-3.5 text-amber-700" />
                            <span>{t('newsSourcesHealth')}</span>
                          </Link>
                        </>
                      )}
                      <button
                        onClick={() => {
                          logout();
                          setShowDropdown(false);
                        }}
                        className="w-full flex items-center gap-2 px-3.5 py-2 text-rose-600 hover:bg-rose-50 transition-colors text-left font-medium border-t border-slate-100 mt-1"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>{t('signOut')}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/login"
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 font-semibold transition-colors"
                >
                  {t('signIn')}
                </Link>
                <Link
                  href="/register"
                  className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-sm shadow-emerald-600/20"
                >
                  {t('getIntelligence')}
                </Link>
              </div>
            )}

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="sm:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* ── Mobile Slide-out Drawer ── */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 sm:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          {/* Drawer panel */}
          <div className="fixed top-0 left-0 bottom-0 w-[84vw] max-w-xs bg-white shadow-2xl z-50 flex flex-col overflow-y-auto animate-in slide-in-from-left duration-200">
            {/* Drawer header */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-slate-900 flex items-center justify-center">
                  <Radio className="w-4 h-4 text-white animate-pulse" />
                </div>
                <span className="font-extrabold text-sm text-slate-900">
                  BANGLADESH <span className="text-emerald-700">RADAR</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer body */}
            <div className="flex-1 px-3 py-4 flex flex-col gap-5">
              {/* Intelligence Feeds */}
              <div className="flex flex-col gap-1">
                <p className="text-[10px] uppercase font-mono font-bold tracking-wider text-slate-400 px-2 mb-1">
                  Intelligence Feeds
                </p>
                {[
                  { slug: 'all', label: 'For you', Icon: Compass },
                  { slug: 'sports', label: 'Sports & Athletics', Icon: Trophy },
                  { slug: 'politics-governance', label: 'National & Politics', Icon: Zap },
                  { slug: 'economy-inflation', label: 'Macro & Inflation', Icon: TrendingUp },
                  { slug: 'banking-finance', label: 'Banking & Forex', Icon: Layers },
                  { slug: 'software-engineering', label: 'Software & Web Dev', Icon: BrainCircuit },
                  { slug: 'jobs-recruitment', label: 'Jobs & Opportunities', Icon: Briefcase },
                ].map(({ slug, label, Icon }) => (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      router.push(slug === 'all' ? '/' : `/?topic=${slug}`);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors text-left"
                  >
                    <Icon className="w-4 h-4 text-slate-500 shrink-0" />
                    <span>{label}</span>
                  </button>
                ))}
                {/* Dynamic DB categories */}
                {categories.slice(0, 6).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      router.push(`/?topic=${c.slug}`);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors text-left"
                  >
                    <span className="text-base w-4 text-center">{c.icon || '📌'}</span>
                    <span>{c.nameEn || c.nameBn}</span>
                  </button>
                ))}
              </div>

              {/* Manage Interests */}
              <div className="border-t border-slate-200 pt-4 flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
                    router.push(isAdmin ? '/admin/interests' : '/onboarding');
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors text-left"
                >
                  <Sliders className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Manage Interests</span>
                </button>
              </div>

              {/* Saved Dossiers (logged-in users) */}
              {user && (
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      router.push('/saved');
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors text-left"
                  >
                    <Bookmark className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Saved Dossiers</span>
                  </button>
                </div>
              )}

              {/* Admin tools */}
              {(user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' || user?.role === 'EDITOR') && (
                <div className="flex flex-col gap-1">
                  <p className="text-[10px] uppercase font-mono font-bold tracking-wider text-slate-400 px-2 mb-1">
                    Admin
                  </p>
                  <button
                    type="button"
                    onClick={() => { setIsMobileMenuOpen(false); router.push('/admin'); }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors text-left"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Admin Dashboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsMobileMenuOpen(false); router.push('/admin/sources'); }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors text-left"
                  >
                    <Shield className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>News Sources</span>
                  </button>
                </div>
              )}
            </div>

            {/* Drawer footer — Auth */}
            <div className="border-t border-slate-100 px-3 py-3 shrink-0">
              {user ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2.5 px-2 py-1.5">
                    <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[11px] shrink-0 overflow-hidden">
                      {user.profile?.avatarUrl ? (
                        <img
                          src={resolveMediaUrl(user.profile.avatarUrl)}
                          alt={user.name || 'User'}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        user.name ? user.name[0].toUpperCase() : 'U'
                      )}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-semibold text-slate-900 truncate">{user.name}</span>
                      <span className="text-[10px] text-slate-500 truncate">{user.email}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => { logout(); setIsMobileMenuOpen(false); }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors text-left"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link
                    href="/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-full px-3 py-2.5 rounded-lg text-xs font-semibold text-center text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-full px-3 py-2.5 rounded-lg text-xs font-bold text-center bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-sm"
                  >
                    Get Intelligence
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
