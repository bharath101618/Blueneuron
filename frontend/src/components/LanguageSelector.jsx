import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, Globe, Info } from 'lucide-react';
import { getLanguageMeta, SUPPORTED_LANGUAGES } from '../locales/languages';

export default function LanguageSelector({
  compact = false,
  align = 'right',
  onLanguageChange,
}) {
  const { i18n, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const currentLang = getLanguageMeta(i18n.language);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSelect = (code) => {
    i18n.changeLanguage(code);
    localStorage.setItem('blueneuron_language', code);
    setOpen(false);
    if (typeof onLanguageChange === 'function') {
      onLanguageChange(code);
    }
  };

  const getBadgeStyle = (supportLevel) => {
    if (supportLevel === 'full') {
      return 'bg-aqua-50 text-aqua-700 border-aqua-200';
    }
    if (supportLevel === 'partial') {
      return 'bg-ocean-50 text-ocean-700 border-ocean-200';
    }
    return 'bg-slate-100 text-slate-600 border-slate-200';
  };

  const getBadgeText = (supportLevel) => {
    if (supportLevel === 'full') return t('language.fullSupport');
    if (supportLevel === 'partial') return t('language.partialSupport');
    return t('language.frameworkOnly');
  };

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('language.selectLanguage')}
        className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ocean-500"
      >
        <Globe className="w-4 h-4 text-ocean-600 shrink-0" />
        <span className="truncate max-w-[110px] sm:max-w-[140px]">
          {compact ? currentLang.nativeName : `${currentLang.nativeName}`}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute z-50 mt-2 w-72 sm:w-80 rounded-2xl bg-white border border-slate-200 shadow-xl py-2 max-h-96 overflow-y-auto ${
            align === 'left' ? 'left-0' : 'right-0'
          }`}
        >
          <div className="px-3.5 py-2 border-b border-slate-100">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {t('language.selectLanguage')}
            </p>
          </div>
          <div className="py-1">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const isSelected = lang.code === currentLang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(lang.code)}
                  className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                    isSelected
                      ? 'bg-ocean-50/90 text-ocean-900'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm">{lang.nativeName}</span>
                      <span className="text-xs text-slate-500">({lang.name})</span>
                    </div>
                    <span
                      className={`inline-block mt-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${getBadgeStyle(
                        lang.supportLevel
                      )}`}
                    >
                      {getBadgeText(lang.supportLevel)}
                    </span>
                  </div>
                  {isSelected && (
                    <Check className="w-4 h-4 text-ocean-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function LanguageSupportNotice({ className = '' }) {
  const { i18n, t } = useTranslation();
  const meta = getLanguageMeta(i18n.language);

  if (meta.supportLevel === 'full') return null;

  return (
    <div
      className={`rounded-xl border border-ocean-200 bg-ocean-50/80 px-4 py-2.5 text-xs sm:text-sm text-ocean-900 flex items-start gap-2.5 ${className}`}
    >
      <Info className="w-4 h-4 text-ocean-600 shrink-0 mt-0.5" />
      <p>
        <span className="font-semibold">
          {meta.nativeName} ({meta.name}):{' '}
        </span>
        {meta.supportLevel === 'partial'
          ? t('language.partialNotice')
          : t('language.frameworkNotice')}
      </p>
    </div>
  );
}
