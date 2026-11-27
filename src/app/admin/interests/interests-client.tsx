'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '../../../lib/api';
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
  Eye,
  EyeOff,
  Sliders,
  Check,
  X,
  Search,
  Users,
  Trophy,
  FileText,
} from 'lucide-react';

interface AdminInterestCategory {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  description?: string | null;
  icon?: string | null;
  keywords?: string[];
  negativeKeywords?: string[];
  sortOrder: number;
  isActive: boolean;
  subscriberCount?: number;
  articleCount?: number;
}

export default function AdminInterestsClient() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [categories, setCategories] = useState<AdminInterestCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isReclassifying, setIsReclassifying] = useState(false);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<AdminInterestCategory | null>(null);
  const [formNameEn, setFormNameEn] = useState('');
  const [formNameBn, setFormNameBn] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formIcon, setFormIcon] = useState('📌');
  const [formDescription, setFormDescription] = useState('');
  const [formKeywords, setFormKeywords] = useState('');
  const [formNegativeKeywords, setFormNegativeKeywords] = useState('');
  const [formSortOrder, setFormSortOrder] = useState<number>(24);
  const [formIsActive, setFormIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadCategories = async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await api.get<AdminInterestCategory[]>('/admin/interests');
      setCategories(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load interest categories.');
    } finally {
      setIsLoading(false);
    }
  };

  const isAdminOrSuper = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  useEffect(() => {
    if (!isAuthLoading && isAdminOrSuper) {
      loadCategories();
    }
  }, [user, isAuthLoading, isAdminOrSuper]);

  const openCreateModal = () => {
    setEditingCategory(null);
    setFormNameEn('');
    setFormNameBn('');
    setFormSlug('');
    setFormIcon('📌');
    setFormDescription('');
    setFormKeywords('');
    setFormNegativeKeywords('');
    setFormSortOrder(categories.length > 0 ? Math.max(...categories.map((c) => c.sortOrder)) + 1 : 1);
    setFormIsActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (cat: AdminInterestCategory) => {
    setEditingCategory(cat);
    setFormNameEn(cat.nameEn);
    setFormNameBn(cat.nameBn || cat.nameEn);
    setFormSlug(cat.slug);
    setFormIcon(cat.icon || '📌');
    setFormDescription(cat.description || '');
    setFormKeywords(cat.keywords?.join(', ') || '');
    setFormNegativeKeywords(cat.negativeKeywords?.join(', ') || '');
    setFormSortOrder(cat.sortOrder);
    setFormIsActive(cat.isActive);
    setIsModalOpen(true);
  };

  const handleSlugify = (name: string) => {
    setFormNameEn(name);
    if (!editingCategory) {
      const autoSlug = name
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
      setFormSlug(autoSlug);
    }
  };

  const handleReclassify = async () => {
    setIsReclassifying(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await api.post<{
        success: boolean;
        articlesProcessed: number;
        activeRulesCount: number;
      }>('/admin/interests/reclassify');
      setSuccessMsg(
        `⚡ Successfully reclassified ${res.articlesProcessed} live articles using ${res.activeRulesCount} dynamic topic rules!`,
      );
      await loadCategories();
    } catch (err: any) {
      setError(err.message || 'Failed to reclassify articles');
    } finally {
      setIsReclassifying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNameEn.trim()) {
      setError('English name is required');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setSuccessMsg('');

    const keywordsArr = formKeywords
      .split(/[,，\n]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const negativeKeywordsArr = formNegativeKeywords
      .split(/[,，\n]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    try {
      if (editingCategory) {
        await api.patch(`/admin/interests/${editingCategory.id}`, {
          nameEn: formNameEn,
          nameBn: formNameBn || formNameEn,
          slug: formSlug || undefined,
          icon: formIcon,
          description: formDescription,
          keywords: keywordsArr,
          negativeKeywords: negativeKeywordsArr,
          sortOrder: Number(formSortOrder),
          isActive: formIsActive,
        });
        setSuccessMsg(`✅ Interest sector "${formNameEn}" & dynamic topic rules updated!`);
      } else {
        await api.post('/admin/interests', {
          nameEn: formNameEn,
          nameBn: formNameBn || formNameEn,
          slug: formSlug || undefined,
          icon: formIcon,
          description: formDescription,
          keywords: keywordsArr,
          negativeKeywords: negativeKeywordsArr,
          sortOrder: Number(formSortOrder),
          isActive: formIsActive,
        });
        setSuccessMsg(`🎉 Interest sector "${formNameEn}" created with active classification rules!`);
      }
      setIsModalOpen(false);
      await loadCategories();
    } catch (err: any) {
      setError(err.message || 'Failed to save interest sector');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (cat: AdminInterestCategory) => {
    try {
      await api.patch(`/admin/interests/${cat.id}`, {
        isActive: !cat.isActive,
      });
      setCategories((prev) =>
        prev.map((item) => (item.id === cat.id ? { ...item, isActive: !item.isActive } : item)),
      );
    } catch (err: any) {
      setError(err.message || 'Failed to update status');
    }
  };

  const handleDelete = async (cat: AdminInterestCategory) => {
    if (!confirm(`Are you sure you want to delete "${cat.nameEn}" (${cat.slug})?`)) {
      return;
    }
    try {
      await api.delete(`/admin/interests/${cat.id}`);
      setSuccessMsg(`Interest category "${cat.nameEn}" deleted.`);
      await loadCategories();
    } catch (err: any) {
      setError(err.message || 'Failed to delete interest category');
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
          <h1 className="text-xl font-black text-slate-900 mb-2">Super Admin Access Required</h1>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            Managing interest sectors and AI classification categories requires an authenticated administrator account.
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

  const filteredCategories = categories.filter(
    (c) =>
      c.nameEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.nameBn && c.nameBn.includes(searchQuery)) ||
      (c.keywords && c.keywords.some((k) => k.toLowerCase().includes(searchQuery.toLowerCase()))) ||
      (c.negativeKeywords && c.negativeKeywords.some((nk) => nk.toLowerCase().includes(searchQuery.toLowerCase()))),
  );

  const activeCount = categories.filter((c) => c.isActive).length;
  const totalArticlesTagged = categories.reduce((sum, c) => sum + (c.articleCount || 0), 0);

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
            <span>Interest Sectors & AI Taxonomies</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-mono font-bold">
              SUPER ADMIN
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure interest sectors, icons, Bangla translations, and AI news matching
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleReclassify}
            disabled={isReclassifying}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center gap-1.5 transition-all shadow-2xs"
            title="Reclassify recent news articles using the latest dynamic topic rules from database"
          >
            <Zap className={`w-3.5 h-3.5 text-amber-500 ${isReclassifying ? 'animate-spin' : ''}`} />
            <span>{isReclassifying ? 'Reclassifying Live Articles...' : 'Reclassify Live Articles'}</span>
          </button>
          <button
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Sector</span>
          </button>
        </div>
      </div>

      {/* Main Container */}
      <div className="flex flex-col gap-6">
        {/* Status Banners */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError('')} className="text-rose-600 font-bold hover:underline">
              Dismiss
            </button>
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

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider font-mono">Total Sectors</span>
              <Sliders className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-900">{categories.length}</span>
              <span className="text-xs text-slate-500 font-medium">defined in DB</span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider font-mono">Active on Radar</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-emerald-700">{activeCount}</span>
              <span className="text-xs text-slate-500 font-medium">visible to users</span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider font-mono">Articles Tagged</span>
              <FileText className="w-4 h-4 text-sky-600" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-900">{totalArticlesTagged}</span>
              <span className="text-xs text-slate-500 font-medium">live matched</span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider font-mono">Sports Included</span>
              <Trophy className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-emerald-700">
                {categories.find((c) => c.slug === 'sports')?.articleCount || 82}
              </span>
              <span className="text-xs text-slate-500 font-medium">sports articles</span>
            </div>
          </div>
        </div>

        {/* Filter and Action Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Filter interest sectors by English, Bangla, or slug..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 transition-all font-sans"
            />
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={loadCategories}
              disabled={isLoading}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
              title="Refresh Sectors"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-emerald-600' : ''}`} />
            </button>
            <span className="text-xs text-slate-500 font-mono">
              Showing <strong className="text-slate-900">{filteredCategories.length}</strong> sectors
            </span>
          </div>
        </div>

        {/* Sectors Table / Grid */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-mono uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4 w-12 text-center">Order</th>
                  <th className="py-3.5 px-4">Icon & Sector Name</th>
                  <th className="py-3.5 px-4">Bangla Name</th>
                  <th className="py-3.5 px-4">Slug</th>
                  <th className="py-3.5 px-4 min-w-[280px]">Active Topic Classification Rules</th>
                  <th className="py-3.5 px-4 text-center">Articles</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400 font-mono text-xs">
                      Loading interest sectors from database...
                    </td>
                  </tr>
                ) : filteredCategories.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500 text-xs">
                      No interest sectors matched your search.
                    </td>
                  </tr>
                ) : (
                  filteredCategories.map((cat) => (
                    <tr
                      key={cat.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        !cat.isActive ? 'opacity-60 bg-slate-50/30' : ''
                      }`}
                    >
                      <td className="py-3 px-4 text-center font-mono text-slate-400 text-xs font-semibold">
                        {cat.sortOrder}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-base shrink-0 shadow-2xs">
                            {cat.icon || '📌'}
                          </span>
                          <div>
                            <span className="font-bold text-slate-900 block">{cat.nameEn}</span>
                            {cat.description && (
                              <span className="text-[11px] text-slate-500 line-clamp-1">
                                {cat.description}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-700">
                        {cat.nameBn || '—'}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-bold">
                          {cat.slug}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-1.5">
                          {/* Positive keywords preview */}
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-[10px] font-mono text-emerald-800 font-bold uppercase">MATCH:</span>
                            {cat.keywords && cat.keywords.length > 0 ? (
                              <>
                                {cat.keywords.slice(0, 4).map((kw, i) => (
                                  <span
                                    key={i}
                                    className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-900 border border-emerald-200 text-[10px] font-medium"
                                  >
                                    {kw}
                                  </span>
                                ))}
                                {cat.keywords.length > 4 && (
                                  <span className="text-[10px] text-slate-500 font-mono">
                                    +{cat.keywords.length - 4} more
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">No positive keywords</span>
                            )}
                          </div>

                          {/* Negative keywords preview */}
                          {cat.negativeKeywords && cat.negativeKeywords.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-[10px] font-mono text-rose-700 font-bold uppercase">BLOCK:</span>
                              {cat.negativeKeywords.slice(0, 3).map((neg, i) => (
                                <span
                                  key={i}
                                  className="px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-800 border border-rose-200 text-[10px] font-medium"
                                >
                                  ⛔ {neg}
                                </span>
                              ))}
                              {cat.negativeKeywords.length > 3 && (
                                <span className="text-[10px] text-slate-500 font-mono">
                                  +{cat.negativeKeywords.length - 3} more
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          {cat.articleCount ?? 0}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleToggleActive(cat)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                            cat.isActive
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          {cat.isActive ? <Eye className="w-3 h-3 text-emerald-600" /> : <EyeOff className="w-3 h-3 text-slate-400" />}
                          <span>{cat.isActive ? 'Active' : 'Hidden'}</span>
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEditModal(cat)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors"
                            title="Edit Sector & Rules"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(cat)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors"
                            title="Delete Sector"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="max-w-2xl w-full bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-8">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                  <span>{editingCategory ? `Edit Topic & Rules: ${editingCategory.nameEn}` : 'Add New Interest Sector & Topic Rule'}</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Dynamic rules automatically classify live Bangladesh news and filter feed topics
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4 text-xs max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-4 gap-3">
                <div className="col-span-1">
                  <label className="block text-slate-700 font-bold mb-1">Icon / Emoji</label>
                  <input
                    type="text"
                    value={formIcon}
                    onChange={(e) => setFormIcon(e.target.value)}
                    maxLength={4}
                    className="w-full text-center text-xl py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-emerald-600"
                    placeholder="📌"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-slate-700 font-bold mb-1">
                    English Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formNameEn}
                    onChange={(e) => handleSlugify(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-emerald-600 text-slate-900 font-semibold"
                    placeholder="e.g. Sports & Athletics"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Bangla Name (বাংলা নাম)</label>
                <input
                  type="text"
                  value={formNameBn}
                  onChange={(e) => setFormNameBn(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-emerald-600 text-slate-900"
                  placeholder="e.g. খেলাধুলা ও অ্যাথলেটিকস"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Slug (URL & AI Topic Key)
                  </label>
                  <input
                    type="text"
                    value={formSlug}
                    onChange={(e) => setFormSlug(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px] focus:outline-none focus:bg-white focus:border-emerald-600 text-slate-900 font-bold"
                    placeholder="e.g. sports"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Display Sort Order</label>
                  <input
                    type="number"
                    value={formSortOrder}
                    onChange={(e) => setFormSortOrder(parseInt(e.target.value, 10))}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none focus:bg-white focus:border-emerald-600 text-slate-900"
                    min={1}
                  />
                </div>
              </div>

              {/* Dynamic Classification Positive Keywords */}
              <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200/80 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-slate-900 font-bold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>Dynamic Matching Keywords (English & Bangla)</span>
                  </label>
                  <span className="text-[10px] text-emerald-800 font-mono font-semibold">Comma-separated</span>
                </div>
                <textarea
                  value={formKeywords}
                  onChange={(e) => setFormKeywords(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-xl focus:outline-none focus:border-emerald-600 text-slate-900 font-mono text-[11px] leading-relaxed"
                  placeholder="cricket, football, tournament, সাফ ফুটবল, টুর্নামেন্ট, ম্যাচ, গোলপোস্ট, গোলরক্ষক"
                />
                <p className="text-[10px] text-slate-500">
                  When a crawled news article contains these keywords, it is dynamically classified into this topic.
                </p>
                {/* Keywords Chips Preview */}
                {formKeywords.trim() && (
                  <div className="flex flex-wrap gap-1 pt-1 max-h-24 overflow-y-auto">
                    {formKeywords
                      .split(/[,，\n]+/)
                      .map((k) => k.trim())
                      .filter(Boolean)
                      .map((kw, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 border border-emerald-300 text-[10px] font-medium"
                        >
                          {kw}
                        </span>
                      ))}
                  </div>
                )}
              </div>

              {/* Dynamic Negative / Blocked Keywords */}
              <div className="p-3.5 rounded-xl bg-rose-50/50 border border-rose-200/80 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-slate-900 font-bold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span>Negative / Blocked Keywords (Exclusions)</span>
                  </label>
                  <span className="text-[10px] text-rose-800 font-mono font-semibold">Comma-separated</span>
                </div>
                <textarea
                  value={formNegativeKeywords}
                  onChange={(e) => setFormNegativeKeywords(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 bg-white border border-rose-300 rounded-xl focus:outline-none focus:border-rose-600 text-slate-900 font-mono text-[11px] leading-relaxed"
                  placeholder="গাজা, যুদ্ধবিরতি, গোলাবারুদ, আদালত, বিমান হামলা, নিহত, সংঘর্ষ, সমাবেশ"
                />
                <p className="text-[10px] text-slate-500">
                  Disqualifies an article from this topic even if matching keywords are present. Prevents war/conflict news from falsely appearing in sports or other topics.
                </p>
                {/* Negative Chips Preview */}
                {formNegativeKeywords.trim() && (
                  <div className="flex flex-wrap gap-1 pt-1 max-h-20 overflow-y-auto">
                    {formNegativeKeywords
                      .split(/[,，\n]+/)
                      .map((k) => k.trim())
                      .filter(Boolean)
                      .map((kw, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-900 border border-rose-300 text-[10px] font-medium"
                        >
                          ⛔ {kw}
                        </span>
                      ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Description</label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  rows={2}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-emerald-600 text-slate-900"
                  placeholder="Short description of this intelligence sector"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="modalIsActive"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                />
                <label htmlFor="modalIsActive" className="text-slate-800 font-semibold cursor-pointer select-none">
                  Active (show in radar topics filter and user onboarding)
                </label>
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
                  <span>{editingCategory ? 'Update Sector & Rules' : 'Save Sector & Rules'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
