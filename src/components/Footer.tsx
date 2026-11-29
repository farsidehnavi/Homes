import React from 'react';
import {
  Phone,
  Smartphone,
  MapPin,
  Mail,
  Clock,
  Instagram,
  Send,
  MessageCircle,
  Share2,
} from 'lucide-react';

export const Footer: React.FC = () => {
  const socialPlatforms = [
    {
      id: 'instagram',
      label: 'اینستاگرام',
      handle: '@najafabad_amlak',
      icon: Instagram,
      colorClass:
        'hover:border-pink-400/60 hover:bg-pink-50 dark:hover:bg-pink-950/30 hover:text-pink-700 dark:hover:text-pink-300',
    },
    {
      id: 'telegram',
      label: 'تلگرام',
      handle: '@najafabad_amlak_ch',
      icon: Send,
      colorClass:
        'hover:border-sky-400/60 hover:bg-sky-50 dark:hover:bg-sky-950/30 hover:text-sky-700 dark:hover:text-sky-300',
    },
    {
      id: 'whatsapp',
      label: 'واتساپ',
      handle: '۰۹۱۳-۱۲۳-۴۵۶۷',
      icon: MessageCircle,
      colorClass:
        'hover:border-emerald-400/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 hover:text-emerald-700 dark:hover:text-emerald-300',
    },
    {
      id: 'eitaa',
      label: 'ایتا',
      handle: '@najafabad_amlak',
      icon: Share2,
      colorClass:
        'hover:border-amber-400/60 hover:bg-amber-50 dark:hover:bg-amber-950/30 hover:text-amber-700 dark:hover:text-amber-300',
    },
  ];

  return (
    <footer className="mt-auto border-t border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 text-slate-700 dark:text-slate-300 font-['Vazirmatn',sans-serif] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 sm:pb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand & Sample Office Address */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#FAF7F0] dark:bg-[#0F1A30] border border-[#B8924A]/35 dark:border-[#C9A45C]/40 shadow-xs shrink-0 flex items-center justify-center">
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
                <h2 className="text-sm font-black text-slate-900 dark:text-slate-100">
                  املاک نجف‌آباد
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  سامانه مدیریت فایل‌های اکسل و رصد آگهی‌های دیوار
                </p>
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 pt-1">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>نجف‌آباد، خیابان شریعتی، نبش کوچه نمونه، پلاک ۱۲ (آدرس نمونه)</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>شنبه تا پنج‌شنبه: ۹:۰۰ تا ۱۳:۳۰ و ۱۶:۳۰ تا ۲۰:۳۰</span>
              </div>
            </div>
          </div>

          {/* Sample Contact Details */}
          <div className="space-y-3">
            <h3 className="text-xs font-black text-slate-900 dark:text-slate-100">
              راه‌های ارتباطی (نمونه)
            </h3>
            <ul className="space-y-2.5 text-xs">
              <li>
                <a
                  href="tel:03142612345"
                  className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                    <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  </span>
                  <span>تلفن دفتر:</span>
                  <span dir="ltr" className="font-bold text-slate-800 dark:text-slate-100">
                    ۰۳۱-۴۲۶۱۲۳۴۵
                  </span>
                </a>
              </li>
              <li>
                <a
                  href="tel:09131234567"
                  className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                    <Smartphone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  </span>
                  <span>همراه مشاور:</span>
                  <span dir="ltr" className="font-bold text-slate-800 dark:text-slate-100">
                    ۰۹۱۳-۱۲۳-۴۵۶۷
                  </span>
                </a>
              </li>
              <li>
                <a
                  href="mailto:info@najafabad-amlak.example"
                  className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                    <Mail className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  </span>
                  <span dir="ltr" className="font-medium">
                    info@najafabad-amlak.example
                  </span>
                </a>
              </li>
            </ul>
          </div>

          {/* Sample Social Media Links */}
          <div className="space-y-3">
            <h3 className="text-xs font-black text-slate-900 dark:text-slate-100">
              شبکه‌های اجتماعی (نمونه)
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {socialPlatforms.map((platform) => {
                const IconComponent = platform.icon;
                return (
                  <a
                    key={platform.id}
                    href={`#${platform.id}`}
                    onClick={(e) => e.preventDefault()}
                    aria-label={`${platform.label} (${platform.handle})`}
                    className={`flex items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 transition-all ${platform.colorClass}`}
                  >
                    <IconComponent className="w-4 h-4 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold leading-tight">{platform.label}</div>
                      <div dir="ltr" className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {platform.handle}
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-6 pt-4 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span>© ۱۴۰۵ املاک نجف‌آباد • تمامی حقوق محفوظ است.</span>
          <span className="text-[10px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700">
            شماره تماس و حساب‌های اجتماعی به‌عنوان نمونه (Placeholder) قرار داده شده‌اند
          </span>
        </div>
      </div>
    </footer>
  );
};
