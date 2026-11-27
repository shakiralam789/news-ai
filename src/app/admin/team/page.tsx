'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { api, resolveMediaUrl } from '@/lib/api';
import { useAuth } from '@/providers/auth-context';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Users,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  X,
  Check,
  Key,
  Layers,
  Sparkles,
  Loader2,
  UserPlus,
  Sliders,
  Crown,
  Lock,
  Mail,
  Send,
  RotateCcw,
  Clock,
  UserCheck,
  UserX,
  Search,
} from 'lucide-react';

interface SystemPermissionDef {
  key: string;
  label: string;
  category: string;
  description: string;
}

interface CustomRoleItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  permissions: string[];
  isSystem: boolean;
  createdAt: string;
  _count?: {
    users: number;
  };
}

interface TeamMember {
  id: string;
  email: string;
  name: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR' | 'USER';
  customRoleId?: string | null;
  customRole?: CustomRoleItem | null;
  isActive: boolean;
  avatarUrl?: string;
  profession?: string;
  createdAt: string;
}

interface TeamInvitationItem {
  id: string;
  email: string;
  userId?: string | null;
  customRoleId?: string | null;
  token: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'REVOKED' | 'EXPIRED';
  expiresAt: string;
  createdAt: string;
  customRole?: { id: string; name: string } | null;
  user?: { id: string; name: string; email: string; profile?: { avatarUrl?: string } } | null;
  invitedBy?: { id: string; name: string; email: string } | null;
}

