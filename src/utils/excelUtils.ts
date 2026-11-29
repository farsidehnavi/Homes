import * as XLSX from 'xlsx';
import { RealEstateItem, TransactionType } from '../types';
import {
  parseBooleanStatus,
  parseNumberFromString,
  normalizePersianText,
  toEnglishDigits,
} from './formatters';

export interface ExcelParseResult {
  success: boolean;
  items: RealEstateItem[];
  sheetNames: string[];
  totalRows: number;
  skippedRows: number;
  fileName: string;
  errorMessage?: string;
}

function parseStrictNumericCell(val: any): {
  provided: boolean;
  valid: boolean;
  value: number;
} {
  if (val === undefined || val === null) {
    return { provided: false, valid: true, value: 0 };
  }
  if (typeof val === 'number') {
    if (!Number.isFinite(val) || Number.isNaN(val) || val < 0) {
      return { provided: true, valid: false, value: 0 };
    }
    return { provided: true, valid: true, value: val };
  }
  const str = toEnglishDigits(String(val)).trim();
  if (str === '') {
    return { provided: false, valid: true, value: 0 };
  }
  const cleaned = str.replace(/[,،\s_]/g, '');
  if (!/^\d+(\.\d+)?$/.test(cleaned)) {
    return { provided: true, valid: false, value: 0 };
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num) || Number.isNaN(num) || num < 0) {
    return { provided: true, valid: false, value: 0 };
  }
  return { provided: true, valid: true, value: num };
}

function isUsableText(val: any): boolean {
  if (val === undefined || val === null) return false;
  const s = String(val).trim();
  if (s.length < 2) return false;
  if (/^[-—–._/\\|]+$/.test(s)) return false;
  if (/^[\d۰-۹٠-٩.,\s]+$/.test(s)) return false;
  return true;
}

