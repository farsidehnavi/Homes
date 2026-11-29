import {
  AppUser,
  UserDashboard,
  RealEstateItem,
  UserPermissions,
  DivarAlert,
  DEFAULT_USER_PERMISSIONS,
  ADMIN_USER_PERMISSIONS,
} from '../types';
import { DIVAR_NAJAFABAD_24H_DATA } from '../data/divarNajafabadData';
import { normalizePersianText, toPersianDigits } from './formatters';
import {
  hashPasswordPBKDF2,
  verifyPasswordPBKDF2,
  isHashedPassword,
} from './passwordCrypto';

const USERS_STORAGE_KEY = 'najafabad_realestate_users_v2';
const CURRENT_USER_KEY = 'najafabad_realestate_current_user_v2';
const DASHBOARDS_PREFIX = 'najafabad_dashboards_v3_';
const ACTIVE_DASHBOARD_PREFIX = 'najafabad_active_dash_v3_';
const INITIALIZED_KEY = 'najafabad_users_initialized_v3';

export const USERNAME_REGEX = /^[a-z0-9_.]{3,30}$/;
export const MIN_PASSWORD_LENGTH = 6;

export function validateUsername(rawUsername: string): {
  valid: boolean;
  username: string;
  message?: string;
} {
  if (!rawUsername || rawUsername !== rawUsername.trim() || /\s/.test(rawUsername)) {
    return {
      valid: false,
      username: rawUsername.trim(),
      message: 'نام کاربری نباید دارای فاصله باشد و فقط باید شامل حروف کوچک انگلیسی، اعداد، نقطه و زیرخط (۳ تا ۳۰ کاراکتر) باشد.',
    };
  }
  if (!USERNAME_REGEX.test(rawUsername)) {
    return {
      valid: false,
      username: rawUsername,
      message: 'نام کاربری باید بین ۳ تا ۳۰ کاراکتر و فقط شامل حروف کوچک انگلیسی، اعداد، نقطه (.) و زیرخط (_) باشد.',
    };
  }
  return { valid: true, username: rawUsername };
}

// Pre-computed salted PBKDF2-SHA256 hashes (100,000 iterations) so plain-text passwords are never stored.
const DEFAULT_USERS: AppUser[] = [
  {
    id: 'user_hesam',
    accountId: 'system',
    username: 'hesam',
    passwordHash:
      'pbkdf2$100000$c143ce256d8f199d7ad4963c1ad42431$a9afdf646840b1886bd1254ea7ee01b9e2a548cf9a036136d3087d2c4706cf1a',
    displayName: 'حسام (مدیر کل ارشد سامانه)',
    role: 'superadmin',
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    permissions: ADMIN_USER_PERMISSIONS,
  },
  {
    id: 'user_ali',
    accountId: 'acc_ali',
    username: 'ali',
    passwordHash:
      'pbkdf2$100000$4887303de1b8d275b7eaf64b233a52b5$fcdf20c23b44916510e2985fda73def98ba252f823a8fcad5e348f12ce7fdc7f',
    displayName: 'علی (مدیر حساب املاک)',
    role: 'account_admin',
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    permissions: ADMIN_USER_PERMISSIONS,
  },
  {
    id: 'user_reza',
    accountId: 'acc_ali',
    accountOwnerUsername: 'ali',
    username: 'reza',
    passwordHash:
      'pbkdf2$100000$5f92aad118825c49a4d946decf625322$0d5a8ce9833d37e4b4b8147d0bc14d363b6330cd248a7d685d4c590397ad9c1b',
    displayName: 'رضا (مشاور املاک)',
    role: 'member',
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    permissions: {
      ...DEFAULT_USER_PERMISSIONS,
      canAccessAdminPanel: false,
      canViewAdminExcel: true,
      canAddToAdminExcel: true,
      canEditOthersItemsInAdminExcel: false,
      canViewAdminDivarAlerts: false,
      canViewAlertCustomerDetails: false,
      allowedUserExcelIds: ['user_hamed'],
    },
  },
  {
    id: 'user_hamed',
    accountId: 'acc_ali',
    accountOwnerUsername: 'ali',
    username: 'hamed',
    passwordHash:
      'pbkdf2$100000$2269c090ca149601cb70af86df61774d$2071b6f2c139dc1cbaf8e44ce6212c11ae073982c30f87b99d4a298b97986253',
    displayName: 'حامد (مشاور املاک)',
    role: 'member',
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    permissions: {
      ...DEFAULT_USER_PERMISSIONS,
      canAccessAdminPanel: false,
      canViewAdminExcel: false,
      canAddToAdminExcel: false,
      canEditOthersItemsInAdminExcel: false,
      canViewAdminDivarAlerts: false,
      canViewAlertCustomerDetails: false,
      allowedUserExcelIds: [],
    },
  },
];

