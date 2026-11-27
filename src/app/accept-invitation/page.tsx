'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/providers/auth-context';
import {
  Radio,
  Crown,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Loader2,
  Check,
  X,
  LogOut,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
} from 'lucide-react';

interface InvitationDetails {
  id: string;
  email: string;
  name?: string | null;
  needsPasswordSetup?: boolean;
  roleName: string;
  roleDescription?: string | null;
  permissions: string[];
  inviterName: string;
  status: string;
  isExpired: boolean;
  expiresAt: string;
}

function AcceptInvitationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const { user, token: authToken, refreshUser, logout } = useAuth();

  const [invitation, setInvitation] = useState<InvitationDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAccepting, setIsAccepting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Password Setup States
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSettingPassword, setIsSettingPassword] = useState(false);
  const [passwordSuccessMessage, setPasswordSuccessMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setError('Invalid or missing invitation token.');
      setIsLoading(false);
      return;
    }

    const fetchInvitation = async () => {
      try {
        const data = await api.get<InvitationDetails>(`/admin/team/invitations/token/${token}`);
        setInvitation(data);
        if (data.isExpired || data.status !== 'PENDING') {
          setError(`This invitation is ${data.status.toLowerCase()} and cannot be used.`);
        }
      } catch (err: any) {
        setError(err.message || 'Invitation not found or has expired.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchInvitation();
  }, [token]);

  const handleAccept = async () => {
    if (!invitation) return;
    setIsAccepting(true);
    setError('');

    try {
      await api.post(`/users/me/team-invitations/${invitation.id}/accept`, {});
      setSuccess(true);
      if (refreshUser) await refreshUser();
      setTimeout(() => {
        router.push('/admin');
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Failed to accept invitation. Please ensure you are signed in with the invited account.');
    } finally {
      setIsAccepting(false);
    }
  };

  const handleDecline = async () => {
    if (!invitation) return;
    if (!confirm('Are you sure you want to decline this team invitation?')) return;

    try {
      await api.post(`/users/me/team-invitations/${invitation.id}/decline`, {});
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Failed to decline invitation.');
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setPasswordSuccessMessage('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify and try again.');
      return;
    }

    setIsSettingPassword(true);
    try {
      const res = await api.post<{ success: boolean; token: string; user: any }>(
        `/admin/team/invitations/token/${token}/set-password`,
        { password },
      );
      if (res.token) {
        localStorage.setItem('bir_token', res.token);
      }
      if (res.user) {
        localStorage.setItem('bir_user', JSON.stringify(res.user));
      }
      if (refreshUser) {
        await refreshUser();
      }
      setInvitation((prev) => (prev ? { ...prev, needsPasswordSetup: false } : null));
      setPasswordSuccessMessage('Password saved successfully! Review your role and accept your appointment below.');
    } catch (err: any) {
      setError(err.message || 'Failed to set password. Please try again.');
    } finally {
      setIsSettingPassword(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col justify-center items-center p-4">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600 mb-3" />
        <p className="text-xs font-mono text-slate-500">Verifying team invitation...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col justify-center items-center px-4 py-12">
      <div className="max-w-md w-full">
        {/* Brand */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2.5 mb-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center shadow-md">
              <Radio className="w-5 h-5 text-white animate-pulse" />
            </div>
            <span className="font-extrabold text-xl tracking-tight text-slate-900">
              BANGLADESH <span className="text-emerald-700">RADAR</span>
            </span>
          </Link>
          <h2 className="text-xl font-black text-slate-900">Admin Team Invitation</h2>
          <p className="text-xs text-slate-500 mt-1">
            Accept your administrative appointment and capabilities
          </p>
        </div>

        {/* Card */}
        <div className="p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {success ? (
            <div className="text-center py-4 space-y-3">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto border-2 border-emerald-200">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-base text-slate-900">Welcome to the Team!</h3>
              <p className="text-xs text-slate-500">
                Your role has been upgraded to <strong>{invitation?.roleName}</strong>. Redirecting to admin console...
              </p>
            </div>
          ) : invitation && !invitation.isExpired && invitation.status === 'PENDING' ? (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-purple-50/70 border border-purple-100 text-center">
                <div className="w-10 h-10 bg-purple-100 text-purple-700 rounded-xl flex items-center justify-center mx-auto mb-2">
                  <Crown className="w-5 h-5 text-amber-500" />
                </div>
                <p className="text-xs text-slate-500">You have been invited by</p>
                <p className="font-bold text-xs text-slate-800">{invitation.inviterName}</p>
                <p className="text-xs text-slate-500 mt-2">to join as</p>
                <div className="inline-block px-3 py-1 mt-1 rounded-xl bg-white border border-purple-200 font-extrabold text-sm text-purple-900 shadow-2xs">
                  {invitation.roleName}
                </div>
                {invitation.roleDescription && (
                  <p className="text-[11px] text-slate-500 mt-2 px-2">
                    {invitation.roleDescription}
                  </p>
                )}
              </div>

              {/* Capabilities preview */}
              {invitation.permissions.length > 0 && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Included Administrative Capabilities ({invitation.permissions.length})
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {invitation.permissions.map((p) => (
                      <span
                        key={p}
                        className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-mono text-slate-700"
                      >
                        {p.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Password Feedback */}
              {passwordSuccessMessage && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{passwordSuccessMessage}</span>
                </div>
              )}

              {/* Step 1: Set Password if Required */}
              {invitation.needsPasswordSetup ? (
                <form onSubmit={handleSetPassword} className="space-y-4 pt-2">
                  <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-xs text-indigo-900">
                    <div className="flex items-center gap-1.5 font-bold text-indigo-950 mb-1">
                      <KeyRound className="w-4 h-4 text-indigo-600" />
                      <span>Step 1: Set Your Account Password</span>
                    </div>
                    <p className="text-[11px] text-indigo-900/80 leading-relaxed">
                      You have been appointed to the admin team for <strong className="text-indigo-950 font-bold">{invitation.email}</strong>. Please create a password to activate your credentials and proceed to review your role.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        New Password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="At least 6 characters"
                          className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Confirm Password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter your password"
                          className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSettingPassword || !password || !confirmPassword}
                      className="w-full py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs tracking-wider uppercase transition-all shadow-sm disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer mt-2"
                    >
                      {isSettingPassword ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Saving Password...</span>
                        </>
                      ) : (
                        <>
                          <span>Save Password & Review Appointment</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              ) : !user ? (
                /* User Login State Check */
                <div className="pt-2">
                  <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-100 text-xs text-purple-900 mb-4">
                    <p className="font-bold">Sign In Required</p>
                    <p className="text-[11px] text-purple-800/80 mt-0.5 leading-relaxed">
                      Please sign in with <strong className="text-purple-950 font-bold">{invitation.email}</strong> to review and accept this appointment.
                    </p>
                  </div>
                  <Link
                    href={`/login?email=${encodeURIComponent(invitation.email)}&redirect=${encodeURIComponent(`/accept-invitation?token=${token}`)}`}
                    className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-purple-700 text-white font-bold text-xs tracking-wider uppercase transition-all shadow-sm flex items-center justify-center gap-2"
                  >
                    <span>Sign In with {invitation.email}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : user.email.toLowerCase() !== invitation.email.toLowerCase() ? (
                <div className="pt-2 space-y-4">
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900">
                    <div className="flex items-center gap-2 font-bold text-xs text-amber-900">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Wrong User Account</span>
                    </div>
                    <p className="text-xs text-amber-900/90 mt-2 leading-relaxed">
                      You are currently signed in as <strong className="text-slate-900 font-bold">{user.email}</strong>.
                    </p>
                    <p className="text-xs text-amber-900/90 mt-1 leading-relaxed">
                      This team invitation was sent exclusively to <strong className="text-purple-900 font-bold">{invitation.email}</strong>.
                    </p>
                    <p className="text-[11px] text-amber-800 mt-2 font-medium">
                      To accept or decline this appointment, please sign in with the invited email address.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        router.push(`/login?email=${encodeURIComponent(invitation.email)}&redirect=${encodeURIComponent(`/accept-invitation?token=${token}`)}`);
                      }}
                      className="w-full py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs tracking-wider uppercase transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Sign In with Right Email ({invitation.email})</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        router.push('/login');
                      }}
                      className="w-full py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Log Out of {user.email}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 pt-2">
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Signed in as verified recipient: <strong>{user.email}</strong></span>
                  </div>

                  <button
                    onClick={handleAccept}
                    disabled={isAccepting}
                    className="w-full py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs tracking-wider uppercase transition-all shadow-sm disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{isAccepting ? 'Joining Team...' : 'Accept Invitation & Enter Admin'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    onClick={handleDecline}
                    className="w-full py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-rose-600 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Decline Invitation
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-4 space-y-3">
              <p className="text-xs text-slate-500">
                This invitation is invalid or no longer active.
              </p>
              <Link
                href="/"
                className="inline-block px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs"
              >
                Return to Radar Home
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AcceptInvitationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center text-xs font-mono text-slate-400">
          Loading...
        </div>
      }
    >
      <AcceptInvitationContent />
    </Suspense>
  );
}
