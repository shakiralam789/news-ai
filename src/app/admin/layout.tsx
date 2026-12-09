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
  Cpu,
  Briefcase,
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
        alreadyRunning?: boolean;
      }>('/admin/sources/ingest');
      setCrawlMessage(
        res.alreadyRunning
          ? 'A crawl is already running. New articles will appear when it finishes.'
          : `🎉 Crawl Complete: +${res.newArticlesIngested} articles (${res.totalArticles} total)`,
      );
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

  // Auth Guard: Not Logged In or Not Admin/SuperAdmin
  const isAdminOrSuper = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
  if (!isAuthLoading && (!user || !isAdminOrSuper)) {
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

  const isSuper = user?.role === 'SUPER_ADMIN';
  const userPerms = user?.customRole?.permissions || [];
  const hasPerm = (perm: string) => isSuper || userPerms.includes(perm);

  const navLinks = [
    {
      name: 'Overview Dashboard',
      href: '/admin',
      icon: LayoutDashboard,
      visible: true,
    },
    {
      name: 'AI & Cost Analytics',
      href: '/admin/ai-analytics',
      icon: Cpu,
      badge: 'New',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
      visible: hasPerm('manage_ai'),
    },
    {
      name: 'Interest Sectors',
      href: '/admin/interests',
      icon: Sliders,
      visible: hasPerm('manage_interests'),
    },
    {
      name: 'Roles & Professions',
      href: '/admin/professions',
      icon: Briefcase,
      visible: hasPerm('manage_professions'),
    },
    {
      name: 'Economic Indicators',
      href: '/admin/indicators',
      icon: TrendingUp,
      visible: hasPerm('manage_indicators'),
    },
    {
      name: 'Users & Members',
      href: '/admin/users',
      icon: Users,
      visible: hasPerm('manage_users'),
    },
    {
      name: 'Team & Permissions',
      href: '/admin/team',
      icon: Shield,
      badgeColor: 'bg-purple-50 text-purple-700 border-purple-200/80',
      visible: isSuper,
    },
    {
      name: 'News Sources',
      href: '/admin/sources',
      icon: Radio,
      badge: '12',
      badgeColor: 'bg-slate-100 text-slate-500 border-slate-200/60 font-mono',
      visible: hasPerm('manage_sources'),
    },
  ].filter((item) => item.visible);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex">
      {/* ─── Admin Sidebar (Light Theme) ─────────────────────────────────── */}
      <aside className="w-64 bg-white text-slate-700 flex flex-col shrink-0 border-r border-slate-200/80 z-30 sticky top-0 h-screen shadow-xs">
        {/* Brand Header */}
        <div className="p-4 px-5 border-b border-slate-100 flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold shadow-sm group-hover:bg-emerald-700 transition-colors">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-sm text-slate-900 tracking-tight flex items-center gap-1.5">
                <span>Radar</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                  Admin
                </span>
              </div>
              <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Console Active</span>
              </div>
            </div>
          </Link>
        </div>

        {/* Navigation Sections */}
        <div className="flex-1 px-3 py-4 flex flex-col gap-6 overflow-y-auto">
          {/* Main Controls */}
          <div>
            <div className="px-3 mb-2 text-[11px] font-semibold tracking-wider uppercase text-slate-400">
              Management
            </div>
            <nav className="flex flex-col gap-0.5">
              {navLinks.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all group ${
                      isActive
                        ? 'bg-slate-900 text-white font-medium shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 font-normal'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-600'
                        }`}
                      />
                      <span className="truncate">{item.name}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border shrink-0 ${
                          item.badgeColor || (isActive ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-500 border-slate-200/80')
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

          {/* Quick Action Button */}
          <div className="px-1">
            <button
              onClick={handleGlobalCrawl}
              disabled={isIngesting}
              className="w-full py-2 px-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200/90 text-slate-700 hover:text-slate-900 text-xs font-medium transition-all shadow-2xs flex items-center justify-center gap-2 disabled:opacity-50 group"
            >
              <Zap
                className={`w-3.5 h-3.5 text-amber-500 ${
                  isIngesting ? 'animate-bounce' : 'group-hover:scale-110 transition-transform'
                }`}
              />
              <span>{isIngesting ? 'Ingesting Feeds...' : 'Fetch Live Feeds'}</span>
            </button>
            {crawlMessage && (
              <p className="text-[10px] text-emerald-700 mt-2 font-mono text-center animate-in fade-in">
                {crawlMessage}
              </p>
            )}
          </div>

          {/* Platform Portal */}
          <div>
            <div className="px-3 mb-2 text-[11px] font-semibold tracking-wider uppercase text-slate-400">
              Live Platform
            </div>
            <Link
              href="/"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-normal text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200/70 transition-all group"
            >
              <div className="flex items-center gap-2.5">
                <Compass className="w-4 h-4 text-emerald-600" />
                <span>Public Radar</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-colors" />
            </Link>
          </div>
        </div>

        {/* User Card & Logout */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/50">
          <div className="p-2 rounded-lg bg-white border border-slate-200/80 flex items-center justify-between gap-2.5 shadow-2xs">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-md bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                {user?.name ? user.name[0].toUpperCase() : 'A'}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate leading-tight">{user?.name || 'Administrator'}</p>
                <p className="text-[10px] text-slate-500 truncate font-mono leading-tight">{user?.email || 'admin@bir.local'}</p>
              </div>
            </div>
            <button
              onClick={() => {
                logout();
                router.push('/login');
              }}
              className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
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
