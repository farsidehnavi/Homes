import React, { useState, useEffect } from 'react';
import {
  X,
  FileSpreadsheet,
  Building2,
  Plus,
  Trash2,
  Edit2,
  Check,
  ShieldCheck,
  LogOut,
  Layers,
  Sliders,
  Upload,
  Download,
  AlertTriangle,
  UserPlus,
  Users,
  Eye,
  EyeOff,
  MapPin,
  Moon,
  Sun,
  Share2,
} from 'lucide-react';
import { AppUser, UserDashboard } from '../types';
import { toPersianDigits } from '../utils/formatters';
import { validateUsername, MIN_PASSWORD_LENGTH } from '../utils/userStorage';
import { UserCustomizationModal } from './UserCustomizationModal';

export interface SharedExcelOption {
  userId: string;
  dashboardId: string;
  ownerName: string;
  title: string;
  itemCount: number;
  isAccountAdmin: boolean;
  canAdd?: boolean;
}

interface HamburgerMenuProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: AppUser;
  accountOwner?: AppUser | null;
  accountMembers?: AppUser[];
  currentMode: 'excel' | 'divar';
  onSelectMode: (mode: 'excel' | 'divar') => void;
  dashboards: UserDashboard[];
  activeDashboardId: string;
  onSelectDashboard: (dashboardId: string) => void;
  onCreateDashboard: (title?: string) => { success: boolean; message?: string } | void;
  onRenameDashboard: (dashboardId: string, newTitle: string) => { success: boolean; message?: string } | void;
  onDeleteDashboard?: (dashboardId: string) => void;
  onToggleDashboardShared?: (dashboardId: string) => void;
  onOpenAdminPanel?: () => void;
  onLogout: () => void;
  onUploadExcel?: () => void;
  onExportExcel?: () => void;
  excelItemCount?: number;
  hasExcelModifications?: boolean;
  allUsers?: AppUser[];
  onUpdateUser?: (userId: string, updates: Partial<AppUser> & { newPassword?: string }) => Promise<void> | void;
  onCreateAccountMember?: (data: {
    username: string;
    password: string;
    displayName: string;
  }) => Promise<{ success: boolean; message?: string }> | void;
  onDeleteAccountMember?: (memberId: string) => void;
  sharedExcels?: SharedExcelOption[];
  activeSharedUserId?: string | null;
  activeSharedDashboardId?: string | null;
  onSelectSharedExcel?: (userId: string, dashboardId: string) => void;
  activeView?: 'cards' | 'map';
  onSelectView?: (view: 'cards' | 'map') => void;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export const HamburgerMenu: React.FC<HamburgerMenuProps> = ({
  isOpen,
  onClose,
  currentUser,
  accountOwner,
  accountMembers = [],
  currentMode,
  onSelectMode,
  dashboards,
  activeDashboardId,
  onSelectDashboard,
  onCreateDashboard,
  onRenameDashboard,
  onDeleteDashboard,
  onToggleDashboardShared,
  onOpenAdminPanel,
  onLogout,
  onUploadExcel,
  onExportExcel,
  excelItemCount,
  hasExcelModifications = false,
  allUsers = [],
  onUpdateUser,
  onCreateAccountMember,
  onDeleteAccountMember,
  sharedExcels = [],
  activeSharedUserId,
  activeSharedDashboardId,
  onSelectSharedExcel,
  activeView = 'cards',
  onSelectView,
  isDarkMode = false,
  onToggleDarkMode,
}) => {
  const [selectedUserForCustomization, setSelectedUserForCustomization] = useState<AppUser | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [dashboardError, setDashboardError] = useState('');
  const [dashboardToDelete, setDashboardToDelete] = useState<UserDashboard | null>(null);
  const [memberToDelete, setMemberToDelete] = useState<AppUser | null>(null);

  // New member creation form state inside Hamburger Menu
  const [showAddMemberForm, setShowAddMemberForm] = useState(false);
  const [newMemberUsername, setNewMemberUsername] = useState('');
  const [newMemberPassword, setNewMemberPassword] = useState('');
  const [showNewMemberPassword, setShowNewMemberPassword] = useState(false);
  const [newMemberDisplayName, setNewMemberDisplayName] = useState('');
  const [memberError, setMemberError] = useState('');

  // Close panel on Escape key press
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // If menu is closed, do not render anything
  if (!isOpen) return null;

  const isAccountHead =
    currentUser.role === 'account_admin' ||
    currentUser.role === 'superadmin' ||
    currentUser.username === 'ali' ||
    currentUser.username === 'hesam';

  // Only Hesam has the Admin Panel. Ali customizes members directly in the Hamburger menu.
  const canAccessAdmin =
    currentUser.username === 'hesam' || currentUser.role === 'superadmin';

  // Teammates in current account (for Ali: Reza, Hamed, etc.)
  const teamList =
    accountMembers.length > 0
      ? accountMembers.filter((u) => u.id !== currentUser.id && u.username !== 'hesam')
      : allUsers.filter((u) => u.id !== currentUser.id && u.username !== 'hesam');

  const handleStartRename = (dash: UserDashboard) => {
    setDashboardError('');
    setEditingId(dash.id);
    setEditTitle(dash.title);
  };

  const handleSaveRename = (dashboardId: string) => {
    setDashboardError('');
    const res = onRenameDashboard(dashboardId, editTitle);
    if (res && res.success === false) {
      setDashboardError(res.message || 'خطا در تغییر نام داشبورد.');
      return;
    }
    setEditingId(null);
  };

  const handleCreateNewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDashboardError('');
    const suppliedTitle = newTitle.trim() !== '' ? newTitle : undefined;
    const res = onCreateDashboard(suppliedTitle);
    if (res && res.success === false) {
      setDashboardError(res.message || 'خطا در ایجاد داشبورد.');
      return;
    }
    setNewTitle('');
    setIsCreatingNew(false);
  };

  const handleAddMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberError('');

    const uCheck = validateUsername(newMemberUsername);
    if (!uCheck.valid) {
      setMemberError(uCheck.message!);
      return;
    }
    if (!newMemberPassword || newMemberPassword.length < MIN_PASSWORD_LENGTH) {
      setMemberError(
        `رمز عبور باید حداقل ${toPersianDigits(MIN_PASSWORD_LENGTH)} کاراکتر باشد.`
      );
      return;
    }

    if (onCreateAccountMember) {
      const res = await onCreateAccountMember({
        username: newMemberUsername,
        password: newMemberPassword,
        displayName: newMemberDisplayName.trim() || newMemberUsername.trim(),
      });
      if (res && res.success === false) {
        setMemberError(res.message || 'خطا در ایجاد کاربر.');
        return;
      }
      setNewMemberUsername('');
      setNewMemberPassword('');
      setShowNewMemberPassword(false);
      setNewMemberDisplayName('');
      setShowAddMemberForm(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-start font-['Vazirmatn',sans-serif]">
      {/* Backdrop - Clicking closes the drawer */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200 cursor-pointer"
        onClick={onClose}
        aria-label="بستن منو"
      />

      {/* Drawer Container (Right side in RTL) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xs sm:max-w-sm bg-white dark:bg-slate-900 h-full shadow-2xl z-10 flex flex-col justify-between overflow-hidden animate-in slide-in-from-right duration-300 border-l border-transparent dark:border-slate-800"
      >
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/95">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl overflow-hidden bg-[#FAF7F0] dark:bg-[#0F1A30] border border-[#B8924A]/35 dark:border-[#C9A45C]/40 shadow-sm shrink-0 flex items-center justify-center">
              <img
                src="/assets/aistudio/mansio-mark-light_36c00c16.svg"
                alt="املاک نجف‌آباد"
                className="w-full h-full object-contain p-1 dark:hidden"
              />
              <img
                src="/assets/aistudio/mansio-mark-dark_a14f9c49.svg"
                alt="املاک نجف‌آباد"
                className="w-full h-full object-cover hidden dark:block"
              />
            </div>
            <div>
              <div className="text-sm font-black text-slate-900 dark:text-slate-100">
                املاک نجف‌آباد • منوی مدیریت
              </div>
              <div className="text-2xs text-slate-500 dark:text-slate-400">
                سامانه یکپارچه املاک شهرستان نجف‌آباد
              </div>
            </div>
          </div>

          <button
            id="close-hamburger-menu-btn"
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 active:bg-slate-300 active:scale-95 transition-all cursor-pointer"
            title="بستن منو"
            aria-label="بستن منو"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* User Profile Card */}
          <div className="p-4 rounded-2xl bg-linear-to-br from-slate-900 to-slate-800 dark:from-slate-800 dark:to-slate-950 text-white shadow-md relative overflow-hidden border border-transparent dark:border-slate-700/80">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center justify-center font-black text-lg">
                {currentUser.displayName.charAt(0) || currentUser.username.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold truncate">
                  {currentUser.displayName}
                </div>
                <div className="text-2xs text-slate-400 font-mono truncate">
                  @{currentUser.username}
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      currentUser.role === 'superadmin' || currentUser.username === 'hesam'
                        ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                        : isAccountHead
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}
                  >
                    {currentUser.role === 'superadmin' || currentUser.username === 'hesam'
                      ? 'مدیر کل ارشد سامانه'
                      : isAccountHead
                      ? `مدیر ارشد حساب (${accountOwner?.displayName || currentUser.displayName})`
                      : 'همکار / مشاور املاک'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Dark Mode Toggle Option */}
          {onToggleDarkMode && (
            <button
              id="dark-mode-toggle-btn"
              type="button"
              onClick={onToggleDarkMode}
              role="switch"
              aria-checked={isDarkMode}
              className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer ${
                isDarkMode
                  ? 'bg-slate-800/90 border-indigo-500/50 text-slate-100 hover:bg-slate-800'
                  : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    isDarkMode
                      ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                      : 'bg-amber-100 text-amber-600'
                  }`}
                >
                  {isDarkMode ? <Moon className="w-4.5 h-4.5" /> : <Sun className="w-4.5 h-4.5" />}
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold">
                    {isDarkMode ? 'حالت شب (Dark Mode)' : 'حالت شب (Dark Mode)'}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {isDarkMode ? 'پوسته تیره فعال است' : 'تغییر به پوسته تیره'}
                  </div>
                </div>
              </div>

              {/* Switch Pill */}
              <div
                className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                  isDarkMode ? 'bg-indigo-600 justify-start' : 'bg-slate-300 justify-end'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow-sm transition-transform" />
              </div>
            </button>
          )}

          {/* Section 1: Main Panel Mode (Excel vs Divar) */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 px-1">
              <span>محیط کاری فعال:</span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {/* Option 1: Excel Mode */}
              <button
                type="button"
                onClick={() => {
                  onSelectMode('excel');
                  onClose();
                }}
                className={`w-full flex items-center justify-between p-3 rounded-2xl border text-right transition-all cursor-pointer ${
                  currentMode === 'excel'
                    ? 'bg-emerald-50/90 dark:bg-emerald-950/50 border-emerald-500 text-emerald-950 dark:text-emerald-200 shadow-xs'
                    : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      currentMode === 'excel'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
                    }`}
                  >
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div className="text-xs font-bold">داشبورد من (اکسل)</div>
                </div>
                {currentMode === 'excel' && (
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                )}
              </button>

              {/* Option 2: Divar Mode */}
              <button
                type="button"
                onClick={() => {
                  onSelectMode('divar');
                  onClose();
                }}
                className={`w-full flex items-center justify-between p-3 rounded-2xl border text-right transition-all cursor-pointer ${
                  currentMode === 'divar'
                    ? 'bg-red-50/90 dark:bg-red-950/50 border-red-500 text-red-950 dark:text-red-200 shadow-xs'
                    : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      currentMode === 'divar'
                        ? 'bg-red-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
                    }`}
                  >
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <span>پنل دیوار (divar.ir)</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-red-600 dark:bg-red-400 animate-pulse" />
                  </div>
                </div>
                {currentMode === 'divar' && (
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600 dark:bg-red-400" />
                )}
              </button>

              {/* Option 3: Map View Single Button */}
              <button
                id="hamburger-map-view-btn"
                type="button"
                onClick={() => {
                  if (onSelectView) {
                    onSelectView(activeView === 'map' ? 'cards' : 'map');
                  }
                  onClose();
                }}
                className={`w-full flex items-center justify-between p-3 rounded-2xl border text-right transition-all cursor-pointer ${
                  activeView === 'map'
                    ? 'bg-indigo-50/90 dark:bg-indigo-950/50 border-indigo-500 text-indigo-950 dark:text-indigo-200 shadow-xs ring-1 ring-indigo-500/30'
                    : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      activeView === 'map'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
                    }`}
                  >
                    <MapPin className="w-5 h-5 text-red-500 dark:text-red-400" />
                  </div>
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <span>نقشه املاک نجف‌آباد</span>
                    {activeView === 'map' && (
                      <span className="text-[10px] px-1.5 py-0.5 bg-indigo-100 dark:bg-indigo-900/70 text-indigo-700 dark:text-indigo-200 rounded-full font-bold">
                        فعال
                      </span>
                    )}
                  </div>
                </div>
                {activeView === 'map' && (
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                )}
              </button>
            </div>
          </div>

          {/* Section: Excel Operations (Import & Export inside Hamburger for clean view) */}
          <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>عملیات فایل اکسل</span>
              </div>
              {excelItemCount !== undefined && excelItemCount > 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70">
                  {toPersianDigits(excelItemCount)} ملک ثبت شده
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onUploadExcel?.();
                  onClose();
                }}
                className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/40 hover:bg-emerald-100/90 dark:hover:bg-emerald-900/50 active:scale-98 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800/60 text-xs font-bold transition-all cursor-pointer shadow-2xs group"
                title="بارگذاری فایل اکسل جدید در این داشبورد"
              >
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                  <Upload className="w-4 h-4" />
                </div>
                <span>آپلود فایل اکسل</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onExportExcel?.();
                  onClose();
                }}
                className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-teal-50/90 dark:bg-teal-950/40 hover:bg-teal-100/90 dark:hover:bg-teal-900/50 active:scale-98 text-teal-900 dark:text-teal-200 border border-teal-200 dark:border-teal-800/60 text-xs font-bold transition-all cursor-pointer shadow-2xs group"
                title="دانلود فایل اکسل بروزرسانی شده با آخرین تغییرات"
              >
                <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                  <Download className="w-4 h-4" />
                </div>
                <span>دانلود خروجی اکسل</span>
              </button>
            </div>

            {hasExcelModifications && (
              <p className="text-[10px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/60 rounded-xl px-2.5 py-1.5 text-center font-medium animate-pulse">
                تغییرات جدید در این داشبورد آماده خروجی گرفتن است
              </p>
            )}
          </div>

          {/* Section 2: User Dashboards */}
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>داشبوردهای شخصی من</span>
              </div>
              <span className="text-2xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {toPersianDigits(dashboards.length)} داشبورد
              </span>
            </div>

            {dashboardError && (
              <div className="text-2xs text-rose-700 dark:text-rose-300 font-bold bg-rose-50 dark:bg-rose-950/60 p-2 rounded-xl border border-rose-200 dark:border-rose-800">
                {dashboardError}
              </div>
            )}

            {/* List of Personal Dashboards */}
            <div className="space-y-2">
              {dashboards.map((dash, idx) => {
                const isActive = !activeSharedUserId && !activeSharedDashboardId && dash.id === activeDashboardId;
                const isEditing = editingId === dash.id;

                return (
                  <div
                    key={dash.id}
                    className={`p-3 rounded-2xl border transition-all text-right space-y-2 ${
                      isActive
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500/20 shadow-xs'
                        : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => {
                            setEditTitle(e.target.value);
                            if (dashboardError) setDashboardError('');
                          }}
                          className="flex-1 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-emerald-500 rounded-lg px-2 py-1 focus:outline-hidden text-right"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveRename(dash.id);
                            if (e.key === 'Escape') {
                              setEditingId(null);
                              setDashboardError('');
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRename(dash.id)}
                          className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setDashboardError('');
                          }}
                          className="p-1.5 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectDashboard(dash.id);
                            onClose();
                          }}
                          className="flex items-center gap-2.5 flex-1 text-right min-w-0 cursor-pointer"
                        >
                          <span
                            className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                              isActive
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {toPersianDigits(idx + 1)}
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate flex items-center gap-1.5">
                              <span className="truncate">{dash.title}</span>
                              {isActive && (
                                <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/70 text-emerald-800 dark:text-emerald-200 px-1.5 py-0.2 rounded font-semibold shrink-0">
                                  فعال
                                </span>
                              )}
                            </div>
                            <div className="text-2xs text-slate-500 dark:text-slate-400">
                              {toPersianDigits(dash.excelData?.length || 0)} ملک ثبت شده
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartRename(dash)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                            title="تغییر نام داشبورد"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDashboardToDelete(dash);
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                            title="حذف این داشبورد"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Per-dashboard team sharing toggle */}
                    {onToggleDashboardShared && !isEditing && (
                      <div className="pt-1.5 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={Boolean(dash.isSharedWithTeam)}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleDashboardShared(dash.id);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                            dash.isSharedWithTeam
                              ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700'
                              : 'bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            <Share2 className="w-3.5 h-3.5 shrink-0" />
                            <span>اشتراک با همکاران</span>
                          </span>
                          <span
                            className={`text-[10px] px-1.5 py-0.2 rounded-md font-bold ${
                              dash.isSharedWithTeam
                                ? 'bg-amber-200 dark:bg-amber-800/80 text-amber-950 dark:text-amber-100'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {dash.isSharedWithTeam ? 'روشن' : 'خاموش'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Create New Dashboard */}
            {isCreatingNew ? (
              <form
                onSubmit={handleCreateNewSubmit}
                className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-dashed border-emerald-400 dark:border-emerald-600 space-y-2"
              >
                <label className="block text-2xs font-bold text-slate-700 dark:text-slate-300">
                  عنوان داشبورد جدید:
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => {
                      setNewTitle(e.target.value);
                      if (dashboardError) setDashboardError('');
                    }}
                    placeholder={`داشبورد ${toPersianDigits(dashboards.length + 1)}`}
                    className="flex-1 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 focus:border-emerald-500 focus:outline-hidden"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    افزودن
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingNew(false);
                      setDashboardError('');
                    }}
                    className="p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDashboardError('');
                  setIsCreatingNew(true);
                }}
                className="w-full py-2.5 px-3 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 rounded-2xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-emerald-800 dark:hover:text-emerald-300 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>ایجاد داشبورد جدید ({toPersianDigits(dashboards.length + 1)})</span>
              </button>
            )}
          </div>

          {/* Section 2.5: Shared Excels in this Account (For Members like Reza, Hamed) */}
          {sharedExcels.length > 0 && (
            <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <FileSpreadsheet className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>اکسل‌های اشتراکی در حساب</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                  {toPersianDigits(sharedExcels.length)} فایل اشتراکی
                </span>
              </div>

              <div className="space-y-2">
                {sharedExcels.map((shared) => {
                  const isCurrent =
                    activeSharedUserId === shared.userId &&
                    (!activeSharedDashboardId || activeSharedDashboardId === shared.dashboardId);

                  return (
                    <div
                      key={`${shared.userId}-${shared.dashboardId}`}
                      onClick={() => {
                        onSelectSharedExcel?.(shared.userId, shared.dashboardId);
                        onClose();
                      }}
                      className={`p-3 rounded-2xl border transition-all text-right cursor-pointer flex items-center justify-between gap-2.5 ${
                        isCurrent
                          ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-500 ring-2 ring-amber-400/30 shadow-xs'
                          : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 hover:bg-amber-50/40 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${
                            isCurrent
                              ? 'bg-amber-600 text-white'
                              : shared.isAccountAdmin
                              ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                              : 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300'
                          }`}
                        >
                          <FileSpreadsheet className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-black text-slate-900 dark:text-slate-100 flex items-center gap-1.5 truncate">
                            <span className="truncate">{shared.title}</span>
                            <span
                              className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold shrink-0 ${
                                shared.isAccountAdmin
                                  ? 'bg-amber-200 dark:bg-amber-900/70 text-amber-900 dark:text-amber-200'
                                  : 'bg-indigo-100 dark:bg-indigo-900/70 text-indigo-800 dark:text-indigo-200'
                              }`}
                            >
                              {shared.isAccountAdmin ? 'اکسل مدیر' : 'اکسل همکار'}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                            <span>مالک: {shared.ownerName}</span>
                            <span>•</span>
                            <span>{toPersianDigits(shared.itemCount)} ملک</span>
                            {shared.canAdd && (
                              <span className="text-emerald-700 dark:text-emerald-400 font-bold mr-1">• افزودن مجاز</span>
                            )}
                          </div>
                        </div>
                      </div>
                      {isCurrent && (
                        <Check className="w-5 h-5 text-amber-600 dark:text-amber-400 stroke-[3] shrink-0" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Section 3: ACCOUNT ADMIN (Ali) - Teammates List & User Customization */}
          {isAccountHead && (
            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-1.5 text-xs font-black text-slate-900 dark:text-slate-100">
                  <Sliders className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>مدیریت کاربران حساب (همکاران)</span>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed px-1">
                به عنوان مدیر این حساب، کاربران جدید تعریف کنید و دسترسی هر کاربر به اکسل خود، اکسل همکاران یا پنل را سفارشی‌سازی کنید:
              </p>

              {/* Add Member Quick Accordion */}
              {onCreateAccountMember && (
                <div>
                  {!showAddMemberForm ? (
                    <button
                      type="button"
                      onClick={() => setShowAddMemberForm(true)}
                      className="w-full py-2 px-3 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/70 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>+ افزودن همکار / کاربر جدید به حساب</span>
                    </button>
                  ) : (
                    <form
                      onSubmit={handleAddMemberSubmit}
                      className="p-3 bg-slate-50 dark:bg-slate-800/80 border border-emerald-400 dark:border-emerald-700 rounded-2xl space-y-2.5 animate-in fade-in"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          مشخصات کاربر جدید در حساب شما:
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowAddMemberForm(false)}
                          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {memberError && (
                        <div className="text-2xs text-rose-600 dark:text-rose-300 font-bold bg-rose-50 dark:bg-rose-950/60 p-1.5 rounded-lg border border-rose-200 dark:border-rose-800">
                          {memberError}
                        </div>
                      )}

                      <div>
                        <input
                          type="text"
                          value={newMemberUsername}
                          onChange={(e) => {
                            setNewMemberUsername(e.target.value);
                            if (memberError) setMemberError('');
                          }}
                          placeholder="نام کاربری (حروف کوچک، عدد، _ و .)"
                          className="w-full text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 focus:border-emerald-500 focus:outline-hidden text-right font-mono"
                        />
                      </div>

                      <div className="relative">
                        <input
                          type={showNewMemberPassword ? 'text' : 'password'}
                          value={newMemberPassword}
                          onChange={(e) => {
                            setNewMemberPassword(e.target.value);
                            if (memberError) setMemberError('');
                          }}
                          placeholder="رمز عبور (حداقل ۶ کاراکتر)"
                          autoComplete="new-password"
                          className="w-full text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl pr-2.5 pl-9 py-1.5 focus:border-emerald-500 focus:outline-hidden text-right font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewMemberPassword((prev) => !prev)}
                          className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 cursor-pointer"
                          title={showNewMemberPassword ? 'مخفی‌سازی رمز' : 'نمایش رمز'}
                          aria-label={showNewMemberPassword ? 'مخفی‌سازی رمز' : 'نمایش رمز'}
                        >
                          {showNewMemberPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>

                      <div>
                        <input
                          type="text"
                          value={newMemberDisplayName}
                          onChange={(e) => setNewMemberDisplayName(e.target.value)}
                          placeholder="نام و نشان (مثال: رضا - مشاور)"
                          className="w-full text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 focus:border-emerald-500 focus:outline-hidden text-right"
                        />
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="submit"
                          className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                        >
                          ایجاد کاربر
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowAddMemberForm(false)}
                          className="px-3 py-1.5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs"
                        >
                          انصراف
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* Members List */}
              <div className="space-y-2">
                {teamList.length === 0 ? (
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-center text-2xs text-slate-500 dark:text-slate-400">
                    هنوز کاربری به حساب شما اضافه نشده است. با دکمه بالا همکارانی مانند رضا یا حامد را ثبت کنید.
                  </div>
                ) : (
                  teamList.map((member) => {
                    const canSeeAdminExcel = member.permissions?.canViewAdminExcel;
                    const canAddToAdminExcel = member.permissions?.canAddToAdminExcel;
                    const allowedTeammatesCount = member.permissions?.allowedUserExcelIds?.length || 0;
                    const hasAdminPanel = member.permissions?.canAccessAdminPanel;

                    return (
                      <div
                        key={member.id}
                        className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100/80 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 transition-all flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center font-bold text-xs shrink-0">
                            {member.displayName.charAt(0) || member.username.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {member.displayName}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono truncate">
                              @{member.username}
                            </div>
                            <div className="flex flex-wrap items-center gap-1 mt-0.5">
                              {canSeeAdminExcel ? (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 font-medium">
                                  اکسل شما: مجاز
                                </span>
                              ) : (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-medium">
                                  اکسل شما: قفل
                                </span>
                              )}
                              {allowedTeammatesCount > 0 && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300 font-medium">
                                  اکسل {toPersianDigits(allowedTeammatesCount)} همکار
                                </span>
                              )}
                              {member.permissions?.canViewAdminDivarAlerts && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-red-100 dark:bg-red-950/70 text-red-800 dark:text-red-300 font-medium">
                                  گوش‌به‌زنگ شما: مجاز
                                </span>
                              )}
                              {hasAdminPanel && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 font-medium">
                                  پنل ادمین
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setSelectedUserForCustomization(member)}
                            className="flex items-center gap-1 px-2.5 py-1.5 bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-amber-950/50 active:scale-95 text-slate-800 dark:text-slate-200 hover:text-amber-900 dark:hover:text-amber-300 border border-slate-200 dark:border-slate-700 hover:border-amber-300 dark:hover:border-amber-700 rounded-xl text-2xs font-bold transition-all shadow-2xs cursor-pointer"
                            title="تنظیم فهرست اختیارات و دسترسی‌های این کاربر"
                          >
                            <Sliders className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            <span>دسترسی</span>
                          </button>

                          {onDeleteAccountMember && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setMemberToDelete(member);
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-rose-200 dark:hover:border-rose-800"
                              title="حذف این کاربر از حساب"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer Actions */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/95 space-y-2">
          {/* Admin panel button if user has permission */}
          {canAccessAdmin && onOpenAdminPanel && (
            <button
              type="button"
              onClick={() => {
                onOpenAdminPanel();
                onClose();
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>ورود به پنل مدیریت حساب (Admin Panel)</span>
            </button>
          )}

          {/* Logout button */}
          <button
            type="button"
            onClick={onLogout}
            className="w-full py-2.5 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <span>خروج از حساب کاربری</span>
          </button>
        </div>
      </div>

      {/* User Customization Modal Triggered from Hamburger Menu */}
      {selectedUserForCustomization && (
        <UserCustomizationModal
          isOpen={Boolean(selectedUserForCustomization)}
          onClose={() => setSelectedUserForCustomization(null)}
          user={selectedUserForCustomization}
          accountOwner={accountOwner || currentUser}
          accountTeammates={accountMembers.length > 0 ? accountMembers : allUsers}
          onSave={(userId, updates) => {
            onUpdateUser?.(userId, updates);
            setSelectedUserForCustomization(null);
          }}
        />
      )}

      {/* Confirmation Modal to Prevent Accidental Deletion */}
      {dashboardToDelete && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setDashboardToDelete(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 dark:border-slate-800 text-right animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-4 border border-rose-100 dark:border-rose-800/60 shadow-sm">
              <AlertTriangle className="w-7 h-7 text-rose-500" />
            </div>

            <h3 className="text-base font-black text-slate-900 dark:text-slate-100 text-center mb-2">
              حذف داشبورد «{dashboardToDelete.title}»
            </h3>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed text-center mb-6">
              {dashboards.length <= 1
                ? 'این تنها داشبورد شماست. با تایید، تمامی املاک و فایل اکسل این داشبورد به صورت کامل پاکسازی شده و یک داشبورد خالی جایگزین آن می‌شود.'
                : 'آیا از حذف این داشبورد اطمینان دارید؟ تمامی اطلاعات املاک و فایل اکسل ذخیره شده در آن به صورت کامل حذف خواهند شد.'}
            </p>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const idToDelete = dashboardToDelete.id;
                  setDashboardToDelete(null);
                  onDeleteDashboard?.(idToDelete);
                }}
                className="flex-1 py-3 px-4 bg-rose-600 hover:bg-rose-700 active:scale-98 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md shadow-rose-600/30 flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>بله، حذف شود</span>
              </button>

              <button
                type="button"
                onClick={() => setDashboardToDelete(null)}
                className="flex-1 py-3 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-98 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition-all cursor-pointer text-center"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal to Delete Account Member */}
      {memberToDelete && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setMemberToDelete(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 dark:border-slate-800 text-right animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-4 border border-rose-100 dark:border-rose-800/60 shadow-sm">
              <Trash2 className="w-7 h-7 text-rose-500" />
            </div>

            <h3 className="text-base font-black text-slate-900 dark:text-slate-100 text-center mb-2">
              حذف همکار «{memberToDelete.displayName}»
            </h3>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed text-center mb-6">
              آیا از حذف این کاربر با نام کاربری «<strong>@{memberToDelete.username}</strong>» از حساب خود اطمینان دارید؟ تمامی دسترسی‌ها و اطلاعات داشبورد او پاکسازی خواهد شد.
            </p>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const idToDelete = memberToDelete.id;
                  setMemberToDelete(null);
                  onDeleteAccountMember?.(idToDelete);
                }}
                className="flex-1 py-3 px-4 bg-rose-600 hover:bg-rose-700 active:scale-98 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md shadow-rose-600/30 flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>بله، حذف همکار</span>
              </button>

              <button
                type="button"
                onClick={() => setMemberToDelete(null)}
                className="flex-1 py-3 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-98 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition-all cursor-pointer text-center"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
