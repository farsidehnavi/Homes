import React, { useState } from 'react';
import {
  MapPin,
  Maximize2,
  BedDouble,
  Layers,
  Clock,
  Car,
  Warehouse,
  ArrowUpDown,
  Building2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Tag,
  Edit,
  Trash2,
  Images,
  Camera,
  Upload,
  FileSpreadsheet,
  BellRing,
  Calendar,
  Lock,
} from 'lucide-react';
import { RealEstateItem } from '../types';
import { formatPrice, formatPriceShort, toPersianDigits, formatBuiltYear } from '../utils/formatters';

interface PropertyCardListProps {
  items: RealEstateItem[];
  onSelectItem: (item: RealEstateItem) => void;
  usePersianDigits: boolean;
  isExcelMode?: boolean;
  onEditItem?: (item: RealEstateItem) => void;
  onDeleteItem?: (item: RealEstateItem) => void;
  onAddToExcel?: (item: RealEstateItem) => void;
  onAddToAlerts?: (item: RealEstateItem) => void;
  canEditItem?: (item: RealEstateItem) => boolean;
  canDeleteItem?: (item: RealEstateItem) => boolean;
}

// Subcomponent for card image carousel to browse all images
const CardImageCarousel: React.FC<{
  images: string[];
  title: string;
  usePersianDigits: boolean;
}> = ({ images, title, usePersianDigits }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const fmt = (n: number | string) => (usePersianDigits ? toPersianDigits(n) : n);

  if (images.length === 0) return null;

  return (
    <div className="relative w-full h-44 bg-slate-900 overflow-hidden group/img">
      <img
        src={images[currentIndex]}
        alt={`${title} - عکس ${currentIndex + 1}`}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover transition-transform duration-300"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

      {/* Prev / Next controls */}
      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCurrentIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs opacity-0 group-hover/img:opacity-100"
            title="عکس قبلی"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCurrentIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
            }}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs opacity-0 group-hover/img:opacity-100"
            title="عکس بعدی"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Dots / Counter */}
          <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-bold backdrop-blur-xs flex items-center gap-1">
            <Images className="w-2.5 h-2.5 text-indigo-300" />
            <span>
              {fmt(currentIndex + 1)} / {fmt(images.length)}
            </span>
          </div>
        </>
      )}
    </div>
  );
};