function AdminTeamContent() {
  const searchParams = useSearchParams();
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'ROLES' | 'MEMBERS'>('MEMBERS');
  const [memberSubTab, setMemberSubTab] = useState<'ACTIVE' | 'INVITATIONS'>('ACTIVE');
  const [roles, setRoles] = useState<CustomRoleItem[]>([]);
  const [permissions, setPermissions] = useState<SystemPermissionDef[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [invitations, setInvitations] = useState<TeamInvitationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Role Create / Edit Modal State
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [roleFormName, setRoleFormName] = useState('');
  const [roleFormDesc, setRoleFormDesc] = useState('');
  const [roleFormPermissions, setRoleFormPermissions] = useState<string[]>([]);
  const [isSubmittingRole, setIsSubmittingRole] = useState(false);

  // Member Modal State: Two-Way Flow ('INVITE_EXISTING' or 'DIRECT_CREATE')
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [addMemberMode, setAddMemberMode] = useState<'INVITE_EXISTING' | 'DIRECT_CREATE'>('INVITE_EXISTING');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteCustomRoleId, setInviteCustomRoleId] = useState('');
  const [isInviting, setIsInviting] = useState(false);

  // User search states for invite
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [selectedUserObj, setSelectedUserObj] = useState<any | null>(null);

  // Direct create fields
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [selectedCustomRoleId, setSelectedCustomRoleId] = useState<string>('');
  const [isSuperAdminAssignment, setIsSuperAdminAssignment] = useState(false);
  const [isSubmittingMember, setIsSubmittingMember] = useState(false);
  const [memberModalError, setMemberModalError] = useState<string | null>(null);

  // Member Edit Role Modal State
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [editMemberCustomRoleId, setEditMemberCustomRoleId] = useState<string>('');
  const [editMemberIsSuperAdmin, setEditMemberIsSuperAdmin] = useState(false);

  // Invitation table action states
  const [resendingInvId, setResendingInvId] = useState<string | null>(null);
  const [revokingInvId, setRevokingInvId] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [rolesData, permsData, membersData, invsData] = await Promise.all([
        api.get<CustomRoleItem[]>('/admin/team/roles'),
        api.get<SystemPermissionDef[]>('/admin/team/permissions'),
        api.get<TeamMember[]>('/admin/team/members'),
        api.get<TeamInvitationItem[]>('/admin/team/invitations').catch(() => []),
      ]);
      setRoles(rolesData || []);
      setPermissions(permsData || []);
      setTeamMembers(membersData || []);
      setInvitations(invsData || []);
      if (rolesData && rolesData.length > 0) {
        if (!selectedCustomRoleId) setSelectedCustomRoleId(rolesData[0].id);
        if (!inviteCustomRoleId) setInviteCustomRoleId(rolesData[0].id);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load team data.' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Check URL query parameters (e.g. from User Directory ?inviteEmail=...)
  useEffect(() => {
    const emailParam = searchParams.get('inviteEmail');
    if (emailParam) {
      setActiveTab('MEMBERS');
      setMemberSubTab('INVITATIONS');
      setInviteEmail(emailParam);
      setUserSearchQuery(emailParam);
      setAddMemberMode('INVITE_EXISTING');
      setShowMemberModal(true);
    }
  }, [searchParams]);

  // Debounced API search for existing registered users
  useEffect(() => {
    if (!showMemberModal || addMemberMode !== 'INVITE_EXISTING') return;

    const query = userSearchQuery.trim();
    if (!query) {
      setSearchResults([]);
      setIsSearchingUsers(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingUsers(true);
      try {
        const users = await api.get<any[]>(
          `/admin/team/search-users?search=${encodeURIComponent(query)}`,
        );
        setSearchResults(users || []);
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearchingUsers(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [userSearchQuery, showMemberModal, addMemberMode]);

  const handleSelectUser = (u: any) => {
    setSelectedUserObj(u);
    setInviteEmail(u.email);
    setUserSearchQuery(u.email);
    setShowUserDropdown(false);
  };

  const handleClearSelectedUser = () => {
    setSelectedUserObj(null);
    setInviteEmail('');
    setUserSearchQuery('');
  };

  const closeMemberModal = () => {
    setShowMemberModal(false);
    setSelectedUserObj(null);
    setInviteEmail('');
    setUserSearchQuery('');
    setShowUserDropdown(false);
    setMemberModalError(null);
  };

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';

  // ─── ROLE CRUD HANDLERS ────────────────────────────────────────────────────

  const openCreateRoleModal = () => {
    setEditingRoleId(null);
    setRoleFormName('');
    setRoleFormDesc('');
    setRoleFormPermissions([]);
    setShowRoleModal(true);
  };

  const openEditRoleModal = (role: CustomRoleItem) => {
    setEditingRoleId(role.id);
    setRoleFormName(role.name);
    setRoleFormDesc(role.description || '');
    setRoleFormPermissions(role.permissions || []);
    setShowRoleModal(true);
  };

  const togglePermission = (key: string) => {
    if (roleFormPermissions.includes(key)) {
      setRoleFormPermissions(roleFormPermissions.filter((p) => p !== key));
    } else {
      setRoleFormPermissions([...roleFormPermissions, key]);
    }
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleFormName.trim()) return;

    setIsSubmittingRole(true);
    try {
      if (editingRoleId) {
        await api.patch(`/admin/team/roles/${editingRoleId}`, {
          name: roleFormName.trim(),
          description: roleFormDesc.trim() || undefined,
          permissions: roleFormPermissions,
        });
        showFeedback('success', `Role "${roleFormName}" updated.`);
      } else {
        await api.post('/admin/team/roles', {
          name: roleFormName.trim(),
          description: roleFormDesc.trim() || undefined,
          permissions: roleFormPermissions,
        });
        showFeedback('success', `Custom role "${roleFormName}" created.`);
      }

      setShowRoleModal(false);
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || 'Failed to save custom role.');
    } finally {
      setIsSubmittingRole(false);
    }
  };

  const handleDeleteRole = async (role: CustomRoleItem) => {
    if (role.isSystem) {
      showFeedback('error', 'Default system roles cannot be deleted.');
      return;
    }
    if (!confirm(`Are you sure you want to delete role "${role.name}"? Users with this role will be demoted to USER.`)) {
      return;
    }

    try {
      await api.delete(`/admin/team/roles/${role.id}`);
      showFeedback('success', `Role "${role.name}" deleted.`);
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || 'Failed to delete role.');
    }
  };

  // ─── TEAM MEMBER HANDLERS (TWO WAYS) ───────────────────────────────────────

  // Method 1: Invite Existing User
  const handleInviteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberModalError(null);
    if (!inviteEmail.trim()) {
      setMemberModalError('Please specify an email address to invite.');
      return;
    }

    setIsInviting(true);
    try {
      const res = await api.post<{ message: string }>('/admin/team/invite', {
        email: inviteEmail.trim(),
        customRoleId: inviteCustomRoleId || (roles[0]?.id || undefined),
      });

      showFeedback('success', res.message || `Team invitation dispatched to ${inviteEmail}`);
      closeMemberModal();
      setMemberSubTab('INVITATIONS');
      await loadData();
    } catch (err: any) {
      setMemberModalError(err.message || 'Failed to dispatch team invitation.');
    } finally {
      setIsInviting(false);
    }
  };

  // Method 2: Direct Create Team Member (Onboarding via email password setup)
  const handleDirectCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberModalError(null);
    if (!memberEmail.trim() || !memberName.trim()) {
      setMemberModalError('Please provide both full name and email address.');
      return;
    }

    setIsSubmittingMember(true);
    try {
      const res = await api.post<{ message: string }>('/admin/team/direct-create', {
        name: memberName.trim(),
        email: memberEmail.trim(),
        customRoleId: isSuperAdminAssignment ? undefined : selectedCustomRoleId || (roles[0]?.id || undefined),
      });

      showFeedback('success', res.message || `Onboarding invitation dispatched to ${memberEmail}.`);
      closeMemberModal();
      setMemberName('');
      setMemberEmail('');
      setMemberSubTab('INVITATIONS');
      await loadData();
    } catch (err: any) {
      setMemberModalError(err.message || 'Failed to create team member.');
    } finally {
      setIsSubmittingMember(false);
    }
  };

  const handleRevokeInvitation = async (invId: string) => {
    if (revokingInvId || resendingInvId) return;
    if (!confirm('Are you sure you want to revoke this pending invitation?')) return;
    setRevokingInvId(invId);
    try {
      await api.delete(`/admin/team/invitations/${invId}`);
      showFeedback('success', 'Invitation revoked successfully.');
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || 'Failed to revoke invitation.');
    } finally {
      setRevokingInvId(null);
    }
  };

  const handleResendInvitation = async (invId: string) => {
    if (resendingInvId || revokingInvId) return;
    setResendingInvId(invId);
    try {
      const res = await api.post<{ message: string }>(`/admin/team/invitations/${invId}/resend`, {});
      showFeedback('success', res.message || 'Invitation email resent successfully.');
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || 'Failed to resend invitation.');
    } finally {
      setResendingInvId(null);
    }
  };

  const handleSaveMemberRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;

    try {
      await api.patch(`/admin/team/members/${editingMember.id}`, {
        customRoleId: editMemberIsSuperAdmin ? null : editMemberCustomRoleId || null,
        isSuperAdmin: editMemberIsSuperAdmin,
      });
      showFeedback('success', `Updated ${editingMember.name}'s role.`);
      setEditingMember(null);
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || 'Failed to update member role.');
    }
  };

  const handleToggleMemberStatus = async (member: TeamMember) => {
    try {
      await api.patch(`/admin/team/members/${member.id}`, {
        isActive: !member.isActive,
      });
      showFeedback('success', `${member.name} status updated.`);
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || 'Failed to toggle status.');
    }
  };

  const handleRemoveMember = async (member: TeamMember) => {
    if (!confirm(`Are you sure you want to remove ${member.name} from the administrative team?`)) return;

    try {
      await api.delete(`/admin/team/members/${member.id}`);
      showFeedback('success', `${member.name} removed from admin team.`);
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || 'Failed to remove member.');
    }
  };

  // Group permissions by category
  const categories = Array.from(new Set(permissions.map((p) => p.category)));

  return (
    <div className="space-y-6">
      {/* ─── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200 text-[10px] font-mono font-bold mb-1">
            <ShieldCheck className="w-3 h-3 text-purple-600" />
            <span>ROLE-BASED ACCESS CONTROL (RBAC)</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
            <span>Admin Team & Custom Role Permissions</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure custom administrative roles, invite existing members, and assign granular system capabilities.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'ROLES' ? (
            <button
              onClick={openCreateRoleModal}
              className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Custom Role</span>
            </button>
          ) : (
            <button
              onClick={() => {
                setAddMemberMode('INVITE_EXISTING');
                setShowMemberModal(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add / Invite Team Member</span>
            </button>
          )}
        </div>
      </div>

      {/* Global Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between animate-in fade-in duration-200 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="p-1 hover:bg-black/5 rounded-md cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('MEMBERS')}
          className={`px-4 py-2.5 font-bold text-xs flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeTab === 'MEMBERS'
              ? 'border-purple-600 text-purple-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Team Directory & Invitations ({teamMembers.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('ROLES')}
          className={`px-4 py-2.5 font-bold text-xs flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeTab === 'ROLES'
              ? 'border-purple-600 text-purple-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>Custom Roles ({roles.length})</span>
        </button>
      </div>

      {/* ─── TAB 1: CUSTOM ROLES CRUD ───────────────────────────────────────── */}
      {activeTab === 'ROLES' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Superadmin Card (Fixed Platform Authority) */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-purple-900 to-indigo-950 text-white shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-500/30 text-purple-200 border border-purple-400/30 flex items-center gap-1">
                    <Crown className="w-3 h-3 text-amber-300" />
                    <span>System Owner</span>
                  </span>
                  <span className="text-[11px] font-mono text-purple-300">Unrestricted</span>
                </div>
                <h3 className="text-base font-black text-white">Super Admin</h3>
                <p className="text-xs text-purple-200/80 mt-1">
                  Full unrestricted bypass access to every administrative module, taxonomy, roles, and settings.
                </p>
              </div>

              <div className="pt-4 border-t border-purple-800/60 mt-4 flex items-center justify-between">
                <span className="text-[11px] font-mono text-amber-300 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  <span>All Permissions Active</span>
                </span>
                <span className="text-[10px] uppercase font-bold text-purple-300 bg-purple-800/40 px-2 py-0.5 rounded-md">
                  Permanent
                </span>
              </div>
            </div>

            {/* Custom Roles List */}
            {roles.map((role) => (
              <div
                key={role.id}
                className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:shadow-sm transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        role.isSystem
                          ? 'bg-slate-100 text-slate-700 border border-slate-200'
                          : 'bg-purple-50 text-purple-700 border border-purple-200'
                      }`}
                    >
                      {role.isSystem ? 'Default Role' : 'Custom Defined'}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {role._count?.users || 0} active members
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900">{role.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {role.description || 'No role description provided.'}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {role.permissions.slice(0, 3).map((permKey) => (
                      <span
                        key={permKey}
                        className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[10px]"
                      >
                        {permKey}
                      </span>
                    ))}
                    {role.permissions.length > 3 && (
                      <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 font-mono text-[10px] font-bold">
                        +{role.permissions.length - 3} more
                      </span>
                    )}
                    {role.permissions.length === 0 && (
                      <span className="text-[11px] text-slate-400 italic">No permissions granted</span>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-slate-400">
                    {role.permissions.length} capabilities
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditRoleModal(role)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-purple-700 hover:bg-purple-50 transition-colors cursor-pointer"
                      title="Edit Role & Permissions"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {!role.isSystem && (
                      <button
                        onClick={() => handleDeleteRole(role)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Delete Role"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── TAB 2: TEAM DIRECTORY & INVITATIONS ─────────────────────────────── */}
      {activeTab === 'MEMBERS' && (
        <div className="space-y-4">
          {/* Sub Navigation */}
          <div className="flex items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-slate-200">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setMemberSubTab('ACTIVE')}
                className={`px-3.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                  memberSubTab === 'ACTIVE'
                    ? 'bg-purple-50 text-purple-800 border border-purple-200'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Active Team Members ({teamMembers.length})</span>
              </button>
              <button
                onClick={() => setMemberSubTab('INVITATIONS')}
                className={`px-3.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                  memberSubTab === 'INVITATIONS'
                    ? 'bg-purple-50 text-purple-800 border border-purple-200'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>
                  Pending Invitations ({invitations.filter((i) => i.status === 'PENDING').length})
                </span>
              </button>
            </div>

            <button
              onClick={() => {
                setAddMemberMode('INVITE_EXISTING');
                setShowMemberModal(true);
              }}
              className="text-xs text-purple-700 hover:text-purple-800 font-bold flex items-center gap-1 px-3 py-1.5 rounded-xl hover:bg-purple-50 transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>+ Add / Invite</span>
            </button>
          </div>

          {/* ACTIVE MEMBERS TABLE */}
          {memberSubTab === 'ACTIVE' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {isLoading ? (
                <div className="py-20 flex flex-col items-center justify-center gap-3">
                  <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
                  <p className="text-xs text-slate-500 font-mono">Loading team members...</p>
                </div>
              ) : teamMembers.length === 0 ? (
                <div className="py-16 text-center text-slate-500">
                  <Users className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-bold text-slate-700">No administrative members found</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50/75 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                        <th className="py-3.5 px-4">Member Name</th>
                        <th className="py-3.5 px-4">Assigned Role</th>
                        <th className="py-3.5 px-4">Capabilities</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Joined</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {teamMembers.map((member) => {
                        const isMemberSuper = member.role === 'SUPER_ADMIN';
                        const memberRoleName = isMemberSuper
                          ? 'Super Admin'
                          : member.customRole?.name || 'Administrator';

                        return (
                          <tr key={member.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <div
                                  className={`w-8 h-8 rounded-xl overflow-hidden flex items-center justify-center font-bold text-xs shrink-0 ${
                                    isMemberSuper
                                      ? 'bg-purple-600 text-white shadow-purple-600/30'
                                      : 'bg-slate-900 text-white'
                                  }`}
                                >
                                  {member.avatarUrl ? (
                                    <img
                                      src={resolveMediaUrl(member.avatarUrl)}
                                      alt={member.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    member.name.charAt(0).toUpperCase()
                                  )}
                                </div>
                                <div>
                                  <p className="font-bold text-slate-900 flex items-center gap-1.5">
                                    <span>{member.name}</span>
                                    {isMemberSuper && <Crown className="w-3 h-3 text-amber-500" />}
                                  </p>
                                  <p className="text-[11px] text-slate-400 font-mono">{member.email}</p>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold ${
                                  isMemberSuper
                                    ? 'bg-purple-100 text-purple-900 border border-purple-200'
                                    : 'bg-purple-50 text-purple-800 border border-purple-200'
                                }`}
                              >
                                {isMemberSuper ? (
                                  <Crown className="w-3 h-3 text-amber-500" />
                                ) : (
                                  <Shield className="w-3 h-3 text-purple-600" />
                                )}
                                <span>{memberRoleName}</span>
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              {isMemberSuper ? (
                                <span className="text-[11px] font-bold text-purple-700">
                                  Full Platform Governance
                                </span>
                              ) : member.customRole?.permissions ? (
                                <span className="text-[11px] text-slate-600 font-mono">
                                  {member.customRole.permissions.length} system capabilities
                                </span>
                              ) : (
                                <span className="text-[11px] text-slate-400 italic">Default</span>
                              )}
                            </td>

                            <td className="py-3.5 px-4">
                              {member.isActive ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                                  <span>Active</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-500">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                  <span>Suspended</span>
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                              {new Date(member.createdAt).toLocaleDateString()}
                            </td>

                            <td className="py-3.5 px-4 text-right">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => {
                                    setEditingMember(member);
                                    setEditMemberIsSuperAdmin(member.role === 'SUPER_ADMIN');
                                    setEditMemberCustomRoleId(member.customRoleId || roles[0]?.id || '');
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                                  title="Assign Role"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  onClick={() => handleToggleMemberStatus(member)}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                                    member.isActive
                                      ? 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-rose-50 hover:text-rose-700'
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  }`}
                                >
                                  {member.isActive ? 'Suspend' : 'Activate'}
                                </button>

                                {member.id !== currentUser?.id && (
                                  <button
                                    onClick={() => handleRemoveMember(member)}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                    title="Demote to User"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* INVITATIONS TABLE */}
          {memberSubTab === 'INVITATIONS' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {invitations.length === 0 ? (
                <div className="py-16 text-center text-slate-500">
                  <Mail className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-bold text-slate-700">No invitations found</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Invite an existing reader using their registered email address.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50/75 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                        <th className="py-3.5 px-4">Invited Email / User</th>
                        <th className="py-3.5 px-4">Assigned Custom Role</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Invited By</th>
                        <th className="py-3.5 px-4">Expires</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {invitations.map((inv) => {
                        const isPending = inv.status === 'PENDING';
                        const isExpired = new Date(inv.expiresAt) < new Date() || inv.status === 'EXPIRED';

                        return (
                          <tr key={inv.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-3.5 px-4">
                              <p className="font-bold text-slate-900 font-mono">{inv.email}</p>
                              {inv.user?.name && (
                                <p className="text-[11px] text-slate-500">{inv.user.name}</p>
                              )}
                            </td>

                            <td className="py-3.5 px-4">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-purple-50 text-purple-800 border border-purple-200">
                                <Shield className="w-3 h-3 text-purple-600" />
                                <span>{inv.customRole?.name || 'Administrator'}</span>
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              {inv.status === 'ACCEPTED' ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                  <Check className="w-3 h-3" />
                                  <span>Accepted</span>
                                </span>
                              ) : inv.status === 'DECLINED' ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                                  <span>Declined</span>
                                </span>
                              ) : inv.status === 'REVOKED' ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                                  <span>Revoked</span>
                                </span>
                              ) : isExpired ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                                  <span>Expired</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                                  <Clock className="w-3 h-3 text-purple-600" />
                                  <span>Pending Acceptance</span>
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-slate-500">
                              {inv.invitedBy?.name || 'Superadmin'}
                            </td>

                            <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                              {new Date(inv.expiresAt).toLocaleDateString()}
                            </td>

                            <td className="py-3.5 px-4 text-right">
                              {isPending && !isExpired && (
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    onClick={() => handleResendInvitation(inv.id)}
                                    disabled={resendingInvId === inv.id || revokingInvId === inv.id}
                                    className="p-1.5 text-slate-500 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
                                    title={resendingInvId === inv.id ? 'Resending invitation email...' : 'Resend Invitation Email'}
                                  >
                                    {resendingInvId === inv.id ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-600" />
                                    ) : (
                                      <RotateCcw className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                  <button
                                    onClick={() => handleRevokeInvitation(inv.id)}
                                    disabled={resendingInvId === inv.id || revokingInvId === inv.id}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
                                    title={revokingInvId === inv.id ? 'Revoking invitation...' : 'Revoke Invitation'}
                                  >
                                    {revokingInvId === inv.id ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-600" />
                                    ) : (
                                      <X className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ─── MODAL: CREATE / EDIT CUSTOM ROLE ───────────────────────────────── */}
      {showRoleModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                  <Shield className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm">
                  {editingRoleId ? 'Edit Custom Role' : 'Create New Custom Role'}
                </h3>
              </div>
              <button
                onClick={() => setShowRoleModal(false)}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRole} className="space-y-4 pt-4 flex-1 overflow-y-auto pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Role Name</label>
                  <input
                    type="text"
                    required
                    value={roleFormName}
                    onChange={(e) => setRoleFormName(e.target.value)}
                    placeholder="e.g. News Curator, Compliance Officer"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                  <input
                    type="text"
                    value={roleFormDesc}
                    onChange={(e) => setRoleFormDesc(e.target.value)}
                    placeholder="Brief scope of responsibilities"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-600"
                  />
                </div>
              </div>

              {/* Permissions Matrix */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Select Role Permissions ({roleFormPermissions.length} selected)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[45vh] overflow-y-auto pr-1 border border-slate-100 p-2 rounded-xl bg-slate-50/50">
                  {permissions.map((perm) => {
                    const isChecked = roleFormPermissions.includes(perm.key);
                    return (
                      <div
                        key={perm.key}
                        onClick={() => togglePermission(perm.key)}
                        className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-all ${
                          isChecked
                            ? 'bg-purple-50/80 border-purple-300 shadow-2xs'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                            isChecked ? 'bg-purple-600 border-purple-600 text-white' : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <div>
                          <p className="font-bold text-xs text-slate-900">{perm.label}</p>
                          <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
                            {perm.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowRoleModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRole}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingRole ? 'Saving...' : 'Save Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: ADD TEAM MEMBER (TWO-WAY ONBOARDING) ───────────────────────── */}
      {showMemberModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Add Team Member</h3>
                  <p className="text-[11px] text-slate-500">Only admin team members can hold roles</p>
                </div>
              </div>
              <button
                onClick={closeMemberModal}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl my-4">
              <button
                type="button"
                onClick={() => {
                  setAddMemberMode('INVITE_EXISTING');
                  setMemberModalError(null);
                }}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  addMemberMode === 'INVITE_EXISTING'
                    ? 'bg-white text-purple-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Invite Existing</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddMemberMode('DIRECT_CREATE');
                  setMemberModalError(null);
                }}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  addMemberMode === 'DIRECT_CREATE'
                    ? 'bg-white text-purple-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Key className="w-3.5 h-3.5" />
                <span>Direct Create</span>
              </button>
            </div>

            {/* Modal Error Banner */}
            {memberModalError && (
              <div className="p-3.5 mb-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex flex-col gap-2.5 animate-in fade-in">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span className="font-semibold leading-relaxed flex-1">{memberModalError}</span>
                  <button
                    type="button"
                    onClick={() => setMemberModalError(null)}
                    className="p-0.5 text-rose-400 hover:text-rose-600 rounded cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {memberModalError.toLowerCase().includes('invite existing') && (
                  <button
                    type="button"
                    onClick={() => {
                      const emailToUse = memberEmail.trim();
                      setAddMemberMode('INVITE_EXISTING');
                      if (emailToUse) {
                        setInviteEmail(emailToUse);
                        setUserSearchQuery(emailToUse);
                      }
                      setMemberModalError(null);
                    }}
                    className="self-start text-[11px] font-bold text-purple-700 hover:text-purple-900 bg-white border border-purple-200 hover:border-purple-300 px-3 py-1.5 rounded-lg shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5 text-purple-600" />
                    <span>Switch to &quot;Invite Existing User&quot; tab →</span>
                  </button>
                )}
              </div>
            )}

            {/* MODE 1: INVITE EXISTING USER */}
            {addMemberMode === 'INVITE_EXISTING' ? (
              <form onSubmit={handleInviteUser} className="space-y-4">
                <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-100 text-xs text-purple-900">
                  <p className="font-semibold">✉️ Invitation Acceptance Flow</p>
                  <p className="text-[11px] text-purple-800/80 mt-0.5">
                    The user will receive an email invitation and can accept the role directly from their <strong>Profile page</strong> or from the link in their email.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Existing Registered User <span className="text-purple-600">*</span>
                    </label>
                    <span className="text-[10px] text-slate-400 font-medium">Search by name or email</span>
                  </div>

                  {selectedUserObj ? (
                    <div className="flex items-center justify-between p-3 rounded-xl bg-purple-50/70 border border-purple-200">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full overflow-hidden bg-purple-600 text-white flex items-center justify-center font-bold text-xs shrink-0 border border-purple-200">
                          {selectedUserObj.avatarUrl ? (
                            <img
                              src={resolveMediaUrl(selectedUserObj.avatarUrl)}
                              alt={selectedUserObj.name || selectedUserObj.email}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            selectedUserObj.name ? selectedUserObj.name[0].toUpperCase() : selectedUserObj.email[0].toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {selectedUserObj.name || 'Unnamed User'}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono truncate">{selectedUserObj.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-purple-200 text-purple-700">
                          {selectedUserObj.role || 'READER'}
                        </span>
                        <button
                          type="button"
                          onClick={handleClearSelectedUser}
                          className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 hover:text-rose-600 transition-colors cursor-pointer"
                        >
                          Change
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="relative">
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                          {isSearchingUsers ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-600" />
                          ) : (
                            <Search className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <input
                          autoComplete='off'
                          type="text"
                          required
                          value={userSearchQuery}
                          onChange={(e) => {
                            setUserSearchQuery(e.target.value);
                            setInviteEmail(e.target.value);
                            setShowUserDropdown(true);
                          }}
                          onFocus={() => setShowUserDropdown(true)}
                          placeholder="Type user's name or email to search..."
                          className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-600"
                        />
                        {userSearchQuery && (
                          <button
                            type="button"
                            onClick={() => {
                              setUserSearchQuery('');
                              setInviteEmail('');
                            }}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Search Results Dropdown */}
                      {showUserDropdown && (
                        <>
                          <div
                            className="fixed inset-0 z-20"
                            onClick={() => setShowUserDropdown(false)}
                          />
                          <div className="absolute top-full left-0 right-0 z-30 mt-1 max-h-56 overflow-y-auto bg-white rounded-xl shadow-xl border border-slate-200 py-1 divide-y divide-slate-100">
                            {searchResults.length > 0 ? (
                              searchResults.map((u: any) => {
                                const isDisabled = u.isTeamMember;
                                return (
                                  <button
                                    key={u.id}
                                    type="button"
                                    disabled={isDisabled}
                                    onClick={() => !isDisabled && handleSelectUser(u)}
                                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                                      isDisabled
                                        ? 'bg-slate-50/80 opacity-60 cursor-not-allowed'
                                        : 'hover:bg-purple-50/70 cursor-pointer'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <div className={`w-8 h-8 rounded-full overflow-hidden flex items-center justify-center font-bold text-xs shrink-0 border ${
                                        u.isTeamMember ? 'bg-purple-100 text-purple-700 border-purple-200' : 'bg-slate-100 text-slate-700 border-slate-200'
                                      }`}>
                                        {u.avatarUrl ? (
                                          <img
                                            src={resolveMediaUrl(u.avatarUrl)}
                                            alt={u.name || u.email}
                                            className="w-full h-full object-cover"
                                          />
                                        ) : (
                                          u.name ? u.name[0].toUpperCase() : u.email[0].toUpperCase()
                                        )}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="text-xs font-semibold text-slate-800 truncate">
                                          {u.name || 'Unnamed User'}
                                        </p>
                                        <p className="text-[11px] text-slate-500 font-mono truncate">{u.email}</p>
                                      </div>
                                    </div>
                                    <div className="shrink-0 flex items-center gap-1.5">
                                      {u.isTeamMember ? (
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200">
                                          {u.customRoleName || 'Team Member'}
                                        </span>
                                      ) : u.hasPendingInvite ? (
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                                          Invite Pending
                                        </span>
                                      ) : (
                                        <>
                                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                            {u.role}
                                          </span>
                                          <Plus className="w-3.5 h-3.5 text-purple-600" />
                                        </>
                                      )}
                                    </div>
                                  </button>
                                );
                              })
                            ) : (
                              <div className="p-3 text-center text-xs text-slate-500">
                                {isSearchingUsers ? (
                                  <span className="flex items-center justify-center gap-1.5 text-slate-400">
                                    <Loader2 className="w-3 h-3 animate-spin" /> Searching users...
                                  </span>
                                ) : userSearchQuery.trim() ? (
                                  <div>
                                    <p className="font-semibold text-slate-700">No registered user found</p>
                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                      You can still invite &quot;{userSearchQuery}&quot; directly.
                                    </p>
                                  </div>
                                ) : (
                                  <p className="text-slate-400">Type a name or email to search registered users...</p>
                                )}
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Assign Custom Role
                  </label>
                  <select
                    value={inviteCustomRoleId}
                    onChange={(e) => setInviteCustomRoleId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-purple-600"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.permissions.length} capabilities)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={closeMemberModal}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isInviting || !inviteEmail.trim()}
                    className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isInviting ? 'Sending...' : 'Send Invitation'}</span>
                  </button>
                </div>
              </form>
            ) : (
              /* MODE 2: DIRECT CREATE TEAM MEMBER */
              <form onSubmit={handleDirectCreate} className="space-y-3.5">
                <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-100 text-xs text-purple-900">
                  <p className="font-semibold">⚡ Direct Account Provisioning</p>
                  <p className="text-[11px] text-purple-800/80 mt-0.5 leading-relaxed">
                    Creates the member account and sends an onboarding link to their email where they will set their password and activate their appointment.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="e.g. Shakir Alam"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="e.g. newadmin@bir.local"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Role Assignment</label>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isSuperAdminAssignment}
                        onChange={(e) => setIsSuperAdminAssignment(e.target.checked)}
                        className="accent-purple-600"
                      />
                      <div>
                        <p className="font-bold text-xs text-purple-900 flex items-center gap-1">
                          <Crown className="w-3.5 h-3.5 text-amber-500" />
                          <span>Grant Super Admin Authority</span>
                        </p>
                      </div>
                    </label>

                    {!isSuperAdminAssignment && (
                      <select
                        value={selectedCustomRoleId}
                        onChange={(e) => setSelectedCustomRoleId(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-purple-600"
                      >
                        {roles.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} ({r.permissions.length} capabilities)
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={closeMemberModal}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingMember || !memberEmail.trim() || !memberName.trim()}
                    className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSubmittingMember ? 'Provisioning...' : 'Send Onboarding Invitation'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ─── MODAL: EDIT MEMBER ROLE ASSIGNMENT ─────────────────────────────── */}
      {editingMember && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Assign Member Role</h3>
                  <p className="text-[11px] text-slate-500">{editingMember.name} ({editingMember.email})</p>
                </div>
              </div>
              <button
                onClick={() => setEditingMember(null)}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMemberRole} className="space-y-4 pt-4">
              <div className="space-y-3">
                <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editMemberIsSuperAdmin}
                    onChange={(e) => setEditMemberIsSuperAdmin(e.target.checked)}
                    className="accent-purple-600"
                  />
                  <div>
                    <p className="font-bold text-xs text-purple-900 flex items-center gap-1">
                      <Crown className="w-3.5 h-3.5 text-amber-500" />
                      <span>Promote to Super Admin</span>
                    </p>
                    <p className="text-[11px] text-slate-500">Unrestricted full platform governance</p>
                  </div>
                </label>

                {!editMemberIsSuperAdmin && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Assign Custom Role:
                    </label>
                    <select
                      value={editMemberCustomRoleId}
                      onChange={(e) => setEditMemberCustomRoleId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-purple-600"
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.permissions.length} capabilities)
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                >
                  Save Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminTeamPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs font-mono text-slate-400">
          Loading Admin Team Console...
        </div>
      }
    >
      <AdminTeamContent />
    </Suspense>
  );
}
