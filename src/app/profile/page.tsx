'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, FullUser } from '../../lib/api';
import { useAuth } from '../../providers/auth-context';
import { Navbar } from '../../components/layout/Navbar';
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
} from 'lucide-react';

export default function MyProfilePage() {
  const router = useRouter();
  const { user: authUser, isLoading: isAuthLoading } = useAuth();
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

  const loadProfile = async () => {
    setIsLoading(true);
    try {
      const data = await api.get<FullUser>('/users/me/profile');
      setProfileData(data);
      setName(data.name || '');
      setProfession(data.profile?.profession || '');
      setIndustry(data.profile?.industry || '');
      setCompany(data.profile?.company || '');
      setLocation(data.profile?.location || '');
      setBio(data.profile?.bio || '');
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load profile details.' });
    } finally {
      setIsLoading(false);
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
      });
      setFeedback({ type: 'success', text: '🎉 Profile and professional dossier successfully updated!' });
      await loadProfile();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to update profile.' });
    } finally {
      setIsSaving(false);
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

        {/* Hero Card with Dossier Overview */}
        <div className="relative overflow-hidden rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 text-white shadow-xl">
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/3 -mb-10 w-60 h-60 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-3xl flex items-center justify-center font-black text-2xl shadow-xl shrink-0 ${
                  isAdmin
                    ? 'bg-purple-600 text-white shadow-purple-600/30'
                    : 'bg-emerald-500 text-slate-950 shadow-emerald-500/20'
                }`}
              >
                {initial}
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1">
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
                  <p className="text-xs text-emerald-400 font-semibold mt-1">
                    {profession} {company ? `at ${company}` : ''}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono">
              <div className="p-3 rounded-2xl bg-slate-800/80 border border-slate-700 text-center min-w-[90px]">
                <span className="block text-xl font-black text-white">
                  {profileData?.interestCategories?.length || 0}
                </span>
                <span className="text-[10px] text-slate-400 uppercase">Sectors</span>
              </div>
              <div className="p-3 rounded-2xl bg-slate-800/80 border border-slate-700 text-center min-w-[90px]">
                <span className="block text-xl font-black text-emerald-400">
                  {profileData?._count?.savedArticles || 0}
                </span>
                <span className="text-[10px] text-slate-400 uppercase">Saved</span>
              </div>
            </div>
          </div>
        </div>

        {/* Two-Column Grid: Left Profile Form, Right Tracked Sectors */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column (2 Cols): Edit Professional Dossier */}
          <div className="lg:col-span-2">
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
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Shakir Alam"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 focus:outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Profession / Job Title</label>
                  <input
                    type="text"
                    value={profession}
                    onChange={(e) => setProfession(e.target.value)}
                    placeholder="e.g. Software Engineer / Financial Analyst"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 focus:outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Industry Sector</label>
                  <input
                    type="text"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    placeholder="e.g. Technology / Banking & Finance"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 focus:outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Company / Organization</label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Grameenphone / BRAC Bank / Tech Corp"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 focus:outline-none transition-all"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Location / City</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Dhaka, Bangladesh"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 focus:outline-none transition-all"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Professional Bio</label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Brief background about your focus areas, policy interests, or research background..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/10 focus:outline-none transition-all resize-none"
                  />
                </div>
              </div>
            </form>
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
    </div>
  );
}
