'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../../lib/api';
import { useDebouncedValue } from '../../../hooks/use-debounced-value';
import {
  Cpu,
  Coins,
  DollarSign,
  Zap,
  TrendingDown,
  TrendingUp,
  Activity,
  Calendar,
  Filter,
  RefreshCw,
  Download,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Layers,
  Database,
  Search,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  ArrowUpRight,
} from 'lucide-react';

interface OverviewData {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  totalEstimatedCost: number;
  cacheHits: number;
  cacheMisses: number;
  cacheHitPercentage: number;
  callsAvoidedThroughCache: number;
  tokensSavedThroughCache: number;
  estimatedMoneySavedUsd: number;
  avgResponseTimeMs: number;
}

interface BreakdownItem {
  provider: string;
  model: string;
  operation: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCost: number;
  avgResponseTimeMs: number;
}

interface RequestLogItem {
  id: string;
  provider: string;
  model: string;
  operation: string;
  callingModule: string;
  status: 'SUCCESS' | 'FAILED' | 'TIMEOUT';
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCost: number;
  responseTimeMs: number;
  cacheStatus: 'HIT' | 'MISS' | 'BYPASS';
  actualApiCalled: boolean;
  errorMessage?: string;
  createdAt: string;
  user?: { id: string; email: string; name?: string };
}

interface UserUsageItem {
  userId: string;
  name: string;
  email: string;
  role?: string;
  totalRequests: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCost: number;
}

interface TimeseriesItem {
  date: string;
  requests: number;
  actualCalls: number;
  cacheHits: number;
  totalTokens: number;
  estimatedCost: number;
}

const VALID_TABS = ['overview', 'breakdown', 'logs', 'users', 'alerts'] as const;
type TabType = typeof VALID_TABS[number];