function sanitizeUserForStorage(user: AppUser): AppUser {
  const { password: _removedPlaintext, ...rest } = user;
  return rest;
}

function sanitizeUserForSession(user: AppUser): AppUser {
  const { password: _p, passwordHash: _h, ...safe } = user;
  return safe;
}

export function getUsers(): AppUser[] {
  try {
    const isInitialized = localStorage.getItem(INITIALIZED_KEY);
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    let list: AppUser[] = [];

    if (!isInitialized || !raw) {
      list = DEFAULT_USERS.map(sanitizeUserForStorage);
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(list));
      localStorage.setItem(INITIALIZED_KEY, 'true');
    } else {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          list = parsed;
        } else {
          list = DEFAULT_USERS.map(sanitizeUserForStorage);
          localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(list));
        }
      } catch {
        list = DEFAULT_USERS.map(sanitizeUserForStorage);
        localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(list));
      }
    }

    // Ensure hesam (superadmin) always exists
    if (!list.some((u) => u.username === 'hesam')) {
      const hesamDef = DEFAULT_USERS.find((u) => u.username === 'hesam')!;
      list.push(sanitizeUserForStorage(hesamDef));
    }

    const mapped: AppUser[] = list.map((u) => {
      const isSuper = u.role === 'superadmin' || u.username === 'hesam';
      const isAccAdmin = u.role === 'account_admin' || (!u.accountOwnerUsername && !isSuper);
      const role = isSuper ? 'superadmin' : isAccAdmin ? 'account_admin' : 'member';
      const basePerms = isSuper || isAccAdmin ? ADMIN_USER_PERMISSIONS : DEFAULT_USER_PERMISSIONS;
      const defaultMatch = DEFAULT_USERS.find((d) => d.username === u.username);

      return {
        ...u,
        passwordHash:
          u.passwordHash && isHashedPassword(u.passwordHash)
            ? u.passwordHash
            : !u.password && defaultMatch?.passwordHash
            ? defaultMatch.passwordHash
            : u.passwordHash,
        accountId: u.accountId || (isSuper ? 'system' : `acc_${u.username}`),
        accountOwnerUsername: u.accountOwnerUsername || (isAccAdmin ? undefined : 'ali'),
        role,
        permissions: {
          ...basePerms,
          ...(u.permissions || {}),
          allowedUserExcelIds: u.permissions?.allowedUserExcelIds || [],
        },
      };
    });

    return mapped;
  } catch (e) {
    console.error('Failed to parse users from localStorage', e);
    return DEFAULT_USERS;
  }
}

/**
 * Migrates any legacy accounts that still contain a plain-text `password` field
 * in localStorage to salted PBKDF2 `passwordHash` and strips the plain-text field.
 */
export async function migratePasswordsIfNeeded(): Promise<void> {
  try {
    const users = getUsers();
    let changed = false;

    const migrated = await Promise.all(
      users.map(async (u) => {
        if (u.password && u.password.trim()) {
          changed = true;
          const hashed = isHashedPassword(u.password)
            ? u.password
            : await hashPasswordPBKDF2(u.password);
          return sanitizeUserForStorage({
            ...u,
            passwordHash: hashed,
          });
        }
        if (!u.passwordHash) {
          const def = DEFAULT_USERS.find((d) => d.username === u.username);
          if (def?.passwordHash) {
            changed = true;
            return sanitizeUserForStorage({
              ...u,
              passwordHash: def.passwordHash,
            });
          }
        }
        return sanitizeUserForStorage(u);
      })
    );

    if (changed) {
      saveUsers(migrated);
    }

    // Also strip any sensitive password fields from active session storage if present
    const rawSession = localStorage.getItem(CURRENT_USER_KEY);
    if (rawSession) {
      const parsedSession = JSON.parse(rawSession);
      if (parsedSession && ('password' in parsedSession || 'passwordHash' in parsedSession)) {
        setCurrentUser(parsedSession);
      }
    }
  } catch (e) {
    console.error('Password migration failed', e);
  }
}

