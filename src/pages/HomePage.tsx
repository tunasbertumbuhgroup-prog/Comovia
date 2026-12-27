import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type {
  CommoditySpec,
  Incoterm,
  PortalAudience,
  PublishedCatalogItem,
  RfqRecord,
} from '../types/domain';
import { useLanguage } from '../i18n/LanguageContext';
import { getStoryText } from '../i18n/storyTranslations';
import { isIndonesianLocale } from '../data/storyContent';
import { useRouteSeo } from '../utils/seoMeta';
import { ProductDetailModal } from '../components/ProductDetailModal';
import type { OrderModalTarget } from '../components/OrderModal';
import { StoryNavigation } from '../components/story/StoryNavigation';
import { HeroExperience } from '../components/story/HeroExperience';
import { OriginChapter } from '../components/story/OriginChapter';
import { IdentityChapter } from '../components/story/IdentityChapter';
import { EcosystemChapter } from '../components/story/EcosystemChapter';
import { CommodityPortfolio } from '../components/story/CommodityPortfolio';
import { QualityExplorer } from '../components/story/QualityExplorer';
import { GlobalNetworkScene } from '../components/story/GlobalNetworkScene';
import { BuyerJourney } from '../components/story/BuyerJourney';
import { DigitalEcosystem } from '../components/story/DigitalEcosystem';
import { TrustChapter } from '../components/story/TrustChapter';
import { GrowthRoadmap } from '../components/story/GrowthRoadmap';
import { InquirySection } from '../components/story/InquirySection';

interface HomePageProps {
  commodities: CommoditySpec[];
  catalogItems: PublishedCatalogItem[];
  onOpenLogin: (audience?: PortalAudience) => void;
  onOpenPortal: () => void;
  onOpenWorkspace: () => void;
  onOpenOrderModal: (target: OrderModalTarget) => void;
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

export const HomePage: React.FC<HomePageProps> = ({
  commodities,
  catalogItems,
  onOpenPortal,
  onOpenWorkspace,
  onOpenOrderModal,
  onOpenCostingForCommodity,
  onSubmitRfq,
}) => {
  const navigate = useNavigate();
  const { activeLanguage } = useLanguage();
  const story = useMemo(() => getStoryText(activeLanguage.baseCode), [activeLanguage.baseCode]);
  const isId = isIndonesianLocale(activeLanguage.baseCode);
  const [selectedCommodity, setSelectedCommodity] = useState<CommoditySpec | null>(null);

  useRouteSeo(story.seo.title, story.seo.description, '/');

  return (
    <div className="bg-[#FAF9F6] text-[#1C1C1E]">
      <StoryNavigation
        chapters={story.chapters}
        ariaLabel={story.chrome.chapterNavLabel}
        progressLabel={story.chrome.scrollProgressLabel}
      />

      {/* Chapter 01 — The Opening */}
      <HeroExperience copy={story.ch01} />

      {/* Chapter 02 — The Origin */}
      <OriginChapter copy={story.ch02} />

      {/* Chapter 03 — The Identity */}
      <IdentityChapter copy={story.ch03} baseCode={activeLanguage.baseCode} />

      {/* Chapter 04 — The Ecosystem */}
      <EcosystemChapter copy={story.ch04} baseCode={activeLanguage.baseCode} />

      {/* Chapter 05 — The Portfolio */}
      <CommodityPortfolio
        copy={story.ch05}
        commodities={commodities}
        catalogItems={catalogItems}
        onInspectCommodity={(commodity) => setSelectedCommodity(commodity)}
        onOpenOrderModal={onOpenOrderModal}
      />

      {/* Chapter 06 — The Standard */}
      <QualityExplorer copy={story.ch06} isId={isId} />

      {/* Chapter 07 — The Network */}
      <GlobalNetworkScene copy={story.ch07} />

      {/* Chapter 08 — The Buyer Journey */}
      <BuyerJourney copy={story.ch08} isId={isId} />

      {/* Chapter 09 — The Digital Ecosystem */}
      <DigitalEcosystem
        copy={story.ch09}
        onOpenPortal={onOpenPortal}
        onOpenWorkspace={onOpenWorkspace}
      />

      {/* Chapter 10 — The Trust */}
      <TrustChapter copy={story.ch10} isId={isId} />

      {/* Chapter 11 — The Future */}
      <GrowthRoadmap copy={story.ch11} isId={isId} />

      {/* Chapter 12 — The Connection */}
      <InquirySection
        copy={story.ch12}
        commodities={commodities}
        onSubmitRfq={onSubmitRfq}
        onOpenWorkspace={onOpenWorkspace}
      />

      <ProductDetailModal
        commodity={selectedCommodity}
        onClose={() => setSelectedCommodity(null)}
        onRequestRfq={(id) => navigate(`/contact?commodity=${id}`)}
        onOpenCosting={(id) => onOpenCostingForCommodity(id)}
      />
    </div>
  );
};