export default function AdminAiAnalyticsClient() {
  const [range, setRange] = useState<string>('last7days');
  const [customStart, setCustomStart] = useState<string>('');
  const [customEnd, setCustomEnd] = useState<string>('');
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  // Restore last active tab on client reload from URL query param or localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const urlTab = new URLSearchParams(window.location.search).get('tab');
      if (urlTab && (VALID_TABS as readonly string[]).includes(urlTab)) {
        setActiveTab(urlTab as TabType);
        return;
      }
      const stored = localStorage.getItem('admin_ai_analytics_tab');
      if (stored && (VALID_TABS as readonly string[]).includes(stored)) {
        setActiveTab(stored as TabType);
        const url = new URL(window.location.href);
        url.searchParams.set('tab', stored);
        window.history.replaceState({}, '', url.toString());
      }
    } catch (e) {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('admin_ai_analytics_tab', tab);
        const url = new URL(window.location.href);
        url.searchParams.set('tab', tab);
        window.history.replaceState({}, '', url.toString());
      } catch (e) {
        // Ignore storage errors in restricted contexts
      }
    }
  };

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [breakdown, setBreakdown] = useState<BreakdownItem[]>([]);
  const [timeseries, setTimeseries] = useState<TimeseriesItem[]>([]);
  const [userUsage, setUserUsage] = useState<UserUsageItem[]>([]);
  const [userSearch, setUserSearch] = useState<string>('');
  // Filter only after typing pauses for 300 ms, not on every keystroke.
  const debouncedUserSearch = useDebouncedValue(userSearch, 300);
  const [logs, setLogs] = useState<RequestLogItem[]>([]);
  const [logMeta, setLogMeta] = useState<{ total: number; page: number; limit: number; totalPages: number }>({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  });

  // Filters for logs
  const [logSearch, setLogSearch] = useState<string>('');
  const [logStatus, setLogStatus] = useState<string>('');
  const [logCacheStatus, setLogCacheStatus] = useState<string>('');
  const [logOperation, setLogOperation] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Alerts config state
  const [alerts, setAlerts] = useState<{
    config: {
      dailySpendLimitUsd: number;
      monthlySpendLimitUsd: number;
      minCacheHitRatePct: number;
      alertsEnabled: boolean;
    };
    currentSpendTodayUsd: number;
    dailyThresholdExceeded: boolean;
    warnings?: string[];
  } | null>(null);
  const [spendLimitInput, setSpendLimitInput] = useState<string>('5.0');
  const [isSavingAlert, setIsSavingAlert] = useState<boolean>(false);
  const [alertSuccessMsg, setAlertSuccessMsg] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load Overview & Breakdown data
  const loadData = async () => {
    setIsLoading(true);
    try {
      const q = new URLSearchParams({ range });
      if (range === 'custom' && customStart && customEnd) {
        q.append('startDate', customStart);
        q.append('endDate', customEnd);
      }

      const [ovData, bdData, tsData, usData, alData] = await Promise.all([
        api.get<OverviewData>(`/admin/ai-analytics/overview?${q.toString()}`),
        api.get<BreakdownItem[]>(`/admin/ai-analytics/breakdown?${q.toString()}`),
        api.get<TimeseriesItem[]>(`/admin/ai-analytics/timeseries?${q.toString()}`),
        api.get<UserUsageItem[]>(`/admin/ai-analytics/users?${q.toString()}`),
        api.get<any>('/admin/ai-analytics/alerts'),
      ]);

      setOverview(ovData);
      setBreakdown(bdData || []);
      setTimeseries(tsData || []);
      setUserUsage(usData || []);
      setAlerts(alData);
      if (alData?.config?.dailySpendLimitUsd) {
        setSpendLimitInput(alData.config.dailySpendLimitUsd.toString());
      }
    } catch (err: any) {
      console.error('Failed to load AI analytics:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Load individual logs
  const loadLogs = async (page = 1) => {
    try {
      const q = new URLSearchParams({
        range,
        page: page.toString(),
        limit: '20',
      });
      if (range === 'custom' && customStart && customEnd) {
        q.append('startDate', customStart);
        q.append('endDate', customEnd);
      }
      if (logSearch) q.append('search', logSearch);
      if (logStatus) q.append('status', logStatus);
      if (logCacheStatus) q.append('cacheStatus', logCacheStatus);
      if (logOperation) q.append('operation', logOperation);

      const res = await api.get<{ data: RequestLogItem[]; meta: any }>(`/admin/ai-analytics/logs?${q.toString()}`);
      setLogs(res.data || []);
      setLogMeta(res.meta || { total: 0, page: 1, limit: 20, totalPages: 1 });
      setCurrentPage(page);
    } catch (err) {
      console.error('Failed to load logs:', err);
    }
  };

  useEffect(() => {
    loadData();
    loadLogs(1);
  }, [range, customStart, customEnd]);

  useEffect(() => {
    if (activeTab === 'logs') {
      loadLogs(currentPage);
    }
  }, [logStatus, logCacheStatus, logOperation]);

  const handleSaveAlert = async () => {
    setIsSavingAlert(true);
    setAlertSuccessMsg(null);
    try {
      await api.patch('/admin/ai-analytics/alerts', {
        dailySpendLimitUsd: parseFloat(spendLimitInput) || 5.0,
      });
      setAlertSuccessMsg('Threshold settings updated successfully!');
      setTimeout(() => setAlertSuccessMsg(null), 4000);
      const updated = await api.get<any>('/admin/ai-analytics/alerts');
      setAlerts(updated);
    } catch (err: any) {
      alert(`Error updating threshold: ${err.message}`);
    } finally {
      setIsSavingAlert(false);
    }
  };

  // CSV Export
  const handleExportCSV = () => {
    if (!logs || logs.length === 0) {
      alert('No logs available to export for current filter.');
      return;
    }
    const headers = [
      'ID',
      'Timestamp',
      'Provider',
      'Model',
      'Operation',
      'Status',
      'Input Tokens',
      'Output Tokens',
      'Total Tokens',
      'Cost (USD)',
      'Response Time (ms)',
      'Cache Status',
      'Actual API Called',
    ];
    const rows = logs.map((l) => [
      l.id,
      l.createdAt,
      l.provider,
      l.model,
      l.operation,
      l.status,
      l.inputTokens,
      l.outputTokens,
      l.totalTokens,
      l.estimatedCost,
      l.responseTimeMs,
      l.cacheStatus,
      l.actualApiCalled ? 'Yes' : 'No',
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.map((x) => `"${x}"`).join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ai_usage_logs_${range}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 pb-16">
      {/* ─── Page Header & Controls ───────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center shadow-xs">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <span>AI Usage & Cost Analytics</span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase tracking-widest">
                  Live Gateway
                </span>
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Comprehensive token consumption, Gemini API calls, pricing breakdown, and caching efficiency
              </p>
            </div>
          </div>
        </div>

        {/* Date Filter & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400 ml-2" />
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-700 py-1 px-2.5 outline-none cursor-pointer"
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="last7days">Last 7 Days</option>
              <option value="last30days">Last 30 Days</option>
              <option value="thisMonth">This Month</option>
              <option value="lastMonth">Last Month</option>
              <option value="custom">Custom Range</option>
            </select>
          </div>

          {range === 'custom' && (
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1 text-xs">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="outline-none text-slate-700 text-xs"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="outline-none text-slate-700 text-xs"
              />
            </div>
          )}

          <button
            onClick={() => loadData()}
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors shadow-2xs"
            title="Refresh statistics"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-purple-600' : ''}`} />
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-2xs transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* ─── Threshold Alert Banner (If near limit) ───────────────────────── */}
      {alerts && alerts.dailyThresholdExceeded && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3 shadow-xs">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs">
            <span className="font-bold text-amber-800">Budget Warning: </span>
            Today&apos;s AI spending (${alerts.currentSpendTodayUsd}) has reached or exceeded the configured daily threshold of ${alerts.config.dailySpendLimitUsd}.
          </div>
        </div>
      )}

      {/* Other alerts: monthly limit, API error rate, cache hit rate */}
      {alerts?.warnings?.map((warning) => (
        <div
          key={warning}
          className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3 shadow-xs"
        >
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs">
            <span className="font-bold text-amber-800">AI Alert: </span>
            {warning}
          </div>
        </div>
      ))}

      {/* ─── Top Level Stat Cards ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Cost */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Estimated AI Cost</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 tracking-tight">
            ${overview?.totalEstimatedCost.toFixed(4) || '0.0000'}
          </div>
          <div className="mt-2 flex items-center gap-2 text-[11px] font-semibold text-emerald-600">
            <TrendingDown className="w-3.5 h-3.5" />
            <span>Saved ${overview?.estimatedMoneySavedUsd.toFixed(4) || '0.0000'} via Cache</span>
          </div>
        </div>

        {/* Total Tokens */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Tokens Consumed</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Coins className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 tracking-tight">
            {overview?.totalTokens.toLocaleString() || '0'}
          </div>
          <div className="mt-2 text-[11px] text-slate-500 font-mono">
            In: {overview?.inputTokens.toLocaleString() || 0} | Out: {overview?.outputTokens.toLocaleString() || 0}
          </div>
        </div>

        {/* Total AI Requests */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">AI API Requests</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 tracking-tight">
            {overview?.totalRequests.toLocaleString() || '0'}
          </div>
          <div className="mt-2 flex items-center gap-2 text-[11px] font-medium text-slate-500">
            <span className="text-emerald-600 font-bold">{overview?.successfulRequests || 0} ok</span>
            <span>•</span>
            <span className="text-rose-600 font-bold">{overview?.failedRequests || 0} failed</span>
          </div>
        </div>

        {/* Cache Efficiency */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cache Hit Ratio</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 tracking-tight">
            {overview?.cacheHitPercentage || 0}%
          </div>
          <div className="mt-2 text-[11px] text-slate-500 font-medium">
            <span className="font-bold text-slate-700">{overview?.callsAvoidedThroughCache || 0}</span> calls avoided
            ({overview?.tokensSavedThroughCache.toLocaleString() || 0} tokens saved)
          </div>
        </div>
      </div>

      {/* ─── Navigation Tabs ──────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 border-b border-slate-200 pb-1">
        <button
          onClick={() => handleTabChange('overview')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'overview'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Overview & Trends
        </button>
        <button
          onClick={() => handleTabChange('breakdown')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'breakdown'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Operation Breakdown
        </button>
        <button
          onClick={() => handleTabChange('logs')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'logs'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Individual Request Logs
        </button>
        <button
          onClick={() => handleTabChange('users')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'users'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          User-Level AI Usage
        </button>
        <button
          onClick={() => handleTabChange('alerts')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'alerts'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Thresholds & Budgets
        </button>
      </div>

      {/* ─── TAB 1: Overview & Timeseries Trends ──────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Timeseries Bar Chart Table */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Daily AI Request & Expenditure Trends</h3>
                <p className="text-xs text-slate-500">Day-by-day actual provider API calls, cache hits, and token usage</p>
              </div>
              <div className="text-xs font-mono text-slate-500">Period: {range}</div>
            </div>

            {timeseries.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 font-mono">
                No timeseries telemetry data recorded yet for this date window.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Total Requests</th>
                      <th className="py-2.5 px-3">Actual API Calls</th>
                      <th className="py-2.5 px-3">Cache Hits</th>
                      <th className="py-2.5 px-3">Tokens Consumed</th>
                      <th className="py-2.5 px-3 text-right">Est. Cost (USD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {timeseries.map((t) => {
                      const hitRatio = t.requests > 0 ? Math.round((t.cacheHits / t.requests) * 100) : 0;
                      return (
                        <tr key={t.date} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-3 font-mono font-bold text-slate-800">{t.date}</td>
                          <td className="py-3 px-3 font-semibold text-slate-700">{t.requests}</td>
                          <td className="py-3 px-3">
                            <span className="font-mono text-purple-700 font-bold">{t.actualCalls}</span>
                          </td>
                          <td className="py-3 px-3">
                            <span className="inline-flex items-center gap-1 font-mono text-emerald-700 font-bold">
                              <span>{t.cacheHits}</span>
                              <span className="text-[10px] text-slate-400 font-normal">({hitRatio}%)</span>
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono text-slate-600">{t.totalTokens.toLocaleString()}</td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                            ${t.estimatedCost.toFixed(4)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Efficiency & Cost Breakdown Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-1 flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" />
                <span>Shared Cache Impact</span>
              </h3>
              <p className="text-xs text-slate-500 mb-4">Cumulative operational savings from server-side deduplication</p>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center py-2 border-b border-slate-100">
                  <span className="text-slate-600">Total Cache Hits:</span>
                  <span className="font-mono font-bold text-slate-900">{overview?.cacheHits || 0}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-100">
                  <span className="text-slate-600">Actual Gemini Calls Avoided:</span>
                  <span className="font-mono font-bold text-emerald-600">{overview?.callsAvoidedThroughCache || 0} calls</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-100">
                  <span className="text-slate-600">Tokens Saved via Caching:</span>
                  <span className="font-mono font-bold text-purple-600">
                    {overview?.tokensSavedThroughCache.toLocaleString() || 0} tokens
                  </span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-slate-600 font-semibold">Net Money Saved (USD):</span>
                  <span className="font-mono font-bold text-emerald-700 text-sm">
                    ${overview?.estimatedMoneySavedUsd.toFixed(4) || '0.0000'}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-1 flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-500" />
                <span>Performance & Latency</span>
              </h3>
              <p className="text-xs text-slate-500 mb-4">Response times comparing live Gemini generation vs Redis</p>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center py-2 border-b border-slate-100">
                  <span className="text-slate-600">Average Live Gemini AI Latency:</span>
                  <span className="font-mono font-bold text-slate-900">{overview?.avgResponseTimeMs || 0} ms</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-100">
                  <span className="text-slate-600">Average L1 Redis Cache Latency:</span>
                  <span className="font-mono font-bold text-emerald-600">&lt; 5 ms</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-100">
                  <span className="text-slate-600">Latency Speedup Factor:</span>
                  <span className="font-mono font-bold text-purple-600">~15x - 30x faster</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-slate-600 font-semibold">Active AI Provider:</span>
                  <span className="font-bold text-slate-800">Google Gemini (Flash-Lite / Flash)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 2: Operation Breakdown ───────────────────────────────────── */}
      {activeTab === 'breakdown' && (
        <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">AI Operation & Model Breakdown</h3>
            <p className="text-xs text-slate-500">Distribution of calls, tokens, and expenses across specific features</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 px-3">Provider / Model</th>
                  <th className="py-2.5 px-3">Operation / Feature</th>
                  <th className="py-2.5 px-3">Total Calls</th>
                  <th className="py-2.5 px-3">Total Tokens</th>
                  <th className="py-2.5 px-3">Avg Response (ms)</th>
                  <th className="py-2.5 px-3 text-right">Est. Cost (USD)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {breakdown.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No usage records found for this period.
                    </td>
                  </tr>
                ) : (
                  breakdown.map((b, i) => (
                    <tr key={i} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{b.model}</div>
                        <div className="text-[10px] text-slate-400 font-medium">{b.provider}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-mono font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                          {b.operation}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-800">{b.requests.toLocaleString()}</td>
                      <td className="py-3 px-3 font-mono text-purple-700 font-semibold">{b.totalTokens.toLocaleString()}</td>
                      <td className="py-3 px-3 font-mono text-slate-600">{b.avgResponseTimeMs} ms</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                        ${b.estimatedCost.toFixed(4)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── TAB 3: Individual Request Logs ───────────────────────────────── */}
      {activeTab === 'logs' && (
        <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Centralized AI Request Logs</h3>
              <p className="text-xs text-slate-500">Every single AI API request and cache resolution audit trail</p>
            </div>

            {/* Filter controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 mr-1.5" />
                <input
                  type="text"
                  placeholder="Search logs..."
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadLogs(1)}
                  className="bg-transparent outline-none text-xs text-slate-700 w-28 sm:w-36"
                />
              </div>

              <select
                value={logCacheStatus}
                onChange={(e) => setLogCacheStatus(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl py-1 px-2 text-xs text-slate-700 outline-none"
              >
                <option value="">All Cache States</option>
                <option value="HIT">Cache HIT</option>
                <option value="MISS">Cache MISS</option>
              </select>

              <select
                value={logStatus}
                onChange={(e) => setLogStatus(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl py-1 px-2 text-xs text-slate-700 outline-none"
              >
                <option value="">All Statuses</option>
                <option value="SUCCESS">Success</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 px-3">Time</th>
                  <th className="py-2.5 px-3">Model</th>
                  <th className="py-2.5 px-3">Operation</th>
                  <th className="py-2.5 px-3">Cache</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Tokens</th>
                  <th className="py-2.5 px-3">Latency</th>
                  <th className="py-2.5 px-3 text-right">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      No logs matching the filter criteria.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => {
                    const isHit = log.cacheStatus === 'HIT';
                    return (
                      <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800 whitespace-nowrap">{log.model}</td>
                        <td className="py-2.5 px-3">
                          <span className="font-mono text-[11px] text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                            {log.operation}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              isHit ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {log.cacheStatus}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-flex items-center gap-1 font-semibold text-[11px] ${
                              log.status === 'SUCCESS' ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {log.status === 'SUCCESS' ? (
                              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                            ) : (
                              <XCircle className="w-3 h-3 text-rose-500" />
                            )}
                            <span>{log.status}</span>
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-600">
                          {isHit ? '-' : log.totalTokens.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-500">{log.responseTimeMs} ms</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          ${log.estimatedCost.toFixed(5)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {logMeta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
              <div>
                Showing page {logMeta.page} of {logMeta.totalPages} ({logMeta.total} records)
              </div>
              <div className="flex items-center gap-1">
                <button
                  disabled={currentPage <= 1}
                  onClick={() => loadLogs(currentPage - 1)}
                  className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-30 hover:bg-slate-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  disabled={currentPage >= logMeta.totalPages}
                  onClick={() => loadLogs(currentPage + 1)}
                  className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-30 hover:bg-slate-50"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 4: User-Level Usage ──────────────────────────────────────── */}
      {activeTab === 'users' && (() => {
        // Filters the loaded users by name, email or role, once typing pauses.
        const term = debouncedUserSearch.trim().toLowerCase();
        const visibleUsers = term
          ? userUsage.filter((u) =>
              [u.name, u.email, u.role].some((field) => field?.toLowerCase().includes(term)),
            )
          : userUsage;

        return (
        <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">User-Level AI Consumption</h3>
              <p className="text-xs text-slate-500">Attributable token consumption and expenses per individual user</p>
            </div>

            <div className="flex items-center gap-2">
              {term && (
                <span className="text-[11px] text-slate-500">
                  {visibleUsers.length} of {userUsage.length} users
                </span>
              )}
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 mr-1.5" />
                <input
                  type="search"
                  aria-label="Search users by name, email or role"
                  placeholder="Search name, email, role..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Escape' && setUserSearch('')}
                  className="bg-transparent outline-none text-xs text-slate-700 w-40 sm:w-56"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 px-3">User</th>
                  <th className="py-2.5 px-3">Total Requests</th>
                  <th className="py-2.5 px-3">Input Tokens</th>
                  <th className="py-2.5 px-3">Output Tokens</th>
                  <th className="py-2.5 px-3">Total Tokens</th>
                  <th className="py-2.5 px-3 text-right">Attributable Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      {term
                        ? `No users match "${debouncedUserSearch.trim()}".`
                        : 'No user-attributed requests found for this period.'}
                    </td>
                  </tr>
                ) : (
                  visibleUsers.map((u) => (
                    <tr key={u.userId} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <div className="font-bold text-slate-900">{u.name}</div>
                          {u.role && (
                            <span
                              className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded ${
                                u.role === 'ADMIN'
                                  ? 'bg-purple-100 text-purple-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {u.role}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-800">{u.totalRequests}</td>
                      <td className="py-3 px-3 font-mono text-slate-600">{u.inputTokens.toLocaleString()}</td>
                      <td className="py-3 px-3 font-mono text-slate-600">{u.outputTokens.toLocaleString()}</td>
                      <td className="py-3 px-3 font-mono font-bold text-purple-700">{u.totalTokens.toLocaleString()}</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                        ${u.estimatedCost.toFixed(4)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        );
      })()}

      {/* ─── TAB 5: Thresholds & Alerts ───────────────────────────────────── */}
      {activeTab === 'alerts' && (
        <div className="max-w-2xl p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h3 className="text-sm font-bold text-slate-900">AI Budget Thresholds & Automated Alerts</h3>
            <p className="text-xs text-slate-500">Configure safety thresholds to monitor AI expenditure</p>
          </div>

          {alertSuccessMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{alertSuccessMsg}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Daily AI Spend Limit (USD)</label>
              <div className="flex items-center gap-2">
                <span className="text-slate-400 text-sm">$</span>
                <input
                  type="number"
                  step="0.5"
                  value={spendLimitInput}
                  onChange={(e) => setSpendLimitInput(e.target.value)}
                  className="w-48 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-slate-900"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                The console triggers a warning banner whenever daily spend crosses this amount.
              </p>
            </div>

            <div className="pt-2">
              <button
                onClick={handleSaveAlert}
                disabled={isSavingAlert}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-all disabled:opacity-50"
              >
                {isSavingAlert ? 'Saving...' : 'Save Configuration'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
