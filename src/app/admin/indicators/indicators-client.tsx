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
  CheckCircle2,
} from 'lucide-react';

export default function AdminIndicatorsClient() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [indicators, setIndicators] = useState<Indicator[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Edit Modal State (Emergency Manual Override)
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

  const handleSyncAllTrusted = async () => {
    setIsSyncing(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await api.post<{ synced: number; timestamp: string; indicators: Indicator[] }>('/admin/indicators/sync');
      setIndicators(res.indicators || []);
      setSuccessMsg(
        `⚡ Successfully refreshed ${res.synced} economic indicators live from Bangladesh Bank (BB), Dhaka Stock Exchange (DSE), and BBS!`,
      );
    } catch (err: any) {
      setError(err.message || 'Failed to sync indicators from trusted sources.');
    } finally {
      setIsSyncing(false);
    }
  };

  const isAdminOrSuper = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  useEffect(() => {
    if (!isAuthLoading && isAdminOrSuper) {
      loadIndicators();
    }
  }, [user, isAuthLoading, isAdminOrSuper]);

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

      setSuccessMsg(`✅ Economic indicator "${editingIndicator.name}" manually overridden successfully!`);
      setIsModalOpen(false);
      await loadIndicators();
    } catch (err: any) {
      setError(err.message || 'Failed to update indicator.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Auth Guard
  if (!isAuthLoading && (!user || !isAdminOrSuper)) {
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
  const dsex = indicators.find((i) => i.slug === 'dsex-index');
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
              DYNAMIC PIPELINE
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Automatically synchronized daily from official portals: Bangladesh Bank, Dhaka Stock Exchange, and BBS
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleSyncAllTrusted}
            disabled={isSyncing || isLoading}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 transition-all shadow-sm shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing Official Portals...' : 'Sync All From Trusted Sources'}</span>
          </button>

          <button
            onClick={loadIndicators}
            disabled={isLoading || isSyncing}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center gap-1.5 transition-all shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-emerald-600' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Automated Sync Status Strip */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50/60 to-white border border-emerald-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex items-start md:items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-slate-900 text-sm">Automated Live Feeds Active</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-mono text-[10px] font-bold">
                SCHEDULED EVERY 30 MINS
              </span>
            </div>
            <p className="text-slate-600 text-[11px] mt-0.5">
              Indicators are dynamically crawled from official government and financial portals: <strong>Bangladesh Bank (BB)</strong>, <strong>Dhaka Stock Exchange (DSE)</strong>, <strong>BBS</strong>, and Interbank markets. Manual edit below serves as an emergency override.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto shrink-0 font-mono text-[11px] text-slate-500">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Verified Trusted Feeds</span>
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* USD / BDT */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider font-mono">USD to BDT</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-black text-slate-900">{usdBdt?.displayValue || '—'}</span>
              <span className={`text-xs font-bold ${usdBdt?.isUp ? 'text-amber-600' : 'text-emerald-600'}`}>
                {usdBdt?.changeText}
              </span>
            </div>
            <span className="text-[10px] text-slate-500 font-mono mt-1 block truncate">
              {usdBdt?.referencePeriod || 'Interbank market rate'}
            </span>
          </div>
        </div>

        {/* DSEX Index */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider font-mono">DSEX (Stock Market)</span>
            <BarChart3 className="w-4 h-4 text-indigo-600" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-black text-slate-900">{dsex?.displayValue || '—'}</span>
              <span className={`text-xs font-bold ${dsex?.isUp ? 'text-emerald-600' : 'text-rose-600'}`}>
                {dsex?.changeText}
              </span>
            </div>
            <span className="text-[10px] text-slate-500 font-mono mt-1 block truncate">
              {dsex?.referencePeriod || 'DSE Session'}
            </span>
          </div>
        </div>

        {/* Call Money Rate */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider font-mono">Call Money Rate</span>
            <Activity className="w-4 h-4 text-sky-600" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-black text-slate-900">{callMoney?.displayValue || '—'}</span>
              <span className="text-xs font-bold text-sky-700">{callMoney?.changeText}</span>
            </div>
            <span className="text-[10px] text-slate-500 font-mono mt-1 block truncate">
              {callMoney?.referencePeriod || 'Overnight weighted rate'}
            </span>
          </div>
        </div>

        {/* CPI Inflation */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider font-mono">CPI Inflation</span>
            <BarChart3 className="w-4 h-4 text-rose-500" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-black text-slate-900">{cpi?.displayValue || '—'}</span>
              <span className={`text-xs font-bold ${cpi?.isUp ? 'text-rose-600' : 'text-emerald-600'}`}>
                {cpi?.changeText}
              </span>
            </div>
            <span className="text-[10px] text-slate-500 font-mono mt-1 block truncate">
              {cpi?.referencePeriod || 'BBS National Bulletin'}
            </span>
          </div>
        </div>

        {/* Forex Reserves */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider font-mono">BB Forex Reserves</span>
            <Globe className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-black text-slate-900">{reserves?.displayValue || '—'}</span>
              <span className="text-xs font-bold text-emerald-700">{reserves?.changeText}</span>
            </div>
            <span className="text-[10px] text-slate-500 font-mono mt-1 block truncate">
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
                <th className="py-3.5 px-4">Official Source & Note</th>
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
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                            <span>Auto-Synced</span>
                          </span>
                        </div>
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
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[11px] font-bold text-slate-800">{ind.source}</span>
                        <span className="text-[10px] text-slate-500 line-clamp-1" title={ind.note}>
                          {ind.note || ind.source}
                        </span>
                        {ind.sourceUrl && (
                          <a
                            href={ind.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 hover:underline mt-0.5"
                          >
                            <span>Verify at official portal</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditModal(ind)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1 transition-colors shadow-2xs"
                          title="Manual emergency override if official portal is inaccessible"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Override</span>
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

      {/* Emergency Override Modal */}
      {isModalOpen && editingIndicator && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">
                  Manual Emergency Override: {editingIndicator.name}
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

            <form onSubmit={handleUpdate} className="p-6 space-y-4">
              <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs flex items-start gap-2 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  This indicator updates dynamically and automatically from <strong>{editingIndicator.source}</strong>. Only apply a manual override if official portals are experiencing downtime or delayed publication.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 font-mono uppercase">
                  Current Value ({editingIndicator.unit})
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={formValue}
                  onChange={(e) => setFormValue(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600 transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1 font-mono uppercase">
                    Previous Value
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={formPrevValue}
                    onChange={(e) => setFormPrevValue(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1 font-mono uppercase">
                    Unit
                  </label>
                  <input
                    type="text"
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1 font-mono uppercase">
                  Reference Period (e.g. &ldquo;Daily Close (28 Oct 2026)&rdquo;)
                </label>
                <input
                  type="text"
                  value={formReferencePeriod}
                  onChange={(e) => setFormReferencePeriod(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600 transition-all"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1 font-mono uppercase">
                  Official Interpretation / Source Note
                </label>
                <textarea
                  rows={2}
                  value={formInterpretation}
                  onChange={(e) => setFormInterpretation(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600 transition-all"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                >
                  {isSubmitting ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Save Manual Override</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
