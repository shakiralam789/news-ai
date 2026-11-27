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
  Plus,
  Trash2,
  Edit2,
  X,
  Check,
} from 'lucide-react';

export default function AdminSourcesClient() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [sources, setSources] = useState<NewsSource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isIngesting, setIsIngesting] = useState(false);
  const [ingestResult, setIngestResult] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<NewsSource | null>(null);
  const [formName, setFormName] = useState('');
  const [formDomain, setFormDomain] = useState('');
  const [formFeedUrl, setFormFeedUrl] = useState('');
  const [formLanguage, setFormLanguage] = useState('bn');
  const [formReliability, setFormReliability] = useState(85);
  const [formCategory, setFormCategory] = useState('NEWSPAPER');
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const isAdminOrSuper = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  useEffect(() => {
    if (!isAuthLoading && isAdminOrSuper) {
      loadSources();
    }
  }, [user, isAuthLoading, isAdminOrSuper]);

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

  const toggleSource = async (id: string, currentlyEnabled: boolean) => {
    try {
      await api.patch(`/admin/sources/${id}`, { isEnabled: !currentlyEnabled });
      setSources((prev) =>
        prev.map((s) => (s.id === id ? { ...s, isEnabled: !currentlyEnabled } : s)),
      );
    } catch (err: any) {
      setError(err.message || 'Failed to update source status');
    }
  };

  const openCreateModal = () => {
    setEditingSource(null);
    setFormName('');
    setFormDomain('');
    setFormFeedUrl('');
    setFormLanguage('bn');
    setFormReliability(85);
    setFormCategory('NEWSPAPER');
    setIsModalOpen(true);
  };

  const openEditModal = (src: NewsSource) => {
    setEditingSource(src);
    setFormName(src.name);
    setFormDomain(src.domain);
    setFormFeedUrl(src.feedUrl || '');
    setFormLanguage(src.language || 'bn');
    setFormReliability(src.reliabilityRating || 85);
    setFormCategory(src.category || 'NEWSPAPER');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formDomain.trim() || !formFeedUrl.trim()) {
      setError('Name, domain, and RSS feed URL are required.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setSuccessMsg('');

    try {
      if (editingSource) {
        await api.patch(`/admin/sources/${editingSource.id}`, {
          name: formName.trim(),
          domain: formDomain.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, ''),
          feedUrl: formFeedUrl.trim(),
          language: formLanguage,
          reliabilityRating: Number(formReliability),
          category: formCategory,
        });
        setSuccessMsg(`✅ Source "${formName}" updated successfully!`);
      } else {
        await api.post('/admin/sources', {
          name: formName.trim(),
          domain: formDomain.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, ''),
          feedUrl: formFeedUrl.trim(),
          language: formLanguage,
          reliabilityRating: Number(formReliability),
          category: formCategory,
        });
        setSuccessMsg(`🎉 News Source "${formName}" created successfully!`);
      }
      setIsModalOpen(false);
      await loadSources();
    } catch (err: any) {
      setError(err.message || 'Failed to save news source.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSource = async (src: NewsSource) => {
    if (!confirm(`Are you sure you want to delete news source "${src.name}" (${src.domain})?`)) {
      return;
    }

    try {
      await api.delete(`/admin/sources/${src.id}`);
      setSuccessMsg(`Source "${src.name}" deleted.`);
      await loadSources();
    } catch (err: any) {
      setError(err.message || 'Failed to delete news source.');
    }
  };

  // Auth Guard: Not Logged In or Not Admin
  if (!isAuthLoading && (!user || !isAdminOrSuper)) {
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

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-mono font-bold mb-1">
            <Radio className="w-3 h-3 text-emerald-600 animate-pulse" />
            <span>REAL-TIME STREAM INGESTION</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">
            News Sources & RSS Publishers
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage multi-source news streams from Prothom Alo, Daily Star, TBS, Samakal, Jago News, Dhaka Tribune, and Financial Express.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add RSS Source</span>
          </button>

          <button
            onClick={loadSources}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleTriggerIngestion}
            disabled={isIngesting}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm disabled:opacity-50"
          >
            <Zap className={`w-3.5 h-3.5 text-amber-400 ${isIngesting ? 'animate-bounce' : ''}`} />
            <span>{isIngesting ? 'Ingesting Feeds...' : 'Fetch & Ingest Live Feeds'}</span>
          </button>
        </div>
      </div>

      {/* Dynamic Ingest Result Banner */}
      {ingestResult && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-3 shadow-2xs animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          <span className="font-semibold leading-relaxed">{ingestResult}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-emerald-700 font-bold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2 shadow-2xs">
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
                </div>

                {/* Bottom Bar: Actions & Toggle */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                  <div className="flex items-center gap-2 text-slate-600 font-medium">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        src.isEnabled ? 'bg-emerald-600 radar-live-dot' : 'bg-slate-300'
                      }`}
                    />
                    <span>{src.isEnabled ? 'Ingestion Active' : 'Paused'}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditModal(src)}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors"
                      title="Edit Source"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteSource(src)}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors"
                      title="Delete Source"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-sm text-slate-900">
                {editingSource ? `Edit Source: ${editingSource.name}` : 'Add New RSS News Source'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Source Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-emerald-600 text-slate-900 font-semibold"
                  placeholder="e.g. Dhaka Tribune"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Domain <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formDomain}
                    onChange={(e) => setFormDomain(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px] focus:outline-none focus:bg-white focus:border-emerald-600 text-slate-900"
                    placeholder="dhakatribune.com"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Language</label>
                  <select
                    value={formLanguage}
                    onChange={(e) => setFormLanguage(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none focus:bg-white focus:border-emerald-600 text-slate-900"
                  >
                    <option value="bn">Bangla (bn)</option>
                    <option value="en">English (en)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  RSS Feed URL <span className="text-rose-500">*</span>
                </label>
                <input
                  type="url"
                  value={formFeedUrl}
                  onChange={(e) => setFormFeedUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px] focus:outline-none focus:bg-white focus:border-emerald-600 text-slate-900"
                  placeholder="https://www.dhakatribune.com/feed"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Reliability Rating (%)</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={formReliability}
                    onChange={(e) => setFormReliability(parseInt(e.target.value, 10))}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none focus:bg-white focus:border-emerald-600 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none focus:bg-white focus:border-emerald-600 text-slate-900"
                  >
                    <option value="NEWSPAPER">Newspaper</option>
                    <option value="WIRE_SERVICE">Wire Service</option>
                    <option value="GOVERNMENT">Government</option>
                    <option value="CENTRAL_BANK">Central Bank</option>
                    <option value="STATISTICS">Statistics (BBS)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-bold transition-all shadow-sm flex items-center gap-1.5"
                >
                  {isSubmitting ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>{editingSource ? 'Update Source' : 'Save Source'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