export function getAccountHeads(): AppUser[] {
  const users = getUsers();
  return users.filter(
    (u) => u.username !== 'hesam' && (u.role === 'account_admin' || (!u.accountOwnerUsername && u.role !== 'member'))
  );
}

export function saveUsers(users: AppUser[]): void {
  try {
    const cleaned = users.map(sanitizeUserForStorage);
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(cleaned));
  } catch (e) {
    console.error('Failed to save users', e);
  }
}

export function getUsersForAccount(accountId: string, currentUsername?: string): AppUser[] {
  const users = getUsers();
  if (currentUsername === 'hesam') {
    return users;
  }
  return users.filter((u) => u.accountId === accountId);
}

export function getAccountOwner(accountId: string): AppUser | undefined {
  const users = getUsers();
  return (
    users.find((u) => u.accountId === accountId && (u.role === 'account_admin' || u.username === 'ali')) ||
    users.find((u) => u.accountId === accountId)
  );
}

export async function createUser(data: {
  username: string;
  password: string;
  displayName: string;
  accountId?: string;
  accountOwnerUsername?: string;
  isAccountHead?: boolean;
  permissions?: Partial<UserPermissions>;
}): Promise<{ success: boolean; message: string; user?: AppUser }> {
  const users = getUsers();
  const usernameCheck = validateUsername(data.username);
  if (!usernameCheck.valid) {
    return { success: false, message: usernameCheck.message! };
  }
  const trimmedUser = usernameCheck.username;

  if (!data.password || data.password.length < MIN_PASSWORD_LENGTH) {
    return {
      success: false,
      message: `رمز عبور باید حداقل ${toPersianDigits(MIN_PASSWORD_LENGTH)} کاراکتر باشد.`,
    };
  }
  if (users.some((u) => u.username.toLowerCase() === trimmedUser)) {
    return { success: false, message: 'این نام کاربری قبلاً در سامانه ثبت شده است.' };
  }

  const passwordHash = await hashPasswordPBKDF2(data.password);
  const isHead = Boolean(data.isAccountHead);
  const accountId = isHead ? `acc_${trimmedUser}` : data.accountId || 'acc_ali';
  const role = isHead ? 'account_admin' : 'member';
  const basePerms = isHead ? ADMIN_USER_PERMISSIONS : DEFAULT_USER_PERMISSIONS;

  const newUser: AppUser = {
    id: 'user_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
    accountId,
    accountOwnerUsername: isHead ? undefined : data.accountOwnerUsername || 'ali',
    username: trimmedUser,
    passwordHash,
    displayName: data.displayName.trim() || trimmedUser,
    role,
    createdAt: new Date().toISOString(),
    isSuspended: false,
    permissions: {
      ...basePerms,
      canAccessAdminPanel: false,
      allowedUserExcelIds: [],
      ...(data.permissions || {}),
    },
  };

  users.push(newUser);
  saveUsers(users);

  createDashboard(
    newUser.id,
    isHead ? `اکسل املاک ${newUser.displayName}` : `داشبورد ${newUser.displayName}`
  );

  return {
    success: true,
    message: isHead
      ? `مدیر حساب «${newUser.displayName}» با موفقیت تعریف شد. او به تمام امکانات و اکسل دسترسی دارد.`
      : `همکار «${newUser.displayName}» به حساب اضافه شد.`,
    user: sanitizeUserForSession(newUser),
  };
}

