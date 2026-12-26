import React, { Suspense, useMemo, useState } from 'react';
import {
  ArrowRight,
  Globe2,
  ShieldCheck,
  Layers,
  Calculator,
  Box,
  MessageCircle,
  Phone,
  ShoppingBag,
  FileText,
  Star,
  User,
  Building2,
  ChevronRight,
} from 'lucide-react';
import type {
  CommodityCategory,
  CommoditySpec,
  Incoterm,
  MarketDivision,
  PortalAudience,
  PortalUser,
  PublishedCatalogItem,
  RfqRecord,
} from '../types/domain';
import { HERO_LOGISTICS_IMAGE } from '../data/seedData';
import { useLanguage } from '../i18n/LanguageContext';
import { getWorkspaceText } from '../i18n/workspaceText';
import {
  buildTelUrl,
  buildWhatsAppUrl,
  COMOVIA_ADMIN_PHONE_DISPLAY,
  COMOVIA_ADMIN_WHATSAPP,
  formatMoney,
  getStockCopy,
} from '../utils/catalogPricing';
import { PublicHeader } from './PublicHeader';
import { CommodityImage } from './CommodityImage';
import { ProductDetailModal } from './ProductDetailModal';
import { BuyerRfqForm } from './BuyerRfqForm';
import { TRADE_HUBS, TradeMap2DFallback, type TradeHub } from './TradeMap2DFallback';
import { PWAInstallButton } from './PWAInstallButton';
import { ComoviaFullLogo, TbgEmblemBadge, TbgFullLogo } from './BrandMark';
import type { OrderModalTarget } from './OrderModal';

const LazyTradeGlobe3D = React.lazy(() => import('./TradeGlobe3D'));

interface Props {
  commodities: CommoditySpec[];
  catalogItems: PublishedCatalogItem[];
  currentUser: PortalUser | null;
  onOpenLogin: (audience?: PortalAudience) => void;
  onOpenPortal: () => void;
  onOpenOrderModal: (target: OrderModalTarget) => void;
  onOpenWorkspace: (initialTab?: 'overview' | 'rfqs' | 'costing') => void;
  onOpenCostingForCommodity: (commodityId: string) => void;
  onSubmitRfq: (payload: {
    companyName: string;
    contactName: string;
    email: string;
    phone: string;
    country: string;
    commodityId: string;
    quantityMt: number;
    incoterm: Incoterm;
    destinationPort: string;
    targetDelivery: string;
    notes: string;
  }) => Promise<{ record: RfqRecord; offlineQueued: boolean }>;
}

const DIVISION_ORDER: Array<{ id: 'all' | MarketDivision; highlight?: boolean }> = [
  { id: 'commodities', highlight: true },
  { id: 'fmcg' },
  { id: 'tech' },
  { id: 'future' },
  { id: 'all' },
];

const CATEGORY_OPTIONS: Array<{ id: 'all' | CommodityCategory; label: string }> = [
  { id: 'all', label: 'All Commodities' },
  { id: 'coffee', label: 'Coffee' },
  { id: 'sweeteners', label: 'Coconut Sugar' },
  { id: 'oils', label: 'Oils (VCO)' },
  { id: 'biomass', label: 'Copra' },
  { id: 'industrial', label: 'Charcoal Briquette' },
];

