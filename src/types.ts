export type PropertyType = 'ویلایی' | 'کلنگی' | 'دوبلکس' | 'آپارتمان' | 'خانه مسکونی' | 'زمین / کلنگی' | string;
export type BuildingOrientation = 'شمالی' | 'جنوبی' | 'شرقی' | 'غربی' | 'دو کله' | string;
export type BuildingFacade = 'سنگ' | 'آجر' | 'کامپوزیت' | 'سرامیک' | 'ترکیبی' | string;
export type DocumentType = 'تک برگ' | 'منگوله‌دار' | 'قولنامه‌ای' | 'وکالتی' | string;
export type BooleanStatus = 'دارد' | 'ندارد' | string;

export type TransactionType = 'خرید و فروش' | 'رهن و اجاره';

export type DivarTimeRange =
  | '1h'
  | '2h'
  | '6h'
  | '12h'
  | '24h'
  | '3d'
  | '7d'
  | '14d'
  | '30d'
  | 'all';

export interface RealEstateItem {
  id: number;
  rowNumber: number; // ردیف
  address: string; // آدرس
  propertyType: PropertyType; // نوع ملک
  transactionType?: TransactionType; // نوع معامله: خرید و فروش یا رهن و اجاره
  area?: number; // متراژ اصلی / کل (متر مربع)
  landArea?: number; // متراژ زمین (متر مربع - در صورت وجود)
  buildingArea?: number; // متراژ زیربنا / بنا (متر مربع - در صورت وجود)
  rooms?: number; // تعداد اتاق
  floor?: number; // طبقه
  totalFloors?: number; // تعداد کل طبقات
  age?: number; // سن بنا بر حسب سال (برای سازگاری قدیمی)
  builtYear?: number; // سال ساخت دقیق تقویمی (مثلاً ۱۳۹۴، ۱۳۹۵ یا ۲۰۲۴)
  orientation?: BuildingOrientation | string; // جهت ساختمان (تنها در صورت قید در آگهی)
  facade?: BuildingFacade | string; // نمای ساختمان (تنها در صورت قید در آگهی)
  hasParking?: boolean; // پارکینگ (تنها در صورت ذکر در امکانات آگهی)
  hasElevator?: boolean; // آسانسور (تنها در صورت ذکر در آگهی قید می‌شود)
  hasStorage?: boolean; // انباری (تنها در صورت ذکر در امکانات آگهی)
  documentType?: DocumentType | string; // نوع سند (تنها در صورت قید در آگهی)
  price?: number; // قیمت کل (تومان) برای خرید و فروش
  pricePerMeter?: number; // قیمت هر متر برای خرید و فروش
  deposit?: number; // ودیعه / رهن (تومان) برای رهن و اجاره
  rent?: number; // اجاره ماهیانه (تومان) برای رهن و اجاره
  depositText?: string;
  rentText?: string;
  title?: string; // عنوان آگهی
  district?: string; // محله / منطقه در نجف‌آباد
  divarToken?: string; // توکن آگهی در دیوار
  divarUrl?: string; // لینک مستقیم آگهی
  imageUrl?: string; // تصویر اصلی
  images?: string[]; // کلیه تصاویر آگهی (چند تصویری)
  publishedAt?: string; // تاریخ و زمان انتشار (ISO)
  relativeTime?: string; // زمان نسبی انتشار (مثلاً ۱ ساعت پیش، دیروز)
  priceText?: string; // متن خام قیمت
  latitude?: number; // عرض جغرافیایی روی نقشه
  longitude?: number; // طول جغرافیایی روی نقشه
  mapImageUrl?: string; // تصویر نقشه رسمی دیوار
  source?: 'divar' | 'excel' | 'sample'; // منبع داده
  rawRow?: Record<string, any>; // ستون‌های اضافه در اکسل
  createdByUserId?: string; // شناسه کاربری که این ملک را در اکسل ثبت کرده
  createdByUsername?: string; // نام کاربری یا نام ثبت‌کننده ملک
}

export interface FilterState {
  searchQuery: string;
  transactionType: 'all' | 'خرید و فروش' | 'رهن و اجاره';
  districts?: string[];
  propertyTypes: string[];
  minPrice: number | null;
  maxPrice: number | null;
  minDeposit: number | null;
  maxDeposit: number | null;
  minRent: number | null;
  maxRent: number | null;
  minArea: number | null;
  maxArea: number | null;
  rooms: number[];
  documentTypes: string[];
  orientations: string[];
  facades: string[];
  parking: 'all' | 'yes' | 'no';
  elevator: 'all' | 'yes' | 'no';
  storage: 'all' | 'yes' | 'no';
  minAge: number | null;
  maxAge: number | null;
  minFloor: number | null;
  maxFloor: number | null;
  timeRange?: DivarTimeRange;
}

export type SortField =
  | 'rowNumber'
  | 'price'
  | 'deposit'
  | 'rent'
  | 'area'
  | 'pricePerMeter'
  | 'age'
  | 'rooms'
  | 'floor'
  | 'propertyType'
  | 'publishedAt';

