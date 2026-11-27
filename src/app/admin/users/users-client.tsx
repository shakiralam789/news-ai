'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api, FullUser, resolveMediaUrl } from '../../../lib/api';
import { useAuth } from '../../../providers/auth-context';
import {
  Users,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  UserX,
  ExternalLink,
  RefreshCw,
  Sliders,
  Sparkles,
  Briefcase,
  Mail,
  Calendar,
  Filter,
  Check,
  ArrowRight,
  User as UserIcon,
  Lock,
  X,
  UserPlus,
  Crown,
  Clock,
} from 'lucide-react';

interface DirectoryStats {
  total: number;
  superAdminCount: number;
  adminTeamCount: number;
  readerCount: number;
  editorCount: number;
}

function UserAvatar({
  avatarUrl,
  name,
  email,
  badgeBorderClass,
  fallbackBgClass,
}: {
  avatarUrl?: string | null;
  name?: string | null;
  email: string;
  badgeBorderClass: string;
  fallbackBgClass: string;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const initial = (name?.trim() ? name.trim()[0] : email[0]).toUpperCase();

  return (
    <div
      className={`w-9 h-9 rounded-xl overflow-hidden flex items-center justify-center font-bold text-xs shrink-0 shadow-xs border ${badgeBorderClass} ${fallbackBgClass}`}
    >
      {avatarUrl && !imageFailed ? (
        <img
          src={resolveMediaUrl(avatarUrl)}
          alt={name || email}
          referrerPolicy="no-referrer"
          crossOrigin="anonymous"
          className="w-full h-full object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span>{initial}</span>
      )}
    </div>
  );
}

export default function AdminUsersClient() {
  const { user: currentUser, isLoading: isAuthLoading } = useAuth();
  const [users, setUsers] = useState<FullUser[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<DirectoryStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR' | 'USER'>('ALL');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (roleFilter !== 'ALL') params.set('role', roleFilter);
      params.set('limit', '50');

      const data = await api.get<{ users: FullUser[]; total: number; stats?: DirectoryStats }>(`/admin/users?${params.toString()}`);
      setUsers(data.users || []);
      setTotal(data.total || 0);
      if (data.stats) {
        setStats(data.stats);
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to load user directory.' });
    } finally {
      setIsLoading(false);
    }
  };

  const isAdminOrSuper = currentUser?.role === 'ADMIN' || currentUser?.role === 'SUPER_ADMIN';

  useEffect(() => {
    if (!isAuthLoading && isAdminOrSuper) {
      const timer = setTimeout(() => {
        fetchUsers();
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [searchQuery, roleFilter, currentUser, isAuthLoading, isAdminOrSuper]);

  // Auth Guard: Not Logged In or Not Admin
  if (!isAuthLoading && (!currentUser || !isAdminOrSuper)) {
    return (
      <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col justify-center items-center px-4 py-12">
        <div className="max-w-md w-full p-8 rounded-2xl bg-white border border-slate-200 shadow-sm text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-black text-slate-900 mb-2">Administrator Access Required</h1>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            The User Directory and role assignment controls are strictly restricted to administrators.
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

  const handleToggleStatus = async (user: FullUser) => {
    const newStatus = !user.isActive;
    const action = newStatus ? 'activate' : 'suspend';
    if (!confirm(`Are you sure you want to ${action} ${user.name || user.email}?`)) {
      return;
    }
    try {
      await api.patch(`/admin/users/${user.id}/status`, { isActive: newStatus });
      setMessage({
        type: 'success',
        text: `User ${user.name || user.email} has been ${newStatus ? 'activated' : 'suspended'}.`,
      });
      await fetchUsers();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to update user status.' });
    }
  };

  const superAdminCount = stats?.superAdminCount ?? users.filter((u) => u.role === 'SUPER_ADMIN').length;
  const adminTeamCount = stats?.adminTeamCount ?? users.filter((u) => u.role === 'ADMIN' || Boolean(u.customRoleId) || Boolean(u.customRole)).length;
  const userCount = stats?.readerCount ?? users.filter((u) => u.role === 'USER' && !u.customRoleId && !u.customRole).length;
  const totalCount = stats?.total ?? total;

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* ─── Page Header ──────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200 text-[10px] font-mono font-bold mb-1">
            <ShieldCheck className="w-3 h-3 text-purple-600" />
            <span>SUPERADMIN MEMBER CONSOLE</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
            <span>User Directory & Member Profiles</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Inspect verified reader dossiers, manage role assignments, and review intelligence sector subscriptions.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/team"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-2xs"
          >
            <UserPlus className="w-3.5 h-3.5 text-purple-300" />
            <span>Admin Team Console →</span>
          </Link>
          <button
            onClick={fetchUsers}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-purple-600' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ─── Feedback Banner ──────────────────────────────────────────── */}
      {message && (
        <div
          className={`p-4 rounded-xl text-xs flex items-center justify-between gap-3 shadow-2xs animate-in fade-in ${
            message.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="font-semibold">{message.text}</span>
          </div>
          <button onClick={() => setMessage(null)} className="p-1 text-slate-400 hover:text-slate-600">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ─── User Metrics ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs">
          <span className="text-[10px] font-bold font-mono text-slate-400 uppercase tracking-wider">Total Members</span>
          <div className="text-2xl font-black text-slate-900 mt-1">{totalCount}</div>
          <p className="text-[10px] text-slate-500 mt-0.5">Registered radar accounts</p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs">
          <span className="text-[10px] font-bold font-mono text-purple-700 uppercase tracking-wider">Super Admins</span>
          <div className="text-2xl font-black text-purple-900 mt-1">{superAdminCount}</div>
          <p className="text-[10px] text-slate-500 mt-0.5">System administrators</p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs">
          <span className="text-[10px] font-bold font-mono text-indigo-700 uppercase tracking-wider">Admin Team</span>
          <div className="text-2xl font-black text-indigo-900 mt-1">{adminTeamCount}</div>
          <p className="text-[10px] text-slate-500 mt-0.5">Staff & assigned roles</p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs">
          <span className="text-[10px] font-bold font-mono text-emerald-700 uppercase tracking-wider">Active Readers</span>
          <div className="text-2xl font-black text-emerald-900 mt-1">{userCount}</div>
          <p className="text-[10px] text-slate-500 mt-0.5">Subscribed intelligence readers</p>
        </div>
      </div>

      {/* ─── Filter & Search Bar ──────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, email, profession, or company..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-purple-600 focus:ring-2 focus:ring-purple-500/10 transition-all font-sans"
          />
        </div>

        {/* Role Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl shrink-0 text-xs font-semibold">
          {(['ALL', 'USER', 'SUPER_ADMIN', 'ADMIN', 'EDITOR'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-lg transition-all text-xs font-bold ${
                roleFilter === r
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {r === 'ALL'
                ? 'All Roles'
                : r === 'SUPER_ADMIN'
                ? 'Super Admin'
                : r === 'ADMIN'
                ? 'Admin Team'
                : r === 'USER'
                ? 'Readers'
                : 'Editors'}
            </button>
          ))}
        </div>
      </div>

      {/* ─── Users Table ──────────────────────────────────────────────── */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-mono uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Member Dossier</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Professional Dossier</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4">Joined Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="font-semibold text-xs">No users matching search or filter criteria.</p>
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSuperAdmin = u.role === 'SUPER_ADMIN';
                  const isTeamAdmin = u.role === 'ADMIN' || Boolean(u.customRole?.name || u.customRoleId);
                  const isEditor = u.role === 'EDITOR';
                  const avatar = (u as any).avatarUrl || u.profile?.avatarUrl;
                  const pendingInvite = (u as any).pendingInvitation;

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/80 transition-colors group">
                      {/* Member Info */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            avatarUrl={avatar}
                            name={u.name}
                            email={u.email}
                            badgeBorderClass={
                              isSuperAdmin
                                ? 'border-purple-300'
                                : isTeamAdmin
                                ? 'border-indigo-300'
                                : isEditor
                                ? 'border-sky-300'
                                : 'border-slate-200'
                            }
                            fallbackBgClass={
                              isSuperAdmin
                                ? 'bg-purple-600 text-white'
                                : isTeamAdmin
                                ? 'bg-indigo-600 text-white'
                                : isEditor
                                ? 'bg-sky-600 text-white'
                                : 'bg-slate-200 text-slate-700'
                            }
                          />
                          <div className="min-w-0">
                            <Link
                              href={`/profile/${u.id}`}
                              className="font-bold text-slate-900 hover:text-purple-700 hover:underline flex items-center gap-1 truncate"
                            >
                              <span>{u.name || 'Anonymous User'}</span>
                              <ExternalLink className="w-3 h-3 text-slate-300 group-hover:text-purple-600 transition-colors shrink-0" />
                            </Link>
                            <span className="text-[11px] text-slate-400 truncate block font-mono">
                              {u.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Role Badge */}
                      <td className="py-3.5 px-4">
                        <div className="whitespace-nowrap inline-flex items-center gap-1.5 text-[10px] font-mono font-bold">
                          {isSuperAdmin ? (
                            <span className="inline-flex items-center gap-1 text-purple-900 bg-purple-100 border border-purple-300 px-2.5 py-1 rounded-full shadow-2xs">
                              <Crown className="w-3.5 h-3.5 text-amber-500" />
                              <span>SUPER ADMIN</span>
                            </span>
                          ) : u.customRole?.name ? (
                            <span className="inline-flex items-center gap-1 text-indigo-900 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-full">
                              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                              <span>{u.customRole.name.toUpperCase()}</span>
                            </span>
                          ) : isTeamAdmin ? (
                            <span className="inline-flex items-center gap-1 text-indigo-900 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-full">
                              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                              <span>ADMIN TEAM</span>
                            </span>
                          ) : isEditor ? (
                            <span className="inline-flex items-center gap-1 text-sky-800 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-full">
                              <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
                              <span>EDITOR</span>
                            </span>
                          ) : pendingInvite ? (
                            <span
                              className="inline-flex items-center gap-1 text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full"
                              title={`Invitation sent as ${pendingInvite.customRole?.name || 'Admin Team'}, pending acceptance`}
                            >
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              <span>READER (INVITED)</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full">
                              <UserIcon className="w-3.5 h-3.5 text-slate-500" />
                              <span>READER</span>
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Professional Dossier */}
                      <td className="py-3.5 px-4">
                        {u.profile?.profession || u.profile?.company ? (
                          <div className="text-xs">
                            <span className="font-semibold text-slate-800 block">
                              {u.profile.profession || 'Professional'}
                            </span>
                            {u.profile.company && (
                              <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                <Briefcase className="w-3 h-3 text-slate-400 shrink-0" />
                                <span>{u.profile.company}</span>
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px] italic">Not calibrated</span>
                        )}
                      </td>


                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            u.isActive !== false
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              u.isActive !== false ? 'bg-emerald-600' : 'bg-rose-600'
                            }`}
                          />
                          <span>{u.isActive !== false ? 'Active' : 'Suspended'}</span>
                        </span>
                      </td>

                      {/* Joined Date */}
                      <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">
                        {u.createdAt
                          ? new Date(u.createdAt).toLocaleDateString('en-GB', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {pendingInvite ? (
                            <Link
                              href="/admin/team"
                              className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-[11px] transition-colors flex items-center gap-1"
                              title={`Pending invitation as ${pendingInvite.customRole?.name || 'Admin Team'}`}
                            >
                              <Clock className="w-3 h-3 text-amber-600" />
                              <span>Invited</span>
                            </Link>
                          ) : !isSuperAdmin && !isTeamAdmin && u.role === 'USER' ? (
                            <Link
                              href={`/admin/team?inviteEmail=${encodeURIComponent(u.email)}`}
                              className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-[11px] transition-colors flex items-center gap-1"
                              title="Invite this reader to the Admin Team with a custom role"
                            >
                              <UserPlus className="w-3 h-3" />
                              <span>Invite</span>
                            </Link>
                          ) : null}

                          <Link
                            href={`/profile/${u.id}`}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] transition-colors"
                          >
                            View
                          </Link>

                          {currentUser?.id !== u.id && (
                            <button
                              onClick={() => handleToggleStatus(u)}
                              className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                                u.isActive !== false
                                  ? 'text-rose-600 hover:bg-rose-50'
                                  : 'text-emerald-700 hover:bg-emerald-50'
                              }`}
                              title={u.isActive !== false ? 'Suspend User' : 'Activate User'}
                            >
                              {u.isActive !== false ? 'Suspend' : 'Activate'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
