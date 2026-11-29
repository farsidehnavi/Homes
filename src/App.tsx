import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  RealEstateItem,
  FilterState,
  SortField,
  SortOrder,
  DivarTimeRange,
  DivarAlert,
  AppUser,
  UserDashboard,
} from './types';
import {
  DIVAR_NAJAFABAD_24H_DATA,
  DIVAR_METADATA,
  DivarFetchMeta,
} from './data/divarNajafabadData';
import { LoginPage } from './components/LoginPage';
import { AdminPanel } from './components/AdminPanel';
import { HamburgerMenu, SharedExcelOption } from './components/HamburgerMenu';
import { Navbar } from './components/Navbar';
import { DivarSyncBanner } from './components/DivarSyncBanner';
import { UploadDropzone } from './components/UploadDropzone';
import { FilterPanel } from './components/FilterPanel';
import { PropertyCardList } from './components/PropertyCardList';
import { PropertyMap } from './components/PropertyMap';
import { PropertyDetailModal } from './components/PropertyDetailModal';
import { PropertyFormModal } from './components/PropertyFormModal';
import { DivarAlertsModal, matchItemWithAlert } from './components/DivarAlertsModal';
import { Pagination } from './components/Pagination';
import { Footer } from './components/Footer';
import { exportToExcel } from './utils/excelUtils';
import { normalizePersianText, toPersianDigits } from './utils/formatters';
import { getTimeCutoffMs, fetchNajafabadDivar } from './utils/divarCrawler';
import { playNotificationChime } from './utils/audioAlert';
import {
  getCurrentUser,
  logout as logoutUser,
  getUsers,
  updateUser,
  createUser,
  deleteUser,
  getUsersForAccount,
  getAccountOwner,
  getUserDashboards,
  getSharedDashboardsForUser,
  getDashboardById,
  getAccountOwnerDivarAlerts,
  saveSingleDashboard,
  createDashboard as createNewDashboard,
  deleteDashboard as deleteExistingDashboard,
  renameDashboard as renameExistingDashboard,
  toggleDashboardShared,
  getActiveDashboardId,
  setActiveDashboardId,
  migratePasswordsIfNeeded,
} from './utils/userStorage';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Trash2,
  X,
  ChevronUp,
  BellRing,
  Plus,
  FileSpreadsheet,
} from 'lucide-react';

const INITIAL_FILTER: FilterState = {
  searchQuery: '',
  transactionType: 'all',
  propertyTypes: [],
  minPrice: null,
  maxPrice: null,
  minDeposit: null,
  maxDeposit: null,
  minRent: null,
  maxRent: null,
  minArea: null,
  maxArea: null,
  rooms: [],
  documentTypes: [],
  orientations: [],
  facades: [],
  parking: 'all',
  elevator: 'all',
  storage: 'all',
  minAge: null,
  maxAge: null,
  minFloor: null,
  maxFloor: null,
};

