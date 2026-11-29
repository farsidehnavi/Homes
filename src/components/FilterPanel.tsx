import React, { useState } from 'react';
import {
  Search,
  X,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Filter,
  Car,
  Warehouse,
  FileCheck2,
  Compass,
  Palette,
  Clock,
  ArrowUpDown,
  Tag,
  Key,
  Layers,
  BellRing,
} from 'lucide-react';
import { FilterState, PropertyType, DivarTimeRange, TransactionType } from '../types';
import { toPersianDigits, formatPriceShort } from '../utils/formatters';

interface FilterPanelProps {
  filter: FilterState;
  onFilterChange: (newFilter: FilterState) => void;
  onResetFilters: () => void;
  usePersianDigits: boolean;
  totalFiltered: number;
  totalAvailable: number;
  availablePropertyTypes: string[];
  availableDocumentTypes: string[];
  availableFacades: string[];
  availableOrientations: string[];
  isMobileDrawer?: boolean;
  onCloseMobileDrawer?: () => void;
  isDivarMode?: boolean;
  currentTimeRange?: DivarTimeRange;
  onTimeRangeChange?: (range: DivarTimeRange) => void;
  onSaveFiltersAsAlert?: () => void;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  filter,
  onFilterChange,
  onResetFilters,
  usePersianDigits,
  totalFiltered,
  totalAvailable,
  availablePropertyTypes,
  availableDocumentTypes,
  availableFacades,
  availableOrientations,
  isMobileDrawer = false,
  onCloseMobileDrawer,
  isDivarMode = false,
  currentTimeRange = '24h',
  onTimeRangeChange,
  onSaveFiltersAsAlert,
}) => {
  const [openSections, setOpenSections] = useState({
    timeRange: true,
    transaction: true,
    propertyType: true,
    price: true,
    rent: true,
    area: true,
    rooms: true,
    amenities: true,
    advanced: false,
  });

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const fmt = (n: number | string) => (usePersianDigits ? toPersianDigits(n) : n);

  const isFiltered =
    filter.searchQuery.trim() !== '' ||
    filter.transactionType !== 'all' ||
    filter.propertyTypes.length > 0 ||
    filter.minPrice !== null ||
    filter.maxPrice !== null ||
    filter.minDeposit !== null ||
    filter.maxDeposit !== null ||
    filter.minRent !== null ||
    filter.maxRent !== null ||
    filter.minArea !== null ||
    filter.maxArea !== null ||
    filter.rooms.length > 0 ||
    filter.documentTypes.length > 0 ||
    filter.orientations.length > 0 ||
    filter.facades.length > 0 ||
    filter.parking !== 'all' ||
    filter.elevator !== 'all' ||
    filter.storage !== 'all' ||
    filter.minAge !== null ||
    filter.maxAge !== null;

  const handleTypeToggle = (type: string) => {
    const exists = filter.propertyTypes.includes(type);
    const updated = exists
      ? filter.propertyTypes.filter((t) => t !== type)
      : [...filter.propertyTypes, type];
    onFilterChange({ ...filter, propertyTypes: updated });
  };

  const handleRoomToggle = (room: number) => {
    const exists = filter.rooms.includes(room);
    const updated = exists
      ? filter.rooms.filter((r) => r !== room)
      : [...filter.rooms, room];
    onFilterChange({ ...filter, rooms: updated });
  };

  const handleDocumentToggle = (doc: string) => {
    const exists = filter.documentTypes.includes(doc);
    const updated = exists
      ? filter.documentTypes.filter((d) => d !== doc)
      : [...filter.documentTypes, doc];
    onFilterChange({ ...filter, documentTypes: updated });
  };

  const handleOrientationToggle = (ori: string) => {
    const exists = filter.orientations.includes(ori);
    const updated = exists
      ? filter.orientations.filter((o) => o !== ori)
      : [...filter.orientations, ori];
    onFilterChange({ ...filter, orientations: updated });
  };

  const handleFacadeToggle = (fac: string) => {
    const exists = filter.facades.includes(fac);
    const updated = exists
      ? filter.facades.filter((f) => f !== fac)
      : [...filter.facades, fac];
    onFilterChange({ ...filter, facades: updated });
  };

  const timeOptions: { id: DivarTimeRange; label: string; desc: string }[] = [
    { id: '1h', label: '۱ ساعت گذشته', desc: 'تازه ترین آگهی ها' },
    { id: '2h', label: '۲ ساعت گذشته', desc: '۲ ساعت اخیر' },
    { id: '6h', label: '۶ ساعت گذشته', desc: 'نیم روز گذشته' },
    { id: '12h', label: '۱۲ ساعت گذشته', desc: 'امروز' },
    { id: '24h', label: '۲۴ ساعت گذشته', desc: '۱ روز اخیر (پیش فرض)' },
    { id: '3d', label: '۳ روز گذشته', desc: '۳ روز اخیر' },
    { id: '7d', label: '۱ هفته گذشته', desc: '۷ روز گذشته' },
    { id: '14d', label: '۲ هفته گذشته', desc: '۱۴ روز گذشته' },
    { id: '30d', label: '۱ ماه گذشته', desc: '۳۰ روز اخیر' },
    { id: 'all', label: 'همه زمان‌ها', desc: 'کل تاریخچه دیوار' },
  ];

  const pricePresets = [
    { label: 'همه', min: null, max: null },
    { label: 'زیر ۳ میلیارد', min: null, max: 3_000_000_000 },
    { label: '۳ تا ۵ میلیارد', min: 3_000_000_000, max: 5_000_000_000 },
    { label: '۵ تا ۱۰ میلیارد', min: 5_000_000_000, max: 10_000_000_000 },
    { label: 'بالای ۱۰ میلیارد', min: 10_000_000_000, max: null },
  ];

  const depositPresets = [
    { label: 'همه', min: null, max: null },
    { label: 'زیر ۲۰۰ میلیون', min: null, max: 200_000_000 },
    { label: '۲۰۰ تا ۵۰۰ میلیون', min: 200_000_000, max: 500_000_000 },
    { label: 'بالای ۵۰۰ میلیون', min: 500_000_000, max: null },
  ];

  const rentPresets = [
    { label: 'همه', min: null, max: null },
    { label: 'زیر ۴ میلیون', min: null, max: 4_000_000 },
    { label: '۴ تا ۸ میلیون', min: 4_000_000, max: 8_000_000 },
    { label: 'بالای ۸ میلیون', min: 8_000_000, max: null },
  ];

  const areaPresets = [
    { label: 'همه', min: null, max: null },
    { label: 'زیر ۸۰ متر', min: null, max: 80 },
    { label: '۸۰ تا ۱۲۰ متر', min: 80, max: 120 },
    { label: '۱۲۰ تا ۲۰۰ متر', min: 120, max: 200 },
    { label: 'بالای ۲۰۰ متر', min: 200, max: null },
  ];

  return (
    <div
      className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col overflow-hidden transition-colors ${
        isMobileDrawer ? 'h-full' : ''
      }`}
    >
      {/* Panel Header */}
      <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/70">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-700 dark:text-slate-300" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">فیلترهای پیشرفته</h2>
          <span className="text-2xs font-semibold px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
            {fmt(totalFiltered)} از {fmt(totalAvailable)}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {isFiltered && (
            <button
              onClick={onResetFilters}
              className="text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 flex items-center gap-1 font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/50 px-2 py-1 rounded-md transition-colors cursor-pointer"
              title="پاک کردن همه فیلترها"
            >
              <RotateCcw className="w-3 h-3" />
              <span>پاک‌سازی</span>
            </button>
          )}

          {isMobileDrawer && onCloseMobileDrawer && (
            <button
              onClick={onCloseMobileDrawer}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Sections Area */}
      <div
        className={`p-4 space-y-5 text-right divide-y divide-slate-100 dark:divide-slate-800 ${
          isMobileDrawer ? 'flex-1 overflow-y-auto' : ''
        }`}
      >
        {/* 1. Search Query */}
        <div className="space-y-1.5 pt-0">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">جستجوی متنی:</label>
          <div className="relative">
            <input
              type="text"
              value={filter.searchQuery}
              onChange={(e) => onFilterChange({ ...filter, searchQuery: e.target.value })}
              placeholder="جستجو در محله، آدرس، خیابان، نوع ملک..."
              className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-xl pr-8 pl-8 py-2.5 focus:bg-white dark:focus:bg-slate-800 focus:border-indigo-500 dark:focus:border-indigo-400 focus:outline-hidden transition-all"
            />
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            {filter.searchQuery && (
              <button
                onClick={() => onFilterChange({ ...filter, searchQuery: '' })}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 2. Divar Time Range Selector (Only in Divar mode) */}
        {isDivarMode && onTimeRangeChange && (
          <div className="pt-4 space-y-2">
            <button
              type="button"
              onClick={() => toggleSection('timeRange')}
              className="w-full flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-red-700 dark:text-red-400">
                <Clock className="w-4 h-4" />
                <span>زمان انتشار آگهی دیوار:</span>
              </div>
              {openSections.timeRange ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {openSections.timeRange && (
              <div className="space-y-2 pt-1">
                <select
                  value={currentTimeRange}
                  onChange={(e) => onTimeRangeChange(e.target.value as DivarTimeRange)}
                  className="w-full text-xs font-bold bg-red-50/60 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-red-900 dark:text-red-200 rounded-xl px-3 py-2.5 focus:outline-hidden cursor-pointer"
                >
                  {timeOptions.map((opt) => (
                    <option key={opt.id} value={opt.id} className="dark:bg-slate-900 dark:text-slate-100">
                      ⏱ {opt.label} ({opt.desc})
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {timeOptions.slice(0, 6).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onTimeRangeChange(opt.id)}
                      className={`py-1.5 px-2 rounded-lg text-2xs font-semibold text-center border transition-all cursor-pointer ${
                        currentTimeRange === opt.id
                          ? 'bg-red-600 text-white border-red-600 shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. Transaction Type (خرید و فروش vs رهن و اجاره) */}
        <div className="pt-4 space-y-2">
          <button
            type="button"
            onClick={() => toggleSection('transaction')}
            className="w-full flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <div className="flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>نوع معامله (خرید / اجاره):</span>
            </div>
            {openSections.transaction ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {openSections.transaction && (
            <div className="grid grid-cols-3 gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => onFilterChange({ ...filter, transactionType: 'all' })}
                className={`py-2 px-2 text-2xs font-bold rounded-xl border text-center transition-all cursor-pointer ${
                  filter.transactionType === 'all'
                    ? 'bg-slate-800 dark:bg-indigo-600 text-white border-slate-800 dark:border-indigo-600 shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                همه
              </button>

              <button
                type="button"
                onClick={() => onFilterChange({ ...filter, transactionType: 'خرید و فروش' })}
                className={`py-2 px-2 text-2xs font-bold rounded-xl border text-center transition-all cursor-pointer ${
                  filter.transactionType === 'خرید و فروش'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                خرید و فروش
              </button>

              <button
                type="button"
                onClick={() => onFilterChange({ ...filter, transactionType: 'رهن و اجاره' })}
                className={`py-2 px-2 text-2xs font-bold rounded-xl border text-center transition-all cursor-pointer ${
                  filter.transactionType === 'رهن و اجاره'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                رهن و اجاره
              </button>
            </div>
          )}
        </div>

        {/* 4. Property Types */}
        <div className="pt-4 space-y-2">
          <button
            type="button"
            onClick={() => toggleSection('propertyType')}
            className="w-full flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <span>نوع ملک:</span>
            {openSections.propertyType ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {openSections.propertyType && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {availablePropertyTypes.map((type) => {
                const active = filter.propertyTypes.includes(type);
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleTypeToggle(type)}
                    className={`text-2xs font-semibold px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 5. Pricing: Sale Price (if not pure rent) */}
        {filter.transactionType !== 'رهن و اجاره' && (
          <div className="pt-4 space-y-2">
            <button
              type="button"
              onClick={() => toggleSection('price')}
              className="w-full flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <span>قیمت خرید (تومان):</span>
              {openSections.price ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {openSections.price && (
              <div className="space-y-2 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-2xs text-slate-400 dark:text-slate-500 block mb-0.5">از:</label>
                    <input
                      type="number"
                      value={filter.minPrice ?? ''}
                      onChange={(e) =>
                        onFilterChange({
                          ...filter,
                          minPrice: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      placeholder="حداقل قیمت"
                      className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="text-2xs text-slate-400 dark:text-slate-500 block mb-0.5">تا:</label>
                    <input
                      type="number"
                      value={filter.maxPrice ?? ''}
                      onChange={(e) =>
                        onFilterChange({
                          ...filter,
                          maxPrice: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      placeholder="حداکثر قیمت"
                      className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  {pricePresets.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        onFilterChange({
                          ...filter,
                          minPrice: preset.min,
                          maxPrice: preset.max,
                        })
                      }
                      className="text-2xs px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 6. Pricing: Deposit & Rent (if rent or all) */}
        {filter.transactionType !== 'خرید و فروش' && (
          <div className="pt-4 space-y-2">
            <button
              type="button"
              onClick={() => toggleSection('rent')}
              className="w-full flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-blue-700 dark:text-blue-400">
                <Key className="w-3.5 h-3.5" />
                <span>رهن و اجاره ماهیانه:</span>
              </div>
              {openSections.rent ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {openSections.rent && (
              <div className="space-y-3 pt-1">
                {/* Deposit */}
                <div className="space-y-1">
                  <span className="text-2xs font-semibold text-slate-600 dark:text-slate-400 block">سقف مبلغ ودیعه (رهن):</span>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={filter.minDeposit ?? ''}
                      onChange={(e) =>
                        onFilterChange({
                          ...filter,
                          minDeposit: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      placeholder="حداقل ودیعه"
                      className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:border-indigo-500"
                    />
                    <input
                      type="number"
                      value={filter.maxDeposit ?? ''}
                      onChange={(e) =>
                        onFilterChange({
                          ...filter,
                          maxDeposit: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      placeholder="حداکثر ودیعه"
                      className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {depositPresets.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          onFilterChange({
                            ...filter,
                            minDeposit: preset.min,
                            maxDeposit: preset.max,
                          })
                        }
                        className="text-2xs px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Rent */}
                <div className="space-y-1">
                  <span className="text-2xs font-semibold text-slate-600 dark:text-slate-400 block">سقف اجاره ماهیانه:</span>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={filter.minRent ?? ''}
                      onChange={(e) =>
                        onFilterChange({
                          ...filter,
                          minRent: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      placeholder="حداقل اجاره"
                      className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:border-indigo-500"
                    />
                    <input
                      type="number"
                      value={filter.maxRent ?? ''}
                      onChange={(e) =>
                        onFilterChange({
                          ...filter,
                          maxRent: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      placeholder="حداکثر اجاره"
                      className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:border-indigo-500"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {rentPresets.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          onFilterChange({
                            ...filter,
                            minRent: preset.min,
                            maxRent: preset.max,
                          })
                        }
                        className="text-2xs px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 7. Area (Metrage) */}
        <div className="pt-4 space-y-2">
          <button
            type="button"
            onClick={() => toggleSection('area')}
            className="w-full flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <span>متراژ (متر مربع):</span>
            {openSections.area ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {openSections.area && (
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={filter.minArea ?? ''}
                  onChange={(e) =>
                    onFilterChange({
                      ...filter,
                      minArea: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  placeholder="حداقل متراژ"
                  className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:border-indigo-500"
                />
                <input
                  type="number"
                  value={filter.maxArea ?? ''}
                  onChange={(e) =>
                    onFilterChange({
                      ...filter,
                      maxArea: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  placeholder="حداکثر متراژ"
                  className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <div className="flex flex-wrap gap-1">
                {areaPresets.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      onFilterChange({
                        ...filter,
                        minArea: preset.min,
                        maxArea: preset.max,
                      })
                    }
                    className="text-2xs px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 8. Rooms */}
        <div className="pt-4 space-y-2">
          <button
            type="button"
            onClick={() => toggleSection('rooms')}
            className="w-full flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <span>تعداد اتاق:</span>
            {openSections.rooms ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {openSections.rooms && (
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {[1, 2, 3, 4].map((r) => {
                const active = filter.rooms.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRoomToggle(r)}
                    className={`py-1.5 text-xs font-bold rounded-lg border text-center transition-all cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    {r === 4 ? '+۴ خواب' : `${fmt(r)} خواب`}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 9. Amenities: Parking, Elevator, Storage */}
        <div className="pt-4 space-y-2">
          <button
            type="button"
            onClick={() => toggleSection('amenities')}
            className="w-full flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <span>امکانات رفاهی:</span>
            {openSections.amenities ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {openSections.amenities && (
            <div className="space-y-2 pt-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">پارکینگ:</span>
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-2xs">
                  <button
                    type="button"
                    onClick={() => onFilterChange({ ...filter, parking: 'all' })}
                    className={`px-2 py-1 rounded cursor-pointer ${filter.parking === 'all' ? 'bg-white dark:bg-slate-700 dark:text-slate-100 font-bold shadow-xs' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    همه
                  </button>
                  <button
                    type="button"
                    onClick={() => onFilterChange({ ...filter, parking: 'yes' })}
                    className={`px-2 py-1 rounded cursor-pointer ${filter.parking === 'yes' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    دارد
                  </button>
                  <button
                    type="button"
                    onClick={() => onFilterChange({ ...filter, parking: 'no' })}
                    className={`px-2 py-1 rounded cursor-pointer ${filter.parking === 'no' ? 'bg-rose-600 text-white font-bold' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    ندارد
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">آسانسور:</span>
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-2xs">
                  <button
                    type="button"
                    onClick={() => onFilterChange({ ...filter, elevator: 'all' })}
                    className={`px-2 py-1 rounded cursor-pointer ${filter.elevator === 'all' ? 'bg-white dark:bg-slate-700 dark:text-slate-100 font-bold shadow-xs' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    همه
                  </button>
                  <button
                    type="button"
                    onClick={() => onFilterChange({ ...filter, elevator: 'yes' })}
                    className={`px-2 py-1 rounded cursor-pointer ${filter.elevator === 'yes' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    دارد
                  </button>
                  <button
                    type="button"
                    onClick={() => onFilterChange({ ...filter, elevator: 'no' })}
                    className={`px-2 py-1 rounded cursor-pointer ${filter.elevator === 'no' ? 'bg-rose-600 text-white font-bold' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    ندارد
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">انباری:</span>
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-2xs">
                  <button
                    type="button"
                    onClick={() => onFilterChange({ ...filter, storage: 'all' })}
                    className={`px-2 py-1 rounded cursor-pointer ${filter.storage === 'all' ? 'bg-white dark:bg-slate-700 dark:text-slate-100 font-bold shadow-xs' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    همه
                  </button>
                  <button
                    type="button"
                    onClick={() => onFilterChange({ ...filter, storage: 'yes' })}
                    className={`px-2 py-1 rounded cursor-pointer ${filter.storage === 'yes' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    دارد
                  </button>
                  <button
                    type="button"
                    onClick={() => onFilterChange({ ...filter, storage: 'no' })}
                    className={`px-2 py-1 rounded cursor-pointer ${filter.storage === 'no' ? 'bg-rose-600 text-white font-bold' : 'text-slate-500 dark:text-slate-400'}`}
                  >
                    ندارد
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Divar Alert Trigger directly under filter menu */}
          {isDivarMode && onSaveFiltersAsAlert && (
            <div className="pt-4 pb-2 border-t border-slate-200 dark:border-slate-800">
              <div className="p-3.5 bg-linear-to-br from-amber-50 via-rose-50 to-orange-50 dark:from-amber-950/40 dark:via-rose-950/30 dark:to-orange-950/30 border border-amber-200/90 dark:border-amber-800/60 rounded-2xl shadow-xs space-y-2 text-right">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-amber-900 dark:text-amber-200 font-black text-xs">
                    <BellRing className="w-4 h-4 text-red-500 animate-bounce" />
                    <span>گوش‌به‌زنگ با فیلترهای انتخابی</span>
                  </div>
                  {isFiltered && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200 dark:bg-amber-900/70 text-amber-900 dark:text-amber-200">
                      فیلترهای فعال
                    </span>
                  )}
                </div>
                <p className="text-2xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  با ثبت فیلترهای بالا در «گوش‌به‌زنگ»، به محض انتشار هر ملک جدید در دیوار نجف‌آباد، فوراً اعلان دریافت کنید.
                </p>
                <button
                  type="button"
                  onClick={onSaveFiltersAsAlert}
                  className="w-full py-2.5 px-3 bg-linear-to-r from-red-600 via-rose-600 to-amber-600 hover:from-red-500 hover:to-amber-500 active:scale-98 text-white rounded-xl text-xs font-bold shadow-xs hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer"
                  title="ثبت این فیلترها در گوش‌به‌زنگ"
                >
                  <BellRing className="w-4 h-4" />
                  <span>ثبت این فیلترها در گوش‌به‌زنگ</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer Footer Actions */}
      {isMobileDrawer && (
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-xs flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCloseMobileDrawer}
            className="flex-1 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-xl text-xs font-bold text-center shadow-xs transition-all cursor-pointer"
          >
            مشاهده {fmt(totalFiltered)} ملک منطبق
          </button>
          {isFiltered && (
            <button
              type="button"
              onClick={onResetFilters}
              className="py-3 px-3.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0"
              title="پاک‌سازی همه فیلترها"
            >
              پاک‌سازی
            </button>
          )}
        </div>
      )}
    </div>
  );
};