export type SortOrder = 'asc' | 'desc';

export interface DivarAlert {
  id: string;
  title: string;
  createdAt: string;
  enabled: boolean;
  transactionType?: 'all' | 'خرید و فروش' | 'رهن و اجاره';
  propertyType?: string; // e.g. 'خانه مسکونی', 'ویلایی', 'آپارتمان', 'all'
  targetArea?: number | null; // e.g. 120
  areaTolerance?: number; // e.g. 10 => 110 to 130
  minArea?: number | null;
  maxArea?: number | null;
  streetOrNeighborhood?: string; // e.g. 'شریعتی', 'ویلاشهر'
  maxPrice?: number | null;
  maxDeposit?: number | null;
  maxRent?: number | null;
  requiresParking?: boolean;
  requiresElevator?: boolean;
  notifiedItemIds?: (string | number)[];
  autoAddToExcel?: boolean; // افزودن خودکار ملک‌های منطبق به جدول اکسل من
  customerName?: string; // نام مشتری / متقاضی این ملک
  customerPhone?: string; // شماره تماس مشتری متقاضی (شروع با 09)
}

export interface UserPermissions {
  canAccessAdminPanel: boolean; // آیا می‌تواند پنل مدیریت حساب را ببیند
  canViewAdminExcel: boolean; // آیا می‌تواند آیتم‌های اکسل مدیر حساب (علی) را ببیند
  canAddToAdminExcel: boolean; // آیا می‌تواند به اکسل مدیر ملک اضافه کند
  canEditOthersItemsInAdminExcel: boolean; // آیا می‌تواند املاکی که توسط خودش ثبت نشده را در اکسل مدیر ویرایش کند
  canDeleteFromAdminExcel?: boolean; // آیا می‌تواند از اکسل مدیر ملک حذف کند
  canExportExcel?: boolean; // خروجی اکسل
  canUploadExcel?: boolean; // آپلود فایل اکسل
  canAccessDivar?: boolean; // دسترسی به پنل دیوار
  canCreateDivarAlerts?: boolean; // دسترسی به گوش‌به‌زنگ
  canViewAdminDivarAlerts?: boolean; // آیا می‌تواند موارد گوش‌به‌زنگ دیوار ثبت‌شده توسط مدیر حساب (علی) را ببیند
  canViewAlertCustomerDetails?: boolean; // آیا می‌تواند نام و شماره تماس مشتری در گوش‌به‌زنگ را ببیند
  allowedUserExcelIds?: string[]; // شناسه‌های کاربری اعضای دیگر که این کاربر مجاز است اکسل آن‌ها را ببیند (مثلاً اکسل حامد برای رضا)
}

export const DEFAULT_USER_PERMISSIONS: UserPermissions = {
  canAccessAdminPanel: false,
  canViewAdminExcel: false,
  canAddToAdminExcel: false,
  canEditOthersItemsInAdminExcel: false,
  canDeleteFromAdminExcel: false,
  canExportExcel: true,
  canUploadExcel: true,
  canAccessDivar: true,
  canCreateDivarAlerts: true,
  canViewAdminDivarAlerts: false,
  canViewAlertCustomerDetails: false,
  allowedUserExcelIds: [],
};

export const ADMIN_USER_PERMISSIONS: UserPermissions = {
  canAccessAdminPanel: true,
  canViewAdminExcel: true,
  canAddToAdminExcel: true,
  canEditOthersItemsInAdminExcel: true,
  canDeleteFromAdminExcel: true,
  canExportExcel: true,
  canUploadExcel: true,
  canAccessDivar: true,
  canCreateDivarAlerts: true,
  canViewAdminDivarAlerts: true,
  canViewAlertCustomerDetails: true,
  allowedUserExcelIds: [],
};

export interface AppUser {
  id: string;
  accountId: string; // شناسه حساب / آژانس (مثلاً acc_ali)
  accountOwnerUsername?: string; // نام صاحب حساب اصلی
  username: string;
  passwordHash?: string; // هش رمز عبور با PBKDF2 نمک‌دار
  password?: string; // فقط برای مهاجرت از نسخه قدیمی؛ در حافظه ذخیره نمی‌شود
  displayName: string;
  role: 'admin' | 'user' | 'superadmin' | 'account_admin' | 'member';
  createdAt: string;
  lastLoginAt?: string;
  isSuspended?: boolean; // آیا کاربر توسط حسام مسدود/تعلیق شده است
  suspendedAt?: string; // تاریخ و زمان تعلیق
  permissions?: UserPermissions;
}

export interface UserDashboard {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  excelFileName: string;
  excelData: RealEstateItem[];
  hasExcelModifications: boolean;
  isSharedWithTeam?: boolean; // اشتراک با همکاران
  divarTimeRange?: DivarTimeRange;
  divarAlerts?: DivarAlert[];
}