export default function App() {
  // 1. Authentication State
  const [currentUser, setLoggedInUser] = useState<AppUser | null>(() => getCurrentUser());
  const [currentScreen, setCurrentScreen] = useState<'login' | 'admin' | 'workspace'>(() => {
    const user = getCurrentUser();
    if (!user) return 'login';
    if (user.role === 'superadmin' || user.username === 'hesam') return 'admin';
    return 'workspace';
  });

  // Target workspace user (when admin is previewing another user's workspace)
  const [workspaceUser, setWorkspaceUser] = useState<AppUser | null>(() => getCurrentUser());

  // 2. Dashboards State for current workspace user (max dashboards per user)
  const [userDashboards, setUserDashboards] = useState<UserDashboard[]>([]);
  const [activeDashboardId, setActiveDashId] = useState<string>('');
  const [isHamburgerOpen, setIsHamburgerOpen] = useState<boolean>(false);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('najafabad_dark_mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('najafabad_dark_mode', String(isDarkMode));
    } catch {
      // ignore
    }
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // User Management & Permissions (Admin controls user customizations)
  const [allUsers, setAllUsers] = useState<AppUser[]>(() => getUsers());
  const refreshAllUsers = useCallback(() => {
    setAllUsers(getUsers());
  }, []);

  // Migrate any legacy plain-text passwords on first load to PBKDF2 hashes
  useEffect(() => {
    migratePasswordsIfNeeded().then(() => {
      refreshAllUsers();
      const freshCurrent = getCurrentUser();
      if (freshCurrent) {
        setLoggedInUser(freshCurrent);
      }
    });
  }, [refreshAllUsers]);

  // Account Owner and Teammates for current user
  const accountOwner = useMemo(() => {
    if (!currentUser) return null;
    return getAccountOwner(currentUser.accountId || 'acc_ali') || null;
  }, [currentUser, allUsers]);

  const accountMembers = useMemo(() => {
    if (!currentUser) return [];
    return getUsersForAccount(currentUser.accountId || 'acc_ali', currentUser.username);
  }, [currentUser, allUsers]);

  // Shared Excel state (per explicitly shared dashboard)
  const [activeSharedTarget, setActiveSharedTarget] = useState<{
    userId: string;
    dashboardId: string;
  } | null>(null);
  const activeSharedUserId = activeSharedTarget?.userId || null;
  const activeSharedDashboardId = activeSharedTarget?.dashboardId || null;

  const activeSharedUser = useMemo(() => {
    if (!activeSharedUserId) return null;
    return allUsers.find((u) => u.id === activeSharedUserId) || null;
  }, [activeSharedUserId, allUsers]);

  const activeSharedDashboard = useMemo(() => {
    if (!activeSharedTarget) return null;
    const dash = getDashboardById(activeSharedTarget.userId, activeSharedTarget.dashboardId);
    if (!dash || !dash.isSharedWithTeam) return null;
    return dash;
  }, [activeSharedTarget, allUsers]);

  const personalDashboard = useMemo(() => {
    return (
      userDashboards.find((d) => d.id === activeDashboardId) ||
      userDashboards[0] ||
      null
    );
  }, [userDashboards, activeDashboardId]);

  // Active dashboard instance (either personal dashboard or shared user's dashboard)
  const activeDashboard = useMemo(() => {
    if (activeSharedTarget && activeSharedDashboard) {
      return activeSharedDashboard;
    }
    return personalDashboard;
  }, [activeSharedTarget, activeSharedDashboard, personalDashboard]);

  // Load dashboards whenever workspaceUser changes
  const reloadDashboards = useCallback((userId: string, targetDashId?: string) => {
    const list = getUserDashboards(userId);
    setUserDashboards(list);
    const activeId = targetDashId || getActiveDashboardId(userId) || (list[0] ? list[0].id : '');
    setActiveDashId(activeId);
  }, []);

  useEffect(() => {
    if (workspaceUser) {
      reloadDashboards(workspaceUser.id);
    }
  }, [workspaceUser, reloadDashboards]);

  // Mode: Straight forward to 'excel', with 'divar' as an option in hamburger menu
  const [currentMode, setCurrentMode] = useState<'excel' | 'divar'>('excel');

  // Excel dataset state (isolated per active dashboard) - empty at first
  const [excelData, setExcelData] = useState<RealEstateItem[]>([]);
  const [excelFileName, setExcelFileName] = useState<string>('');
  const [showExcelDropzone, setShowExcelDropzone] = useState<boolean>(false);
  const [hasExcelModifications, setHasExcelModifications] = useState<boolean>(false);
  const [propertyToDelete, setPropertyToDelete] = useState<RealEstateItem | null>(null);
  const [pendingExcelImport, setPendingExcelImport] = useState<{
    items: RealEstateItem[];
    fileName: string;
    stats: { imported: number; skipped: number };
  } | null>(null);
  const [pendingAutoAddConfirm, setPendingAutoAddConfirm] = useState<{
    items: RealEstateItem[];
    updatedAlerts: DivarAlert[];
  } | null>(null);

  // Divar dataset state
  const [divarData, setDivarData] = useState<RealEstateItem[]>(DIVAR_NAJAFABAD_24H_DATA);
  const [divarMeta, setDivarMeta] = useState<DivarFetchMeta | null>(DIVAR_METADATA);
  const [isLoadingDivar, setIsLoadingDivar] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(new Date());
  const [divarTimeRange, setDivarTimeRange] = useState<DivarTimeRange>('24h');

  // Divar Alerts (گوش‌به‌زنگ)
  const [isAlertsModalOpen, setIsAlertsModalOpen] = useState<boolean>(false);
  const [divarAlerts, setDivarAlerts] = useState<DivarAlert[]>([]);
  const [alertsInitialFilter, setAlertsInitialFilter] = useState<FilterState | null>(null);
  const [alertsInitialItem, setAlertsInitialItem] = useState<RealEstateItem | null>(null);

  // Synchronize component states whenever active dashboard changes
  useEffect(() => {
    if (activeDashboard) {
      setExcelData(Array.isArray(activeDashboard.excelData) ? activeDashboard.excelData : []);
      setExcelFileName(activeDashboard.excelFileName || '');
      setHasExcelModifications(activeDashboard.hasExcelModifications || false);
      if (activeDashboard.divarTimeRange) {
        setDivarTimeRange(activeDashboard.divarTimeRange);
      }
    }
  }, [activeDashboard?.id]);

  // Synchronize personal Divar alerts strictly from the user's own personal dashboard
  useEffect(() => {
    if (personalDashboard) {
      setDivarAlerts(Array.isArray(personalDashboard.divarAlerts) ? personalDashboard.divarAlerts : []);
    }
  }, [personalDashboard?.id]);

  // Save current dashboard state to storage (routes to shared user dashboard if viewing shared Excel)
  const persistActiveDashboard = useCallback(
    (updates: Partial<UserDashboard>) => {
      if (activeSharedTarget && activeSharedDashboard) {
        const updated: UserDashboard = {
          ...activeSharedDashboard,
          ...updates,
          updatedAt: new Date().toISOString(),
        };
        saveSingleDashboard(activeSharedTarget.userId, updated);
        refreshAllUsers();
        return;
      }

      if (!workspaceUser || !activeDashboard) return;
      const updated: UserDashboard = {
        ...activeDashboard,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      saveSingleDashboard(workspaceUser.id, updated);
      setUserDashboards((prev) =>
        prev.map((d) => (d.id === updated.id ? updated : d))
      );
    },
    [workspaceUser, activeDashboard, activeSharedUserId, activeSharedDashboard, refreshAllUsers]
  );

  const persistPersonalDashboard = useCallback(
    (updates: Partial<UserDashboard>) => {
      if (!workspaceUser || !personalDashboard) return;
      const updated: UserDashboard = {
        ...personalDashboard,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      saveSingleDashboard(workspaceUser.id, updated);
      setUserDashboards((prev) =>
        prev.map((d) => (d.id === updated.id ? updated : d))
      );
    },
    [workspaceUser, personalDashboard]
  );

  const isAccountHead = Boolean(
    currentUser?.role === 'account_admin' ||
      currentUser?.role === 'superadmin' ||
      currentUser?.username === 'ali' ||
      currentUser?.username === 'hesam' ||
      (accountOwner && currentUser?.id === accountOwner.id)
  );

  const canViewAdminAlerts = Boolean(
    isAccountHead || currentUser?.permissions?.canViewAdminDivarAlerts
  );

  const canViewCustomerDetails = Boolean(
    isAccountHead || currentUser?.permissions?.canViewAlertCustomerDetails
  );

  const canCreateAlerts = Boolean(
    isAccountHead || currentUser?.permissions?.canCreateDivarAlerts !== false
  );

  const adminDivarAlerts = useMemo(() => {
    if (!currentUser || isAccountHead || !canViewAdminAlerts) return [];
    return getAccountOwnerDivarAlerts(currentUser.accountId || 'acc_ali');
  }, [currentUser, isAccountHead, canViewAdminAlerts, allUsers, isAlertsModalOpen]);

  // Property Form Modal for Excel CRUD
  const [isPropertyFormOpen, setIsPropertyFormOpen] = useState<boolean>(false);
  const [propertyToEdit, setPropertyToEdit] = useState<RealEstateItem | null>(null);

  // Shared UI & Filter state
  const [filter, setFilter] = useState<FilterState>(INITIAL_FILTER);
  const [sortField, setSortField] = useState<SortField>('rowNumber');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [activeView, setActiveView] = useState<'cards' | 'map'>('cards');
  const [usePersianDigits, setUsePersianDigits] = useState<boolean>(false);
  const [selectedItem, setSelectedItem] = useState<RealEstateItem | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{
    text: string;
    type: 'success' | 'error' | 'alert';
  } | null>(null);

  // Auto-switch to cards view on mobile screens
  useEffect(() => {
    if (window.innerWidth < 768) {
      setActiveView('cards');
    }
  }, []);

  const showToast = useCallback(
    (text: string, type: 'success' | 'error' | 'alert' = 'success') => {
      setToastMessage({ text, type });
      setTimeout(() => {
        setToastMessage(null);
      }, 4500);
    },
    []
  );

  // Fetch live Divar data (client-side browser fetch first, with clean fallbacks)
  const fetchLiveDivar = useCallback(
    async (timeRange = divarTimeRange) => {
      setIsLoadingDivar(true);
      try {
        const result = await fetchNajafabadDivar(timeRange, true);
        if (result && Array.isArray(result.items)) {
          setDivarData(result.items);
          if (result.metadata) {
            setDivarMeta(result.metadata);
          }
          if (result.source === 'live') {
            setLastSyncedAt(new Date());
            showToast(
              `دریافت زنده: ${toPersianDigits(result.items.length)} آگهی اخیر نجف‌آباد از دیوار`,
              'success'
            );
          } else {
            showToast(
              result.corsBlocked
                ? 'مرورگر به دلیل محدودیت CORS اجازه دریافت مستقیم از دیوار را نداد؛ از دیتای پشتیبان استفاده شد.'
                : 'عدم دسترسی موقت به دیوار، از دیتای پشتیبان استفاده شد.',
              'alert'
            );
          }
        }
      } catch (err: any) {
        console.warn('Error fetching live Divar data:', err);
        showToast('عدم دسترسی موقت به دیوار، از دیتای پشتیبان استفاده شد.', 'alert');
      } finally {
        setIsLoadingDivar(false);
      }
    },
    [divarTimeRange, showToast]
  );

  // Auth Handlers
  const handleLoginSuccess = (user: AppUser) => {
    setLoggedInUser(user);
    setWorkspaceUser(user);
    if (user.role === 'superadmin' || user.username === 'hesam') {
      setCurrentScreen('admin');
      showToast(`خوش آمدید حسام عزیز! وارد پنل مدیریت کل شدید.`, 'success');
    } else {
      setCurrentScreen('workspace');
      setCurrentMode('excel');
      reloadDashboards(user.id);
      showToast(`خوش آمدید ${user.displayName}! وارد داشبورد شدید.`, 'success');
    }
  };

  const handleLogout = () => {
    logoutUser();
    setLoggedInUser(null);
    setWorkspaceUser(null);
    setCurrentScreen('login');
    setIsHamburgerOpen(false);
    showToast('با موفقیت از حساب کاربری خارج شدید.', 'success');
  };

  const handleEnterWorkspace = (targetUser: AppUser) => {
    setWorkspaceUser(targetUser);
    setCurrentScreen('workspace');
    setCurrentMode('excel');
    reloadDashboards(targetUser.id);
  };

  // Dashboard Management Handlers
  const handleSelectDashboard = (dashboardId: string) => {
    setActiveSharedTarget(null);
    if (!workspaceUser) return;
    setActiveDashboardId(workspaceUser.id, dashboardId);
    setActiveDashId(dashboardId);
    setCurrentPage(1);
    const target = userDashboards.find((d) => d.id === dashboardId);
    if (target) {
      showToast(`داشبورد «${target.title}» بارگذاری شد.`, 'success');
    }
  };

  const handleSelectSharedExcel = (userId: string, dashboardId: string) => {
    setActiveSharedTarget({ userId, dashboardId });
    setCurrentMode('excel');
    setCurrentPage(1);
    const target = allUsers.find((u) => u.id === userId);
    const dash = getDashboardById(userId, dashboardId);
    showToast(
      `اکسل اشتراکی «${dash?.title || target?.displayName || 'همکار'}» بارگذاری شد.`,
      'success'
    );
  };

  const handleToggleDashboardShared = (dashboardId: string) => {
    if (!workspaceUser) return;
    const res = toggleDashboardShared(workspaceUser.id, dashboardId);
    if (res.success) {
      reloadDashboards(workspaceUser.id, activeDashboardId);
      refreshAllUsers();
      showToast(
        res.isShared
          ? 'این داشبورد با همکاران به اشتراک گذاشته شد.'
          : 'اشتراک‌گذاری این داشبورد با همکاران غیرفعال شد.',
        'success'
      );
    }
  };

  const handleCreateAccountMember = async (data: {
    username: string;
    password: string;
    displayName: string;
  }): Promise<{ success: boolean; message?: string }> => {
    const res = await createUser({
      username: data.username,
      password: data.password,
      displayName: data.displayName,
      accountId: currentUser?.accountId || 'acc_ali',
      accountOwnerUsername: currentUser?.username,
      isAccountHead: false,
    });
    refreshAllUsers();
    showToast(res.message, res.success ? 'success' : 'error');
    return { success: res.success, message: res.message };
  };

  const handleDeleteAccountMember = (memberId: string) => {
    const res = deleteUser(memberId);
    refreshAllUsers();
    showToast(res.message, res.success ? 'success' : 'error');
  };

  // Shared Excels available in this account for the logged-in user (strictly per-dashboard shared flag)
  const sharedExcels: SharedExcelOption[] = useMemo(() => {
    if (!currentUser) return [];
    const list: SharedExcelOption[] = [];

    // 1. Account Owner's shared dashboards - available if user is not accountOwner and canViewAdminExcel is true
    if (
      accountOwner &&
      accountOwner.id !== currentUser.id &&
      currentUser.permissions?.canViewAdminExcel
    ) {
      const ownerSharedDashboards = getSharedDashboardsForUser(accountOwner.id);
      ownerSharedDashboards.forEach((ownerDash) => {
        list.push({
          userId: accountOwner.id,
          dashboardId: ownerDash.id,
          ownerName: accountOwner.displayName,
          title: ownerDash.title || `اکسل مدیر (${accountOwner.displayName})`,
          itemCount: ownerDash.excelData?.length || 0,
          isAccountAdmin: true,
          canAdd: Boolean(currentUser.permissions?.canAddToAdminExcel),
        });
      });
    }

    // 2. Cross-Member shared dashboards
    const allowedIds = currentUser.permissions?.allowedUserExcelIds || [];
    allowedIds.forEach((teammateId) => {
      if (teammateId !== currentUser.id && teammateId !== accountOwner?.id) {
        const teammate = allUsers.find((u) => u.id === teammateId);
        if (teammate) {
          const teamSharedDashboards = getSharedDashboardsForUser(teammate.id);
          teamSharedDashboards.forEach((teamDash) => {
            list.push({
              userId: teammate.id,
              dashboardId: teamDash.id,
              ownerName: teammate.displayName,
              title: teamDash.title || `اکسل ${teammate.displayName}`,
              itemCount: teamDash.excelData?.length || 0,
              isAccountAdmin: false,
              canAdd: false,
            });
          });
        }
      }
    });

    return list;
  }, [currentUser, accountOwner, allUsers, userDashboards]);

  const handleUpdateUser = useCallback(
    async (userId: string, updates: Partial<AppUser> & { newPassword?: string }) => {
      const res = await updateUser(userId, updates);
      refreshAllUsers();
      if (res.user && workspaceUser?.id === userId) {
        setWorkspaceUser(res.user);
      }
      if (res.user && currentUser?.id === userId) {
        setLoggedInUser(res.user);
      }
      showToast(res.message, res.success ? 'success' : 'error');
    },
    [workspaceUser, currentUser, refreshAllUsers, showToast]
  );

  // Only Hesam (superadmin) accesses Admin Panel. Account admins manage members in the Hamburger menu.
  const canSeeAdminPanel = Boolean(
    currentUser?.username === 'hesam' || currentUser?.role === 'superadmin'
  );

  const canAddProperty = useMemo(() => {
    if (!activeSharedUserId) return true; // personal dashboard
    if (currentUser?.username === 'hesam') return true;
    if (accountOwner && activeSharedUserId === accountOwner.id) {
      if (currentUser?.id === accountOwner.id) return true;
      return Boolean(currentUser?.permissions?.canAddToAdminExcel);
    }
    return false; // other teammate's excel is view-only
  }, [activeSharedUserId, accountOwner, currentUser]);

  const canEditProperty = useCallback(
    (item: RealEstateItem): boolean => {
      if (!activeSharedUserId) return true; // personal dashboard
      if (currentUser?.username === 'hesam') return true;
      if (accountOwner && activeSharedUserId === accountOwner.id) {
        if (currentUser?.id === accountOwner.id) return true;
        if (currentUser?.permissions?.canEditOthersItemsInAdminExcel) return true;
        return Boolean(item.createdByUserId && item.createdByUserId === currentUser?.id);
      }
      return false;
    },
    [activeSharedUserId, accountOwner, currentUser]
  );

  const canDeleteProperty = useCallback(
    (item: RealEstateItem): boolean => {
      if (!activeSharedUserId) return true;
      if (currentUser?.username === 'hesam') return true;
      if (accountOwner && activeSharedUserId === accountOwner.id) {
        if (currentUser?.id === accountOwner.id) return true;
        if (currentUser?.permissions?.canDeleteFromAdminExcel) return true;
        return Boolean(item.createdByUserId && item.createdByUserId === currentUser?.id);
      }
      return false;
    },
    [activeSharedUserId, accountOwner, currentUser]
  );

  const handleCreateDashboard = (title?: string): { success: boolean; message?: string } => {
    if (!workspaceUser) return { success: false, message: 'کاربر فعال یافت نشد.' };
    const res = createNewDashboard(workspaceUser.id, title);
    if (res.success && res.dashboard) {
      reloadDashboards(workspaceUser.id, res.dashboard.id);
      refreshAllUsers();
      showToast(`داشبورد جدید «${res.dashboard.title}» ایجاد شد.`, 'success');
      return { success: true };
    }
    return { success: false, message: res.message || 'خطا در ایجاد داشبورد' };
  };

  const handleDeleteDashboard = (dashboardId: string) => {
    if (!workspaceUser) return;
    const res = deleteExistingDashboard(workspaceUser.id, dashboardId);
    if (res.success) {
      reloadDashboards(workspaceUser.id, res.nextActiveId);
      refreshAllUsers();
      showToast('داشبورد با موفقیت حذف شد.', 'success');
    } else {
      showToast(res.message || 'خطا در حذف داشبورد', 'error');
    }
  };

  const handleRenameDashboard = (
    dashboardId: string,
    newTitle: string
  ): { success: boolean; message?: string } => {
    if (!workspaceUser) return { success: false, message: 'کاربر فعال یافت نشد.' };
    const res = renameExistingDashboard(workspaceUser.id, dashboardId, newTitle);
    if (res.success) {
      reloadDashboards(workspaceUser.id, dashboardId);
      refreshAllUsers();
      showToast('نام داشبورد تغییر یافت.', 'success');
      return { success: true };
    }
    return { success: false, message: res.message };
  };

  const applyExcelImport = (
    items: RealEstateItem[],
    fileName: string,
    stats: { imported: number; skipped: number },
    mode: 'replace' | 'append'
  ) => {
    let finalItems: RealEstateItem[];
    if (mode === 'append' && excelData.length > 0) {
      const startId = Math.max(...excelData.map((i) => i.id)) + 1;
      const startRow = excelData.length + 1;
      const appended = items.map((item, idx) => ({
        ...item,
        id: startId + idx,
        rowNumber: startRow + idx,
        source: 'excel' as const,
      }));
      finalItems = [...excelData, ...appended];
    } else {
      finalItems = items;
    }

    setExcelData(finalItems);
    setExcelFileName(fileName);
    setHasExcelModifications(true);
    setShowExcelDropzone(false);
    setCurrentPage(1);
    persistActiveDashboard({
      excelData: finalItems,
      excelFileName: fileName,
      hasExcelModifications: true,
    });
    showToast(
      `${toPersianDigits(stats.imported)} ردیف وارد شد، ${toPersianDigits(stats.skipped)} ردیف نامعتبر رد شد`,
      'success'
    );
  };

  // Excel handlers (synced with activeDashboard)
  const handleExcelDataLoaded = (
    items: RealEstateItem[],
    fileName: string,
    stats: { imported: number; skipped: number }
  ) => {
    if (excelData.length > 0) {
      setPendingExcelImport({ items, fileName, stats });
      return;
    }
    applyExcelImport(items, fileName, stats, 'replace');
  };

  const handleOpenAddPropertyModal = () => {
    if (activeSharedUserId && !canAddProperty) {
      showToast('شما مجوز افزودن ملک به این اکسل را ندارید.', 'error');
      return;
    }
    setPropertyToEdit(null);
    setIsPropertyFormOpen(true);
  };

  const handleOpenEditPropertyModal = (item: RealEstateItem) => {
    if (!canEditProperty(item)) {
      showToast('شما فقط مجاز به ویرایش املاکی هستید که خودتان ثبت کرده‌اید.', 'error');
      return;
    }
    setPropertyToEdit(item);
    setIsPropertyFormOpen(true);
  };

  const handleSaveProperty = (propertyData: Partial<RealEstateItem>) => {
    let updated: RealEstateItem[];
    if (propertyToEdit) {
      updated = excelData.map((item) =>
        item.id === propertyToEdit.id ? ({ ...item, ...propertyData } as RealEstateItem) : item
      );
      showToast('ملک با موفقیت در این داشبورد ویرایش شد.', 'success');
    } else {
      const newId = excelData.length > 0 ? Math.max(...excelData.map((i) => i.id)) + 1 : 1;
      const newRowNumber = excelData.length + 1;
      const newItem = {
        ...propertyData,
        id: newId,
        rowNumber: newRowNumber,
        source: 'excel',
        createdByUserId: currentUser?.id,
        createdByUsername: currentUser?.displayName || currentUser?.username,
      } as RealEstateItem;
      updated = [newItem, ...excelData];
      showToast('ملک جدید به این داشبورد اضافه شد.', 'success');
    }
    setExcelData(updated);
    setHasExcelModifications(true);
    setIsPropertyFormOpen(false);
    persistActiveDashboard({
      excelData: updated,
      hasExcelModifications: true,
    });
  };

  const handleDeleteProperty = (itemToDelete: RealEstateItem) => {
    if (!canDeleteProperty(itemToDelete)) {
      showToast('شما مجوز حذف این ملک را ندارید.', 'error');
      return;
    }
    setPropertyToDelete(itemToDelete);
  };

  const confirmDeleteProperty = () => {
    if (!propertyToDelete) return;
    const updated = excelData.filter((i) => i.id !== propertyToDelete.id);
    setExcelData(updated);
    setHasExcelModifications(true);
    persistActiveDashboard({
      excelData: updated,
      hasExcelModifications: true,
    });
    showToast(`ملک ردیف ${toPersianDigits(propertyToDelete.rowNumber)} با موفقیت حذف شد.`, 'success');
    setPropertyToDelete(null);
  };

  const handleExportFiltered = () => {
    const listToExport = filteredAndSortedItems;
    if (listToExport.length === 0) {
      showToast('هیچ ملکی برای استخراج وجود ندارد.', 'error');
      return;
    }
    const filename =
      currentMode === 'divar'
        ? `آگهی_های_دیوار_نجف_آباد_${divarTimeRange}.xlsx`
        : activeDashboard
        ? `خروجی_${activeDashboard.title.replace(/\s+/g, '_')}.xlsx`
        : 'املاک_نجف_آباد.xlsx';

    exportToExcel(listToExport, filename);
    showToast(`فایل «${filename}» با ${toPersianDigits(listToExport.length)} رکورد دانلود شد.`, 'success');
  };

  const handleResetData = () => {
    setFilter(INITIAL_FILTER);
    setCurrentPage(1);
    showToast('فیلترها بازنشانی شدند.', 'success');
  };

  // Add single Divar item directly into Excel sheet
  const handleAddDivarItemToExcel = useCallback(
    (item: RealEstateItem) => {
      const alreadyExists = excelData.some(
        (ex) =>
          (ex.divarToken && ex.divarToken === item.divarToken) ||
          (ex.title === item.title && ex.address === item.address)
      );
      if (alreadyExists) {
        showToast(`ملک «${item.title}» قبلاً در جدول اکسل شما ذخیره شده است.`, 'alert');
        return;
      }

      const newId = excelData.length > 0 ? Math.max(...excelData.map((i) => i.id)) + 1 : 1;
      const newRowNumber = excelData.length + 1;

      const newItem: RealEstateItem = {
        ...item,
        id: newId,
        rowNumber: newRowNumber,
        source: 'excel',
      };

      const updated = [newItem, ...excelData];
      setExcelData(updated);
      setHasExcelModifications(true);
      persistActiveDashboard({
        excelData: updated,
        hasExcelModifications: true,
      });

      showToast(`ملک «${item.title}» مستقیماً به جدول اکسل افزوده شد!`, 'success');
    },
    [excelData, persistActiveDashboard, showToast]
  );

  // Add multiple Divar items from an alert result directly into Excel sheet
  const handleAddMultipleDivarItemsToExcel = useCallback(
    (itemsToAdd: RealEstateItem[]) => {
      const itemsToInsert: RealEstateItem[] = [];
      for (const item of itemsToAdd) {
        const alreadyExists = excelData.some(
          (ex) =>
            (ex.divarToken && item.divarToken && ex.divarToken === item.divarToken) ||
            (ex.title === item.title && ex.address === item.address)
        );
        if (!alreadyExists) {
          itemsToInsert.push(item);
        }
      }

      if (itemsToInsert.length === 0) {
        showToast('تمام این املاک قبلاً در جدول اکسل شما ذخیره شده‌اند.', 'alert');
        return;
      }

      const startId = excelData.length > 0 ? Math.max(...excelData.map((i) => i.id)) : 0;
      let curRow = excelData.length;
      const formattedNew: RealEstateItem[] = itemsToInsert.map((item, idx) => ({
        ...item,
        id: startId + idx + 1,
        rowNumber: curRow + idx + 1,
        source: 'excel',
      }));

      const newExcelData = [...formattedNew, ...excelData];
      setExcelData(newExcelData);
      setHasExcelModifications(true);
      persistActiveDashboard({
        excelData: newExcelData,
        hasExcelModifications: true,
      });

      showToast(`${toPersianDigits(itemsToInsert.length)} ملک با موفقیت به جدول اکسل اضافه شد!`, 'success');
    },
    [excelData, persistActiveDashboard, showToast]
  );

  const handleOpenAlertsWithCurrentFilters = useCallback(() => {
    setAlertsInitialFilter(filter);
    setAlertsInitialItem(null);
    setIsAlertsModalOpen(true);
  }, [filter]);

  const handleOpenAlertsWithItem = useCallback((item: RealEstateItem) => {
    setAlertsInitialItem(item);
    setAlertsInitialFilter(null);
    setIsAlertsModalOpen(true);
  }, []);

  // Active dataset depending on mode
  const activeDataset = useMemo(() => {
    return currentMode === 'divar' ? divarData : excelData;
  }, [currentMode, divarData, excelData]);

  // Unique types, documents, facades, orientations for filter options
  const availablePropertyTypes = useMemo(() => {
    const set = new Set<string>();
    activeDataset.forEach((item) => {
      if (item.propertyType) set.add(item.propertyType);
    });
    return Array.from(set);
  }, [activeDataset]);

  const availableDocumentTypes = useMemo(() => {
    const set = new Set<string>();
    activeDataset.forEach((item) => {
      if (item.documentType) set.add(item.documentType);
    });
    return Array.from(set);
  }, [activeDataset]);

  const availableFacades = useMemo(() => {
    const set = new Set<string>();
    activeDataset.forEach((item) => {
      if (item.facade) set.add(item.facade);
    });
    return Array.from(set);
  }, [activeDataset]);

  const availableOrientations = useMemo(() => {
    const set = new Set<string>();
    activeDataset.forEach((item) => {
      if (item.orientation) set.add(item.orientation);
    });
    return Array.from(set);
  }, [activeDataset]);

  // Filtered and Sorted items
  const filteredAndSortedItems = useMemo(() => {
    let result = [...activeDataset];

    // 1. Time range filter (Divar mode)
    if (currentMode === 'divar' && divarTimeRange !== 'all') {
      const cutoffMs = getTimeCutoffMs(divarTimeRange);
      if (cutoffMs > 0) {
        const threshold = Date.now() - cutoffMs;
        result = result.filter((item) => {
          if (!item.publishedAt) return true;
          const pubTime = new Date(item.publishedAt).getTime();
          return pubTime >= threshold;
        });
      }
    }

    // 2. Search Query
    if (filter.searchQuery.trim()) {
      const q = normalizePersianText(filter.searchQuery);
      result = result.filter((item) => {
        const addr = normalizePersianText(item.address || '');
        const title = normalizePersianText(item.title || '');
        const dist = normalizePersianText(item.district || '');
        const type = normalizePersianText(item.propertyType || '');
        return addr.includes(q) || title.includes(q) || dist.includes(q) || type.includes(q);
      });
    }

    // 3. Transaction Type
    if (filter.transactionType !== 'all') {
      result = result.filter((item) => item.transactionType === filter.transactionType);
    }

    // 4. Property Types
    if (filter.propertyTypes.length > 0) {
      result = result.filter((item) => filter.propertyTypes.includes(item.propertyType));
    }

    // 5. Price range (for sale)
    if (filter.minPrice !== null) {
      result = result.filter((item) => item.price >= (filter.minPrice || 0));
    }
    if (filter.maxPrice !== null) {
      result = result.filter((item) => item.price <= (filter.maxPrice || Infinity));
    }

    // 6. Deposit / Rent range
    if (filter.minDeposit !== null) {
      result = result.filter((item) => (item.deposit || 0) >= (filter.minDeposit || 0));
    }
    if (filter.maxDeposit !== null) {
      result = result.filter((item) => (item.deposit || 0) <= (filter.maxDeposit || Infinity));
    }
    if (filter.minRent !== null) {
      result = result.filter((item) => (item.rent || 0) >= (filter.minRent || 0));
    }
    if (filter.maxRent !== null) {
      result = result.filter((item) => (item.rent || 0) <= (filter.maxRent || Infinity));
    }

    // 7. Area range
    if (filter.minArea !== null) {
      result = result.filter((item) => item.area !== undefined && item.area >= (filter.minArea || 0));
    }
    if (filter.maxArea !== null) {
      result = result.filter((item) => item.area !== undefined && item.area <= (filter.maxArea || Infinity));
    }

    // 8. Rooms
    if (filter.rooms.length > 0) {
      result = result.filter((item) => item.rooms !== undefined && filter.rooms.includes(item.rooms));
    }

    // 9. Document Types
    if (filter.documentTypes.length > 0) {
      result = result.filter((item) => Boolean(item.documentType && filter.documentTypes.includes(item.documentType)));
    }

    // 10. Orientations
    if (filter.orientations.length > 0) {
      result = result.filter((item) => Boolean(item.orientation && filter.orientations.includes(item.orientation)));
    }

    // 11. Facades
    if (filter.facades.length > 0) {
      result = result.filter((item) => Boolean(item.facade && filter.facades.includes(item.facade)));
    }

    // 12. Facilities
    if (filter.parking !== 'all') {
      const val = filter.parking === 'yes';
      result = result.filter((item) => item.hasParking === val);
    }
    if (filter.elevator !== 'all') {
      const val = filter.elevator === 'yes';
      result = result.filter((item) => item.hasElevator === val);
    }
    if (filter.storage !== 'all') {
      const val = filter.storage === 'yes';
      result = result.filter((item) => item.hasStorage === val);
    }

    // 13. Age
    if (filter.minAge !== null) {
      result = result.filter((item) => item.age !== undefined && item.age >= (filter.minAge || 0));
    }
    if (filter.maxAge !== null) {
      result = result.filter((item) => item.age !== undefined && item.age <= (filter.maxAge || Infinity));
    }

    // 14. Sorting
    result.sort((a, b) => {
      let valA: any = a[sortField];
      let valB: any = b[sortField];

      if (sortField === 'age') {
        valA = a.builtYear ?? (a.age !== undefined ? (a.age > 1300 ? a.age : a.age === 0 ? 1403 : 1403 - a.age) : 0);
        valB = b.builtYear ?? (b.age !== undefined ? (b.age > 1300 ? b.age : b.age === 0 ? 1403 : 1403 - b.age) : 0);
      } else if (sortField === 'pricePerMeter') {
        valA = a.price && a.area ? a.price / a.area : 0;
        valB = b.price && b.area ? b.price / b.area : 0;
      }

      if (valA === undefined || valA === null) valA = 0;
      if (valB === undefined || valB === null) valB = 0;

      if (typeof valA === 'string') {
        return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return sortOrder === 'asc' ? valA - valB : valB - valA;
    });

    return result;
  }, [activeDataset, currentMode, divarTimeRange, filter, sortField, sortOrder]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredAndSortedItems.slice(start, start + pageSize);
  }, [filteredAndSortedItems, currentPage, pageSize]);

  // Alert matching (Divar)
  const matchedAlertItems = useMemo(() => {
    const combinedAlerts = [...divarAlerts, ...adminDivarAlerts];
    if (combinedAlerts.length === 0) return [];
    const activeList = combinedAlerts.filter((a) => a.enabled);
    if (activeList.length === 0) return [];

    return divarData.filter((item) => activeList.some((alert) => matchItemWithAlert(item, alert)));
  }, [divarAlerts, adminDivarAlerts, divarData]);

  const commitAutoAddedItems = useCallback(
    (itemsToAdd: RealEstateItem[], updatedAlerts: DivarAlert[]) => {
      const startId = excelData.length > 0 ? Math.max(...excelData.map((i) => i.id)) : 0;
      const curRow = excelData.length;
      const formattedNewItems: RealEstateItem[] = itemsToAdd.map((item, idx) => ({
        ...item,
        id: startId + idx + 1,
        rowNumber: curRow + idx + 1,
        source: 'excel',
      }));

      const newExcelData = [...formattedNewItems, ...excelData];
      setExcelData(newExcelData);
      setHasExcelModifications(true);
      setDivarAlerts(updatedAlerts);
      if (activeSharedUserId) {
        persistActiveDashboard({
          excelData: newExcelData,
          hasExcelModifications: true,
        });
        persistPersonalDashboard({
          divarAlerts: updatedAlerts,
        });
      } else {
        persistActiveDashboard({
          excelData: newExcelData,
          hasExcelModifications: true,
          divarAlerts: updatedAlerts,
        });
      }

      playNotificationChime();
      showToast(
        `🔔 گوش‌به‌زنگ: ${toPersianDigits(itemsToAdd.length)} ملک منطبق در دیوار پیدا و به جدول اکسل اضافه شد!`,
        'success'
      );

      if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && itemsToAdd[0]) {
        new Notification('گوش‌به‌زنگ دیوار: ملک جدید به اکسل اضافه شد', {
          body: `${itemsToAdd[0].title} مطابق فیلترهای گوش‌به‌زنگ شما پیدا شد.`,
        });
      }
    },
    [excelData, activeSharedUserId, persistActiveDashboard, persistPersonalDashboard, showToast]
  );

  // Automated matching and auto-add to Excel for alerts with autoAddToExcel: true (immutable updates)
  useEffect(() => {
    if (divarAlerts.length === 0 || divarData.length === 0 || pendingAutoAddConfirm) return;

    const activeAutoExcelAlerts = divarAlerts.filter((a) => a.enabled && a.autoAddToExcel);
    if (activeAutoExcelAlerts.length === 0) return;

    const newlyAddedItems: RealEstateItem[] = [];
    const queuedKeys = new Set<string>();
    let alertsUpdated = false;

    const updatedAlerts: DivarAlert[] = divarAlerts.map((alert) => {
      if (!alert.enabled || !alert.autoAddToExcel) return alert;

      const notifiedIds = new Set(alert.notifiedItemIds || []);
      const matchingItems = divarData.filter((item) => matchItemWithAlert(item, alert));
      let thisAlertChanged = false;

      for (const item of matchingItems) {
        const itemKey = item.divarToken || String(item.id);
        if (!notifiedIds.has(itemKey)) {
          notifiedIds.add(itemKey);
          thisAlertChanged = true;
          alertsUpdated = true;

          const existsInExcel = excelData.some(
            (ex) =>
              (ex.divarToken && item.divarToken && ex.divarToken === item.divarToken) ||
              (ex.title === item.title && ex.address === item.address)
          );

          if (!existsInExcel && !queuedKeys.has(itemKey)) {
            queuedKeys.add(itemKey);
            newlyAddedItems.push(item);
          }
        }
      }

      if (!thisAlertChanged) return alert;
      return {
        ...alert,
        notifiedItemIds: Array.from(notifiedIds),
      };
    });

    if (newlyAddedItems.length > 10) {
      setPendingAutoAddConfirm({
        items: newlyAddedItems,
        updatedAlerts,
      });
    } else if (newlyAddedItems.length > 0) {
      commitAutoAddedItems(newlyAddedItems, updatedAlerts);
    } else if (alertsUpdated) {
      setDivarAlerts(updatedAlerts);
      persistPersonalDashboard({ divarAlerts: updatedAlerts });
    }
  }, [
    divarData,
    divarAlerts,
    excelData,
    pendingAutoAddConfirm,
    commitAutoAddedItems,
    persistPersonalDashboard,
  ]);

  // SCREEN 1: LOGIN PAGE (If user is not logged in)
  if (!currentUser || currentScreen === 'login') {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  // SCREEN 2: ADMIN PANEL (If hesam admin is viewing Admin Panel)
  if (currentScreen === 'admin') {
    return (
      <AdminPanel
        currentUser={currentUser}
        onLogout={handleLogout}
        onEnterUserWorkspace={handleEnterWorkspace}
        onUsersChanged={refreshAllUsers}
      />
    );
  }

  // SCREEN 3: WORKSPACE (Straightforward into Excel mode, Divar in hamburger menu)
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-['Vazirmatn',sans-serif] overflow-x-clip w-full transition-colors duration-200">
      {/* Top Navigation Bar */}
      <Navbar
        currentMode={currentMode}
        totalItems={activeDataset.length}
        filteredCount={filteredAndSortedItems.length}
        isFilterOpenMobile={isMobileFilterOpen}
        onToggleFilterMobile={() => setIsMobileFilterOpen((prev) => !prev)}
        excelFileName={excelFileName}
        searchQuery={filter.searchQuery}
        onSearchChange={(q) => {
          setFilter((prev) => ({ ...prev, searchQuery: q }));
          setCurrentPage(1);
        }}
        onOpenHamburgerMenu={() => setIsHamburgerOpen(true)}
        activeDashboardTitle={
          activeSharedUserId
            ? (activeDashboard?.title || 'اکسل اشتراکی')
            : activeDashboard?.title
        }
        isAdmin={canSeeAdminPanel}
        onOpenAdminPanel={canSeeAdminPanel ? () => setCurrentScreen('admin') : undefined}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
        {/* Banner for Shared Excel viewing */}
        {activeSharedUserId && currentMode === 'excel' && (
          <div className="bg-amber-50/90 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/70 text-amber-950 dark:text-amber-100 p-3.5 sm:p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-bold mb-5 shadow-xs animate-in slide-in-from-top-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black text-amber-900 dark:text-amber-200">
                    در حال مشاهده: {activeDashboard?.title}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200 dark:bg-amber-900/70 text-amber-950 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                    اکسل اشتراکی
                  </span>
                </div>
                <div className="text-[11px] text-amber-800 dark:text-amber-300/90 font-normal mt-0.5">
                  مالک فایل: {activeSharedUser?.displayName} (@{activeSharedUser?.username}) •
                  {canAddProperty ? ' شما مجاز به ثبت ملک جدید در این اکسل هستید.' : ' فقط مشاهده املاک.'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveSharedTarget(null);
                showToast('به داشبورد شخصی خود بازگشتید.', 'success');
              }}
              className="w-full sm:w-auto px-4 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 text-slate-800 dark:text-slate-100 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 cursor-pointer shadow-2xs transition-all text-center"
            >
              بازگشت به داشبورد شخصی من
            </button>
          </div>
        )}

        {/* Banner */}
        {currentMode === 'divar' ? (
          <DivarSyncBanner
            metadata={divarMeta}
            totalItems={divarData.length}
            filteredItemsCount={filteredAndSortedItems.length}
            isLoading={isLoadingDivar}
            onRefresh={() => fetchLiveDivar(divarTimeRange)}
            onExportExcel={handleExportFiltered}
            usePersianDigits={usePersianDigits}
            lastSyncedAt={lastSyncedAt}
            currentTimeRange={divarTimeRange}
            onTimeRangeChange={(range) => {
              setDivarTimeRange(range);
              fetchLiveDivar(range);
              persistActiveDashboard({ divarTimeRange: range });
            }}
            onOpenAlertsModal={() => setIsAlertsModalOpen(true)}
            matchedAlertsCount={matchedAlertItems.length}
          />
        ) : (
          /* Expandable Excel File Upload Dropzone (shown on request or when dashboard is empty) */
          (showExcelDropzone || excelData.length === 0) ? (
            <div className="relative mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  بارگذاری فایل اکسل در داشبورد فعلی ({activeDashboard?.title}):
                </span>
                {excelData.length > 0 && (
                  <button
                    onClick={() => setShowExcelDropzone(false)}
                    className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                    <span>بستن باکس آپلود</span>
                  </button>
                )}
              </div>
              <UploadDropzone
                onDataLoaded={handleExcelDataLoaded}
                currentFileName={excelFileName}
                totalLoadedItems={excelData.length}
                usePersianDigits={usePersianDigits}
              />
            </div>
          ) : null
        )}

        {/* Content Layout: Sidebar Filter + Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Desktop Filter Sidebar */}
          <div className="hidden lg:block lg:col-span-1">
            <FilterPanel
              filter={filter}
              onFilterChange={(newF) => {
                setFilter(newF);
                setCurrentPage(1);
              }}
              onResetFilters={() => {
                setFilter(INITIAL_FILTER);
                setCurrentPage(1);
              }}
              usePersianDigits={usePersianDigits}
              totalFiltered={filteredAndSortedItems.length}
              totalAvailable={activeDataset.length}
              availablePropertyTypes={availablePropertyTypes}
              availableDocumentTypes={availableDocumentTypes}
              availableFacades={availableFacades}
              availableOrientations={availableOrientations}
              isDivarMode={currentMode === 'divar'}
              currentTimeRange={divarTimeRange}
              onTimeRangeChange={(range) => {
                setDivarTimeRange(range);
                fetchLiveDivar(range);
                persistActiveDashboard({ divarTimeRange: range });
              }}
              onSaveFiltersAsAlert={handleOpenAlertsWithCurrentFilters}
            />
          </div>

          {/* Main Results View */}
          <div className="lg:col-span-3 space-y-4">
            {activeView === 'map' ? (
              <PropertyMap
                items={filteredAndSortedItems}
                onSelectProperty={setSelectedItem}
                onAddToExcel={handleAddDivarItemToExcel}
                isExcelMode={currentMode === 'excel'}
                usePersianDigits={usePersianDigits}
                onBackToList={() => setActiveView('cards')}
              />
            ) : (
              <PropertyCardList
                items={paginatedItems}
                onSelectItem={setSelectedItem}
                usePersianDigits={usePersianDigits}
                isExcelMode={currentMode === 'excel'}
                onEditItem={handleOpenEditPropertyModal}
                onDeleteItem={handleDeleteProperty}
                onAddToExcel={handleAddDivarItemToExcel}
                onAddToAlerts={handleOpenAlertsWithItem}
                canEditItem={canEditProperty}
                canDeleteItem={canDeleteProperty}
              />
            )}

            {/* Pagination: only displayed in table and cards view */}
            {activeView !== 'map' && (
              <Pagination
                currentPage={currentPage}
                totalItems={filteredAndSortedItems.length}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                onPageSizeChange={setPageSize}
                usePersianDigits={usePersianDigits}
              />
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />

      {/* Floating Action Button (FAB) at the bottom corner */}
      {currentMode === 'excel' && canAddProperty ? (
        <div className="fixed bottom-6 left-6 z-40 animate-in zoom-in-75 duration-200">
          <button
            id="fab-add-property"
            onClick={handleOpenAddPropertyModal}
            className="group relative flex items-center justify-center w-14 h-14 sm:w-15 sm:h-15 rounded-full bg-linear-to-tr from-emerald-600 via-emerald-500 to-teal-500 hover:from-emerald-500 hover:to-teal-400 active:scale-90 text-white shadow-xl shadow-emerald-700/40 hover:shadow-2xl hover:shadow-emerald-700/60 transition-all duration-200 cursor-pointer border-2 border-white/50"
            title="افزودن ملک جدید"
            aria-label="افزودن ملک جدید"
          >
            <Plus className="w-7 h-7 sm:w-8 sm:h-8 stroke-[2.8] transition-transform duration-200 group-hover:rotate-90" />

            <span className="hidden sm:group-hover:inline-flex absolute right-full mr-3.5 px-3 py-1.5 rounded-xl bg-slate-900/95 text-white text-xs font-bold whitespace-nowrap shadow-xl backdrop-blur-xs border border-slate-700 pointer-events-none animate-in fade-in">
              + افزودن ملک جدید
            </span>
          </button>
        </div>
      ) : currentMode === 'divar' ? (
        <div className="fixed bottom-6 left-6 z-40 animate-in zoom-in-75 duration-200">
          <button
            id="fab-divar-alerts"
            onClick={() => setIsAlertsModalOpen(true)}
            className="group relative flex items-center justify-center w-14 h-14 sm:w-15 sm:h-15 rounded-full bg-linear-to-tr from-amber-500 via-red-500 to-rose-600 hover:from-amber-400 hover:to-red-500 active:scale-90 text-white shadow-xl shadow-red-700/35 hover:shadow-2xl transition-all duration-200 cursor-pointer border-2 border-white/50"
            title="تنظیم گوش‌به‌زنگ و اعلان آگهی‌های دیوار"
            aria-label="گوش‌به‌زنگ"
          >
            <BellRing className="w-6 h-6 sm:w-7 sm:h-7 animate-pulse" />
            {matchedAlertItems.length > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-600 text-white text-[11px] flex items-center justify-center font-black border-2 border-white shadow-xs">
                {usePersianDigits ? toPersianDigits(matchedAlertItems.length) : matchedAlertItems.length}
              </span>
            )}
            <span className="hidden sm:group-hover:inline-flex absolute right-full mr-3.5 px-3 py-1.5 rounded-xl bg-slate-900/95 text-white text-xs font-bold whitespace-nowrap shadow-xl backdrop-blur-xs border border-slate-700 pointer-events-none animate-in fade-in">
              گوش‌به‌زنگ ملک
            </span>
          </button>
        </div>
      ) : null}

      {/* Hamburger Menu Drawer */}
      {workspaceUser && isHamburgerOpen && (
        <HamburgerMenu
          isOpen={isHamburgerOpen}
          onClose={() => setIsHamburgerOpen(false)}
          currentUser={currentUser}
          accountOwner={accountOwner}
          accountMembers={accountMembers}
          currentMode={currentMode}
          onSelectMode={(m) => {
            setCurrentMode(m);
            setCurrentPage(1);
            if (m === 'divar') {
              fetchLiveDivar(divarTimeRange);
            }
          }}
          activeView={activeView}
          onSelectView={(v) => setActiveView(v)}
          dashboards={userDashboards}
          activeDashboardId={activeDashboardId}
          onSelectDashboard={handleSelectDashboard}
          onCreateDashboard={handleCreateDashboard}
          onRenameDashboard={handleRenameDashboard}
          onDeleteDashboard={handleDeleteDashboard}
          onToggleDashboardShared={handleToggleDashboardShared}
          onUploadExcel={() => {
            setIsHamburgerOpen(false);
            setShowExcelDropzone(true);
          }}
          onExportExcel={() => {
            setIsHamburgerOpen(false);
            handleExportFiltered();
          }}
          excelItemCount={excelData.length}
          hasExcelModifications={hasExcelModifications}
          allUsers={allUsers}
          onUpdateUser={handleUpdateUser}
          onCreateAccountMember={handleCreateAccountMember}
          onDeleteAccountMember={handleDeleteAccountMember}
          sharedExcels={sharedExcels}
          activeSharedUserId={activeSharedUserId}
          activeSharedDashboardId={activeSharedDashboardId}
          onSelectSharedExcel={handleSelectSharedExcel}
          onOpenAdminPanel={
            canSeeAdminPanel
              ? () => {
                  setCurrentScreen('admin');
                  setIsHamburgerOpen(false);
                }
              : undefined
          }
          onLogout={handleLogout}
          isDarkMode={isDarkMode}
          onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
        />
      )}

      {/* Mobile Filter Drawer / Modal */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => setIsMobileFilterOpen(false)}
          />
          <div className="relative w-4/5 max-w-sm bg-white dark:bg-slate-900 h-full shadow-2xl z-10 flex flex-col animate-in slide-in-from-right duration-250">
            <FilterPanel
              filter={filter}
              onFilterChange={(newF) => {
                setFilter(newF);
                setCurrentPage(1);
              }}
              onResetFilters={() => {
                setFilter(INITIAL_FILTER);
                setCurrentPage(1);
              }}
              usePersianDigits={usePersianDigits}
              totalFiltered={filteredAndSortedItems.length}
              totalAvailable={activeDataset.length}
              availablePropertyTypes={availablePropertyTypes}
              availableDocumentTypes={availableDocumentTypes}
              availableFacades={availableFacades}
              availableOrientations={availableOrientations}
              isMobileDrawer={true}
              onCloseMobileDrawer={() => setIsMobileFilterOpen(false)}
              isDivarMode={currentMode === 'divar'}
              currentTimeRange={divarTimeRange}
              onTimeRangeChange={(range) => {
                setDivarTimeRange(range);
                fetchLiveDivar(range);
                persistActiveDashboard({ divarTimeRange: range });
              }}
              onSaveFiltersAsAlert={() => {
                setIsMobileFilterOpen(false);
                handleOpenAlertsWithCurrentFilters();
              }}
            />
          </div>
        </div>
      )}

      {/* Property Detail Modal */}
      <PropertyDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        usePersianDigits={usePersianDigits}
        isExcelMode={currentMode === 'excel'}
        onEditItem={handleOpenEditPropertyModal}
        onAddToExcel={handleAddDivarItemToExcel}
        onAddToAlerts={handleOpenAlertsWithItem}
      />

      {/* Property Form Modal for Excel CRUD */}
      <PropertyFormModal
        isOpen={isPropertyFormOpen}
        onClose={() => setIsPropertyFormOpen(false)}
        onSave={handleSaveProperty}
        itemToEdit={propertyToEdit}
        usePersianDigits={usePersianDigits}
      />

      {/* Divar Alerts Modal */}
      <DivarAlertsModal
        isOpen={isAlertsModalOpen}
        onClose={() => {
          setIsAlertsModalOpen(false);
          setAlertsInitialFilter(null);
          setAlertsInitialItem(null);
        }}
        alerts={divarAlerts}
        onSaveAlerts={(updated) => {
          setDivarAlerts(updated);
          persistPersonalDashboard({ divarAlerts: updated });
        }}
        usePersianDigits={usePersianDigits}
        divarItems={divarData}
        currentDivarItems={divarData}
        excelItems={excelData}
        onSelectProperty={setSelectedItem}
        onAddToExcel={handleAddDivarItemToExcel}
        onAddMultipleToExcel={handleAddMultipleDivarItemsToExcel}
        initialFilter={alertsInitialFilter}
        initialItem={alertsInitialItem}
        adminAlerts={adminDivarAlerts}
        adminOwnerName={accountOwner?.displayName || 'مدیر حساب'}
        canViewCustomerDetails={canViewCustomerDetails}
        canCreateAlerts={canCreateAlerts}
      />

      {/* Property Deletion Confirmation Modal (Prevents Accidental Touch) */}
      {propertyToDelete && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setPropertyToDelete(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 dark:border-slate-800 text-right animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-4 border border-rose-100 dark:border-rose-800/60 shadow-sm">
              <AlertTriangle className="w-7 h-7 text-rose-500" />
            </div>

            <h3 className="text-base font-black text-slate-900 dark:text-slate-100 text-center mb-2">
              حذف ملک ردیف {toPersianDigits(propertyToDelete.rowNumber)}
            </h3>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed text-center mb-6">
              آیا از حذف ملک «{propertyToDelete.title || propertyToDelete.propertyType || `ردیف ${toPersianDigits(propertyToDelete.rowNumber)}`}» از این داشبورد اطمینان دارید؟
            </p>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={confirmDeleteProperty}
                className="flex-1 py-3 px-4 bg-rose-600 hover:bg-rose-700 active:scale-98 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md shadow-rose-600/30 flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>بله، حذف شود</span>
              </button>

              <button
                type="button"
                onClick={() => setPropertyToDelete(null)}
                className="flex-1 py-3 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-98 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition-all cursor-pointer text-center"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Excel Import Replace vs Append Confirmation Modal */}
      {pendingExcelImport && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setPendingExcelImport(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 dark:border-slate-800 text-right animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-4 border border-emerald-100 dark:border-emerald-800/60 shadow-sm">
              <FileSpreadsheet className="w-7 h-7" />
            </div>

            <h3 className="text-base font-black text-slate-900 dark:text-slate-100 text-center mb-2">
              نحوه ورود اطلاعات اکسل
            </h3>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed text-center mb-5">
              این داشبورد در حال حاضر دارای {toPersianDigits(excelData.length)} ملک است. فایل «{pendingExcelImport.fileName}» ({toPersianDigits(pendingExcelImport.stats.imported)} ردیف معتبر) جایگزین املاک فعلی شود یا به آن‌ها اضافه گردد؟
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = pendingExcelImport;
                  setPendingExcelImport(null);
                  applyExcelImport(target.items, target.fileName, target.stats, 'replace');
                }}
                className="flex-1 py-2.5 px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                جایگزین کردن
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = pendingExcelImport;
                  setPendingExcelImport(null);
                  applyExcelImport(target.items, target.fileName, target.stats, 'append');
                }}
                className="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                افزودن به موجود
              </button>

              <button
                type="button"
                onClick={() => setPendingExcelImport(null)}
                className="py-2.5 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Divar Auto-Add > 10 Items Confirmation Modal */}
      {pendingAutoAddConfirm && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => {
            const { updatedAlerts } = pendingAutoAddConfirm;
            setPendingAutoAddConfirm(null);
            setDivarAlerts(updatedAlerts);
            persistPersonalDashboard({ divarAlerts: updatedAlerts });
          }}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 dark:border-slate-800 text-right animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-4 border border-amber-100 dark:border-amber-800/60 shadow-sm">
              <BellRing className="w-7 h-7" />
            </div>

            <h3 className="text-base font-black text-slate-900 dark:text-slate-100 text-center mb-2">
              تایید افزودن خودکار به اکسل
            </h3>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed text-center mb-6">
              گوش‌به‌زنگ دیوار {toPersianDigits(pendingAutoAddConfirm.items.length)} آگهی منطبق جدید پیدا کرده است. آیا مایلید همه این موارد به جدول اکسل اضافه شوند؟
            </p>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const { items, updatedAlerts } = pendingAutoAddConfirm;
                  setPendingAutoAddConfirm(null);
                  commitAutoAddedItems(items, updatedAlerts);
                }}
                className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                بله، افزودن به اکسل
              </button>

              <button
                type="button"
                onClick={() => {
                  const { updatedAlerts } = pendingAutoAddConfirm;
                  setPendingAutoAddConfirm(null);
                  setDivarAlerts(updatedAlerts);
                  persistPersonalDashboard({ divarAlerts: updatedAlerts });
                }}
                className="flex-1 py-2.5 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-2xl shadow-xl text-xs font-bold text-white transition-all animate-in slide-in-from-top-4 duration-200 backdrop-blur-md max-w-sm border bg-slate-900/90 border-slate-700">
          {toastMessage.type === 'success' && (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          {toastMessage.type === 'error' && (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          {toastMessage.type === 'alert' && (
            <BellRing className="w-4 h-4 text-amber-400 shrink-0 animate-bounce" />
          )}
          <span className="leading-snug">{toastMessage.text}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white mr-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