export const PropertyCardList: React.FC<PropertyCardListProps> = ({
  items,
  onSelectItem,
  usePersianDigits,
  isExcelMode = false,
  onEditItem,
  onDeleteItem,
  onAddToExcel,
  onAddToAlerts,
  canEditItem,
  canDeleteItem,
}) => {
  const fmt = (n: number | string) => (usePersianDigits ? toPersianDigits(n) : n);

  const getTypeBadge = (type: string) => {
    if (!type || !type.trim()) return null;
    switch (type) {
      case 'ویلایی':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70">
            ویلایی
          </span>
        );
      case 'کلنگی':
      case 'زمین / کلنگی':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70">
            زمین / کلنگی
          </span>
        );
      case 'دوبلکس':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 dark:bg-purple-950/70 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800/70">
            دوبلکس
          </span>
        );
      case 'خانه مسکونی':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-100 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/70">
            خانه مسکونی
          </span>
        );
      case 'آپارتمان':
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800/70">
            {type}
          </span>
        );
    }
  };

  if (items.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center text-slate-500 dark:text-slate-400 shadow-xs transition-colors">
        <Building2 className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
          {isExcelMode ? 'این داشبورد در حال حاضر خالی است' : 'هیچ ملکی با فیلترهای کنونی یافت نشد'}
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          {isExcelMode
            ? 'فایل اکسل خود را آپلود کرده یا با استفاده از دکمه «+ ملک» در پایین، اولین ملک را ثبت نمایید.'
            : 'برای مشاهده نتایج، فیلترها را تغییر داده یا بازنشانی کنید'}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {items.map((item) => {
        const isRent = item.transactionType === 'رهن و اجاره' || Boolean(item.deposit || item.rent);
        const cardImages = item.images && item.images.length > 0 ? item.images : item.imageUrl ? [item.imageUrl] : [];

        return (
          <div
            key={item.id}
            onClick={() => onSelectItem(item)}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group"
          >
            <div>
              {/* Image Carousel (supporting all photos) */}
              {cardImages.length > 0 ? (
                <div className="relative">
                  <CardImageCarousel
                    images={cardImages}
                    title={item.title || item.address}
                    usePersianDigits={usePersianDigits}
                  />

                  {/* Badges on top of image */}
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-2xs font-bold text-white shadow-xs ${
                        isRent ? 'bg-blue-600' : 'bg-emerald-600'
                      }`}
                    >
                      {isRent ? 'رهن و اجاره' : 'خرید و فروش'}
                    </span>
                  </div>
                </div>
              ) : isExcelMode ? (
                <div
                  onClick={(e) => {
                    if (onEditItem) {
                      e.stopPropagation();
                      onEditItem(item);
                    }
                  }}
                  className="relative w-full h-36 bg-slate-100/90 dark:bg-slate-800/70 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 flex flex-col items-center justify-center gap-1.5 border-b border-slate-200/80 dark:border-slate-800 text-slate-400 group/holder transition-colors cursor-pointer"
                  title="کلیک برای افزودن عکس به این ملک"
                >
                  <Camera className="w-6 h-6 text-slate-300 dark:text-slate-600 group-hover/holder:text-emerald-600 dark:group-hover/holder:text-emerald-400 transition-colors" />
                  <span className="text-[11px] font-semibold text-slate-400 group-hover/holder:text-emerald-700 dark:group-hover/holder:text-emerald-300 transition-colors flex items-center gap-1">
                    <Upload className="w-3 h-3" />
                    <span>+ افزودن عکس به این ملک</span>
                  </span>

                  {/* Badges on top */}
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-2xs font-bold text-white shadow-2xs ${
                        isRent ? 'bg-blue-600' : 'bg-emerald-600'
                      }`}
                    >
                      {isRent ? 'رهن و اجاره' : 'خرید و فروش'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-4 pb-0 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-2xs font-bold text-white ${
                        isRent ? 'bg-blue-600' : 'bg-emerald-600'
                      }`}
                    >
                      {isRent ? 'رهن و اجاره' : 'خرید و فروش'}
                    </span>
                  </div>
                </div>
              )}

              {/* Card Body */}
              <div className="p-4 space-y-3">
                {/* Title & Type */}
                <div>
                  {(Boolean(item.propertyType?.trim()) || Boolean(item.district?.trim())) && (
                    <div className="flex items-center flex-wrap gap-1.5 mb-1.5">
                      {getTypeBadge(item.propertyType)}
                      {item.district && item.district.trim() && (
                        <span className="text-2xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-red-500" />
                          {item.district.trim()}
                        </span>
                      )}
                    </div>
                  )}

                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-1">
                    {item.title || item.address}
                  </h3>

                  <p className="text-xs text-slate-400 flex items-center gap-1 mt-1 truncate">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>{item.address}</span>
                  </p>
                </div>

                {/* Price Display */}
                <div
                  className={`p-2.5 rounded-xl border min-w-0 ${
                    isRent
                      ? 'bg-blue-50/60 dark:bg-blue-950/35 border-blue-100 dark:border-blue-900/60'
                      : 'bg-emerald-50/60 dark:bg-emerald-950/35 border-emerald-100 dark:border-emerald-900/60'
                  }`}
                >
                  {isRent ? (
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center justify-between gap-2 text-xs min-w-0">
                        <span className="text-slate-500 dark:text-slate-400 shrink-0">رهن / ودیعه:</span>
                        <span
                          className="font-bold text-blue-900 dark:text-blue-200 break-all text-left"
                          title={
                            item.deposit && item.deposit > 0
                              ? `${formatPrice(item.deposit, usePersianDigits)} تومان`
                              : item.depositText || 'توافقی'
                          }
                        >
                          {item.deposit && item.deposit > 0
                            ? formatPriceShort(item.deposit, usePersianDigits)
                            : item.depositText || 'توافقی'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs min-w-0">
                        <span className="text-slate-500 dark:text-slate-400 shrink-0">اجاره ماهیانه:</span>
                        <span
                          className="font-bold text-blue-900 dark:text-blue-200 break-all text-left"
                          title={
                            item.rent && item.rent > 0
                              ? `${formatPrice(item.rent, usePersianDigits)} تومان`
                              : item.rentText || (item.deposit && item.deposit > 0 ? 'رهن کامل' : 'توافقی')
                          }
                        >
                          {item.rent && item.rent > 0
                            ? formatPriceShort(item.rent, usePersianDigits)
                            : item.rentText || (item.deposit && item.deposit > 0 ? 'رهن کامل' : 'توافقی')}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="min-w-0">
                      <div
                        className="text-base font-black text-emerald-900 dark:text-emerald-200 break-all"
                        title={item.price > 0 ? `${formatPrice(item.price, usePersianDigits)} تومان` : item.priceText || 'توافقی'}
                      >
                        {item.price > 0 ? formatPriceShort(item.price, usePersianDigits) : item.priceText || 'توافقی'}
                      </div>
                      {item.price > 0 && (() => {
                        const ppm =
                          item.pricePerMeter && item.pricePerMeter > 0
                            ? item.pricePerMeter
                            : item.area && item.area > 0
                            ? Math.round(item.price / item.area)
                            : 0;
                        if (ppm <= 0) return null;
                        const fullPpm = `${formatPrice(ppm, usePersianDigits)} تومان`;
                        const compactPpm =
                          ppm >= 1_000_000_000
                            ? formatPriceShort(ppm, usePersianDigits)
                            : `${formatPrice(ppm, usePersianDigits)} تومان`;
                        return (
                          <div
                            className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold mt-0.5 whitespace-nowrap overflow-hidden"
                            title={`متری ${fullPpm}`}
                          >
                            متری {compactPpm}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>

                {/* Specs Row - no truncation on numbers, hide empty fields */}
                {(() => {
                  const builtYearLabel = formatBuiltYear(item, usePersianDigits);
                  const hasArea = Boolean(item.area && item.area > 0);
                  const hasRooms = item.rooms !== undefined && item.rooms > 0;
                  const hasFloor = item.floor !== undefined && item.floor !== null;
                  const hasBuiltYear = builtYearLabel && builtYearLabel !== '—';
                  if (!hasArea && !hasRooms && !hasFloor && !hasBuiltYear) return null;

                  return (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-2xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-2 rounded-xl">
                      {hasArea && (
                        <div className="flex items-center gap-1 whitespace-nowrap" title="متراژ">
                          <Maximize2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>
                            <strong className="text-slate-800 dark:text-slate-100">{fmt(item.area!)}</strong> م²
                          </span>
                        </div>
                      )}

                      {hasRooms && (
                        <div className="flex items-center gap-1 whitespace-nowrap" title="تعداد اتاق خواب">
                          <BedDouble className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>
                            <strong className="text-slate-800 dark:text-slate-100">{fmt(item.rooms!)}</strong> خواب
                          </span>
                        </div>
                      )}

                      {hasFloor && (
                        <div className="flex items-center gap-1 whitespace-nowrap" title="طبقه">
                          <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <strong className="text-slate-800 dark:text-slate-100">
                            {item.floor === 0 ? 'همکف' : `طبقه ${fmt(item.floor!)}`}
                          </strong>
                        </div>
                      )}

                      {hasBuiltYear && (
                        <div className="flex items-center gap-1 whitespace-nowrap" title="سال ساخت">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {builtYearLabel}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Footer with Amenities & CRUD (in Excel mode) */}
            <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 text-2xs text-slate-500 dark:text-slate-400">
              {isExcelMode ? (
                <>
                  {/* Right side: Edit / Lock + Amenities */}
                  <div className="flex items-center gap-3">
                    {onEditItem && (
                      canEditItem && !canEditItem(item) ? (
                        <span
                          className="w-10 h-10 min-w-[40px] min-h-[40px] text-slate-300 dark:text-slate-600 rounded-xl cursor-not-allowed inline-flex items-center justify-center bg-slate-50 dark:bg-slate-800/60"
                          title={`این ملک توسط «${item.createdByUsername || 'کاربر دیگر'}» در اکسل مدیر ثبت شده و برای شما قفل است.`}
                        >
                          <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditItem(item);
                          }}
                          className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 bg-slate-100/80 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/50 rounded-xl transition-colors cursor-pointer"
                          title="ویرایش ملک"
                          aria-label="ویرایش ملک"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      )
                    )}

                    <div className="flex items-center gap-2">
                      {item.hasParking !== undefined && (
                        <span
                          className={item.hasParking ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-300 dark:text-slate-600'}
                          title={item.hasParking ? 'دارای پارکینگ' : 'فاقد پارکینگ'}
                        >
                          <Car className="w-3.5 h-3.5" />
                        </span>
                      )}
                      {item.hasElevator !== undefined && (
                        <span
                          className={item.hasElevator ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-300 dark:text-slate-600'}
                          title={item.hasElevator ? 'دارای آسانسور' : 'فاقد آسانسور'}
                        >
                          <ArrowUpDown className="w-3.5 h-3.5" />
                        </span>
                      )}
                      {item.hasStorage !== undefined && (
                        <span
                          className={item.hasStorage ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-300 dark:text-slate-600'}
                          title={item.hasStorage ? 'دارای انباری' : 'فاقد انباری'}
                        >
                          <Warehouse className="w-3.5 h-3.5" />
                        </span>
                      )}
                      {item.relativeTime && (
                        <span className="text-[10px] text-slate-400 mr-1">{item.relativeTime}</span>
                      )}
                    </div>
                  </div>

                  {/* Opposite end: Delete button (>= 40x40px and visually separated) */}
                  {onDeleteItem && (!canDeleteItem || canDeleteItem(item)) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteItem(item);
                      }}
                      className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 bg-slate-100/80 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl transition-colors cursor-pointer shrink-0"
                      title="حذف ملک"
                      aria-label="حذف ملک"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </>
              ) : (
                <>
                  {/* Amenities icons - only shown when explicitly present in data */}
                  <div className="flex items-center gap-2">
                    {item.hasParking !== undefined && (
                      <span
                        className={item.hasParking ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-300 dark:text-slate-600'}
                        title={item.hasParking ? 'دارای پارکینگ' : 'فاقد پارکینگ'}
                      >
                        <Car className="w-3.5 h-3.5" />
                      </span>
                    )}
                    {item.hasElevator !== undefined && (
                      <span
                        className={item.hasElevator ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-300 dark:text-slate-600'}
                        title={item.hasElevator ? 'دارای آسانسور' : 'فاقد آسانسور'}
                      >
                        <ArrowUpDown className="w-3.5 h-3.5" />
                      </span>
                    )}
                    {item.hasStorage !== undefined && (
                      <span
                        className={item.hasStorage ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-300 dark:text-slate-600'}
                        title={item.hasStorage ? 'دارای انباری' : 'فاقد انباری'}
                      >
                        <Warehouse className="w-3.5 h-3.5" />
                      </span>
                    )}
                    {item.relativeTime && (
                      <span className="text-[10px] text-slate-400 mr-1">{item.relativeTime}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {item.source !== 'excel' && onAddToExcel && (
                      <button
                        type="button"
                        onClick={() => onAddToExcel(item)}
                        className="flex items-center gap-1 px-2.5 py-1 text-2xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 active:scale-95 border border-emerald-200 dark:border-emerald-800/70 rounded-lg transition-all cursor-pointer shadow-2xs"
                        title="افزودن مستقیم این ملک به جدول اکسل من"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>+ اکسل</span>
                      </button>
                    )}
                    <div
                      onClick={() => onSelectItem(item)}
                      className="flex items-center gap-0.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 font-medium mr-1 cursor-pointer"
                    >
                      <span>جزئیات</span>
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
