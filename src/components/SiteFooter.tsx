import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Phone } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  buildTelUrl,
  buildWhatsAppUrl,
  COMOVIA_ADMIN_PHONE_DISPLAY,
  COMOVIA_ADMIN_WHATSAPP,
} from '../utils/catalogPricing';
import { ComoviaFullLogo, TbgFullLogo } from './BrandMark';
import { LanguageSelector } from './LanguageSelector';
import { PWAInstallButton } from './PWAInstallButton';

interface SiteFooterProps {
  onOpenPortal: () => void;
  onOpenWorkspace: () => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  onOpenPortal,
  onOpenWorkspace,
}) => {
  const { t } = useLanguage();
  const waHref = buildWhatsAppUrl(
    COMOVIA_ADMIN_WHATSAPP,
    'Halo Admin COMOVIA® (PT TUNAS BERTUMBUH GROUP), saya ingin berdiskusi terkait pengadaan atau kemitraan.'
  );
  const telHref = buildTelUrl(COMOVIA_ADMIN_WHATSAPP);

  return (
    <footer className="border-t border-[#E5E2DC] bg-[#F4F2ED] text-[#1C1C1E]">
      <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          {/* Brand Attribution & Corporate Lockup */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-5">
              <ComoviaFullLogo className="h-14 sm:h-16 w-auto" />
              <span className="h-10 w-px bg-[#E5E2DC]" aria-hidden="true" />
              <TbgFullLogo className="h-14 sm:h-16 w-auto" />
            </div>
            <p className="mt-6 text-xs font-semibold tracking-wide text-[#1C1C1E]">
              COMOVIA — A brand of PT TUNAS BERTUMBUH GROUP
            </p>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#5A5A60]">
              Connecting Indonesian agricultural origins, food lines, and raw materials with disciplined global commercial coordination.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs">
              {telHref && (
                <a
                  href={telHref}
                  className="inline-flex items-center gap-1.5 font-medium text-[#1C1C1E] hover:text-[#6B1D2F] transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-[#6B1D2F]" aria-hidden="true" />
                  <span>Call {COMOVIA_ADMIN_PHONE_DISPLAY}</span>
                </a>
              )}
              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-[#6B1D2F] hover:text-[#521422] transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>WhatsApp Business</span>
                </a>
              )}
            </div>
          </div>

          {/* Primary Navigation Mirror */}
          <div className="md:col-span-3">
            <p className="text-xs font-semibold tracking-wide text-[#1C1C1E]">Architecture</p>
            <ul className="mt-4 space-y-2.5 text-xs text-[#5A5A60]">
              <li>
                <Link to="/" className="hover:text-[#1C1C1E] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/commodities" className="hover:text-[#1C1C1E] transition-colors">
                  Commodities Portfolio
                </Link>
              </li>
              <li>
                <Link to="/quality" className="hover:text-[#1C1C1E] transition-colors">
                  Quality &amp; Standards
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#1C1C1E] transition-colors">
                  About PT Tunas Bertumbuh Group
                </Link>
              </li>
              <li>
                <Link to="/contact" className="font-medium text-[#6B1D2F] hover:text-[#521422] transition-colors">
                  Contact &amp; RFQ Desk
                </Link>
              </li>
            </ul>
          </div>

          {/* Secondary Ecosystem Routes & Portal Utilities */}
          <div className="md:col-span-4">
            <p className="text-xs font-semibold tracking-wide text-[#1C1C1E]">Trade Network</p>
            <ul className="mt-4 space-y-2.5 text-xs text-[#5A5A60]">
              <li>
                <Link to="/business-model" className="hover:text-[#1C1C1E] transition-colors">
                  Business Model
                </Link>
              </li>
              <li>
                <Link to="/suppliers" className="hover:text-[#1C1C1E] transition-colors">
                  Suppliers &amp; Origin Partners
                </Link>
              </li>
              <li>
                <Link to="/buyers" className="hover:text-[#1C1C1E] transition-colors">
                  Buyers &amp; Importers
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenPortal}
                  className="hover:text-[#1C1C1E] transition-colors"
                >
                  Client &amp; Supplier Portal
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenWorkspace}
                  className="hover:text-[#1C1C1E] transition-colors"
                >
                  Internal Operations Workspace
                </button>
              </li>
            </ul>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <LanguageSelector variant="light" />
              <PWAInstallButton label={t.workspace.installApp} variant="light" />
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col justify-between gap-3 border-t border-[#E5E2DC] pt-6 text-[11px] text-[#5A5A60] sm:flex-row sm:items-center">
          <p>COMOVIA — A brand of PT TUNAS BERTUMBUH GROUP · Indonesia</p>
          <p>Human-governed specifications · Verifiable lot documentation prior to contract.</p>
        </div>
      </div>
    </footer>
  );
};
