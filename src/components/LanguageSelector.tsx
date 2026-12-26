import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Globe, Search, Check, ChevronDown } from 'lucide-react';
import {
  ANCHOR_LANGUAGES,
  MOTHER_TONGUE_BRIDGES,
  type LanguageOption,
} from '../i18n/resolver';
import { useLanguage } from '../i18n/LanguageContext';

interface Props {
  variant?: 'dark' | 'light';
}

export const LanguageSelector: React.FC<Props> = ({ variant = 'dark' }) => {
  const { activeLanguage, selectLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const filteredAnchors = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ANCHOR_LANGUAGES;
    return ANCHOR_LANGUAGES.filter(
      (l) =>
        l.label.toLowerCase().includes(q) ||
        l.nativeLabel.toLowerCase().includes(q) ||
        l.region.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [query]);

  const filteredBridges = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MOTHER_TONGUE_BRIDGES;
    return MOTHER_TONGUE_BRIDGES.filter(
      (l) =>
        l.label.toLowerCase().includes(q) ||
        l.nativeLabel.toLowerCase().includes(q) ||
        l.region.toLowerCase().includes(q) ||
        l.baseCode.toLowerCase().includes(q) ||
        (l.bridgeNote ?? '').toLowerCase().includes(q)
    );
  }, [query]);

  const handlePick = (opt: LanguageOption) => {
    selectLanguage(opt.code);
    setOpen(false);
    setQuery('');
  };

  const buttonClass =
    variant === 'dark'
      ? 'border-white/20 text-[#F8F8F6] hover:border-[#C5A25D]/60'
      : 'border-[#0E1525]/15 text-[#0E1525] hover:border-[#7A1F33]/50';

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Select language (current: ${activeLanguage.nativeLabel})`}
        className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${buttonClass}`}
      >
        <Globe className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
        <span className="uppercase">{activeLanguage.baseCode}</span>
        <ChevronDown className="h-3 w-3 opacity-70" aria-hidden="true" />
      </button>

      {open && (
        <div
          className="absolute right-0 top-full z-50 mt-2 w-[310px] sm:w-[340px] rounded-sm border border-[#0E1525]/15 bg-white text-[#0E1525] shadow-2xl"
          role="dialog"
          aria-label="Global Language and Mother-Tongue Selector"
        >
          <div className="border-b border-[#0E1525]/10 p-3">
            <label htmlFor="lang-search" className="sr-only">
              Search language or mother tongue
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="lang-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Melayu, Jawa, Sunda, Arabic..."
                className="w-full rounded-sm border border-[#0E1525]/15 bg-[#F8F8F6] py-1.5 pl-8 pr-3 text-xs text-[#0E1525] placeholder:text-[#64748B] focus:border-[#B89348] focus:outline-none"
              />
            </div>
            {activeLanguage.isRegionalBridge && activeLanguage.bridgeNote && (
              <p className="mt-2 text-[11px] text-[#7A1F33]">
                {activeLanguage.nativeLabel}: {activeLanguage.bridgeNote}
              </p>
            )}
          </div>

          <div className="clean-scroll max-h-72 overflow-y-auto p-2">
            {filteredAnchors.length > 0 && (
              <div>
                <p className="px-2 py-1 text-[11px] font-medium text-[#64748B]">
                  Primary Trade Languages
                </p>
                {filteredAnchors.map((opt) => {
                  const isActive = activeLanguage.code === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => handlePick(opt)}
                      className={`flex w-full items-center justify-between rounded-sm px-2.5 py-2 text-left text-xs transition-colors ${
                        isActive
                          ? 'bg-[#0B1220] text-[#F8F8F6]'
                          : 'text-[#0E1525] hover:bg-[#F1F2F4]'
                      }`}
                    >
                      <span className="min-w-0 truncate">
                        <span className="font-medium">{opt.nativeLabel}</span>
                        <span
                          className={`ml-1.5 ${
                            isActive ? 'text-[#DAC088]' : 'text-[#64748B]'
                          }`}
                        >
                          · {opt.label}
                        </span>
                      </span>
                      {isActive && <Check className="h-3.5 w-3.5 shrink-0 text-[#C5A25D]" />}
                    </button>
                  );
                })}
              </div>
            )}

            {filteredBridges.length > 0 && (
              <div className="mt-2 border-t border-[#0E1525]/10 pt-2">
                <p className="px-2 py-1 text-[11px] font-medium text-[#64748B]">
                  Mother Tongues & Regional Dialects
                </p>
                {filteredBridges.map((opt) => {
                  const isActive = activeLanguage.code === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => handlePick(opt)}
                      className={`flex w-full flex-col rounded-sm px-2.5 py-2 text-left text-xs transition-colors ${
                        isActive
                          ? 'bg-[#7A1F33]/10 text-[#0E1525]'
                          : 'text-[#0E1525] hover:bg-[#F1F2F4]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="truncate font-medium">
                          {opt.nativeLabel}{' '}
                          <span className="font-normal text-[#64748B]">({opt.label})</span>
                        </span>
                        <span className="shrink-0 font-mono text-[10px] uppercase text-[#7A1F33]">
                          → {opt.baseCode}
                        </span>
                      </div>
                      <span className="mt-0.5 text-[11px] text-[#64748B]">{opt.region}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {filteredAnchors.length === 0 && filteredBridges.length === 0 && (
              <p className="px-3 py-6 text-center text-xs text-[#64748B]">
                No matching language found. Selecting English or Bahasa Indonesia works worldwide.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
