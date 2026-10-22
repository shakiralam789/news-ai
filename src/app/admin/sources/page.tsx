'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, NewsSource } from '../../../lib/api';
import { useAuth } from '../../../providers/auth-context';
import {
  ShieldCheck,
  Radio,
  ExternalLink,
  ArrowLeft,
  CheckCircle2,
  RefreshCw,
  AlertTriangle,
  Lock,
  ArrowRight,
  Zap,
  Sparkles,
} from 'lucide-react';

export default function AdminSourcesPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [sources, setSources] = useState<NewsSource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isIngesting, setIsIngesting] = useState(false);
  const [ingestResult, setIngestResult] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadSources = async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await api.get<NewsSource[]>('/admin/sources');
      setSources(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load news sources. Ensure backend is running and you have admin role.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthLoading && user?.role === 'ADMIN') {
      loadSources();
    }
  }, [user, isAuthLoading]);

  // Handle Dynamic Live Ingestion
  const handleTriggerIngestion = async () => {
    setIsIngesting(true);
    setIngestResult(null);
    setError('');
    try {
      const res = await api.post<{
        success: boolean;
        sourcesChecked: number;
        newArticlesIngested: number;
        totalArticles: number;
      }>('/admin/sources/ingest');

      setIngestResult(
        `🎉 Live Crawl Complete: ${res.newArticlesIngested} new live articles ingested from ${res.sourcesChecked} sources! Total live articles in database: ${res.totalArticles}`,
      );
      await loadSources();
    } catch (err: any) {
      setError(err.message || 'Live ingestion failed');
    } finally {
      setIsIngesting(false);
    }
  };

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
            News source registry and live crawler triggers require an authenticated administrator account verified by the backend API.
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

  const toggleSource = async (id: string, currentEnabled: boolean) => {
    try {
      await api.patch(`/admin/sources/${id}`, { isEnabled: !currentEnabled });
      setSources(
        sources.map((s) => (s.id === id ? { ...s, isEnabled: !currentEnabled } : s)),
      );
    } catch (err: any) {
      alert('Failed to update source: ' + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Navigation back & actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <Link
            href="/"
            className="flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-emerald-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Intelligence Radar</span>
          </Link>

          <div className="flex items-center gap-3">
            <button
              onClick={handleTriggerIngestion}
              disabled={isIngesting}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm shadow-emerald-600/20 disabled:opacity-50"
            >
              <Zap className={`w-4 h-4 ${isIngesting ? 'animate-bounce' : ''}`} />
              <span>{isIngesting ? 'Crawling & Analyzing Live RSS Feeds...' : 'Fetch & Ingest Live Feeds Now'}</span>
            </button>

            <button
              onClick={loadSources}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Title */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono font-bold mb-2">
            <Radio className="w-3.5 h-3.5 animate-pulse text-emerald-600" />
            <span>DYNAMIC SOURCE REGISTRY & CRAWLER</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            Bangladesh News & Intelligence Ingestion
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Real-time RSS ingestion from The Business Standard, Prothom Alo, Dhaka Tribune, and The Daily Star.
          </p>
        </div>

        {/* Dynamic Ingest Result Banner */}
        {ingestResult && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-3 shadow-2xs animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
            <span className="font-semibold leading-relaxed">{ingestResult}</span>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2 shadow-2xs">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Source Cards */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-44 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sources.map((src) => {
              const isHighRating = src.reliabilityRating >= 80;
              return (
                <div
                  key={src.id}
                  className="p-6 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between hover:border-slate-300 transition-all shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-extrabold text-slate-900 text-base">{src.name}</h3>
                          <a
                            href={`https://${src.domain}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-400 hover:text-emerald-700"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                        <span className="text-xs text-slate-500 font-mono">{src.domain}</span>
                      </div>

                      {/* Reliability score badge */}
                      <div
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-bold ${
                          isHighRating
                            ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                            : 'bg-amber-50 border border-amber-200 text-amber-800'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{src.reliabilityRating}%</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed mb-3">
                      {src.reliabilityNotes || 'Standard news source with active editorial verification.'}
                    </p>

                    {/* Feed URL badge */}
                    {src.feedUrl && (
                      <div className="mb-3 p-2 rounded-lg bg-slate-50 border border-slate-100 text-[11px] font-mono text-slate-600 truncate">
                        <span className="text-slate-400 mr-1.5 font-bold">FEED:</span>
                        <span>{src.feedUrl}</span>
                      </div>
                    )}

                    {/* Meta info */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-mono font-semibold text-slate-700 uppercase">
                        {src.category}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-mono font-semibold text-slate-700 uppercase">
                        {src.language.toUpperCase()}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-mono font-semibold text-slate-700">
                        {src.ingestionMethod}
                      </span>
                    </div>

                    {/* Topic coverage */}
                    <div className="flex flex-wrap gap-1 mb-4">
                      {src.topicCoverage?.map((topic, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-100 text-[10px] font-mono font-medium"
                        >
                          #{topic}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Bar: Status & Toggle */}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                    <div className="flex items-center gap-2 text-slate-600 font-medium">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          src.isEnabled ? 'bg-emerald-600 radar-live-dot' : 'bg-slate-300'
                        }`}
                      />
                      <span>{src.isEnabled ? 'Ingestion Active' : 'Paused'}</span>
                    </div>

                    {user?.role === 'ADMIN' && (
                      <button
                        onClick={() => toggleSource(src.id, src.isEnabled)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                          src.isEnabled
                            ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        {src.isEnabled ? 'Disable' : 'Enable'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
