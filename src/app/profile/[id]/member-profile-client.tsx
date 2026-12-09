'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, FullUser, resolveMediaUrl } from '../../../lib/api';
import { useAuth } from '../../../providers/auth-context';
import { Navbar } from '../../../components/layout/Navbar';
import {
  User,
  Mail,
  Briefcase,
  Building,
  MapPin,
  FileText,
  Sliders,
  Shield,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Layers,
  Compass,
  Edit,
  ExternalLink,
} from 'lucide-react';

export default function MemberProfileClient({ userId }: { userId: string }) {
  const router = useRouter();
  const { user: currentUser } = useAuth();

  const [member, setMember] = useState<FullUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  const loadMember = async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      // Admins get the full record; everyone else gets the public profile (no email, role or status).
      const canManageUsers =
        currentUser?.role === 'SUPER_ADMIN' ||
        Boolean(currentUser?.customRole?.permissions?.includes('manage_users'));
      const data = await api.get<FullUser>(
        canManageUsers ? `/admin/users/${userId}` : `/users/profile/${userId}`,
      );
      setMember(data);
    } catch (err: any) {
      setError(err.message || 'User profile not found.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMember();
  }, [userId, currentUser?.id]);

  const handleToggleStatus = async () => {
    if (!member) return;
    const newStatus = !member.isActive;
    if (!confirm(`Are you sure you want to ${newStatus ? 'activate' : 'suspend'} this account?`)) return;
    try {
      await api.patch(`/admin/users/${member.id}/status`, { isActive: newStatus });
      setActionMsg(`Account status changed to ${newStatus ? 'Active' : 'Suspended'}.`);
      await loadMember();
    } catch (err: any) {
      setError(err.message || 'Failed to update account status.');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col justify-center items-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center animate-pulse">
            <User className="w-5 h-5 text-emerald-700" />
          </div>
          <p className="text-xs font-mono text-slate-500">Loading Member Dossier...</p>
        </div>
      </div>
    );
  }

  if (error || !member) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col justify-center items-center p-4">
        <div className="max-w-md w-full p-8 rounded-3xl bg-white border border-slate-200 text-center shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">Profile Not Found</h2>
          <p className="text-xs text-slate-500 mb-6">{error || 'This user profile does not exist.'}</p>
          <Link
            href="/"
            className="px-4 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-emerald-700 transition-colors inline-block"
          >
            Return to Radar
          </Link>
        </div>
      </div>
    );
  }

  const isSelf = currentUser?.id === member.id;
  const isSuperAdmin = currentUser?.role === 'ADMIN';
  const initial = (member.name || member.email || 'U')[0].toUpperCase();
  const isAdmin = member.role === 'ADMIN';

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col">
      <Navbar lang="en" onToggleLang={() => {}} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-emerald-700 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            {isSuperAdmin && (
              <Link
                href="/admin/users"
                className="text-xs font-bold text-purple-700 hover:text-purple-800 hover:underline"
              >
                ← Back to User Directory
              </Link>
            )}
          </div>

          {isSelf && (
            <Link
              href="/profile"
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Edit My Profile</span>
            </Link>
          )}
        </div>

        {actionMsg && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionMsg}</span>
          </div>
        )}

        {/* Hero Dossier Card */}
        <div className="relative overflow-hidden rounded-3xl bg-slate-900 border border-slate-800 shadow-xl flex flex-col text-white">
          {/* Cover Photo Banner */}
          <div className="relative h-40 sm:h-52 w-full bg-slate-950 overflow-hidden">
            {member.profile?.coverUrl ? (
              <img
                src={resolveMediaUrl(member.profile.coverUrl)}
                alt={`${member.name || 'Member'} cover`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-slate-950 via-slate-900 to-purple-950 relative">
                <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute bottom-0 left-1/3 -mb-10 w-60 h-60 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
                <div className="absolute inset-0 bg-[radial-gradient(#a855f7_1px,transparent_1px)] [background-size:24px_24px] opacity-15" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/30 to-black/30 pointer-events-none" />
          </div>

          <div className="relative px-6 sm:px-8 pb-6 sm:pb-8 pt-0 z-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 -mt-10 sm:-mt-14">
              <div className="flex items-center gap-5">
                <div
                  className={`w-20 h-20 sm:w-24 sm:h-24 rounded-3xl overflow-hidden border-4 border-slate-900 flex items-center justify-center font-black text-2xl shadow-xl shrink-0 ${
                    isAdmin
                      ? 'bg-purple-600 text-white shadow-purple-600/30'
                      : 'bg-emerald-500 text-slate-950 shadow-emerald-500/20'
                  }`}
                >
                  {member.profile?.avatarUrl ? (
                    <img
                      src={resolveMediaUrl(member.profile.avatarUrl)}
                      alt={member.name || 'Member Avatar'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initial
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h1 className="text-xl sm:text-2xl font-black text-white">
                      {member.name || 'Radar Reader'}
                    </h1>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider ${
                        isAdmin
                          ? 'bg-purple-500/20 border border-purple-400/40 text-purple-300'
                          : 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                      }`}
                    >
                      {member.role}
                    </span>
                    {member.isActive === false && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500 text-rose-300 text-[10px] font-mono font-bold uppercase">
                        Suspended
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-400 flex items-center gap-1.5 font-mono">
                    <Mail className="w-3.5 h-3.5 text-slate-500" />
                    <span>{member.email}</span>
                  </p>

                  {member.profile?.profession && (
                    <p className="text-xs text-emerald-400 font-semibold mt-1">
                      {member.profile.profession} {member.profile.company ? `at ${member.profile.company}` : ''}
                    </p>
                  )}
                </div>
              </div>

              {/* Quick Metrics */}
              <div className="flex items-center gap-4 text-xs font-mono">
                <div className="p-3 rounded-2xl bg-slate-800/80 border border-slate-700 text-center min-w-[90px]">
                  <span className="block text-xl font-black text-white">
                    {member.interestCategories?.length || 0}
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase">Sectors</span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-800/80 border border-slate-700 text-center min-w-[90px]">
                  <span className="block text-xl font-black text-emerald-400">
                    {member._count?.savedArticles || 0}
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase">Saved</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column (2 Cols): Professional Bio & Details */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col gap-6">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
                <Briefcase className="w-4 h-4 text-emerald-700" />
                <span>Professional Background</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <span className="text-[11px] font-bold text-slate-400 font-mono uppercase tracking-wider block">
                    Profession
                  </span>
                  <span className="text-sm font-semibold text-slate-900 mt-1 block">
                    {member.profile?.profession || 'Not specified'}
                  </span>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-slate-400 font-mono uppercase tracking-wider block">
                    Industry
                  </span>
                  <span className="text-sm font-semibold text-slate-900 mt-1 block">
                    {member.profile?.industry || 'Not specified'}
                  </span>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-slate-400 font-mono uppercase tracking-wider block">
                    Company
                  </span>
                  <span className="text-sm font-semibold text-slate-900 mt-1 block">
                    {member.profile?.company || 'Not specified'}
                  </span>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-slate-400 font-mono uppercase tracking-wider block">
                    Location
                  </span>
                  <span className="text-sm font-semibold text-slate-900 mt-1 block">
                    {member.profile?.location || 'Bangladesh'}
                  </span>
                </div>

                {member.profile?.bio && (
                  <div className="sm:col-span-2 pt-4 border-t border-slate-100">
                    <span className="text-[11px] font-bold text-slate-400 font-mono uppercase tracking-wider block mb-1">
                      Bio
                    </span>
                    <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                      {member.profile.bio}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Superadmin Actions Box */}
            {isSuperAdmin && !isSelf && (
              <div className="p-6 rounded-3xl bg-purple-50/70 border border-purple-200 flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-purple-700" />
                  <h3 className="font-extrabold text-sm text-purple-900">Superadmin Account Controls</h3>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={handleToggleStatus}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                      member.isActive !== false
                        ? 'bg-rose-600 hover:bg-rose-700 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                  >
                    {member.isActive !== false ? 'Suspend Account' : 'Activate Account'}
                  </button>

                  <Link
                    href="/admin/users"
                    className="px-4 py-2 rounded-xl bg-white border border-purple-300 text-purple-900 font-bold text-xs hover:bg-purple-100 transition-colors shadow-2xs"
                  >
                    Manage Role in Directory
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Right Column (1 Col): Subscribed Interest Sectors */}
          <div className="flex flex-col gap-6">
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <Sliders className="w-4 h-4 text-emerald-700" />
                <h3 className="font-extrabold text-sm text-slate-900">Tracked Sectors</h3>
              </div>

              <div className="flex flex-wrap gap-2">
                {member.interestCategories && member.interestCategories.length > 0 ? (
                  member.interestCategories.map((cat) => (
                    <div
                      key={cat.id}
                      className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-800 flex items-center gap-1.5"
                    >
                      <span>{cat.icon || '📌'}</span>
                      <span>{cat.nameEn}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 italic">No calibrated interest sectors.</p>
                )}
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col gap-3 text-xs">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>Account Timeline</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <span className="text-slate-500">Member Since:</span>
                <span className="font-mono font-bold text-slate-800">
                  {member.createdAt
                    ? new Date(member.createdAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })
                    : '—'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
