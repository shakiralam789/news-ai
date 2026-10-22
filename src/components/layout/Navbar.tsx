'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Search, Radio, Globe, Shield, ShieldCheck, User, LogOut, Settings, Bookmark, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../providers/auth-context';

export function Navbar({
  lang,
  onToggleLang,
}: {
  lang: 'en' | 'bn';
  onToggleLang: () => void;
}) {
  const { user, logout } = useAuth();
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <header className="sticky top-0 z-50 nav-blur">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo & Radar status */}
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center shadow-md group-hover:bg-emerald-700 transition-colors">
                <Radio className="w-5 h-5 text-white animate-pulse" />
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-base tracking-tight text-slate-900 flex items-center gap-1.5">
                  BANGLADESH <span className="text-emerald-700">RADAR</span>
                </span>
                <span className="text-[10px] text-slate-500 font-mono tracking-wider uppercase -mt-0.5">
                  Intelligence & Prediction Platform
                </span>
              </div>
            </Link>

            {/* Live API & Ingestion Health Badge */}
            <div className="hidden lg:flex items-center gap-2 ml-4 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-600 radar-live-dot" />
              <span>LIVE API • 10 SOURCES MONITORED</span>
            </div>
          </div>

          {/* Search bar */}
          <div className="flex-1 max-w-md hidden md:block">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={lang === 'en' ? 'Search intelligence, sectors, entities, policies...' : 'অনুসন্ধান করুন নীতি, প্রতিষ্ঠান, খাত, পূর্বাভাস...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 transition-all font-sans"
              />
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 bg-white border border-slate-200 rounded px-1.5 py-0.5 font-mono shadow-xs">
                ⌘K
              </span>
            </div>
          </div>

          {/* Actions & Profile */}
          <div className="flex items-center gap-3">
            {/* Language switch */}
            <button
              onClick={onToggleLang}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors shadow-xs"
              title="Toggle Language"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-700" />
              <span>{lang === 'en' ? 'বাংলা' : 'English'}</span>
            </button>

            {/* Admin Badges */}
            {user?.role === 'ADMIN' && (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/admin/interests"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold hover:bg-emerald-100 transition-colors"
                >
                  <span className="text-xs">⚡</span>
                  <span>Interests</span>
                </Link>
                <Link
                  href="/admin/sources"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold hover:bg-amber-100 transition-colors"
                >
                  <Shield className="w-3.5 h-3.5 text-amber-700" />
                  <span>Sources</span>
                </Link>
              </div>
            )}

            {/* Auth status */}
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/saved"
                  title="Saved Articles"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50 text-xs font-semibold text-slate-700 hover:text-emerald-800 transition-colors shadow-xs"
                >
                  <Bookmark className="w-3.5 h-3.5 text-emerald-600 fill-emerald-100" />
                  <span className="hidden sm:inline">Saved News</span>
                </Link>

                <div className="relative">
                  <button
                    onClick={() => setShowDropdown(!showDropdown)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 text-xs text-slate-800 transition-colors shadow-xs"
                  >
                    <div className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[10px]">
                      {user.name ? user.name[0].toUpperCase() : 'U'}
                    </div>
                    <span className="font-semibold max-w-[120px] truncate">{user.name || user.email}</span>
                  </button>

                  {showDropdown && (
                    <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-slate-200 shadow-xl py-1.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-100">
                      <div className="px-3.5 py-2.5 border-b border-slate-100">
                        <p className="font-bold text-slate-900 truncate">{user.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                        <div className="mt-1 flex items-center gap-1 text-[10px] text-emerald-700 font-mono">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Role: {user.role}</span>
                        </div>
                      </div>
                      <Link
                        href="/saved"
                        onClick={() => setShowDropdown(false)}
                        className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition-colors font-medium"
                      >
                        <Bookmark className="w-3.5 h-3.5 text-emerald-600 fill-emerald-100" />
                        <span>Saved Articles</span>
                      </Link>
                      <Link
                        href="/profile"
                        onClick={() => setShowDropdown(false)}
                        className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition-colors font-medium"
                      >
                        <User className="w-3.5 h-3.5 text-slate-500" />
                        <span>My Profile Dossier</span>
                      </Link>
                      <Link
                        href="/onboarding"
                        onClick={() => setShowDropdown(false)}
                        className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition-colors"
                      >
                        <Settings className="w-3.5 h-3.5 text-slate-400" />
                        <span>Calibrate Interest Radar</span>
                      </Link>

                      {user.role === 'ADMIN' && (
                        <>
                          <div className="px-3.5 py-1 text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider border-t border-slate-100 mt-1">
                            Admin Management
                          </div>
                          <Link
                            href="/admin"
                            onClick={() => setShowDropdown(false)}
                            className="flex items-center gap-2 px-3.5 py-1.5 text-slate-700 hover:bg-slate-50 transition-colors font-medium text-xs"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Admin Dashboard</span>
                          </Link>
                          <Link
                            href="/admin/users"
                            onClick={() => setShowDropdown(false)}
                            className="flex items-center gap-2 px-3.5 py-1.5 text-purple-800 hover:bg-purple-50 transition-colors font-medium text-xs"
                          >
                            <span className="text-xs">👥</span>
                            <span>Users & Member Directory</span>
                          </Link>
                          <Link
                            href="/admin/interests"
                            onClick={() => setShowDropdown(false)}
                            className="flex items-center gap-2 px-3.5 py-1.5 text-emerald-800 hover:bg-emerald-50 transition-colors font-medium text-xs"
                          >
                            <span className="text-xs">⚡</span>
                            <span>Manage Interest Sectors</span>
                          </Link>
                          <Link
                            href="/admin/sources"
                            onClick={() => setShowDropdown(false)}
                            className="flex items-center gap-2 px-3.5 py-1.5 text-amber-800 hover:bg-amber-50 transition-colors font-medium text-xs"
                          >
                            <Shield className="w-3.5 h-3.5 text-amber-700" />
                            <span>News Sources & Health</span>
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
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 font-semibold transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-sm shadow-emerald-600/20"
                >
                  Get Intelligence
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