export const parseExcelFile = async (file: File): Promise<ExcelParseResult> => {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      return {
        success: false,
        items: [],
        sheetNames: [],
        totalRows: 0,
        skippedRows: 0,
        fileName: file.name,
        errorMessage: 'فایل اکسل انتخاب شده شیت معتبری ندارد.',
      };
    }

    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

    if (!rawData || rawData.length === 0) {
      return {
        success: false,
        items: [],
        sheetNames: workbook.SheetNames,
        totalRows: 0,
        skippedRows: 0,
        fileName: file.name,
        errorMessage: 'شیت انتخاب شده خالی است.',
      };
    }

    let headerRowIndex = 0;
    for (let i = 0; i < Math.min(10, rawData.length); i++) {
      const row = rawData[i];
      if (Array.isArray(row)) {
        const rowStr = row.map((c) => String(c || '')).join(' ');
        const norm = normalizePersianText(rowStr);
        if (
          norm.includes('ادرس') ||
          norm.includes('آدرس') ||
          norm.includes('عنوان') ||
          norm.includes('قیمت') ||
          norm.includes('نوع') ||
          norm.includes('ردیف') ||
          norm.includes('معامله') ||
          norm.includes('رهن') ||
          norm.includes('اجاره') ||
          norm.includes('متراژ') ||
          norm.includes('عکس') ||
          norm.includes('تصویر') ||
          norm.includes('image') ||
          norm.includes('price') ||
          norm.includes('address') ||
          norm.includes('title')
        ) {
          headerRowIndex = i;
          break;
        }
      }
    }

    const headers = (rawData[headerRowIndex] || []).map((h) => String(h || '').trim());
    const dataRows = rawData.slice(headerRowIndex + 1);

    const colIndex: Record<string, number> = {};

    headers.forEach((h, idx) => {
      const norm = normalizePersianText(h);
      if (norm.includes('ردیف') || norm === 'id' || norm === 'row') colIndex.rowNumber = idx;
      else if (norm.includes('معامله') || norm === 'transaction' || norm === 'نوع قرارداد')
        colIndex.transactionType = idx;
      else if (norm.includes('عنوان') || norm.includes('تیتر') || norm === 'title' || norm === 'نام ملک')
        colIndex.title = idx;
      else if (norm.includes('ادرس') || norm.includes('آدرس') || norm.includes('نشانی') || norm === 'address')
        colIndex.address = idx;
      else if (norm.includes('نوع ملک') || norm === 'نوع' || norm === 'property type' || norm === 'type')
        colIndex.propertyType = idx;
      else if (norm.includes('متراژ') || norm.includes('مساحت') || norm === 'area' || norm === 'size')
        colIndex.area = idx;
      else if (norm.includes('اتاق') || norm.includes('خواب') || norm === 'rooms' || norm === 'bedrooms')
        colIndex.rooms = idx;
      else if (norm.includes('کل طبقات') || norm.includes('تعداد طبقات') || norm === 'total floors')
        colIndex.totalFloors = idx;
      else if (norm.includes('طبقه') || norm === 'floor') colIndex.floor = idx;
      else if (norm.includes('سال ساخت') || norm.includes('سن بنا') || norm.includes('عمر بنا') || norm.includes('قدمت') || norm === 'age')
        colIndex.age = idx;
      else if (norm.includes('جهت') || norm === 'orientation' || norm === 'direction') colIndex.orientation = idx;
      else if (norm.includes('نما') || norm === 'facade') colIndex.facade = idx;
      else if (norm.includes('پارکینگ') || norm === 'parking') colIndex.parking = idx;
      else if (norm.includes('آسانسور') || norm.includes('اسانسور') || norm === 'elevator' || norm === 'lift')
        colIndex.elevator = idx;
      else if (norm.includes('انباری') || norm === 'storage') colIndex.storage = idx;
      else if (norm.includes('سند') || norm === 'document' || norm === 'deed') colIndex.documentType = idx;
      else if (norm.includes('قیمت کل') || norm === 'قیمت' || norm.includes('مبلغ کل') || norm === 'price' || norm === 'cost')
        colIndex.price = idx;
      else if (norm.includes('رهن') || norm.includes('ودیعه') || norm === 'deposit')
        colIndex.deposit = idx;
      else if (norm.includes('اجاره') || norm === 'rent')
        colIndex.rent = idx;
      else if (norm.includes('محله') || norm.includes('منطقه') || norm === 'district')
        colIndex.district = idx;
      else if (norm.includes('عرض جغرافیایی') || norm === 'latitude' || norm === 'lat')
        colIndex.latitude = idx;
      else if (norm.includes('طول جغرافیایی') || norm === 'longitude' || norm === 'lng' || norm === 'lon')
        colIndex.longitude = idx;
      else if (
        norm.includes('عکس') ||
        norm.includes('تصویر') ||
        norm.includes('تصاویر') ||
        norm === 'image' ||
        norm === 'images' ||
        norm === 'photo' ||
        norm === 'photos' ||
        norm.includes('imageurl') ||
        norm.includes('img')
      ) {
        if (colIndex.images === undefined) colIndex.images = idx;
      }
    });

    const allImageColIndices: number[] = [];
    headers.forEach((h, idx) => {
      const norm = normalizePersianText(h);
      if (
        norm.includes('عکس') ||
        norm.includes('تصویر') ||
        norm.includes('تصاویر') ||
        norm.includes('image') ||
        norm.includes('photo') ||
        norm.includes('img')
      ) {
        allImageColIndices.push(idx);
      }
    });

    const items: RealEstateItem[] = [];
    let skippedRows = 0;

    dataRows.forEach((row, idx) => {
      if (
        !row ||
        row.length === 0 ||
        row.every((c) => c === undefined || c === null || String(c).trim() === '')
      ) {
        return; // skip completely empty padding rows
      }

      const getVal = (field: string) => {
        const i = colIndex[field];
        return i !== undefined ? row[i] : undefined;
      };

      const rawTitle = getVal('title');
      const rawAddress = getVal('address');
      const hasExplicitAddressOrTitleCols =
        colIndex.address !== undefined || colIndex.title !== undefined;

      const usableTitle = isUsableText(rawTitle) ? String(rawTitle).trim() : '';
      let usableAddress = isUsableText(rawAddress) ? String(rawAddress).trim() : '';

      if (!usableAddress && !usableTitle && !hasExplicitAddressOrTitleCols) {
        const fallbackText = row.find((c) => typeof c === 'string' && c.trim().length > 8 && isUsableText(c));
        if (fallbackText) {
          usableAddress = String(fallbackText).trim();
        }
      }

      // Skip rows with no usable address/title
      if (!usableAddress && !usableTitle) {
        skippedRows += 1;
        return;
      }

      // Parse & validate numeric price / deposit / rent / area
      const priceCheck = parseStrictNumericCell(getVal('price'));
      const depositCheck = parseStrictNumericCell(getVal('deposit'));
      const rentCheck = parseStrictNumericCell(getVal('rent'));
      const areaCheck = parseStrictNumericCell(getVal('area'));

      if (!priceCheck.valid || !depositCheck.valid || !rentCheck.valid || !areaCheck.valid) {
        skippedRows += 1;
        return;
      }

      if (areaCheck.provided && (areaCheck.value < 1 || areaCheck.value > 100000)) {
        skippedRows += 1;
        return;
      }

      if (
        priceCheck.value > 10_000_000_000_000 ||
        depositCheck.value > 10_000_000_000_000 ||
        rentCheck.value > 10_000_000_000_000
      ) {
        skippedRows += 1;
        return;
      }

      const priceVal = priceCheck.value;
      const depositVal = depositCheck.value;
      const rentVal = rentCheck.value;
      const areaVal = areaCheck.provided ? areaCheck.value : undefined;

      // Also reject rows where neither price/deposit/rent nor area was provided when numeric columns exist
      const hasAnyNumericCol =
        colIndex.price !== undefined ||
        colIndex.deposit !== undefined ||
        colIndex.rent !== undefined ||
        colIndex.area !== undefined;
      if (
        hasAnyNumericCol &&
        !priceCheck.provided &&
        !depositCheck.provided &&
        !rentCheck.provided &&
        !areaCheck.provided
      ) {
        skippedRows += 1;
        return;
      }

      const rowNumCheck = parseStrictNumericCell(getVal('rowNumber'));
      const rowNumVal = rowNumCheck.provided && rowNumCheck.valid && rowNumCheck.value > 0
        ? rowNumCheck.value
        : items.length + 1;

      // Extract image(s) allowing only http(s) or data:image/ URLs (never javascript:)
      let parsedImages: string[] = [];
      const imageSources: string[] = [];

      allImageColIndices.forEach((cIdx) => {
        if (row[cIdx]) imageSources.push(String(row[cIdx]).trim());
      });

      if (imageSources.length === 0 && colIndex.images !== undefined && row[colIndex.images]) {
        imageSources.push(String(row[colIndex.images]).trim());
      }

      imageSources.forEach((rawStr) => {
        if (!rawStr) return;
        const addSafeUrl = (candidate: string) => {
          const t = candidate.trim();
          if (t.startsWith('http://') || t.startsWith('https://')) {
            parsedImages.push(t);
          }
        };
        if (rawStr.startsWith('[') && rawStr.endsWith(']')) {
          try {
            const arr = JSON.parse(rawStr);
            if (Array.isArray(arr)) {
              arr.forEach((it) => {
                if (typeof it === 'string') addSafeUrl(it);
              });
            }
          } catch {
            addSafeUrl(rawStr);
          }
        } else {
          const parts = rawStr.split(/[\s,،;|\n\r]+/).filter(Boolean);
          parts.forEach(addSafeUrl);
        }
      });

      parsedImages = Array.from(new Set(parsedImages));

      let transType: TransactionType = 'خرید و فروش';
      const rawTrans = getVal('transactionType');
      if (rawTrans) {
        const normTrans = normalizePersianText(String(rawTrans));
        if (normTrans.includes('اجاره') || normTrans.includes('رهن')) {
          transType = 'رهن و اجاره';
        }
      } else if (depositVal > 0 || rentVal > 0) {
        transType = 'رهن و اجاره';
      }

      const rawRow: Record<string, any> = {};
      headers.forEach((h, hIdx) => {
        if (h && row[hIdx] !== undefined) {
          rawRow[h] = row[hIdx];
        }
      });

      const rawAgeVal = getVal('age');
      const ageCheck = parseStrictNumericCell(rawAgeVal);
      let itemBuiltYear: number | undefined = undefined;
      let itemAge: number | undefined = undefined;
      if (ageCheck.provided && ageCheck.valid) {
        const parsedAgeOrYear = ageCheck.value;
        if (parsedAgeOrYear > 0) {
          if (parsedAgeOrYear >= 1300 && parsedAgeOrYear <= 1450) {
            itemBuiltYear = parsedAgeOrYear;
            itemAge = Math.max(0, 1403 - parsedAgeOrYear);
          } else if (parsedAgeOrYear >= 1900 && parsedAgeOrYear <= 2100) {
            itemBuiltYear = parsedAgeOrYear;
            itemAge = Math.max(0, 2025 - parsedAgeOrYear);
          } else {
            itemAge = parsedAgeOrYear;
            itemBuiltYear = 1403 - parsedAgeOrYear;
          }
        } else if (parsedAgeOrYear === 0) {
          itemAge = 0;
          itemBuiltYear = 1403;
        }
      }

      const roomsCheck = parseStrictNumericCell(getVal('rooms'));
      const floorCheck = parseStrictNumericCell(getVal('floor'));
      const totalFloorsCheck = parseStrictNumericCell(getVal('totalFloors'));

      const rawLat = getVal('latitude');
      const rawLng = getVal('longitude');
      const parsedLat =
        rawLat !== undefined && rawLat !== null && String(rawLat).trim() !== ''
          ? parseFloat(toEnglishDigits(String(rawLat)))
          : NaN;
      const parsedLng =
        rawLng !== undefined && rawLng !== null && String(rawLng).trim() !== ''
          ? parseFloat(toEnglishDigits(String(rawLng)))
          : NaN;

      const rawPropertyType = String(getVal('propertyType') || '').trim();
      const rawOrientation = String(getVal('orientation') || '').trim();
      const rawFacade = String(getVal('facade') || '').trim();
      const rawDocument = String(getVal('documentType') || '').trim();
      const rawParking = getVal('parking');
      const rawElevator = getVal('elevator');
      const rawStorage = getVal('storage');

      items.push({
        id: items.length + 1,
        rowNumber: rowNumVal,
        title: usableTitle || undefined,
        address: usableAddress || usableTitle,
        district: String(getVal('district') || '').trim() || undefined,
        propertyType: rawPropertyType || 'آپارتمان',
        transactionType: transType,
        area: areaVal,
        rooms:
          roomsCheck.provided && roomsCheck.valid && roomsCheck.value <= 20
            ? roomsCheck.value
            : undefined,
        floor:
          floorCheck.provided && floorCheck.valid && floorCheck.value <= 100
            ? floorCheck.value
            : undefined,
        totalFloors:
          totalFloorsCheck.provided && totalFloorsCheck.valid && totalFloorsCheck.value <= 100
            ? totalFloorsCheck.value
            : undefined,
        age: itemAge,
        builtYear: itemBuiltYear,
        orientation: rawOrientation || undefined,
        facade: rawFacade || undefined,
        hasParking:
          rawParking !== undefined && rawParking !== null && String(rawParking).trim() !== ''
            ? parseBooleanStatus(rawParking)
            : undefined,
        hasElevator:
          rawElevator !== undefined && rawElevator !== null && String(rawElevator).trim() !== ''
            ? parseBooleanStatus(rawElevator)
            : undefined,
        hasStorage:
          rawStorage !== undefined && rawStorage !== null && String(rawStorage).trim() !== ''
            ? parseBooleanStatus(rawStorage)
            : undefined,
        documentType: rawDocument || undefined,
        price: transType === 'خرید و فروش' ? priceVal : 0,
        pricePerMeter:
          transType === 'خرید و فروش' && areaVal && areaVal > 0 && priceVal > 0
            ? Math.round(priceVal / areaVal)
            : 0,
        deposit: depositVal,
        rent: rentVal,
        depositText: depositVal > 0 ? `${depositVal.toLocaleString('en-US')} تومان` : undefined,
        rentText: rentVal > 0 ? `${rentVal.toLocaleString('en-US')} تومان` : undefined,
        priceText:
          transType === 'خرید و فروش'
            ? priceVal > 0
              ? `${priceVal.toLocaleString('en-US')} تومان`
              : undefined
            : depositVal > 0 || rentVal > 0
            ? `ودیعه: ${(depositVal / 1000000).toLocaleString('en-US')} م • اجاره: ${(rentVal / 1000000).toLocaleString('en-US')} م`
            : undefined,
        imageUrl: parsedImages.length > 0 ? parsedImages[0] : undefined,
        images: parsedImages.length > 0 ? parsedImages : undefined,
        latitude: Number.isFinite(parsedLat) ? parsedLat : undefined,
        longitude: Number.isFinite(parsedLng) ? parsedLng : undefined,
        source: 'excel',
        rawRow,
      });
    });

    return {
      success: true,
      items,
      sheetNames: workbook.SheetNames,
      totalRows: items.length,
      skippedRows,
      fileName: file.name,
    };
  } catch (err: any) {
    console.error('Error parsing Excel file:', err);
    return {
      success: false,
      items: [],
      sheetNames: [],
      totalRows: 0,
      skippedRows: 0,
      fileName: file.name,
      errorMessage: `خطا در خواندن فایل اکسل: ${err.message || 'فرمت نامعتبر است'}`,
    };
  }
};