export async function updateUser(
  userId: string,
  updates: Partial<AppUser> & { newPassword?: string }
): Promise<{ success: boolean; message: string; user?: AppUser }> {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx < 0) {
    return { success: false, message: 'کاربر مورد نظر یافت نشد.' };
  }

  const target: AppUser = { ...users[idx] };

  if (updates.username !== undefined && updates.username !== target.username) {
    const usernameCheck = validateUsername(updates.username);
    if (!usernameCheck.valid) {
      return { success: false, message: usernameCheck.message! };
    }
    const desired = usernameCheck.username;
    if (users.some((u) => u.id !== userId && u.username.toLowerCase() === desired)) {
      return { success: false, message: 'این نام کاربری قبلاً توسط کاربر دیگری ثبت شده است.' };
    }
    target.username = desired;
  }

  const incomingPassword = updates.newPassword ?? updates.password;
  if (incomingPassword !== undefined && incomingPassword !== '') {
    if (incomingPassword.length < MIN_PASSWORD_LENGTH) {
      return {
        success: false,
        message: `رمز عبور جدید باید حداقل ${toPersianDigits(MIN_PASSWORD_LENGTH)} کاراکتر باشد.`,
      };
    }
    target.passwordHash = await hashPasswordPBKDF2(incomingPassword);
  }
  delete target.password;

  if (updates.displayName !== undefined) {
    target.displayName = updates.displayName.trim() || target.username;
  }

  if (updates.isSuspended !== undefined) {
    target.isSuspended = updates.isSuspended;
    if (target.isSuspended) {
      target.suspendedAt = new Date().toISOString();
    } else {
      delete target.suspendedAt;
    }
  }

  if (updates.permissions) {
    const base = target.permissions || DEFAULT_USER_PERMISSIONS;
    target.permissions = {
      ...base,
      ...updates.permissions,
      allowedUserExcelIds: updates.permissions.allowedUserExcelIds ?? base.allowedUserExcelIds ?? [],
    };
  }

  users[idx] = target;
  saveUsers(users);

  const current = getCurrentUser();
  if (current && current.id === userId) {
    if (target.isSuspended) {
      logout();
    } else {
      setCurrentUser(target);
    }
  }

  return {
    success: true,
    message: `تنظیمات کاربر «${target.displayName}» با موفقیت ذخیره شد.`,
    user: sanitizeUserForSession(target),
  };
}

export function toggleUserSuspension(userId: string): { success: boolean; message: string; user?: AppUser } {
  const users = getUsers();
  const target = users.find((u) => u.id === userId);
  if (!target) {
    return { success: false, message: 'کاربر یافت نشد.' };
  }
  if (target.username === 'hesam') {
    return { success: false, message: 'امکان تعلیق حساب مدیر کل (حسام) وجود ندارد.' };
  }

  target.isSuspended = !target.isSuspended;
  if (target.isSuspended) {
    target.suspendedAt = new Date().toISOString();
  } else {
    delete target.suspendedAt;
  }

  saveUsers(users);

  const current = getCurrentUser();
  if (current && current.id === userId && target.isSuspended) {
    logout();
  }

  const statusText = target.isSuspended ? 'مسدود و معلق' : 'فعال';
  return {
    success: true,
    message: `حساب کاربری «${target.displayName}» با موفقیت ${statusText} شد.`,
    user: sanitizeUserForSession(target),
  };
}

export function deleteUser(userIdOrUsername: string): { success: boolean; message: string } {
  const users = getUsers();
  const searchKey = userIdOrUsername.trim().toLowerCase();
  const target = users.find(
    (u) => u.id === userIdOrUsername || u.username.toLowerCase() === searchKey
  );
  if (!target) {
    return { success: false, message: 'کاربر مورد نظر یافت نشد.' };
  }
  if (target.username.toLowerCase() === 'hesam') {
    return { success: false, message: 'امکان حذف حساب مدیر کل (حسام) وجود ندارد.' };
  }

  const isHead = target.role === 'account_admin' || !target.accountOwnerUsername;
  const targetAccountId = target.accountId;
  const targetUsername = target.username.toLowerCase();

  let updated = users.filter(
    (u) => u.id !== target.id && u.username.toLowerCase() !== targetUsername
  );

  let subusersCount = 0;
  if (isHead && targetAccountId && targetAccountId !== 'system') {
    const subusers = users.filter(
      (u) =>
        u.id !== target.id &&
        u.username.toLowerCase() !== targetUsername &&
        (u.accountId === targetAccountId ||
          (u.accountOwnerUsername && u.accountOwnerUsername.toLowerCase() === targetUsername))
    );
    subusersCount = subusers.length;
    subusers.forEach((sub) => {
      try {
        localStorage.removeItem(DASHBOARDS_PREFIX + sub.id);
        localStorage.removeItem(ACTIVE_DASHBOARD_PREFIX + sub.id);
      } catch {
        // ignore
      }
    });
    updated = updated.filter(
      (u) =>
        u.accountId !== targetAccountId &&
        (!u.accountOwnerUsername || u.accountOwnerUsername.toLowerCase() !== targetUsername)
    );
  }

  saveUsers(updated);

  try {
    localStorage.removeItem(DASHBOARDS_PREFIX + target.id);
    localStorage.removeItem(ACTIVE_DASHBOARD_PREFIX + target.id);
  } catch {
    // ignore
  }

  const current = getCurrentUser();
  if (
    current &&
    current.username.toLowerCase() !== 'hesam' &&
    (current.id === target.id ||
      current.username.toLowerCase() === targetUsername ||
      (isHead && targetAccountId && current.accountId === targetAccountId))
  ) {
    logout();
  }

  const subInfo =
    subusersCount > 0 ? ` و ${toPersianDigits(subusersCount)} کاربر زیرمجموعه آن` : '';
  return {
    success: true,
    message: `حساب «${target.displayName}»${subInfo} با موفقیت حذف شد.`,
  };
}

