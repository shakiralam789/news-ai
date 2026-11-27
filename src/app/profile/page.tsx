'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, FullUser, resolveMediaUrl } from '../../lib/api';
import { useAuth } from '../../providers/auth-context';
import { Navbar } from '../../components/layout/Navbar';
import { RoleSelector } from '../../components/profile/RoleSelector';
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
  Save,
  Sparkles,
  ExternalLink,
  Lock,
  Calendar,
  Layers,
  Compass,
  Camera,
  Image as ImageIcon,
  Trash2,
  Upload,
  Loader2,
  Check,
  X,
  Palette,
  Link as LinkIcon,
  Eye,
  EyeOff,
  Crown,
} from 'lucide-react';

const PRESET_COVERS = [
  {
    id: 'radar-emerald',
    name: 'Radar Emerald',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=80',
    description: 'Dynamic neural curves in emerald and slate',
  },
  {
    id: 'dhaka-skyline',
    name: 'Metropolitan Dawn',
    url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1400&q=80',
    description: 'Modern architectural glass & high-rise horizon',
  },
  {
    id: 'macro-analytics',
    name: 'Macro Intelligence',
    url: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1400&q=80',
    description: 'Financial indices and economic indicators',
  },
  {
    id: 'cyber-matrix',
    name: 'Digital Infrastructure',
    url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1400&q=80',
    description: 'Deep tech network grid and cryptographic data',
  },
];

const PRESET_AVATARS = [
  {
    id: 'avatar-analyst',
    name: 'Strategic Analyst',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'avatar-tech',
    name: 'Tech Executive',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'avatar-economist',
    name: 'Lead Economist',
    url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'avatar-researcher',
    name: 'Policy Researcher',
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
  },
];