export const PublicSite: React.FC<Props> = ({
  commodities,
  catalogItems,
  currentUser,
  onOpenLogin,
  onOpenPortal,
  onOpenOrderModal,
  onOpenWorkspace,
  onOpenCostingForCommodity,
  onSubmitRfq,
}) => {
  const { t, activeLanguage } = useLanguage();
  const wt = useMemo(() => getWorkspaceText(activeLanguage.baseCode), [activeLanguage.baseCode]);
  const [use3d, setUse3d] = useState(true);
  const [activeDivision, setActiveDivision] = useState<'all' | MarketDivision>('commodities');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CommodityCategory>('all');
  const [selectedSupplierCompany, setSelectedSupplierCompany] = useState<string>('all');
  const [selectedProductCategory, setSelectedProductCategory] = useState<string>('all');
  const [selectedCommodity, setSelectedCommodity] = useState<CommoditySpec | null>(null);
  const [rfqCommodityId, setRfqCommodityId] = useState<string | undefined>(undefined);
  const [activeHub, setActiveHub] = useState<TradeHub>(TRADE_HUBS[5]); // Rotterdam default highlight

  const divisionLabelMap: Record<'all' | MarketDivision, string> = {
    commodities: wt.publicMenu.divisionCommodities,
    fmcg: wt.publicMenu.divisionFmcg,
    tech: wt.publicMenu.divisionTech,
    future: wt.publicMenu.divisionFuture,
    all: wt.publicMenu.divisionAll,
  };

  const filteredCommodities = useMemo(() => {
    if (categoryFilter === 'all') return commodities;
    return commodities.filter((c) => c.category === categoryFilter);
  }, [commodities, categoryFilter]);

  // Hierarchical drill-down options for FMCG (Supplier Company -> Product Category -> Products)
  const fmcgPublishedItems = useMemo(
    () => catalogItems.filter((item) => item.publishedToPublic && item.division === 'fmcg'),
    [catalogItems]
  );

  const fmcgSuppliers = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of fmcgPublishedItems) {
      const comp = (item.supplierCompany || item.originOrVendor || 'Mitra COMOVIA').trim();
      counts.set(comp, (counts.get(comp) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [fmcgPublishedItems]);

  const fmcgCategoriesForSupplier = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of fmcgPublishedItems) {
      const comp = (item.supplierCompany || item.originOrVendor || 'Mitra COMOVIA').trim();
      if (selectedSupplierCompany !== 'all' && comp !== selectedSupplierCompany) continue;
      const cat = (item.productCategory || item.categoryLabel || 'Produk Umum').trim();
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [fmcgPublishedItems, selectedSupplierCompany]);

  const publicCatalogItems = useMemo(() => {
    return catalogItems.filter((item) => {
      if (!item.publishedToPublic) return false;
      if (activeDivision !== 'all' && item.division !== activeDivision) return false;
      if (activeDivision === 'fmcg') {
        const comp = (item.supplierCompany || item.originOrVendor || 'Mitra COMOVIA').trim();
        const cat = (item.productCategory || item.categoryLabel || 'Produk Umum').trim();
        if (selectedSupplierCompany !== 'all' && comp !== selectedSupplierCompany) return false;
        if (selectedProductCategory !== 'all' && cat !== selectedProductCategory) return false;
      }
      return true;
    });
  }, [catalogItems, activeDivision, selectedSupplierCompany, selectedProductCategory]);

  const waAdminHref = buildWhatsAppUrl(
    COMOVIA_ADMIN_WHATSAPP,
    'Halo Admin COMOVIA® (PT. Tunas Bertumbuh Group), saya ingin bertanya terkait produk, sampel, atau pemesanan.'
  );
  const telAdminHref = buildTelUrl(COMOVIA_ADMIN_WHATSAPP);

  const jumpToRfq = (commodityId?: string) => {
    if (commodityId) setRfqCommodityId(commodityId);
    const el = document.getElementById('rfq-section');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div id="top" className="min-h-screen overflow-x-clip bg-[#F8F8F6] pb-16 md:pb-0 text-[#0E1525]">
      <PublicHeader
        currentUser={currentUser}
        onOpenLogin={() => onOpenLogin('customer')}
        onOpenPortal={onOpenPortal}
        onOpenWorkspace={() => onOpenWorkspace('overview')}
        onJumpToRfq={() => jumpToRfq()}
      />

      {/* 1. CINEMATIC HERO WITH LAZY 3D GLOBAL TRADE GLOBE */}
      <section className="relative z-0 isolate overflow-hidden bg-[#0B1220] text-[#F8F8F6]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          {/* Editorial Value Proposition */}
          <div className="flex flex-col justify-center lg:col-span-6 lg:pr-6">
            <div className="inline-flex items-center gap-2.5">
              <TbgEmblemBadge className="h-7 w-7" />
              <p className="text-xs font-medium tracking-[0.12em] uppercase text-[#DAC088]">
                {t.hero.attribution}
              </p>
            </div>
            {activeLanguage.isRegionalBridge && activeLanguage.bridgeNote && (
              <p className="mt-2 text-xs text-[#CBD5E1]/90">
                {activeLanguage.nativeLabel} — {activeLanguage.bridgeNote}
              </p>
            )}
            <h1 className="mt-5 font-display text-[clamp(2.5rem,4.6vw,4.15rem)] font-semibold leading-[1.06] tracking-tight text-[#F8F8F6] [text-wrap:balance]">
              {t.hero.headline}
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#CBD5E1]">
              {t.hero.subheadline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => jumpToRfq()}
                className="inline-flex items-center gap-2 rounded-sm bg-[#7A1F33] px-6 py-3 text-xs font-semibold tracking-wide text-[#F8F8F6] hover:bg-[#932A41] transition-colors whitespace-nowrap"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span>{t.hero.primaryCta}</span>
              </button>
              <button
                type="button"
                onClick={() => (currentUser ? onOpenPortal() : onOpenLogin('customer'))}
                className="inline-flex items-center gap-2 rounded-sm border border-[#C5A25D]/55 px-5 py-3 text-xs font-semibold text-[#F8F8F6] hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <User className="h-3.5 w-3.5 text-[#DAC088]" aria-hidden="true" />
                <span>{currentUser ? 'Buka Portal Saya' : 'Masuk / Daftar Portal'}</span>
              </button>
            </div>
            {(waAdminHref || telAdminHref) && (
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium">
                {waAdminHref && (
                  <a
                    href={waAdminHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-[#DAC088] hover:text-white transition-colors"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>WA Bisnis: {COMOVIA_ADMIN_PHONE_DISPLAY} →</span>
                  </a>
                )}
                {telAdminHref && (
                  <a
                    href={telAdminHref}
                    className="inline-flex items-center gap-1.5 text-[#CBD5E1] hover:text-white transition-colors"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#DAC088]" aria-hidden="true" />
                    <span>Call {COMOVIA_ADMIN_PHONE_DISPLAY}</span>
                  </a>
                )}
              </div>
            )}

            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-white/10 pt-6 text-xs">
              <div>
                <p className="font-mono text-lg font-semibold text-[#F8F8F6] tabular-nums">5</p>
                <p className="mt-1 text-[#94A3B8]">Core Commodities</p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold text-[#F8F8F6] tabular-nums">10</p>
                <p className="mt-1 text-[#94A3B8]">Governed AI Agents</p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold text-[#F8F8F6] tabular-nums">4</p>
                <p className="mt-1 text-[#94A3B8]">Zero-SQL Workbooks</p>
              </div>
            </div>
          </div>

          {/* 3D Interactive Globe / 2D Fallback Toggle */}
          <div className="relative flex flex-col lg:col-span-6">
            <div className="relative h-[340px] sm:h-[420px] lg:h-[480px] w-full overflow-hidden rounded-sm border border-white/10 bg-[#09101C]">
              {use3d ? (
                <Suspense fallback={<TradeMap2DFallback activeHubId={activeHub.id} />}>
                  <LazyTradeGlobe3D activeHubId={activeHub.id} />
                </Suspense>
              ) : (
                <TradeMap2DFallback
                  activeHubId={activeHub.id}
                  onSelectHub={(h) => setActiveHub(h)}
                />
              )}

              {/* Bottom hairline bar inside hero frame (no backdrop-blur over WebGL) */}
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 border-t border-white/10 bg-[#070C16]/90 px-4 py-2.5 text-xs">
                <span className="truncate text-[#CBD5E1]">{t.hero.originLabel}</span>
                <div className="flex items-center gap-1 rounded-sm border border-white/15 p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setUse3d(true)}
                    className={`rounded-sm px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      use3d ? 'bg-[#C5A25D] text-[#0B1220]' : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    {t.hero.toggle3d}
                  </button>
                  <button
                    type="button"
                    onClick={() => setUse3d(false)}
                    className={`rounded-sm px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      !use3d ? 'bg-[#C5A25D] text-[#0B1220]' : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    {t.hero.toggle2d}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. MULTI-DIVISION MARKETED PORTFOLIO (Core Focus + FMCG + Tech + Future + Auto-Published) */}
      <section id="commodities" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-[#0E1525]/10 pb-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#7A1F33]">
              01. Multi-Division Portfolio · Fokus Utama Komoditas
            </p>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl font-semibold text-[#0B1220] tracking-tight">
              {t.sections.catalogTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              Kami memasarkan lini komoditas ekspor unggulan sebagai fokus rekomendasi utama, dilengkapi
              produk jadi FMCG, solusi teknologi perdagangan, dan lini ekspansi masa depan.
            </p>
          </div>
        </div>

        {/* Division Selector Bar */}
        <div
          className="mt-6 flex flex-wrap items-center gap-2 border-b border-[#0E1525]/10 pb-5"
          role="tablist"
          aria-label="Pilih divisi produk yang dipasarkan"
        >
          {DIVISION_ORDER.map((tab) => {
            const active = activeDivision === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveDivision(tab.id);
                  if (tab.id !== 'fmcg') {
                    setSelectedSupplierCompany('all');
                    setSelectedProductCategory('all');
                  }
                }}
                className={`rounded-sm px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? tab.highlight
                      ? 'bg-[#7A1F33] text-[#F8F8F6]'
                      : 'bg-[#0B1220] text-[#F8F8F6]'
                    : tab.highlight
                      ? 'border border-[#C5A25D]/60 bg-[#FAF8F4] text-[#0B1220] hover:border-[#7A1F33]'
                      : 'border border-[#0E1525]/12 bg-white text-[#475569] hover:text-[#0B1220]'
                }`}
              >
                {divisionLabelMap[tab.id]}
              </button>
            );
          })}
        </div>

        {/* Hierarchical FMCG Drill-Down Sub-Menu: Company/Supplier > Product Category > Products */}
        {activeDivision === 'fmcg' && fmcgSuppliers.length > 0 && (
          <div className="mt-6 space-y-4 rounded-sm border border-[#0E1525]/12 bg-white p-5">
            {/* Breadcrumb */}
            <nav
              aria-label="Navigasi hierarki FMCG"
              className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]"
            >
              <span className="font-semibold text-[#0B1220]">{wt.publicMenu.divisionFmcg}</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span className={selectedSupplierCompany !== 'all' ? 'font-semibold text-[#7A1F33]' : ''}>
                {selectedSupplierCompany === 'all'
                  ? wt.publicMenu.allSuppliers
                  : selectedSupplierCompany}
              </span>
              {selectedProductCategory !== 'all' && (
                <>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="font-semibold text-[#0B1220]">{selectedProductCategory}</span>
                </>
              )}
            </nav>

            {/* Tier 1: Supplier / Company */}
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                <Building2 className="h-3.5 w-3.5 text-[#7A1F33]" aria-hidden="true" />
                <span>{wt.publicMenu.supplierLabel}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSupplierCompany('all');
                    setSelectedProductCategory('all');
                  }}
                  className={`rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedSupplierCompany === 'all'
                      ? 'bg-[#7A1F33] text-white'
                      : 'border border-[#0E1525]/15 bg-[#FAF9F6] text-[#334155] hover:border-[#7A1F33]'
                  }`}
                >
                  {wt.publicMenu.allSuppliers} ({fmcgPublishedItems.length})
                </button>
                {fmcgSuppliers.map((sup) => {
                  const active = selectedSupplierCompany === sup.name;
                  return (
                    <button
                      key={sup.name}
                      type="button"
                      onClick={() => {
                        setSelectedSupplierCompany(sup.name);
                        setSelectedProductCategory('all');
                      }}
                      className={`rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#7A1F33] text-white'
                          : 'border border-[#0E1525]/15 bg-[#FAF9F6] text-[#334155] hover:border-[#7A1F33]'
                      }`}
                    >
                      {sup.name} ({sup.count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tier 2: Product Category inside selected Supplier */}
            {fmcgCategoriesForSupplier.length > 0 && (
              <div className="border-t border-[#0E1525]/10 pt-3.5">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                  {wt.publicMenu.categoryLabel}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedProductCategory('all')}
                    className={`rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
                      selectedProductCategory === 'all'
                        ? 'bg-[#0B1220] text-[#F8F8F6]'
                        : 'bg-[#F1F2F4] text-[#334155] hover:bg-[#E2E8F0]'
                    }`}
                  >
                    {wt.publicMenu.allCategories}
                  </button>
                  {fmcgCategoriesForSupplier.map((cat) => {
                    const active = selectedProductCategory === cat.name;
                    return (
                      <button
                        key={cat.name}
                        type="button"
                        onClick={() => setSelectedProductCategory(cat.name)}
                        className={`rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#0B1220] text-[#F8F8F6]'
                            : 'bg-[#F1F2F4] text-[#334155] hover:bg-[#E2E8F0]'
                        }`}
                      >
                        {cat.name} ({cat.count})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Core Commodities Section (shown when Commodities or All) */}
        {(activeDivision === 'commodities' || activeDivision === 'all') && (
          <div className="mt-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#7A1F33]">
                <Star className="h-3.5 w-3.5 fill-[#C5A25D] text-[#C5A25D]" aria-hidden="true" />
                <span>Rekomendasi Utama · Fokus Inti COMOVIA®</span>
              </div>
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="tablist"
                aria-label="Filter commodities by category"
              >
                {CATEGORY_OPTIONS.map((opt) => {
                  const active = categoryFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCategoryFilter(opt.id)}
                      className={`rounded-sm px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[#0B1220] text-[#F8F8F6]'
                          : 'bg-transparent text-[#475569] hover:bg-[#0E1525]/5 hover:text-[#0E1525]'
                      }`}
                    >
                      {opt.id === 'all' ? t.sections.allCommodities : opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
              {filteredCommodities.map((item, idx) => (
                <article
                  key={item.id}
                  className={`group flex flex-col overflow-hidden rounded-sm border border-[#0E1525]/12 bg-white transition-colors hover:border-[#B89348]/70 ${
                    idx === 0 && categoryFilter === 'all' ? 'lg:col-span-2' : ''
                  }`}
                >
                  <div
                    className={`overflow-hidden bg-[#0E1525] ${
                      idx === 0 && categoryFilter === 'all' ? 'aspect-[16/8]' : 'aspect-[4/3]'
                    }`}
                  >
                    <CommodityImage
                      src={item.imageUrl}
                      alt={item.name}
                      title={item.shortName}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p className="text-xs text-[#64748B]">
                        <span className="font-mono">{item.hsCodeReference.split('/')[0].trim()}</span>{' '}
                        <span aria-hidden="true">·</span> {item.origin.split(',')[0]}{' '}
                        <span aria-hidden="true">·</span> MOQ {item.moqMt} MT
                      </p>
                      <h3 className="mt-2 font-display text-2xl font-semibold text-[#0B1220]">
                        {item.name}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#475569]">{item.summary}</p>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#0E1525]/10 pt-4">
                      <button
                        type="button"
                        onClick={() => setSelectedCommodity(item)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1220] hover:text-[#7A1F33] transition-colors"
                      >
                        <span>{t.sections.viewSpecs}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenOrderModal({
                              productId: item.id,
                              productName: item.name,
                              division: 'commodities',
                              unit: 'MT',
                              publicPrice: null,
                              currency: 'USD',
                              stockStatus: 'in_stock',
                            })
                          }
                          className="rounded-sm bg-[#7A1F33] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#932A41]"
                        >
                          Pesan
                        </button>
                        <button
                          type="button"
                          onClick={() => jumpToRfq(item.id)}
                          className="text-xs font-medium text-[#7A1F33] underline decoration-[#7A1F33]/35 underline-offset-4 hover:decoration-[#7A1F33]"
                        >
                          RFQ
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* FMCG, Tech, Future Roadmap & Auto-Published Supplier Catalog Items */}
        {publicCatalogItems.length > 0 && (
          <div className="mt-12">
            {activeDivision === 'all' && (
              <h3 className="mb-5 font-display text-3xl font-semibold text-[#0B1220]">
                Produk Jadi FMCG, Solusi Digital & Katalog Mitra
              </h3>
            )}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {publicCatalogItems.map((item) => {
                const sc = getStockCopy(item.stockStatus);
                const isOos = item.stockStatus === 'out_of_stock';
                return (
                  <article
                    key={item.recordId}
                    className="flex flex-col overflow-hidden rounded-sm border border-[#0E1525]/12 bg-white transition-colors hover:border-[#B89348]/70"
                  >
                    {item.imageUrl ? (
                      <div className="relative aspect-[4/3] overflow-hidden bg-[#F5F6F8]">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                        />
                        {item.supplierCompany && (
                          <span className="absolute left-3 top-3 rounded-sm bg-[#0B1220]/85 px-2 py-0.5 text-[10px] font-medium text-[#DAC088] backdrop-blur-sm">
                            {item.supplierCompany}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex aspect-[4/3] items-center justify-center bg-[#0B1220] px-6 text-center text-[#DAC088]">
                        <div>
                          <FileText className="mx-auto h-7 w-7 opacity-80" aria-hidden="true" />
                          <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.1em]">
                            {item.productCategory || item.categoryLabel}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-medium text-[#64748B] truncate">
                            {item.productCategory || item.categoryLabel}
                          </span>
                          <span
                            className={`font-semibold shrink-0 ${
                              isOos
                                ? 'text-[#7A1F33]'
                                : item.stockStatus === 'low_stock'
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                            }`}
                          >
                            {sc.labelId}
                          </span>
                        </div>

                        <h3 className="mt-2 font-display text-2xl font-semibold text-[#0B1220]">
                          {item.name}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                          {item.summary}
                        </p>

                        {item.specifications && item.specifications.length > 0 && (
                          <ul className="mt-3 space-y-1 border-t border-[#0E1525]/8 pt-2.5 text-[11px] text-[#334155]">
                            {item.specifications.slice(0, 3).map((spec, sIdx) => (
                              <li key={sIdx} className="flex items-start gap-1.5">
                                <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-[#C5A25D]" />
                                <span>{spec}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        <div className="mt-4 border-t border-[#0E1525]/10 pt-3">
                          {item.publicPrice > 0 ? (
                            <p className="font-mono text-base font-bold text-[#0B1220] tabular-nums">
                              {formatMoney(item.publicPrice, item.currency)}{' '}
                              <span className="text-xs font-normal text-[#64748B]">
                                / {item.unit}
                              </span>
                            </p>
                          ) : (
                            <p className="text-xs font-semibold text-[#0B1220]">
                              Harga & Ketersediaan via Admin
                            </p>
                          )}
                          <p className="mt-0.5 text-[11px] text-[#64748B]">{item.moqLabel}</p>
                        </div>

                        {isOos && (
                          <p className="mt-3 rounded-sm border border-[#7A1F33]/20 bg-[#7A1F33]/5 px-3 py-2 text-[11px] leading-relaxed text-[#7A1F33]">
                            {sc.detailId}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenOrderModal({
                              productId: item.recordId,
                              productName: item.name,
                              division: item.division,
                              unit: item.unit,
                              publicPrice: item.publicPrice > 0 ? item.publicPrice : null,
                              currency: item.currency,
                              stockStatus: item.stockStatus,
                            })
                          }
                          className={`flex-1 rounded-sm px-3.5 py-2 text-xs font-semibold text-white transition-colors ${
                            isOos
                              ? 'bg-[#0B1220] hover:bg-[#1E293B]'
                              : 'bg-[#7A1F33] hover:bg-[#932A41]'
                          }`}
                        >
                          {sc.ctaId}
                        </button>
                        {item.pdfAssetUrl && (
                          <a
                            href={item.pdfAssetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-sm border border-[#0E1525]/20 px-3 py-2 text-[11px] font-semibold text-[#0B1220] hover:bg-[#F5F6F8]"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>PDF</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 2B. MARKETING CALL-TO-ACTION STRIP (Buyers & External Suppliers) */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 overflow-hidden rounded-sm border border-[#0E1525]/12 md:grid-cols-2">
          <div className="flex flex-col justify-between bg-[#0B1220] p-8 text-[#F8F8F6] sm:p-10">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#DAC088]">
                Untuk Pembeli & Importir (B2B / B2C)
              </p>
              <h3 className="mt-2 font-display text-3xl font-semibold">
                Siap memesan komoditas atau produk jadi?
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
                Tim komersial kami siap menyiapkan penawaran resmi EXW/FOB/CIF, sampel kualitas, dan
                koordinasi pengiriman.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => jumpToRfq()}
                className="rounded-sm bg-[#C5A25D] px-5 py-2.5 text-xs font-semibold text-[#0B1220] hover:bg-[#DAC088]"
              >
                Buat Pesanan / RFQ
              </button>
              {waAdminHref && (
                <a
                  href={waAdminHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-sm border border-white/25 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Chat WA Admin</span>
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between bg-[#7A1F33] p-8 text-[#F8F8F6] sm:p-10">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FDE68A]">
                Untuk Supplier & Mitra Eksternal
              </p>
              <h3 className="mt-2 font-display text-3xl font-semibold">
                Tawarkan produk & katalog Anda ke pasar global.
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-white/85">
                Daftarkan perusahaan Anda sebagai mitra resmi PT. Tunas Bertumbuh Group / COMOVIA®
                untuk integrasi katalog gambar atau PDF vektor ke jaringan pembeli kami.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onOpenLogin('external')}
                className="rounded-sm bg-white px-5 py-2.5 text-xs font-semibold text-[#7A1F33] hover:bg-[#FAF8F4]"
              >
                Daftar / Masuk Mitra Eksternal
              </button>
              <button
                type="button"
                onClick={() => onOpenLogin('customer')}
                className="rounded-sm border border-white/35 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
              >
                Akun Pelanggan
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. ABOUT & GOVERNANCE ARCHITECTURE */}
      <section id="about" className="border-y border-[#0E1525]/10 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-10 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] overflow-hidden rounded-sm bg-[#0B1220]">
              <CommodityImage
                src={HERO_LOGISTICS_IMAGE}
                alt="International maritime container terminal at twilight"
                title="COMOVIA Maritime Logistics"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="flex flex-col justify-center lg:col-span-6 lg:pl-4">
            <p className="text-xs font-medium text-[#7A1F33]">02. Institutional Standard</p>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl font-semibold text-[#0B1220] leading-tight">
              {t.sections.aboutTitle}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#334155]">
              {t.sections.aboutBody}
            </p>

            {/* Official Corporate Brand Lockup */}
            <div className="mt-7 flex flex-wrap items-center justify-center sm:justify-start gap-8 rounded-sm border border-[#0E1525]/10 bg-white px-6 py-5">
              <ComoviaFullLogo className="h-24 sm:h-28 w-auto" />
              <div className="hidden sm:block h-20 w-px bg-[#C5A25D]/40" aria-hidden="true" />
              <TbgFullLogo className="h-24 sm:h-28 w-auto" />
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[#0E1525]/10 pt-8 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <Layers className="mt-0.5 h-5 w-5 shrink-0 text-[#9B7B3A]" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-[#0B1220]">Zero-SQL Foundation</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                    Four separated Google Sheets workbooks orchestrated by server-side Apps Script adapters.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Calculator className="mt-0.5 h-5 w-5 shrink-0 text-[#9B7B3A]" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-[#0B1220]">Deterministic Costing</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                    EXW, FOB, and CIF engines that flag missing costs instead of inventing financial assumptions.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#9B7B3A]" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-[#0B1220]">Mandatory Human Gates</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                    AI prepares research and drafts; human executives sign prices, HS codes, and contracts.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Box className="mt-0.5 h-5 w-5 shrink-0 text-[#9B7B3A]" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-[#0B1220]">Offline-Ready PWA</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                    Lightweight build tuned for mid-range Android devices with IndexedDB draft recovery.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. GLOBAL TRADE CORRIDORS */}
      <section id="trade-corridors" className="bg-[#0B1220] text-[#F8F8F6]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-8 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#DAC088]">03. Logistics Network</p>
              <h2 className="mt-2 font-display text-4xl sm:text-5xl font-semibold text-[#F8F8F6]">
                {t.sections.tradeTitle}
              </h2>
              <p className="mt-3 text-sm text-[#CBD5E1]">{t.sections.tradeSubtitle}</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#DAC088]">
              <Globe2 className="h-4 w-4" aria-hidden="true" />
              <span className="font-mono">
                {activeHub.portCode} · {activeHub.city}
              </span>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="overflow-hidden rounded-sm border border-white/10 lg:col-span-7">
              <TradeMap2DFallback
                activeHubId={activeHub.id}
                onSelectHub={(h) => setActiveHub(h)}
              />
            </div>

            <div className="clean-scroll overflow-x-auto lg:col-span-5">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/15 text-[#94A3B8]">
                    <th className="py-3 pr-3 font-medium">Hub</th>
                    <th className="py-3 px-2 font-medium">Code</th>
                    <th className="py-3 pl-2 font-medium">Commodity Focus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {TRADE_HUBS.map((hub) => {
                    const selected = hub.id === activeHub.id;
                    return (
                      <tr
                        key={hub.id}
                        onClick={() => setActiveHub(hub)}
                        className={`cursor-pointer transition-colors ${
                          selected ? 'bg-white/10 text-[#F8F8F6]' : 'hover:bg-white/5 text-[#CBD5E1]'
                        }`}
                      >
                        <td className="py-3 pr-3">
                          <p className="font-medium text-[#F8F8F6]">{hub.city}</p>
                          <p className="text-[11px] text-[#94A3B8]">{hub.region}</p>
                        </td>
                        <td className="py-3 px-2 font-mono text-[#DAC088]">{hub.portCode}</td>
                        <td className="py-3 pl-2 text-[#CBD5E1]">{hub.commodityFocus}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 5. BUYER RFQ FORM */}
      <section id="rfq-section" className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="text-xs font-medium text-[#7A1F33]">04. Commercial Desk</p>
          <h2 className="mt-2 font-display text-4xl sm:text-5xl font-semibold text-[#0B1220]">
            {t.sections.rfqTitle}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#475569]">
            {t.sections.rfqSubtitle}
          </p>
        </div>

        <BuyerRfqForm
          commodities={commodities}
          preselectedCommodityId={rfqCommodityId}
          onSubmitRfq={onSubmitRfq}
          onOpenWorkspace={() => onOpenWorkspace('rfqs')}
        />
      </section>

      {/* 6. QUIET CORPORATE FOOTER */}
      <footer className="border-t border-[#0E1525]/10 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="flex items-center gap-4">
              <ComoviaFullLogo className="h-16 sm:h-[72px] w-auto" />
              <span className="h-12 w-px bg-[#C5A25D]/40" aria-hidden="true" />
              <TbgFullLogo className="h-16 sm:h-[72px] w-auto" />
            </div>
            <div className="sm:border-l sm:border-[#0E1525]/10 sm:pl-5">
              <p className="text-xs font-medium text-[#0B1220]">{t.sections.footerTagline}</p>
              <p className="mt-1 text-[11px] text-[#64748B]">{t.sections.demoNote}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#475569]">
            {telAdminHref && (
              <a
                href={telAdminHref}
                className="inline-flex items-center gap-1.5 text-[#0B1220] hover:text-[#7A1F33]"
              >
                <Phone className="h-3.5 w-3.5 text-[#7A1F33]" aria-hidden="true" />
                <span>Call {COMOVIA_ADMIN_PHONE_DISPLAY}</span>
              </a>
            )}
            {waAdminHref && (
              <a
                href={waAdminHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#15803D] hover:underline"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>WA {COMOVIA_ADMIN_PHONE_DISPLAY}</span>
              </a>
            )}
            <a href="#commodities" className="hover:text-[#0B1220]">
              {t.nav.commodities}
            </a>
            <a href="#trade-corridors" className="hover:text-[#0B1220]">
              {t.nav.tradeMap}
            </a>
            <button
              type="button"
              onClick={() => onOpenWorkspace('overview')}
              className="hover:text-[#0B1220]"
            >
              {t.nav.workspace}
            </button>
            <PWAInstallButton label={t.workspace.installApp} variant="light" />
          </div>
        </div>
      </footer>

      {/* Sticky Mobile Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-[#0E1525]/15 bg-white md:hidden shadow-[0_-4px_16px_rgba(11,18,32,0.08)]">
        {telAdminHref ? (
          <a
            href={telAdminHref}
            className="flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold text-[#0B1220]"
          >
            <Phone className="h-4 w-4 text-[#7A1F33]" />
            <span>Call</span>
          </a>
        ) : (
          <span />
        )}
        {waAdminHref ? (
          <a
            href={waAdminHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold text-[#15803D]"
          >
            <MessageCircle className="h-4 w-4" />
            <span>WhatsApp</span>
          </a>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={() => jumpToRfq()}
          className="flex flex-col items-center justify-center gap-0.5 bg-[#7A1F33] py-2.5 text-[11px] font-semibold text-white"
        >
          <ShoppingBag className="h-4 w-4" />
          <span>Pesan</span>
        </button>
        <button
          type="button"
          onClick={() => (currentUser ? onOpenPortal() : onOpenLogin('customer'))}
          className="flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold text-[#0B1220]"
        >
          <User className="h-4 w-4" />
          <span>{currentUser ? 'Portal' : 'Masuk'}</span>
        </button>
      </div>

      <ProductDetailModal
        commodity={selectedCommodity}
        onClose={() => setSelectedCommodity(null)}
        onRequestRfq={(id) => jumpToRfq(id)}
        onOpenCosting={(id) => onOpenCostingForCommodity(id)}
      />
    </div>
  );
};