export const exportToExcel = (items: RealEstateItem[], fileName = 'املاک_داشبورد_من.xlsx') => {
  const exportData = items.map((item, idx) => ({
    ردیف: item.rowNumber || idx + 1,
    'نوع معامله': item.transactionType || (item.deposit || item.rent ? 'رهن و اجاره' : 'خرید و فروش'),
    'عنوان / آدرس': item.title || item.address,
    'نوع ملک': item.propertyType,
    'متراژ (متر مربع)': item.area ?? '',
    'قیمت کل (تومان)': item.price || 0,
    'قیمت هر متر (تومان)': item.pricePerMeter || (item.area && item.area > 0 && item.price ? Math.round(item.price / item.area) : 0),
    'ودیعه / رهن (تومان)': item.deposit || 0,
    'اجاره ماهیانه (تومان)': item.rent || 0,
    محله: item.district || '',
    'تعداد اتاق': item.rooms ?? '',
    طبقه: item.floor === 0 ? 'همکف' : item.floor ?? '',
    'تعداد کل طبقات': item.totalFloors ?? '',
    'سال ساخت': item.builtYear || (item.age !== undefined ? (item.age > 1300 ? item.age : item.age === 0 ? 'نوساز' : 1403 - item.age) : ''),
    'جهت ساختمان': item.orientation || '',
    'نمای ساختمان': item.facade || '',
    پارکینگ: item.hasParking === undefined ? '' : item.hasParking ? 'دارد' : 'ندارد',
    آسانسور: item.hasElevator === undefined ? '' : item.hasElevator ? 'دارد' : 'ندارد',
    انباری: item.hasStorage === undefined ? '' : item.hasStorage ? 'دارد' : 'ندارد',
    'نوع سند': item.documentType || '',
    آدرس: item.address,
    'عرض جغرافیایی': item.latitude ?? '',
    'طول جغرافیایی': item.longitude ?? '',
    'تصاویر / عکس ملک': item.images && item.images.length > 0 ? item.images.join(' , ') : item.imageUrl || '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(exportData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'لیست املاک');

  if (!worksheet['!views']) worksheet['!views'] = [];
  worksheet['!views'].push({ rightToLeft: true });

  XLSX.writeFile(workbook, fileName);
};
