'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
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

export default function AdminTeamPermissionsPage() {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'ROLES' | 'MEMBERS'>('ROLES');
  const [roles, setRoles] = useState<CustomRoleItem[]>([]);
  const [permissions, setPermissions] = useState<SystemPermissionDef[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Role Create / Edit Modal State
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [roleFormName, setRoleFormName] = useState('');
  const [roleFormDesc, setRoleFormDesc] = useState('');
  const [roleFormPermissions, setRoleFormPermissions] = useState<string[]>([]);
  const [isSubmittingRole, setIsSubmittingRole] = useState(false);

  // Member Invite / Add Modal State
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberPassword, setMemberPassword] = useState('');
  const [selectedCustomRoleId, setSelectedCustomRoleId] = useState<string>('');
  const [isSuperAdminAssignment, setIsSuperAdminAssignment] = useState(false);
  const [isSubmittingMember, setIsSubmittingMember] = useState(false);

  // Member Edit Role Modal State
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [editMemberCustomRoleId, setEditMemberCustomRoleId] = useState<string>('');
  const [editMemberIsSuperAdmin, setEditMemberIsSuperAdmin] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [rolesData, permsData, membersData] = await Promise.all([
        api.get<CustomRoleItem[]>('/admin/team/roles'),
        api.get<SystemPermissionDef[]>('/admin/team/permissions'),
        api.get<TeamMember[]>('/admin/team/members'),
      ]);
      setRoles(rolesData || []);
      setPermissions(permsData || []);
      setTeamMembers(membersData || []);
      if (rolesData && rolesData.length > 0 && !selectedCustomRoleId) {
        setSelectedCustomRoleId(rolesData[0].id);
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

  const handleTogglePermission = (key: string) => {
    setRoleFormPermissions((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    );
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleFormName.trim()) return;

    setIsSubmittingRole(true);
    try {
      if (editingRoleId) {
        await api.patch(`/admin/team/roles/${editingRoleId}`, {
          name: roleFormName.trim(),
          description: roleFormDesc.trim(),
          permissions: roleFormPermissions,
        });
        showFeedback('success', `Role "${roleFormName}" updated successfully.`);
      } else {
        await api.post('/admin/team/roles', {
          name: roleFormName.trim(),
          description: roleFormDesc.trim(),
          permissions: roleFormPermissions,
        });
        showFeedback('success', `Role "${roleFormName}" created successfully.`);
      }
      setShowRoleModal(false);
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || 'Failed to save role.');
    } finally {
      setIsSubmittingRole(false);
    }
  };

  const handleDeleteRole = async (role: CustomRoleItem) => {
    if (!confirm(`Are you sure you want to delete role "${role.name}"? Any assigned members will be unassigned.`)) return;

    try {
      await api.delete(`/admin/team/roles/${role.id}`);
      showFeedback('success', `Deleted role "${role.name}".`);
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || 'Failed to delete role.');
    }
  };

  // ─── TEAM MEMBER HANDLERS ──────────────────────────────────────────────────

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberEmail.trim() || !memberName.trim()) return;

    setIsSubmittingMember(true);
    try {
      await api.post('/admin/team/members', {
        name: memberName.trim(),
        email: memberEmail.trim(),
        password: memberPassword.trim() || undefined,
        customRoleId: isSuperAdminAssignment ? undefined : selectedCustomRoleId,
        isSuperAdmin: isSuperAdminAssignment,
      });

      showFeedback('success', `Successfully provisioned ${memberName} to the team.`);
      setShowMemberModal(false);
      setMemberName('');
      setMemberEmail('');
      setMemberPassword('');
      setIsSuperAdminAssignment(false);
      await loadData();
    } catch (err: any) {
      showFeedback('error', err.message || 'Failed to add team member.');
    } finally {
      setIsSubmittingMember(false);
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

  if (!isSuperAdmin) {
    return (
      <div className="p-8 bg-white rounded-2xl border border-slate-200 shadow-sm text-center max-w-lg mx-auto mt-12">
        <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-black text-slate-900">Superadmin Governance Restricted</h2>
        <p className="text-xs text-slate-500 mt-2 leading-relaxed">
          The Custom Role CRUD and Team Member Assignment console is accessible exclusively by users with the{' '}
          <span className="font-bold text-purple-700">SUPER_ADMIN</span> system role. Your current role is{' '}
          <span className="font-bold uppercase text-slate-800">{currentUser?.role || 'ADMIN'}</span>.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Roles & Team Permissions (RBAC)
            </h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200/80">
              Superadmin Zone
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Create custom roles, select exact capability permissions, and assign them to your administrative team members.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={openCreateRoleModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Custom Role</span>
          </button>
          <button
            onClick={() => setShowMemberModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-sm cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Team Member</span>
          </button>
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
        <button
          onClick={() => setActiveTab('MEMBERS')}
          className={`px-4 py-2.5 font-bold text-xs flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeTab === 'MEMBERS'
              ? 'border-purple-600 text-purple-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Team Directory & Assignments ({teamMembers.length})</span>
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
                  Full, unfettered platform authority. Can create roles, edit permissions, manage all members, and bypass any policy check.
                </p>
              </div>

              <div className="pt-4 border-t border-purple-800/60 mt-4 flex items-center justify-between text-xs text-purple-200">
                <span>All {permissions.length} Permissions Active</span>
                <span className="font-bold">Permanent</span>
              </div>
            </div>

            {/* Custom Roles List */}
            {roles.map((role) => (
              <div
                key={role.id}
                className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                      {role.isSystem ? 'Default Role' : 'Custom Role'}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {role._count?.users || 0} Member{role._count?.users === 1 ? '' : 's'}
                    </span>
                  </div>

                  <h3 className="text-base font-black text-slate-900">{role.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 min-h-[36px] line-clamp-2">
                    {role.description || 'No description provided.'}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {role.permissions.slice(0, 3).map((pKey) => {
                      const def = permissions.find((p) => p.key === pKey);
                      return (
                        <span
                          key={pKey}
                          className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-purple-50 text-purple-700 border border-purple-100"
                        >
                          {def?.label || pKey}
                        </span>
                      );
                    })}
                    {role.permissions.length > 3 && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600">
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

      {/* ─── TAB 2: TEAM DIRECTORY & ASSIGNMENTS ─────────────────────────────── */}
      {activeTab === 'MEMBERS' && (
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
                              className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                                isMemberSuper
                                  ? 'bg-purple-600 text-white shadow-purple-600/30'
                                  : 'bg-slate-900 text-white'
                              }`}
                            >
                              {member.name.charAt(0).toUpperCase()}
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
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              isMemberSuper
                                ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            <ShieldCheck className="w-3 h-3" />
                            <span>{memberRoleName}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-slate-600 font-medium">
                          {isMemberSuper ? (
                            <span className="text-[11px] font-bold text-purple-700">All Privileges Active</span>
                          ) : (
                            <span className="text-[11px] text-slate-500 font-mono">
                              {member.customRole?.permissions?.length || 0} permissions assigned
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          {member.isActive ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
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
                    placeholder="Brief description of this role's scope..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-600"
                  />
                </div>
              </div>

              {/* Permissions Checklist */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Select Capabilities & Permissions Granted to this Role:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {permissions.map((perm) => {
                    const isChecked = roleFormPermissions.includes(perm.key);
                    return (
                      <div
                        key={perm.key}
                        onClick={() => handleTogglePermission(perm.key)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                          isChecked
                            ? 'bg-purple-50/50 border-purple-300 ring-1 ring-purple-400/20'
                            : 'bg-slate-50/60 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                            isChecked
                              ? 'bg-purple-600 border-purple-600 text-white'
                              : 'bg-white border-slate-300'
                          }`}
                        >
                          {isChecked && <Check className="w-3 h-3" />}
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

      {/* ─── MODAL: ADD TEAM MEMBER & ASSIGN ROLE ────────────────────────────── */}
      {showMemberModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                  <UserPlus className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm">Add Team Member</h3>
              </div>
              <button
                onClick={() => setShowMemberModal(false)}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddMember} className="space-y-4 pt-4">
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
                  placeholder="e.g. member@bir.local"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Password <span className="text-slate-400 font-normal">(optional, default: RadarTeam2026!)</span>
                </label>
                <input
                  type="password"
                  value={memberPassword}
                  onChange={(e) => setMemberPassword(e.target.value)}
                  placeholder="Leave blank if user already exists"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-600"
                />
              </div>

              {/* Assign Role */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Role</label>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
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
                      <p className="text-[11px] text-slate-500">Unrestricted system governance bypass</p>
                    </div>
                  </label>

                  {!isSuperAdminAssignment && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">Assign Custom Role:</label>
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
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowMemberModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingMember}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-purple-700 text-white font-bold text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingMember ? 'Adding...' : 'Add Team Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: EDIT MEMBER ROLE ASSIGNMENT ───────────────────────────────── */}
      {editingMember && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Assign Role: {editingMember.name}</h3>
              <button
                onClick={() => setEditingMember(null)}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMemberRole} className="space-y-4 pt-4">
              <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editMemberIsSuperAdmin}
                  onChange={(e) => setEditMemberIsSuperAdmin(e.target.checked)}
                  className="accent-purple-600"
                />
                <div>
                  <p className="font-bold text-xs text-purple-900 flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5 text-amber-500" />
                    <span>Super Admin Authority</span>
                  </p>
                  <p className="text-[11px] text-slate-500">Full system bypass privileges</p>
                </div>
              </label>

              {!editMemberIsSuperAdmin && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Select Custom Role</label>
                  <select
                    value={editMemberCustomRoleId}
                    onChange={(e) => setEditMemberCustomRoleId(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-purple-600"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.permissions.length} capabilities)
                      </option>
                    ))}
                  </select>
                </div>
              )}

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
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-purple-700 text-white font-bold text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer"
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