export async function authenticate(
  username: string,
  password: string
): Promise<{ success: boolean; user?: AppUser; message?: string }> {
  await migratePasswordsIfNeeded();
  const users = getUsers();
  const trimmed = username.trim().toLowerCase();
  const match = users.find((u) => u.username.toLowerCase() === trimmed);

  if (!match) {
    return { success: false, message: 'نام کاربری یا رمز عبور اشتباه است.' };
  }

  let passwordValid = false;
  if (match.passwordHash && isHashedPassword(match.passwordHash)) {
    passwordValid = await verifyPasswordPBKDF2(password, match.passwordHash);
  } else if (match.password) {
    passwordValid = match.password === password;
  }

  if (!passwordValid) {
    return { success: false, message: 'نام کاربری یا رمز عبور اشتباه است.' };
  }

  if (match.isSuspended) {
    return {
      success: false,
      message: 'حساب کاربری شما توسط مدیر کل (حسام) تعلیق شده است. اطلاعات شما محفوظ است؛ جهت رفع تعلیق با مدیریت تماس بگیرید.',
    };
  }

  match.lastLoginAt = new Date().toISOString();
  saveUsers(users);
  const safeUser = sanitizeUserForSession(match);
  setCurrentUser(safeUser);

  return { success: true, user: safeUser };
}

export function getCurrentUser(): AppUser | null {
  try {
    const raw = localStorage.getItem(CURRENT_USER_KEY);
    if (!raw) {
      return null;
    }
    const user = JSON.parse(raw);
    if (!user || !user.id) return null;
    const users = getUsers();
    const fresh = users.find((u) => u.id === user.id);
    if (!fresh) {
      logout();
      return null;
    }
    if (fresh.isSuspended) {
      logout();
      return null;
    }
    return sanitizeUserForSession(fresh);
  } catch {
    return null;
  }
}

export function setCurrentUser(user: AppUser | null): void {
  try {
    if (user) {
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(sanitizeUserForSession(user)));
    } else {
      localStorage.removeItem(CURRENT_USER_KEY);
    }
  } catch {
    // ignore
  }
}

export function logout(): void {
  setCurrentUser(null);
}

// ---------------- Multi-Dashboard Management ----------------

