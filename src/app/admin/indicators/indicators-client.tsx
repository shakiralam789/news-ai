'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, Indicator } from '../../../lib/api';
import { useAuth } from '../../../providers/auth-context';
import {
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  AlertTriangle,
  Lock,
  ArrowRight,
  ExternalLink,
  Edit2,
  Check,
  X,
  Search,
  DollarSign,
  Activity,
  BarChart3,
  Calendar,
  Globe,
  Sliders,
} from 'lucide-react';

export default function AdminIndicatorsClient() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [indicators, setIndicators] = useState<Indicator[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIndicator, setEditingIndicator] = useState<Indicator | null>(null);
  const [formValue, setFormValue] = useState<string>('');
  const [formPrevValue, setFormPrevValue] = useState<string>('');
  const [formReferencePeriod, setFormReferencePeriod] = useState<string>('');
  const [formInterpretation, setFormInterpretation] = useState<string>('');
  const [formUnit, setFormUnit] = useState<string>('');
  const [formName, setFormName] = useState<string>('');
  const [formNameBn, setFormNameBn] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadIndicators = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get<{ data: Indicator[] }>('/indicators');
      setIndicators(res.data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load economic indicators.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthLoading && user?.role === 'ADMIN') {
      loadIndicators();
    }
  }, [user, isAuthLoading]);

  const openEditModal = (ind: Indicator) => {
    setEditingIndicator(ind);
    setFormValue(ind.currentValue.toString());
    setFormPrevValue(ind.previousValue !== undefined && ind.previousValue !== null ? ind.previousValue.toString() : '');
    setFormReferencePeriod(ind.referencePeriod || '');
    setFormInterpretation(ind.note || '');
    setFormUnit(ind.unit || '');
    setFormName(ind.name || '');
    setFormNameBn(ind.nameBn || '');
    setIsModalOpen(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIndicator) return;

    const numVal = parseFloat(formValue);
    if (isNaN(numVal)) {
      setError('Value must be a valid number.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setSuccessMsg('');

    try {
      const numPrev = formPrevValue ? parseFloat(formPrevValue) : undefined;
      await api.patch(`/admin/indicators/${editingIndicator.slug}`, {
        value: numVal,
        previousValue: numPrev,
        referencePeriod: formReferencePeriod.trim() || undefined,
        interpretation: formInterpretation.trim() || undefined,
        unit: formUnit.trim() || undefined,
        name: formName.trim() || undefined,
        nameBn: formNameBn.trim() || undefined,
      });

      setSuccessMsg(`✅ Economic indicator "${editingIndicator.name}" updated successfully!`);
      setIsModalOpen(false);
      await loadIndicators();
    } catch (err: any) {
      setError(err.message || 'Failed to update indicator.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Auth Guard
  if (!isAuthLoading && (!user || user.role !== 'ADMIN')) {
    return (
      <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col justify-center items-center px-4 py-12">
        <div className="max-w-md w-full p-8 rounded-2xl bg-white border border-slate-200 shadow-sm text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-black text-slate-900 mb-2">Super Admin Access Required</h1>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            Managing national economic indicators, exchange rates, and reserve data requires an authenticated administrator account.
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

  const filteredIndicators = indicators.filter(
    (ind) =>
      ind.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ind.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ind.nameBn && ind.nameBn.includes(searchQuery)) ||
      ind.source.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const usdBdt = indicators.find((i) => i.slug === 'usd-bdt');
  const callMoney = indicators.find((i) => i.slug === 'call-money-rate');
  const cpi = indicators.find((i) => i.slug === 'cpi-inflation');
  const reserves = indicators.find((i) => i.slug === 'forex-reserves-bpm6');

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
            <span>National Economic & Macro Indicators</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-mono font-bold">
              SUPER ADMIN
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time Bangladesh Bank, BBS, and interbank market rates displayed across the Intelligence Radar
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={loadIndicators}
            disabled={isLoading}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center gap-1.5 transition-all shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-emerald-600' : ''}`} />
            <span>Refresh Indicators</span>
          </button>
        </div>
      </div>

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
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-emerald-700 font-bold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Snapshot Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {/* USD / BDT */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider font-mono">USD to BDT</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">{usdBdt?.displayValue || '—'}</span>
              <span className={`text-xs font-bold ${usdBdt?.isUp ? 'text-amber-600' : 'text-emerald-600'}`}>
                {usdBdt?.changeText}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 font-mono mt-1 block">
              {usdBdt?.referencePeriod || 'Interbank market rate'}
            </span>
          </div>
        </div>

        {/* Call Money Rate */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider font-mono">Call Money Rate</span>
            <Activity className="w-4 h-4 text-sky-600" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">{callMoney?.displayValue || '—'}</span>
              <span className="text-xs font-bold text-sky-700">{callMoney?.changeText}</span>
            </div>
            <span className="text-[11px] text-slate-500 font-mono mt-1 block">
              {callMoney?.referencePeriod || 'Overnight weighted average'}
            </span>
          </div>
        </div>

        {/* CPI Inflation */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider font-mono">Headline Inflation</span>
            <BarChart3 className="w-4 h-4 text-rose-500" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">{cpi?.displayValue || '—'}</span>
              <span className={`text-xs font-bold ${cpi?.isUp ? 'text-rose-600' : 'text-emerald-600'}`}>
                {cpi?.changeText}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 font-mono mt-1 block">
              {cpi?.referencePeriod || 'BBS National Bulletin'}
            </span>
          </div>
        </div>

        {/* Forex Reserves */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider font-mono">Forex Reserves (BPM6)</span>
            <Globe className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">{reserves?.displayValue || '—'}</span>
              <span className="text-xs font-bold text-emerald-700">{reserves?.changeText}</span>
            </div>
            <span className="text-[11px] text-slate-500 font-mono mt-1 block">
              {reserves?.referencePeriod || 'Central Bank Bulletin'}
            </span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search indicator by name, slug, or source..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 transition-all font-sans"
          />
        </div>
        <span className="text-xs text-slate-500 font-mono">
          Showing <strong className="text-slate-900">{filteredIndicators.length}</strong> indicators
        </span>
      </div>

      {/* Indicators Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-mono uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">Indicator</th>
                <th className="py-3.5 px-4">Slug & Category</th>
                <th className="py-3.5 px-4">Current Value</th>
                <th className="py-3.5 px-4">Previous Value</th>
                <th className="py-3.5 px-4">Change</th>
                <th className="py-3.5 px-4">Reference Period</th>
                <th className="py-3.5 px-4">Official Source Note</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 font-mono text-xs">
                    Loading economic indicators...
                  </td>
                </tr>
              ) : filteredIndicators.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 text-xs">
                    No economic indicators matched your query.
                  </td>
                </tr>
              ) : (
                filteredIndicators.map((ind) => (
                  <tr key={ind.slug} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <div>
                        <span className="font-bold text-slate-900 block">{ind.name}</span>
                        {ind.nameBn && (
                          <span className="text-[11px] text-slate-500 block">{ind.nameBn}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-mono text-[11px] text-slate-700 font-bold">{ind.slug}</span>
                        <span className="text-[10px] uppercase font-mono text-slate-400">{ind.category}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-sm font-black text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg">
                        {ind.displayValue}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500">
                      {ind.previousValue !== undefined && ind.previousValue !== null ? ind.previousValue : '—'} {ind.unit}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          ind.isUp
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}
                      >
                        {ind.isUp ? <TrendingUp className="w-3 h-3 text-emerald-600" /> : <TrendingDown className="w-3 h-3 text-rose-600" />}
                        <span>{ind.changeText}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[11px]">
                        {ind.referencePeriod}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <span className="text-[11px] text-slate-600 line-clamp-2" title={ind.note}>
                        {ind.note || ind.source}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {ind.sourceUrl && (
                          <a
                            href={ind.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-500 transition-colors"
                            title="Open Official Bulletin Link"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          onClick={() => openEditModal(ind)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 transition-colors shadow-2xs"
                          title="Edit Rate / Bulletin"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Update</span>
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

      {/* Edit Indicator Modal */}
      {isModalOpen && editingIndicator && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">
                  Update Economic Indicator: {editingIndicator.name}
                </h3>
                <span className="text-[10px] font-mono text-emerald-800">
                  SLUG: {editingIndicator.slug}
                </span>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="p-6 flex flex-col gap-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Current Value <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={formValue}
                    onChange={(e) => setFormValue(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm font-bold focus:outline-none focus:bg-white focus:border-emerald-600 text-slate-900"
                    placeholder="e.g. 123.79"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Previous Value (for % change)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={formPrevValue}
                    onChange={(e) => setFormPrevValue(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm focus:outline-none focus:bg-white focus:border-emerald-600 text-slate-900"
                    placeholder="e.g. 123.71"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Unit</label>
                  <input
                    type="text"
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-emerald-600 text-slate-900 font-mono"
                    placeholder="BDT, %, USD Billion"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Reference Period</label>
                  <input
                    type="text"
                    value={formReferencePeriod}
                    onChange={(e) => setFormReferencePeriod(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-emerald-600 text-slate-900 font-mono"
                    placeholder="e.g. October 19, 2026 or 2026-Q3"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Official Bulletin Interpretation / Context Note
                </label>
                <textarea
                  value={formInterpretation}
                  onChange={(e) => setFormInterpretation(e.target.value)}
                  rows={3}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-emerald-600 text-slate-900"
                  placeholder="e.g. Weighted average interbank overnight call money rate published by Bangladesh Bank"
                />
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
                  <span>Publish Observation</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