export default function MyProfilePage() {
  const router = useRouter();
  const { user: authUser, isLoading: isAuthLoading, refreshUser, changePassword } = useAuth();
  const [profileData, setProfileData] = useState<FullUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [profession, setProfession] = useState('');
  const [industry, setIndustry] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');

  // Password change states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Team Invitations
  const [pendingInvitations, setPendingInvitations] = useState<any[]>([]);
  const [isRespondingInvitation, setIsRespondingInvitation] = useState(false);

  // Upload & Modal states
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [showCoverModal, setShowCoverModal] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [customAvatarInput, setCustomAvatarInput] = useState('');
  const [customCoverInput, setCustomCoverInput] = useState('');

  const avatarFileInputRef = useRef<HTMLInputElement>(null);
  const coverFileInputRef = useRef<HTMLInputElement>(null);

  const loadProfile = async () => {
    setIsLoading(true);
    try {
      const [data, invs] = await Promise.all([
        api.get<FullUser>('/users/me/profile'),
        api.get<any[]>('/users/me/team-invitations').catch(() => []),
      ]);
      setProfileData(data);
      setName(data.name || '');
      setProfession(data.profile?.profession || '');
      setIndustry(data.profile?.industry || '');
      setCompany(data.profile?.company || '');
      setLocation(data.profile?.location || '');
      setBio(data.profile?.bio || '');
      setAvatarUrl(data.profile?.avatarUrl || '');
      setCoverUrl(data.profile?.coverUrl || '');
      setPendingInvitations(invs || []);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load profile details.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAcceptInvitation = async (invId: string) => {
    setIsRespondingInvitation(true);
    try {
      const res = await api.post<{ message: string }>(`/users/me/team-invitations/${invId}/accept`, {});
      setFeedback({ type: 'success', text: res.message || '🎉 Successfully joined the Admin Team!' });
      if (refreshUser) await refreshUser();
      await loadProfile();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to accept invitation.' });
    } finally {
      setIsRespondingInvitation(false);
    }
  };

  const handleDeclineInvitation = async (invId: string) => {
    if (!confirm('Are you sure you want to decline this team invitation?')) return;
    setIsRespondingInvitation(true);
    try {
      await api.post(`/users/me/team-invitations/${invId}/decline`, {});
      setFeedback({ type: 'success', text: 'Invitation declined.' });
      await loadProfile();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to decline invitation.' });
    } finally {
      setIsRespondingInvitation(false);
    }
  };

  useEffect(() => {
    if (!isAuthLoading) {
      if (authUser) {
        loadProfile();
      } else {
        router.push('/login');
      }
    }
  }, [authUser, isAuthLoading]);

  // Handle Photo File Upload
  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', text: 'Please select a valid image file (JPG, PNG, WebP).' });
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'Image size exceeds 8MB. Please choose a smaller photo.' });
      return;
    }

    setIsUploadingAvatar(true);
    setFeedback(null);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = reader.result as string;
        try {
          const res = await api.post<{ success: boolean; url: string }>('/users/me/upload', {
            dataUrl,
            type: 'avatar',
          });
          setAvatarUrl(res.url);
          setFeedback({ type: 'success', text: '🎉 Profile photo updated successfully!' });
          setShowAvatarModal(false);
          await loadProfile();
          if (refreshUser) await refreshUser();
        } catch (err: any) {
          setFeedback({ type: 'error', text: err.message || 'Failed to upload profile photo.' });
        } finally {
          setIsUploadingAvatar(false);
        }
      };
      reader.readAsDataURL(file);
    } catch {
      setIsUploadingAvatar(false);
      setFeedback({ type: 'error', text: 'Failed to process selected image file.' });
    }
  };

  // Handle Cover File Upload
  const handleCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', text: 'Please select a valid image file (JPG, PNG, WebP).' });
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'Cover image size exceeds 8MB. Please choose a smaller photo.' });
      return;
    }

    setIsUploadingCover(true);
    setFeedback(null);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = reader.result as string;
        try {
          const res = await api.post<{ success: boolean; url: string }>('/users/me/upload', {
            dataUrl,
            type: 'cover',
          });
          setCoverUrl(res.url);
          setFeedback({ type: 'success', text: '🎉 Profile cover updated successfully!' });
          setShowCoverModal(false);
          await loadProfile();
          if (refreshUser) await refreshUser();
        } catch (err: any) {
          setFeedback({ type: 'error', text: err.message || 'Failed to upload cover photo.' });
        } finally {
          setIsUploadingCover(false);
        }
      };
      reader.readAsDataURL(file);
    } catch {
      setIsUploadingCover(false);
      setFeedback({ type: 'error', text: 'Failed to process selected image file.' });
    }
  };

  // Direct Photo URL setter
  const handleSetAvatarUrl = async (url: string) => {
    setIsUploadingAvatar(true);
    setFeedback(null);
    try {
      await api.patch('/users/me/profile', { avatarUrl: url });
      setAvatarUrl(url);
      setFeedback({ type: 'success', text: 'Profile photo updated!' });
      setShowAvatarModal(false);
      await loadProfile();
      if (refreshUser) await refreshUser();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to update photo.' });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Direct Cover URL setter
  const handleSetCoverUrl = async (url: string) => {
    setIsUploadingCover(true);
    setFeedback(null);
    try {
      await api.patch('/users/me/profile', { coverUrl: url });
      setCoverUrl(url);
      setFeedback({ type: 'success', text: 'Profile cover updated!' });
      setShowCoverModal(false);
      await loadProfile();
      if (refreshUser) await refreshUser();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to update cover.' });
    } finally {
      setIsUploadingCover(false);
    }
  };

  // Remove Photo
  const handleRemoveAvatar = async () => {
    if (!confirm('Remove your profile photo and revert to standard initials?')) return;
    setIsUploadingAvatar(true);
    setFeedback(null);
    try {
      await api.patch('/users/me/profile', { avatarUrl: null });
      setAvatarUrl('');
      setFeedback({ type: 'success', text: 'Profile photo removed.' });
      setShowAvatarModal(false);
      await loadProfile();
      if (refreshUser) await refreshUser();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to remove photo.' });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Remove Cover
  const handleRemoveCover = async () => {
    if (!confirm('Remove your cover photo and revert to standard background?')) return;
    setIsUploadingCover(true);
    setFeedback(null);
    try {
      await api.patch('/users/me/profile', { coverUrl: null });
      setCoverUrl('');
      setFeedback({ type: 'success', text: 'Cover photo removed.' });
      setShowCoverModal(false);
      await loadProfile();
      if (refreshUser) await refreshUser();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to remove cover.' });
    } finally {
      setIsUploadingCover(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);
    try {
      await api.patch('/users/me/profile', {
        name,
        profession,
        industry,
        company,
        location,
        bio,
        avatarUrl: avatarUrl || null,
        coverUrl: coverUrl || null,
      });
      setFeedback({ type: 'success', text: '🎉 Profile and professional dossier successfully updated!' });
      await loadProfile();
      if (refreshUser) await refreshUser();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to update profile.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 6) {
      setPasswordFeedback({ type: 'error', text: 'New password must be at least 6 characters long' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordFeedback({ type: 'error', text: 'New passwords do not match' });
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await changePassword(currentPassword, newPassword);
      setPasswordFeedback({ type: 'success', text: res.message || 'Password updated successfully!' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err: any) {
      setPasswordFeedback({ type: 'error', text: err.message || 'Failed to update password. Please check your current password.' });
    } finally {
      setIsChangingPassword(false);
    }
  };

  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col justify-center items-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center animate-pulse">
            <User className="w-5 h-5 text-emerald-700" />
          </div>
          <p className="text-xs font-mono text-slate-500">Loading Intelligence Dossier...</p>
        </div>
      </div>
    );
  }

  const initial = (name || authUser?.email || 'U')[0].toUpperCase();
  const isAdmin = authUser?.role === 'ADMIN';

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col">
      <Navbar lang="en" onToggleLang={() => {}} />

      {/* Hidden File Inputs for Direct Device Upload */}
      <input
        ref={avatarFileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleAvatarFileChange}
      />
      <input
        ref={coverFileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleCoverFileChange}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-emerald-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Radar Feed</span>
          </Link>

          {isAdmin && (
            <Link
              href="/admin/users"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-xs font-bold hover:bg-purple-100 transition-colors"
            >
              <span>⚡</span>
              <span>Superadmin Member Directory</span>
            </Link>
          )}
        </div>

        {/* ─── Pending Admin Team Invitations ───────────────────────────────── */}
        {pendingInvitations.length > 0 && (
          <div className="space-y-3">
            {pendingInvitations.map((inv) => (
              <div
                key={inv.id}
                className="p-5 rounded-3xl bg-gradient-to-r from-purple-950 via-slate-900 to-indigo-950 text-white border border-purple-800/40 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-purple-500/20 border border-purple-400/30 text-amber-300 flex items-center justify-center shrink-0">
                    <Crown className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-purple-500/30 text-purple-200 text-[10px] font-mono font-bold uppercase tracking-wider mb-1 border border-purple-400/20">
                      <span>ADMIN TEAM INVITATION</span>
                    </div>
                    <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                      <span>Appointed as {inv.customRole?.name || 'Administrator'}</span>
                    </h3>
                    <p className="text-xs text-purple-200/80 mt-0.5">
                      Invited by <strong>{inv.invitedBy?.name || 'Superadmin'}</strong> • Includes {inv.customRole?.permissions?.length || 0} administrative capabilities
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:shrink-0">
                  <button
                    onClick={() => handleAcceptInvitation(inv.id)}
                    disabled={isRespondingInvitation}
                    className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs tracking-wider uppercase transition-all shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    Accept Appointment
                  </button>
                  <button
                    onClick={() => handleDeclineInvitation(inv.id)}
                    disabled={isRespondingInvitation}
                    className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`p-4 rounded-2xl text-xs flex items-center gap-3 shadow-2xs animate-in fade-in ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border border-rose-200 text-rose-900'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="font-semibold">{feedback.text}</span>
          </div>
        )}

        {/* ─── Hero Dossier Header with Cover & Avatar ───────────────────────── */}
        <div className="relative overflow-hidden rounded-3xl bg-slate-900 border border-slate-800 shadow-xl flex flex-col text-white">
          {/* Cover Photo Banner */}
          <div className="relative h-44 sm:h-56 md:h-64 w-full bg-slate-950 overflow-hidden group">
            {coverUrl ? (
              <img
                src={resolveMediaUrl(coverUrl)}
                alt="Profile cover banner"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 relative">
                <div className="absolute top-0 right-0 -mt-10 -mr-10 w-96 h-96 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute bottom-0 left-1/4 -mb-10 w-72 h-72 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />
                <div className="absolute inset-0 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:24px_24px] opacity-15" />
              </div>
            )}

            {/* Subtle Gradient Overlay for Text Contrast */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/30 to-black/30 pointer-events-none" />

            {/* Cover Action Button (Top Right) */}
            <div className="absolute top-3 sm:top-4 right-3 sm:right-4 z-20 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCoverModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/80 hover:bg-slate-900 text-white text-xs font-semibold backdrop-blur-md border border-white/15 shadow-lg transition-all active:scale-95 cursor-pointer"
                title="Update cover photo"
              >
                {isUploadingCover ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                ) : (
                  <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                )}
                <span className="hidden sm:inline">Update Cover</span>
                <span className="sm:hidden">Cover</span>
              </button>

              {coverUrl && (
                <button
                  type="button"
                  onClick={handleRemoveCover}
                  className="p-1.5 rounded-xl bg-slate-950/80 hover:bg-rose-950 text-slate-300 hover:text-rose-300 backdrop-blur-md border border-white/15 shadow-lg transition-all active:scale-95 cursor-pointer"
                  title="Remove custom cover"
                  aria-label="Remove cover photo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Profile Details Bar with Overlapping Avatar */}
          <div className="relative px-6 sm:px-8 pb-6 sm:pb-8 pt-0 z-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 -mt-12 sm:-mt-16">
              {/* Avatar + Main Identity */}
              <div className="flex flex-col sm:flex-row sm:items-end gap-5">
                {/* Avatar with Camera Overlay */}
                <div className="relative group shrink-0 w-24 h-24 sm:w-28 sm:h-28">
                  <div
                    className={`w-full h-full rounded-3xl overflow-hidden border-4 border-slate-900 shadow-2xl flex items-center justify-center font-black text-3xl sm:text-4xl ${
                      isAdmin
                        ? 'bg-purple-600 text-white shadow-purple-600/30'
                        : 'bg-emerald-500 text-slate-950 shadow-emerald-500/20'
                    }`}
                  >
                    {avatarUrl ? (
                      <img
                        src={resolveMediaUrl(avatarUrl)}
                        alt={name || 'Profile Avatar'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{initial}</span>
                    )}
                  </div>

                  {/* Camera Upload Badge Button */}
                  <button
                    type="button"
                    onClick={() => setShowAvatarModal(true)}
                    className="absolute inset-0 rounded-3xl bg-slate-950/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white text-[10px] font-bold gap-1 transition-opacity backdrop-blur-2xs cursor-pointer border-4 border-transparent"
                    title="Change profile photo"
                  >
                    {isUploadingAvatar ? (
                      <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
                    ) : (
                      <Camera className="w-5 h-5 text-emerald-400" />
                    )}
                    <span>Change</span>
                  </button>

                  {/* Mobile-visible camera pill in bottom corner */}
                  <button
                    type="button"
                    onClick={() => setShowAvatarModal(true)}
                    className="sm:hidden absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-lg border-2 border-slate-900 cursor-pointer"
                    title="Change photo"
                    aria-label="Change photo"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Identity Text */}
                <div className="flex-1 pb-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h1 className="text-xl sm:text-2xl font-black text-white">
                      {name || 'Radar Reader'}
                    </h1>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider ${
                        isAdmin
                          ? 'bg-purple-500/20 border border-purple-400/40 text-purple-300'
                          : 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                      }`}
                    >
                      {profileData?.role || 'READER'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 flex items-center gap-1.5 font-mono">
                    <Mail className="w-3.5 h-3.5 text-slate-500" />
                    <span>{profileData?.email}</span>
                  </p>

                  {profession && (
                    <p className="text-xs text-emerald-400 font-semibold mt-1 flex items-center gap-1.5">
                      <Briefcase className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>{profession} {company ? `at ${company}` : ''}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Stats Counters */}
              <div className="flex items-center gap-3 text-xs font-mono self-start sm:self-end">
                <div className="p-3 rounded-2xl bg-slate-800/80 border border-slate-700/80 text-center min-w-[85px] shadow-sm">
                  <span className="block text-xl font-black text-white">
                    {profileData?.interestCategories?.length || 0}
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider">Sectors</span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-800/80 border border-slate-700/80 text-center min-w-[85px] shadow-sm">
                  <span className="block text-xl font-black text-emerald-400">
                    {profileData?._count?.savedArticles || 0}
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider">Saved</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ─── Two-Column Grid: Left Profile Form, Right Tracked Sectors ─────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column (2 Cols): Edit Form */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <form
              onSubmit={handleSaveProfile}
              className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col gap-6"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-emerald-700" />
                    <span>Professional Dossier</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Your professional role helps the AI prioritize strategic implications for your sector
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>

              {/* Photo & Cover Quick Controls inside form */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center overflow-hidden shrink-0 font-bold">
                    {avatarUrl ? (
                      <img src={resolveMediaUrl(avatarUrl)} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      initial
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800">Profile Media & Branding</p>
                    <p className="text-[11px] text-slate-500">
                      {avatarUrl ? 'Custom photo active' : 'Default initials'} • {coverUrl ? 'Custom cover banner active' : 'Standard theme cover'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAvatarModal(true)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-emerald-500 hover:text-emerald-700 font-bold transition-all shadow-2xs flex items-center gap-1 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCoverModal(true)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-emerald-500 hover:text-emerald-700 font-bold transition-all shadow-2xs flex items-center gap-1 cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Cover</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Shakir Alam"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 focus:outline-none transition-all font-medium"
                  />
                </div>

                <div>
                  <RoleSelector
                    label="Profession / Job Title"
                    description="AI tailors dossier impacts to this role:"
                    value={profession}
                    onChange={(val) => setProfession(val)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Industry Sector</label>
                  <input
                    type="text"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    placeholder="e.g. Technology / Banking & Finance"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 focus:outline-none transition-all font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Company / Organization</label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Grameenphone / BRAC Bank / Tech Corp"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 focus:outline-none transition-all font-medium"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Location / City</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Dhaka, Bangladesh"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 focus:outline-none transition-all font-medium"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Professional Bio</label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Brief background about your focus areas, policy interests, or research background..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 focus:outline-none transition-all resize-none font-medium"
                  />
                </div>
              </div>
            </form>

            {/* Account Security & Password Card */}
            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col gap-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-emerald-700" />
                    <span>Account Security & Password</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Update your login credentials securely from your profile
                  </p>
                </div>
              </div>

              {passwordFeedback && (
                <div
                  className={`p-4 rounded-2xl text-xs flex items-center gap-3 ${
                    passwordFeedback.type === 'success'
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border border-rose-200 text-rose-900'
                  }`}
                >
                  {passwordFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span className="font-semibold">{passwordFeedback.text}</span>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Current Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPasswordFields ? 'text' : 'password'}
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 focus:outline-none transition-all font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswordFields(!showPasswordFields)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none p-1 cursor-pointer"
                    >
                      {showPasswordFields ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      New Password
                    </label>
                    <input
                      type={showPasswordFields ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 focus:outline-none transition-all font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Confirm New Password
                    </label>
                    <input
                      type={showPasswordFields ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 focus:outline-none transition-all font-medium"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={isChangingPassword || !currentPassword || !newPassword || !confirmNewPassword}
                    className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-bold text-xs tracking-wider uppercase transition-all shadow-sm disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{isChangingPassword ? 'Updating Password...' : 'Change Password'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Right Column (1 Col): Tracked Interests & Calibration */}
          <div className="flex flex-col gap-6">
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-emerald-700" />
                  <h3 className="font-extrabold text-sm text-slate-900">Tracked Sectors</h3>
                </div>
                <Link
                  href="/onboarding"
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  Calibrate →
                </Link>
              </div>

              <p className="text-xs text-slate-500">
                The AI news algorithm prioritizes and highlights intelligence dossiers matching these sectors:
              </p>

              <div className="flex flex-wrap gap-2">
                {profileData?.interestCategories && profileData.interestCategories.length > 0 ? (
                  profileData.interestCategories.map((cat) => (
                    <div
                      key={cat.id}
                      className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-800 flex items-center gap-1.5"
                    >
                      <span>{cat.icon || '📌'}</span>
                      <span>{cat.nameEn}</span>
                    </div>
                  ))
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center w-full">
                    <p className="text-xs text-slate-500">No specific interests calibrated yet.</p>
                    <Link
                      href="/onboarding"
                      className="mt-2 inline-block px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 transition-colors"
                    >
                      Calibrate Interests Now
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Account Details Box */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col gap-3 text-xs">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>Account Timeline</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <span className="text-slate-500">Member Since:</span>
                <span className="font-mono font-bold text-slate-800">
                  {profileData?.createdAt
                    ? new Date(profileData.createdAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })
                    : '—'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <span className="text-slate-500">Account Role:</span>
                <span className="font-mono font-bold text-slate-800">{profileData?.role}</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ─── Profile Photo Update Modal ─────────────────────────────────────── */}
      {showAvatarModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-emerald-600" />
                <h3 className="font-black text-sm text-slate-900">Update Profile Photo</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAvatarModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Current Photo Preview */}
            <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-900 text-white flex items-center justify-center font-black text-2xl shrink-0 shadow-sm">
                {avatarUrl ? (
                  <img src={resolveMediaUrl(avatarUrl)} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <span>{initial}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-xs text-slate-800 truncate">{name || 'Your Profile Photo'}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Recommended: Square format (JPG, PNG, WebP) up to 8MB</p>
              </div>
            </div>

            {/* Option 1: Upload from Computer */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-emerald-600" />
                <span>Upload from Device</span>
              </label>
              <button
                type="button"
                onClick={() => avatarFileInputRef.current?.click()}
                disabled={isUploadingAvatar}
                className="w-full py-2.5 px-4 rounded-xl border border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/50 hover:bg-emerald-50 text-emerald-900 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isUploadingAvatar ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                    <span>Uploading photo...</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-4 h-4 text-emerald-700" />
                    <span>Choose Image File...</span>
                  </>
                )}
              </button>
            </div>

            {/* Option 2: Preset Professional Avatars */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-emerald-600" />
                <span>Or Choose Curated Persona</span>
              </label>
              <div className="grid grid-cols-4 gap-2">
                {PRESET_AVATARS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSetAvatarUrl(preset.url)}
                    className={`relative p-1 rounded-2xl border transition-all hover:scale-105 cursor-pointer ${
                      avatarUrl === preset.url
                        ? 'border-emerald-600 ring-2 ring-emerald-500/20 shadow-sm'
                        : 'border-slate-200 hover:border-emerald-300'
                    }`}
                    title={preset.name}
                  >
                    <img
                      src={preset.url}
                      alt={preset.name}
                      className="w-full aspect-square rounded-xl object-cover"
                    />
                    {avatarUrl === preset.url && (
                      <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow">
                        <Check className="w-2.5 h-2.5" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Option 3: Direct URL Input */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <LinkIcon className="w-3.5 h-3.5 text-emerald-600" />
                <span>Or Paste Image URL</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="https://example.com/photo.jpg"
                  value={customAvatarInput}
                  onChange={(e) => setCustomAvatarInput(e.target.value)}
                  className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (customAvatarInput.trim()) {
                      handleSetAvatarUrl(customAvatarInput.trim());
                      setCustomAvatarInput('');
                    }
                  }}
                  disabled={!customAvatarInput.trim() || isUploadingAvatar}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-emerald-700 transition-colors disabled:opacity-40 cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Remove Photo */}
            {avatarUrl && (
              <div className="pt-2 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  disabled={isUploadingAvatar}
                  className="text-xs text-rose-600 hover:text-rose-800 font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Custom Photo</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── Profile Cover Update Modal ─────────────────────────────────────── */}
      {showCoverModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-emerald-600" />
                <h3 className="font-black text-sm text-slate-900">Update Cover Banner</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCoverModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Current Cover Preview */}
            <div className="relative h-28 w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 shadow-inner">
              {coverUrl ? (
                <img src={resolveMediaUrl(coverUrl)} alt="Cover preview" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 flex items-center justify-center text-xs font-mono text-slate-400">
                  Default Radar Gradient
                </div>
              )}
            </div>

            {/* Option 1: Upload Cover from Computer */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-emerald-600" />
                <span>Upload from Device</span>
              </label>
              <button
                type="button"
                onClick={() => coverFileInputRef.current?.click()}
                disabled={isUploadingCover}
                className="w-full py-2.5 px-4 rounded-xl border border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/50 hover:bg-emerald-50 text-emerald-900 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isUploadingCover ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                    <span>Uploading cover banner...</span>
                  </>
                ) : (
                  <>
                    <ImageIcon className="w-4 h-4 text-emerald-700" />
                    <span>Choose Cover File...</span>
                  </>
                )}
              </button>
            </div>

            {/* Option 2: Curated High-Resolution Presets */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-emerald-600" />
                <span>Or Choose Curated Theme</span>
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {PRESET_COVERS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSetCoverUrl(preset.url)}
                    className={`relative p-2 rounded-2xl border text-left transition-all hover:border-emerald-400 group cursor-pointer ${
                      coverUrl === preset.url
                        ? 'border-emerald-600 bg-emerald-50/50 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="h-14 w-full rounded-xl overflow-hidden mb-1.5 bg-slate-900">
                      <img
                        src={preset.url}
                        alt={preset.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-[11px] text-slate-900">{preset.name}</p>
                      {coverUrl === preset.url && (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Option 3: Direct Cover URL Input */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <LinkIcon className="w-3.5 h-3.5 text-emerald-600" />
                <span>Or Paste Image URL</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="https://example.com/cover.jpg"
                  value={customCoverInput}
                  onChange={(e) => setCustomCoverInput(e.target.value)}
                  className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (customCoverInput.trim()) {
                      handleSetCoverUrl(customCoverInput.trim());
                      setCustomCoverInput('');
                    }
                  }}
                  disabled={!customCoverInput.trim() || isUploadingCover}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-emerald-700 transition-colors disabled:opacity-40 cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Remove Cover */}
            {coverUrl && (
              <div className="pt-2 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={handleRemoveCover}
                  disabled={isUploadingCover}
                  className="text-xs text-rose-600 hover:text-rose-800 font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Custom Cover</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
