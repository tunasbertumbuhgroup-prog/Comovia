import React, { useState } from 'react';
import { Menu, X, User } from 'lucide-react';
import type { PortalUser } from '../types/domain';
import { useLanguage } from '../i18n/LanguageContext';
import { LanguageSelector } from './LanguageSelector';
import { PWAInstallButton } from './PWAInstallButton';
import { ComoviaHeaderBrand } from './BrandMark';

interface Props {
  currentUser: PortalUser | null;
  onOpenLogin: () => void;
  onOpenPortal: () => void;
  onOpenWorkspace: () => void;
  onJumpToRfq: () => void;
}

export const PublicHeader: React.FC<Props> = ({
  currentUser,
  onOpenLogin,
  onOpenPortal,
  onOpenWorkspace,
  onJumpToRfq,
}) => {
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#0E1525]/10 bg-white">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Official COMOVIA® emblem & wordmark on crisp white */}
        <a
          href="#top"
          aria-label="COMOVIA® — Global Commodity Partner"
          className="inline-flex items-center whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C18B28]"
        >
          <ComoviaHeaderBrand showSubtitle />
        </a>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#334155]"
        >
          <a
            href="#commodities"
            className="whitespace-nowrap shrink-0 hover:text-[#7A1F33] transition-colors"
          >
            {t.nav.commodities}
          </a>
          <a
            href="#about"
            className="whitespace-nowrap shrink-0 hover:text-[#7A1F33] transition-colors"
          >
            {t.nav.about}
          </a>
          <a
            href="#trade-corridors"
            className="whitespace-nowrap shrink-0 hover:text-[#7A1F33] transition-colors"
          >
            {t.nav.tradeMap}
          </a>
          <button
            type="button"
            onClick={onOpenWorkspace}
            className="whitespace-nowrap shrink-0 hover:text-[#7A1F33] transition-colors"
          >
            {t.nav.workspace}
          </button>
        </nav>

        {/* Zone 3: Language + Login/Portal + Primary Order/RFQ CTA */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <LanguageSelector variant="light" />
          <button
            type="button"
            onClick={currentUser ? onOpenPortal : onOpenLogin}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[#0E1525]/15 px-3 py-2 text-xs font-semibold text-[#0B1220] whitespace-nowrap shrink-0 hover:border-[#7A1F33] hover:text-[#7A1F33] transition-colors"
          >
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{currentUser ? 'Portal Saya' : 'Masuk'}</span>
          </button>
          <button
            type="button"
            onClick={onJumpToRfq}
            className="rounded-sm bg-[#7A1F33] px-4 py-2 text-xs font-semibold text-[#F8F8F6] whitespace-nowrap shrink-0 hover:bg-[#932A41] transition-colors"
          >
            {t.nav.requestQuote}
          </button>
        </div>

        {/* Mobile Menu Trigger */}
        <div className="flex md:hidden items-center gap-2 shrink-0">
          <LanguageSelector variant="light" />
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-[#0E1525]/15 text-[#0E1525]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#0E1525]/10 bg-white px-4 py-4 md:hidden shadow-lg">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            <a
              href="#commodities"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-sm px-3 py-2.5 text-sm font-medium text-[#0E1525] hover:bg-[#F5F6F8]"
            >
              {t.nav.commodities}
            </a>
            <a
              href="#about"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-sm px-3 py-2.5 text-sm font-medium text-[#0E1525] hover:bg-[#F5F6F8]"
            >
              {t.nav.about}
            </a>
            <a
              href="#trade-corridors"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-sm px-3 py-2.5 text-sm font-medium text-[#0E1525] hover:bg-[#F5F6F8]"
            >
              {t.nav.tradeMap}
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenWorkspace();
              }}
              className="rounded-sm px-3 py-2.5 text-left text-sm font-medium text-[#7A1F33] hover:bg-[#F5F6F8]"
            >
              {t.nav.workspace}
            </button>
          </nav>
          <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[#0E1525]/10 pt-4">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (currentUser) onOpenPortal();
                else onOpenLogin();
              }}
              className="flex-1 rounded-sm border border-[#0E1525]/20 px-4 py-2.5 text-xs font-semibold text-[#0B1220]"
            >
              {currentUser ? 'Portal Saya' : 'Masuk / Daftar'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onJumpToRfq();
              }}
              className="flex-1 rounded-sm bg-[#7A1F33] px-4 py-2.5 text-xs font-semibold text-[#F8F8F6]"
            >
              {t.nav.requestQuote}
            </button>
            <PWAInstallButton label={t.workspace.installApp} variant="light" />
          </div>
        </div>
      )}
    </header>
  );
};