export function getUserDashboards(userId: string): UserDashboard[] {
  try {
    const raw = localStorage.getItem(DASHBOARDS_PREFIX + userId);
    if (!raw) {
      let seededData: RealEstateItem[] = [];
      let initialTitle = 'داشبورد ۱';
      let fileName = '';
      let isSharedDefault = false;

      if (userId === 'user_ali') {
        initialTitle = 'اکسل جامع املاک نجف‌آباد (علی)';
        fileName = 'فایل_جامع_املاک_علی.xlsx';
        isSharedDefault = true;
        seededData = DIVAR_NAJAFABAD_24H_DATA.slice(0, 15).map((item, idx) => ({
          ...item,
          id: idx + 1,
          rowNumber: idx + 1,
          source: 'excel',
          createdByUserId: 'user_ali',
          createdByUsername: 'علی',
        }));
      } else if (userId === 'user_hamed') {
        initialTitle = 'املاک ثبت شده توسط حامد';
        fileName = 'فایل_املاک_حامد.xlsx';
        seededData = DIVAR_NAJAFABAD_24H_DATA.slice(15, 18).map((item, idx) => ({
          ...item,
          id: idx + 1,
          rowNumber: idx + 1,
          source: 'excel',
          createdByUserId: 'user_hamed',
          createdByUsername: 'حامد',
        }));
      } else if (userId === 'user_reza') {
        initialTitle = 'املاک ثبت شده توسط رضا';
        fileName = 'فایل_املاک_رضا.xlsx';
        seededData = DIVAR_NAJAFABAD_24H_DATA.slice(18, 20).map((item, idx) => ({
          ...item,
          id: idx + 1,
          rowNumber: idx + 1,
          source: 'excel',
          createdByUserId: 'user_reza',
          createdByUsername: 'رضا',
        }));
      }

      const initial: UserDashboard = {
        id: 'dash_' + userId + '_' + Date.now(),
        userId,
        title: initialTitle,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        excelFileName: fileName,
        excelData: seededData,
        hasExcelModifications: false,
        isSharedWithTeam: isSharedDefault,
        divarTimeRange: '24h',
        divarAlerts: [],
      };
      localStorage.setItem(DASHBOARDS_PREFIX + userId, JSON.stringify([initial]));
      setActiveDashboardId(userId, initial.id);
      return [initial];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.removeItem(DASHBOARDS_PREFIX + userId);
      return getUserDashboards(userId);
    }
    return parsed;
  } catch (e) {
    console.error('Failed to get user dashboards', e);
    return [];
  }
}

export function saveUserDashboards(userId: string, dashboards: UserDashboard[]): void {
  try {
    localStorage.setItem(DASHBOARDS_PREFIX + userId, JSON.stringify(dashboards));
  } catch (e) {
    console.error('Failed to save dashboards', e);
  }
}

export function saveSingleDashboard(userId: string, dashboard: UserDashboard): void {
  const list = getUserDashboards(userId);
  const idx = list.findIndex((d) => d.id === dashboard.id);
  if (idx >= 0) {
    list[idx] = { ...dashboard, updatedAt: new Date().toISOString() };
  } else {
    list.push({ ...dashboard, updatedAt: new Date().toISOString() });
  }
  saveUserDashboards(userId, list);
}

export function getUserPrimaryDashboard(userId: string): UserDashboard | null {
  const dashboards = getUserDashboards(userId);
  return dashboards.length > 0 ? dashboards[0] : null;
}

export function getSharedDashboardsForUser(userId: string): UserDashboard[] {
  return getUserDashboards(userId).filter((d) => d.isSharedWithTeam === true);
}

export function getDashboardById(userId: string, dashboardId: string): UserDashboard | null {
  return getUserDashboards(userId).find((d) => d.id === dashboardId) || null;
}

export function getAdminUser(accountId = 'acc_ali'): AppUser | undefined {
  return getAccountOwner(accountId);
}

export function getAdminPrimaryDashboard(accountId = 'acc_ali'): UserDashboard | null {
  const admin = getAdminUser(accountId);
  if (!admin) return null;
  return getUserPrimaryDashboard(admin.id);
}

export function getAccountOwnerDivarAlerts(accountId: string): DivarAlert[] {
  const owner = getAccountOwner(accountId);
  if (!owner) return [];
  const ownerDashboards = getUserDashboards(owner.id);
  const seenIds = new Set<string>();
  const alerts: DivarAlert[] = [];
  for (const dash of ownerDashboards) {
    if (Array.isArray(dash.divarAlerts)) {
      for (const al of dash.divarAlerts) {
        if (al && al.id && !seenIds.has(al.id)) {
          seenIds.add(al.id);
          alerts.push(al);
        }
      }
    }
  }
  return alerts;
}

export function validateDashboardTitle(
  userId: string,
  rawTitle: string,
  excludeDashboardId?: string
): { valid: boolean; title: string; message?: string } {
  const trimmed = rawTitle.trim();
  if (trimmed.length < 1 || trimmed.length > 40) {
    return {
      valid: false,
      title: trimmed,
      message: 'نام داشبورد باید بین ۱ تا ۴۰ کاراکتر باشد.',
    };
  }
  const list = getUserDashboards(userId);
  const normalizedTarget = normalizePersianText(trimmed);
  const duplicate = list.some(
    (d) => d.id !== excludeDashboardId && normalizePersianText(d.title) === normalizedTarget
  );
  if (duplicate) {
    return {
      valid: false,
      title: trimmed,
      message: 'داشبوردی با این نام از قبل وجود دارد.',
    };
  }
  return { valid: true, title: trimmed };
}

