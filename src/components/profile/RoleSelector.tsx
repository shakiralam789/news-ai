'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, Check, Sparkles, Edit3, X, Loader2, Clock } from 'lucide-react';
import { PROFESSIONAL_ROLE_GROUPS, RoleCategoryGroup } from '@/lib/constants/roles';
import { api } from '@/lib/api';

interface DynamicProfession {
  id: string;
  title: string;
  category: string;
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
}

interface RoleSelectorProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  label?: string;
  description?: string;
}

const CATEGORY_ICONS: Record<string, string> = {
  'Technology & Engineering': '💻',
  'Banking, Finance & Accounting': '🏦',
  'RMG, Manufacturing & Supply Chain': '🧵',
  'Government, Civil Service & NGO': '🏛️',
  'Business, Trade & Entrepreneurship': '🚀',
  'Healthcare & Life Sciences': '🩺',
  'Corporate, Consulting & Legal': '⚖️',
  'Media, Journalism & Sports': '📰',
  'Academia & Students': '🎓',
  'General / Other': '💼',
};

export function RoleSelector({
  value,
  onChange,
  className = '',
  label = 'Your Professional Role',
  description = 'Personalizes the "How it affects me" section of each intelligence dossier:',
}: RoleSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [dynamicGroups, setDynamicGroups] = useState<RoleCategoryGroup[]>(PROFESSIONAL_ROLE_GROUPS);
  const [knownTitles, setKnownTitles] = useState<Set<string>>(
    () => new Set(PROFESSIONAL_ROLE_GROUPS.flatMap((g) => g.roles))
  );
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customInputValue, setCustomInputValue] = useState('');
  const [customSubmissionState, setCustomSubmissionState] = useState<'idle' | 'submitting' | 'submitted'>('idle');

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Fetch live approved professions from database
  useEffect(() => {
    let isMounted = true;
    api
      .get<DynamicProfession[]>('/professions')
      .then((data) => {
        if (!isMounted || !data || data.length === 0) return;

        // Group live approved professions by category
        const groupsMap = new Map<string, string[]>();
        const titleSet = new Set<string>();

        data.forEach((p) => {
          titleSet.add(p.title);
          const cat = p.category || 'General / Other';
          if (!groupsMap.has(cat)) {
            groupsMap.set(cat, []);
          }
          groupsMap.get(cat)!.push(p.title);
        });

        const newGroups: RoleCategoryGroup[] = [];
        groupsMap.forEach((roles, category) => {
          newGroups.push({
            category,
            icon: CATEGORY_ICONS[category] || '💼',
            roles: roles.sort(),
          });
        });

        setDynamicGroups(newGroups);
        setKnownTitles(titleSet);

        // Check if value is custom
        if (value && !titleSet.has(value)) {
          setIsCustomMode(true);
          setCustomInputValue(value);
        }
      })
      .catch(() => {
        // Fallback to static constants if offline/loading
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Sync if parent value changes
  useEffect(() => {
    if (value && !knownTitles.has(value)) {
      setIsCustomMode(true);
      setCustomInputValue(value);
    } else if (knownTitles.has(value)) {
      setIsCustomMode(false);
    }
  }, [value, knownTitles]);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Filtered groups based on search query
  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dynamicGroups;

    return dynamicGroups
      .map((group) => {
        const matchingRoles = group.roles.filter(
          (role) =>
            role.toLowerCase().includes(q) ||
            group.category.toLowerCase().includes(q)
        );
        return {
          ...group,
          roles: matchingRoles,
        };
      })
      .filter((group) => group.roles.length > 0);
  }, [searchQuery, dynamicGroups]);

  const handleSelectRole = (role: string) => {
    setIsCustomMode(false);
    onChange(role);
    setIsOpen(false);
    setSearchQuery('');
  };

  const handleEnableCustom = () => {
    setIsCustomMode(true);
    setIsOpen(false);
    setSearchQuery('');
    if (customInputValue) {
      onChange(customInputValue);
    }
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVal = e.target.value;
    setCustomInputValue(newVal);
    onChange(newVal);
    setCustomSubmissionState('idle');
  };

  // Submit custom profession to backend for Superadmin approval
  const handleCustomBlur = async () => {
    const clean = customInputValue.trim();
    if (!clean || knownTitles.has(clean)) return;

    setCustomSubmissionState('submitting');
    try {
      await api.post('/professions/custom', {
        title: clean,
        category: 'General / Other',
      });
      setCustomSubmissionState('submitted');
    } catch {
      setCustomSubmissionState('idle');
    }
  };

  const handleResetToStandard = () => {
    setIsCustomMode(false);
    setCustomInputValue('');
    onChange('Software Engineer / Tech Lead');
    setCustomSubmissionState('idle');
  };

  return (
    <div className={className} ref={containerRef}>
      {label && (
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 font-mono mb-2">
          {label}
        </label>
      )}
      {description && (
        <p className="text-xs text-slate-500 mb-2">
          {description}
        </p>
      )}

      {/* When in custom mode, show a direct text input with an option to revert */}
      {isCustomMode ? (
        <div className="space-y-2">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-600">
              <Edit3 className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={customInputValue}
              onChange={handleCustomChange}
              onBlur={handleCustomBlur}
              placeholder="e.g. Maritime Freight Specialist, Solar Engineer..."
              className="w-full pl-10 pr-24 py-2.5 rounded-xl bg-emerald-50/40 border border-emerald-300 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all placeholder:text-slate-400"
              autoFocus
            />
            <div className="absolute inset-y-0 right-1 flex items-center">
              <button
                type="button"
                onClick={handleResetToStandard}
                className="px-2.5 py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
                title="Browse standard list"
              >
                Browse List
              </button>
            </div>
          </div>
          
          <div className="flex items-center justify-between text-[11px] text-emerald-700">
            <p className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>AI will tailor reports to your exact role & industry niche.</span>
            </p>
            {customSubmissionState === 'submitting' && (
              <span className="flex items-center gap-1 text-slate-400 font-mono text-[10px]">
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Submitting for superadmin review...</span>
              </span>
            )}
            {customSubmissionState === 'submitted' && (
              <span className="flex items-center gap-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 font-medium text-[10px]">
                <Clock className="w-3 h-3" />
                <span>Submitted for approval</span>
              </span>
            )}
          </div>
        </div>
      ) : (
        /* Standard Selector Dropdown */
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-600 flex items-center justify-between transition-all cursor-pointer shadow-2xs text-left"
          >
            <span className="truncate">{value || 'Select your professional role...'}</span>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ml-2 ${isOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Combobox Dropdown Popover */}
          {isOpen && (
            <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden text-xs animate-in fade-in slide-in-from-top-1 duration-150">
              {/* Search Bar */}
              <div className="p-2 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1.5" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search role or industry (e.g. Banker, RMG, Doctor)..."
                  className="w-full bg-transparent border-none text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none py-1"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="p-1 hover:bg-slate-200 rounded-full text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Roles List */}
              <div className="max-h-64 overflow-y-auto p-1.5 space-y-3">
                {filteredGroups.length === 0 ? (
                  <div className="py-6 text-center text-slate-500">
                    <p className="font-medium">No pre-defined role matched &quot;{searchQuery}&quot;</p>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomInputValue(searchQuery);
                        onChange(searchQuery);
                        setIsCustomMode(true);
                        setIsOpen(false);
                        // Trigger custom submission for approval
                        api.post('/professions/custom', {
                          title: searchQuery.trim(),
                          category: 'General / Other',
                        }).then(() => setCustomSubmissionState('submitted')).catch(() => {});
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-xs transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Use &quot;{searchQuery}&quot; & Submit for Review</span>
                    </button>
                  </div>
                ) : (
                  filteredGroups.map((group) => (
                    <div key={group.category} className="space-y-0.5">
                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <span>{group.icon}</span>
                        <span>{group.category}</span>
                      </div>
                      {group.roles.map((role) => {
                        const isSelected = value === role;
                        return (
                          <button
                            key={role}
                            type="button"
                            onClick={() => handleSelectRole(role)}
                            className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-50 text-emerald-900 font-bold'
                                : 'text-slate-700 hover:bg-slate-100 font-medium'
                            }`}
                          >
                            <span className="truncate">{role}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 ml-1.5" />}
                          </button>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>

              {/* Bottom Custom Role Trigger */}
              <div className="p-2 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">Don&apos;t see your exact role?</span>
                <button
                  type="button"
                  onClick={handleEnableCustom}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:border-emerald-500 text-slate-700 hover:text-emerald-700 font-bold text-[11px] transition-all cursor-pointer shadow-2xs"
                >
                  <Edit3 className="w-3 h-3 text-emerald-600" />
                  <span>Type Custom Role</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
