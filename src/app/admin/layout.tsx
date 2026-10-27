'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '../../providers/auth-context';
import { api } from '../../lib/api';
import {
  LayoutDashboard,
  Radio,
  Sliders,
  ExternalLink,
  Shield,
  LogOut,
  Zap,
  CheckCircle2,
  Lock,
  ArrowRight,
  RefreshCw,
  Clock,
  Compass,
  Users,
  TrendingUp,
} from 'lucide-react';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading: isAuthLoading, logout } = useAuth();
  const [isIngesting, setIsIngesting] = useState(false);
  const [crawlMessage, setCrawlMessage] = useState<string | null>(null);

  const handleGlobalCrawl = async () => {
    setIsIngesting(true);
    setCrawlMessage(null);
    try {
      const res = await api.post<{
        success: boolean;
        sourcesChecked: number;
        newArticlesIngested: number;
        totalArticles: number;
      }>('/admin/sources/ingest');
      setCrawlMessage(`🎉 Crawl Complete: +${res.newArticlesIngested} articles (${res.totalArticles} total)`);
      setTimeout(() => setCrawlMessage(null), 6000);
    } catch (err: any) {
      setCrawlMessage(`Crawl notice: ${err.message || 'Completed'}`);
      setTimeout(() => setCrawlMessage(null), 5000);
    } finally {
      setIsIngesting(false);
    }
  };

  // Auth Guard: While authenticating and no cached user
  if (isAuthLoading && !user) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center animate-pulse">
            <Shield className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="text-xs font-mono text-slate-500">Authenticating Radar Console...</p>
        </div>
      </div>
    );
  }

  // Auth Guard: Not Logged In or Not Admin
  if (!isAuthLoading && (!user || user.role !== 'ADMIN')) {
    return (
      <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col justify-center items-center px-4 py-12">
        <div className="max-w-md w-full p-8 rounded-2xl bg-white border border-slate-200 shadow-sm text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-black text-slate-900 mb-2">Admin Authentication Required</h1>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            The Bangladesh Intelligence Radar control console requires an administrator account.
          </p>
          <div className="flex flex-col gap-3">
            <Link
              href="/login"
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-bold text-xs tracking-wider uppercase transition-all shadow-sm flex items-center justify-center gap-2"
            >
              <span>Sign In with Admin Account</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/"
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
            >
              Return to Public Radar
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navLinks = [
    {
      name: 'Overview Dashboard',
      href: '/admin',
      icon: LayoutDashboard,
      badge: 'Live',
    },
    {
      name: 'Interest Sectors & Rules',
      href: '/admin/interests',
      icon: Sliders,
      badge: 'Dynamic',
    },
    {
      name: 'Economic Indicators',
      href: '/admin/indicators',
      icon: TrendingUp,
      badge: 'Macro',
    },
    {
      name: 'Users & Members',
      href: '/admin/users',
      icon: Users,
      badge: 'Directory',
    },
    {
      name: 'News Sources & Feeds',
      href: '/admin/sources',
      icon: Radio,
      badge: '12 Active',
    },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex">
      {/* ─── Admin Sidebar (Light Theme) ─────────────────────────────────── */}
      <aside className="w-64 bg-white text-slate-700 flex flex-col shrink-0 border-r border-slate-200 z-30 sticky top-0 h-screen shadow-2xs">
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <Link href="/admin" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black shadow-md shadow-emerald-600/20 group-hover:bg-emerald-700 transition-colors">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-sm text-slate-900 tracking-tight flex items-center gap-1.5">
                <span>RADAR</span>
                <span className="text-emerald-700">ADMIN</span>
              </div>
              <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>INTELLIGENCE CONSOLE</span>
              </div>
            </div>
          </Link>
        </div>

        {/* Navigation Sections */}
        <div className="flex-1 px-3 py-5 flex flex-col gap-6 overflow-y-auto">
          {/* Main Controls */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
              Core Management
            </div>
            <nav className="flex flex-col gap-1">
              {navLinks.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition-all group ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-900 border border-emerald-200/80 font-bold shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon
                        className={`w-4 h-4 transition-colors ${
                          isActive ? 'text-emerald-700' : 'text-slate-400 group-hover:text-emerald-600'
                        }`}
                      />
                      <span>{item.name}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                          isActive
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Quick Trigger Button in Sidebar */}
          <div className="px-3">
            <button
              onClick={handleGlobalCrawl}
              disabled={isIngesting}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 group"
            >
              <Zap
                className={`w-3.5 h-3.5 text-amber-400 group-hover:text-white ${
                  isIngesting ? 'animate-bounce' : ''
                }`}
              />
              <span>{isIngesting ? 'Crawling Feeds...' : 'Fetch Live Feeds'}</span>
            </button>
            {crawlMessage && (
              <p className="text-[10px] text-emerald-700 mt-2 font-mono text-center animate-in fade-in">
                {crawlMessage}
              </p>
            )}
          </div>

          {/* Links Out */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
              Live Platform
            </div>
            <Link
              href="/"
              className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200 transition-all group shadow-2xs"
            >
              <div className="flex items-center gap-2.5">
                <Compass className="w-4 h-4 text-emerald-600" />
                <span>Public Intelligence Radar</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-900" />
            </Link>
          </div>
        </div>

        {/* User Card & Logout */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/70">
          <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                {user?.name ? user.name[0].toUpperCase() : 'A'}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{user?.name || 'Administrator'}</p>
                <p className="text-[10px] text-slate-500 truncate">{user?.email || 'admin@bir.local'}</p>
              </div>
            </div>
            <button
              onClick={() => {
                logout();
                router.push('/login');
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors shrink-0"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ─── Main Content Wrapper ───────────────────────────────────────── */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 text-xs">
            <span className="font-mono text-slate-400">Console:</span>
            <span className="font-bold text-slate-900 capitalize">
              {pathname === '/admin'
                ? 'Overview Dashboard'
                : pathname.replace('/admin/', '').replace(/-/g, ' ')}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-mono font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-ping" />
              <span>12 NEWSPAPERS LIVE</span>
            </div>

            <button
              onClick={handleGlobalCrawl}
              disabled={isIngesting}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs disabled:opacity-50"
            >
              <Zap className={`w-3.5 h-3.5 text-amber-400 ${isIngesting ? 'animate-bounce' : ''}`} />
              <span>{isIngesting ? 'Ingesting...' : 'Live Crawl'}</span>
            </button>

            <Link
              href="/"
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <span>View Site</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </Link>
          </div>
        </header>

        {/* Content Children */}
        <div className="flex-1 p-6 sm:p-8 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