export function createDashboard(
  userId: string,
  title?: string
): { success: boolean; dashboard?: UserDashboard; message?: string } {
  const list = getUserDashboards(userId);

  let finalTitle: string;
  if (title !== undefined) {
    const check = validateDashboardTitle(userId, title);
    if (!check.valid) {
      return { success: false, message: check.message };
    }
    finalTitle = check.title;
  } else {
    let dashNumber = list.length + 1;
    let candidate = `داشبورد ${toPersianDigits(dashNumber)}`;
    while (
      list.some(
        (d) => normalizePersianText(d.title) === normalizePersianText(candidate)
      )
    ) {
      dashNumber += 1;
      candidate = `داشبورد ${toPersianDigits(dashNumber)}`;
    }
    finalTitle = candidate;
  }

  const newDash: UserDashboard = {
    id: 'dash_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    userId,
    title: finalTitle,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    excelFileName: '',
    excelData: [],
    hasExcelModifications: false,
    isSharedWithTeam: false,
    divarTimeRange: '24h',
    divarAlerts: [],
  };

  list.push(newDash);
  saveUserDashboards(userId, list);
  setActiveDashboardId(userId, newDash.id);

  return { success: true, dashboard: newDash };
}

export function deleteDashboard(
  userId: string,
  dashboardId: string
): { success: boolean; message?: string; nextActiveId?: string } {
  const list = getUserDashboards(userId);
  if (list.length <= 1) {
    const freshDash: UserDashboard = {
      id: 'dash_' + Date.now(),
      userId,
      title: 'داشبورد ۱',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      excelFileName: '',
      excelData: [],
      hasExcelModifications: false,
      isSharedWithTeam: false,
      divarTimeRange: '24h',
      divarAlerts: [],
    };
    saveUserDashboards(userId, [freshDash]);
    setActiveDashboardId(userId, freshDash.id);
    return { success: true, nextActiveId: freshDash.id, message: 'داشبورد پاکسازی شد.' };
  }

  const filtered = list.filter((d) => d.id !== dashboardId);
  saveUserDashboards(userId, filtered);

  let nextActive = getActiveDashboardId(userId);
  if (nextActive === dashboardId) {
    nextActive = filtered[0].id;
    setActiveDashboardId(userId, nextActive);
  }

  return { success: true, nextActiveId: nextActive };
}

export function renameDashboard(
  userId: string,
  dashboardId: string,
  newTitle: string
): { success: boolean; message?: string; dashboard?: UserDashboard } {
  const list = getUserDashboards(userId);
  const target = list.find((d) => d.id === dashboardId);
  if (!target) {
    return { success: false, message: 'داشبورد مورد نظر یافت نشد.' };
  }

  const check = validateDashboardTitle(userId, newTitle, dashboardId);
  if (!check.valid) {
    return { success: false, message: check.message };
  }

  target.title = check.title;
  target.updatedAt = new Date().toISOString();
  saveUserDashboards(userId, list);
  return { success: true, dashboard: target };
}

export function toggleDashboardShared(
  userId: string,
  dashboardId: string
): { success: boolean; isShared: boolean; dashboard?: UserDashboard } {
  const list = getUserDashboards(userId);
  const target = list.find((d) => d.id === dashboardId);
  if (!target) {
    return { success: false, isShared: false };
  }
  target.isSharedWithTeam = !target.isSharedWithTeam;
  target.updatedAt = new Date().toISOString();
  saveUserDashboards(userId, list);
  return { success: true, isShared: Boolean(target.isSharedWithTeam), dashboard: target };
}

export function getActiveDashboardId(userId: string): string | null {
  try {
    const saved = localStorage.getItem(ACTIVE_DASHBOARD_PREFIX + userId);
    if (saved) return saved;
    const list = getUserDashboards(userId);
    if (list.length > 0) {
      setActiveDashboardId(userId, list[0].id);
      return list[0].id;
    }
    return null;
  } catch {
    return null;
  }
}

export function setActiveDashboardId(userId: string, dashboardId: string): void {
  try {
    localStorage.setItem(ACTIVE_DASHBOARD_PREFIX + userId, dashboardId);
  } catch {
    // ignore
  }
}
