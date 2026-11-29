const PERSIAN_DIGIT_CHARS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export const toPersianDigits = (n: number | string): string => {
  if (n === null || n === undefined) return '';
  return n.toString().replace(/\d/g, (d) => PERSIAN_DIGIT_CHARS[Number(d)]);
};

export const toEnglishDigits = (text: string): string => {
  if (!text) return '';
  return text
    .toString()
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
};

export const normalizePersianText = (text: string): string => {
  if (!text) return '';
  return text
    .toString()
    .trim()
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/[\u200B-\u200D\uFEFF]/g, ' ') // zero-width spaces
    .replace(/[\u064B-\u065F]/g, '') // diacritics
    .replace(/\s+/g, ' ');
};

export const formatPrice = (price: number, usePersianDigits = false): string => {
  if (price === null || price === undefined || isNaN(price)) return '0';
  const formatted = price.toLocaleString('en-US');
  return usePersianDigits ? toPersianDigits(formatted) : formatted;
};

export const formatPriceShort = (price: number, usePersianDigits = false): string => {
  if (!price || isNaN(price)) return '0';
  if (price >= 1_000_000_000) {
    const billions = price / 1_000_000_000;
    const formatted = billions.toFixed(billions >= 10 ? 1 : 2).replace(/\.0+$/, '');
    return `${usePersianDigits ? toPersianDigits(formatted) : formatted} میلیارد تومان`;
  }
  if (price >= 1_000_000) {
    const millions = price / 1_000_000;
    const formatted = millions.toFixed(millions >= 10 ? 1 : 2).replace(/\.0+$/, '');
    return `${usePersianDigits ? toPersianDigits(formatted) : formatted} میلیون تومان`;
  }
  return `${formatPrice(price, usePersianDigits)} تومان`;
};

export const formatDepositRent = (
  deposit?: number,
  rent?: number,
  usePersianDigits = true,
  short = true
): string => {
  const depStr =
    deposit !== undefined && deposit !== null && deposit > 0
      ? short
        ? `ودیعه: ${formatPriceShort(deposit, usePersianDigits)}`
        : `ودیعه: ${formatPrice(deposit, usePersianDigits)} تومان`
      : 'ودیعه: رایگان / توافقی';

  const rentStr =
    rent !== undefined && rent !== null && rent > 0
      ? short
        ? `اجاره: ${formatPriceShort(rent, usePersianDigits)}`
        : `اجاره: ${formatPrice(rent, usePersianDigits)} تومان`
      : 'اجاره: رایگان / رهن کامل';

  return `${depStr} • ${rentStr}`;
};

export const parseNumberFromString = (val: any): number => {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (!val) return 0;
  // Convert Persian/Arabic digits to English digits
  const str = val
    .toString()
    .replace(/[۰-۹]/g, (d: string) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d: string) => String(d.charCodeAt(0) - 1632))
    .replace(/[,،\s_]/g, '');
  const parsed = parseFloat(str);
  return isNaN(parsed) ? 0 : parsed;
};

export const parseBooleanStatus = (val: any): boolean => {
  if (typeof val === 'boolean') return val;
  if (!val) return false;
  const normalized = normalizePersianText(val.toString());
  if (
    normalized.includes('دارد') ||
    normalized.includes('بله') ||
    normalized === 'yes' ||
    normalized === 'true' ||
    normalized === '1'
  ) {
    return true;
  }
  return false;
};

export const formatRelativeTimePersian = (date: Date): string => {
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'چند لحظه پیش';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${toPersianDigits(diffMin)} دقیقه پیش`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${toPersianDigits(diffHours)} ساعت پیش`;
  const diffDays = Math.floor(diffHours / 24);
  return `${toPersianDigits(diffDays)} روز پیش`;
};

export const formatBuiltYear = (
  item?: { builtYear?: number; age?: number } | null,
  usePersianDigits = true
): string => {
  if (!item) return '—';
  const fmt = (v: number | string) => (usePersianDigits ? toPersianDigits(v) : String(v));

  // If explicit builtYear is available (e.g. 1395, 2015)
  if (item.builtYear !== undefined && item.builtYear !== null) {
    if (item.builtYear >= 1403 || item.age === 0) {
      return 'نوساز (۱۴۰۳)';
    }
    return fmt(item.builtYear);
  }

  // If age is available
  if (item.age !== undefined && item.age !== null) {
    if (item.age === 0) {
      return 'نوساز (۱۴۰۳)';
    }
    // If age is already a 4-digit year (e.g. 1394, 2015)
    if (item.age > 1300) {
      return fmt(item.age);
    }
    // If age is relative number (e.g. 10 years ago -> 1403 - 10 = 1393)
    const calculatedYear = 1403 - item.age;
    return fmt(calculatedYear);
  }

  return '—';
};
