import React, { Suspense, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, MessageCircle, Phone } from 'lucide-react';
import {
  ECOSYSTEM_DOMAINS,
  EDITORIAL_IMAGES,
  QUALITY_STANDARDS_LIST,
  WORKFLOW_STAGES,
} from '../data/editorialStoryData';
import {
  buildTelUrl,
  buildWhatsAppUrl,
  COMOVIA_ADMIN_PHONE_DISPLAY,
  COMOVIA_ADMIN_WHATSAPP,
} from '../utils/catalogPricing';
import { HeroArcVector2D } from '../components/HeroArcVector2D';
import { SupplyJourneySection } from '../components/SupplyJourneySection';
import { HeroReveal, ScrollReveal } from '../components/MotionPrimitives';
import { CommodityImage } from '../components/CommodityImage';
import type { PortalAudience } from '../types/domain';

const LazyHeroArcGlobe3D = React.lazy(() => import('../components/HeroArcGlobe3D'));

interface HomePageProps {
  onOpenLogin: (audience?: PortalAudience) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onOpenLogin }) => {
  const [use3d, setUse3d] = useState(true);
  const [activeWorkflowIdx, setActiveWorkflowIdx] = useState(0);
  const workflowSectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: workflowSectionRef,
    offset: ['start 0.8', 'end 0.55'],
  });
  const lineScaleX = useTransform(scrollYProgress, [0, 1], [0.08, 1]);

  const waHref = buildWhatsAppUrl(
    COMOVIA_ADMIN_WHATSAPP,
    'Halo Admin COMOVIA® (PT TUNAS BERTUMBUH GROUP), saya ingin berkonsultasi mengenai kemitraan atau penawaran komoditas.'
  );
  const telHref = buildTelUrl(COMOVIA_ADMIN_WHATSAPP);

  return (
    <div className="bg-[#FAF9F6] text-[#1C1C1E]">
      {/* 01. FIRST IMPRESSION — HERO SECTION */}
      <section className="border-b border-[#E5E2DC] bg-[#FAF9F6]">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-6 lg:pr-6">
            <HeroReveal delay={0}>
              <p className="text-xs font-medium tracking-[0.08em] text-[#6B1D2F]">
                PT TUNAS BERTUMBUH GROUP · INDONESIA
              </p>
            </HeroReveal>

            <HeroReveal delay={0.08}>
              <h1 className="mt-5 font-display text-[clamp(2.65rem,5vw,4.35rem)] font-semibold leading-[1.04] tracking-tight text-[#1C1C1E] [text-wrap:balance]">
                Connecting Possibilities.
              </h1>
            </HeroReveal>

            <HeroReveal delay={0.16}>
              <p className="prose-measure mt-5 text-lg leading-relaxed text-[#5A5A60]">
                A world of commodities. A network of opportunities.
              </p>
              <p className="prose-measure mt-3 text-[15px] leading-[1.65] text-[#5A5A60]">
                Less complexity, greater clarity. We structure Indonesian origin sourcing, verifiable grading, and export coordination for discerning commercial partners.
              </p>
            </HeroReveal>

            <HeroReveal delay={0.24}>
              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/commodities"
                  className="inline-flex items-center gap-2 rounded-sm bg-[#6B1D2F] px-6 py-3.5 text-xs font-semibold tracking-wide text-[#FAF9F6] transition-colors duration-200 hover:bg-[#521422] whitespace-nowrap shrink-0"
                >
                  <span>Explore Commodities</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center rounded-sm border border-[#E5E2DC] bg-white px-6 py-3.5 text-xs font-semibold tracking-wide text-[#1C1C1E] transition-colors duration-200 hover:border-[#6B1D2F] hover:text-[#6B1D2F] whitespace-nowrap shrink-0"
                >
                  Request a Quotation
                </Link>
              </div>
            </HeroReveal>
          </div>

          <div className="lg:col-span-6">
            <HeroReveal delay={0.12}>
              <div className="relative h-[340px] sm:h-[420px] lg:h-[470px] w-full overflow-hidden rounded-sm border border-[#E5E2DC] bg-[#F4F2ED]">
                {use3d ? (
                  <Suspense fallback={<HeroArcVector2D />}>
                    <LazyHeroArcGlobe3D />
                  </Suspense>
                ) : (
                  <HeroArcVector2D />
                )}

                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 border-t border-[#E5E2DC] bg-[#FAF9F6] px-4 py-2.5 text-xs">
                  <span className="truncate text-[#5A5A60]">
                    Semarang · Surabaya · Bitung Export Origins
                  </span>
                  <div className="flex items-center gap-1 rounded-sm border border-[#E5E2DC] bg-[#F4F2ED] p-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setUse3d(true)}
                      className={`rounded-sm px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        use3d ? 'bg-[#6B1D2F] text-[#FAF9F6]' : 'text-[#5A5A60] hover:text-[#1C1C1E]'
                      }`}
                    >
                      3D Globe
                    </button>
                    <button
                      type="button"
                      onClick={() => setUse3d(false)}
                      className={`rounded-sm px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        !use3d ? 'bg-[#6B1D2F] text-[#FAF9F6]' : 'text-[#5A5A60] hover:text-[#1C1C1E]'
                      }`}
                    >
                      2D Vector
                    </button>
                  </div>
                </div>
              </div>
            </HeroReveal>
          </div>
        </div>
      </section>

      {/* 02. THE STORY BEHIND COMOVIA */}
      <section className="bg-[#FAF9F6]">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-stretch gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-28">
          <div className="lg:col-span-6">
            <ScrollReveal className="h-full">
              <div className="h-full min-h-[300px] overflow-hidden rounded-sm border border-[#E5E2DC] bg-[#F4F2ED]">
                <CommodityImage
                  src={EDITORIAL_IMAGES.originHarvest}
                  alt="Artisanal inspection of Indonesian green coffee beans and organic palm blossom sugar on a teak table"
                  title="Origin Selection — Indonesia"
                  className="h-full w-full object-cover"
                />
              </div>
            </ScrollReveal>
          </div>

          <div className="flex flex-col justify-center lg:col-span-6 lg:pl-6">
            <ScrollReveal delay={0.08}>
              <p className="text-xs font-medium tracking-[0.08em] text-[#6B1D2F]">
                02. The Story Behind COMOVIA
              </p>
              <h2 className="mt-3 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.12] tracking-tight text-[#1C1C1E] [text-wrap:balance]">
                Every Market Begins with a Need.
              </h2>
              <div className="prose-measure mt-5 space-y-4 text-[15px] leading-[1.7] text-[#5A5A60]">
                <p>
                  Cross-border trade rarely falters because demand is absent. It stalls when origin traceability, specification consistency, and commercial transparency fail to speak the same language.
                </p>
                <p>
                  Within <strong className="font-semibold text-[#1C1C1E]">PT TUNAS BERTUMBUH GROUP</strong>, COMOVIA was established as an institutional bridge—connecting disciplined regional producers across Java and Sulawesi directly to industrial processors, roasters, and international food buyers.
                </p>
              </div>
              <div className="mt-8">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#1C1C1E] underline decoration-[#6B1D2F]/40 underline-offset-4 transition-colors duration-200 hover:text-[#6B1D2F] hover:decoration-[#6B1D2F]"
                >
                  <span>Read our corporate principles</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 03. OUR BUSINESS ECOSYSTEM */}
      <section className="border-t border-[#E5E2DC] bg-[#FAF9F6]">
        <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <ScrollReveal>
            <div className="flex flex-col justify-between gap-6 border-b border-[#E5E2DC] pb-8 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-medium tracking-[0.08em] text-[#6B1D2F]">
                  03. Our Business Ecosystem
                </p>
                <h2 className="mt-3 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.12] tracking-tight text-[#1C1C1E] [text-wrap:balance]">
                  One Connection. Multiple Possibilities.
                </h2>
              </div>
              <Link
                to="/business-model"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1C1E] hover:text-[#6B1D2F] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore Business Model</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </ScrollReveal>

          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
            {ECOSYSTEM_DOMAINS.map((domain, idx) => (
              <ScrollReveal key={domain.id} delay={idx * 0.06}>
                <Link
                  to={`/commodities?division=${domain.targetDivision}${
                    domain.targetCategory ? `&category=${domain.targetCategory}` : ''
                  }`}
                  className="group flex h-full flex-col overflow-hidden rounded-sm border border-[#E5E2DC] bg-white transition-colors duration-200 hover:border-[#6B1D2F]/50"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#F4F2ED]">
                    <CommodityImage
                      src={domain.imageUrl}
                      alt={domain.title}
                      title={domain.title}
                      className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#5A5A60]">
                        <span className="font-mono text-[#1C1C1E]">{domain.index}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#6B1D2F]">{domain.modeLabel}</span>
                      </div>
                      <h3 className="mt-2.5 font-display text-2xl font-semibold text-[#1C1C1E]">
                        {domain.title}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-[#5A5A60]">{domain.subtitle}</p>
                      <p className="mt-3 text-sm leading-relaxed text-[#5A5A60]">
                        {domain.description}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-[#E5E2DC] pt-4 text-xs font-semibold text-[#1C1C1E] group-hover:text-[#6B1D2F] transition-colors">
                      <span>Inspect Division</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 04. FROM SOURCE TO DESTINATION */}
      <SupplyJourneySection />

      {/* 05. QUALITY & STANDARDS */}
      <section className="bg-[#FAF9F6]">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-stretch gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-28">
          <div className="flex flex-col justify-center lg:col-span-6 lg:pr-4">
            <ScrollReveal>
              <p className="text-xs font-medium tracking-[0.08em] text-[#6B1D2F]">
                05. Quality &amp; Standards
              </p>
              <h2 className="mt-3 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.12] tracking-tight text-[#1C1C1E] [text-wrap:balance]">
                Quality in Every Detail.
              </h2>
              <p className="prose-measure mt-4 text-[15px] leading-[1.65] text-[#5A5A60]">
                Every specification sheet we circulate distinguishes clearly between verified batch lab protocols and pending destination-specific third-party accreditations.
              </p>

              <div className="mt-8 divide-y divide-[#E5E2DC] border-y border-[#E5E2DC]">
                {QUALITY_STANDARDS_LIST.map((item) => (
                  <div key={item.code} className="py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                      <span className="font-mono text-[#5A5A60]">{item.code}</span>
                      <span
                        className={`font-medium ${
                          item.verificationStatus === 'Verified Process'
                            ? 'text-[#1C1C1E]'
                            : 'text-[#6B1D2F]'
                        }`}
                      >
                        {item.verificationStatus}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-[#1C1C1E]">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#5A5A60]">{item.detail}</p>
                  </div>
                ))}
              </div>

              <div className="mt-7">
                <Link
                  to="/quality"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#1C1C1E] underline decoration-[#6B1D2F]/40 underline-offset-4 hover:text-[#6B1D2F] hover:decoration-[#6B1D2F]"
                >
                  <span>View laboratory &amp; documentation standards</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </ScrollReveal>
          </div>

          <div className="lg:col-span-6">
            <ScrollReveal delay={0.1} className="h-full">
              <div className="h-full min-h-[320px] overflow-hidden rounded-sm border border-[#E5E2DC] bg-[#F4F2ED]">
                <CommodityImage
                  src={EDITORIAL_IMAGES.qualityLab}
                  alt="Minimalist commodity grading desk with porcelain cupping bowls, brass testing sieves, calibrated moisture meter, and sample vials"
                  title="Pre-Shipment Grading & Moisture Lab"
                  className="h-full w-full object-cover"
                />
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 06. HOW WE WORK */}
      <section
        ref={workflowSectionRef}
        className="border-t border-[#E5E2DC] bg-[#FAF9F6]"
      >
        <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <ScrollReveal>
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-[0.08em] text-[#6B1D2F]">
                06. How We Work
              </p>
              <h2 className="mt-3 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.12] tracking-tight text-[#1C1C1E] [text-wrap:balance]">
                A Clearer Way to Connect.
              </h2>
              <p className="prose-measure mt-4 text-[15px] leading-[1.65] text-[#5A5A60]">
                Five sequential stages govern every commercial mandate from initial harvest qualification through vessel discharge.
              </p>
            </div>
          </ScrollReveal>

          {/* Restrained Deep Maroon Scroll-Progress Track */}
          <div className="mt-10 h-[2px] w-full overflow-hidden bg-[#E5E2DC]" aria-hidden="true">
            <motion.div
              className="h-full origin-left bg-[#6B1D2F]"
              style={reducedMotion ? { scaleX: 1 } : { scaleX: lineScaleX }}
            />
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-5">
            {WORKFLOW_STAGES.map((stage, idx) => {
              const selected = activeWorkflowIdx === idx;
              return (
                <button
                  key={stage.step}
                  type="button"
                  onClick={() => setActiveWorkflowIdx(idx)}
                  className={`flex flex-col justify-between rounded-sm border p-5 text-left transition-colors duration-200 ${
                    selected
                      ? 'border-[#6B1D2F] bg-[#F4F2ED]'
                      : 'border-[#E5E2DC] bg-white hover:border-[#6B1D2F]/40'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-[#5A5A60]">{stage.step}</span>
                      {selected && (
                        <span className="text-[11px] font-medium text-[#6B1D2F]">Active Step</span>
                      )}
                    </div>
                    <h3 className="mt-3 font-display text-2xl font-semibold text-[#1C1C1E]">
                      {stage.label}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-[#5A5A60]">{stage.title}</p>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#5A5A60]">
                      {stage.summary}
                    </p>
                  </div>
                  <p className="mt-4 border-t border-[#E5E2DC] pt-3 text-[11px] leading-relaxed text-[#1C1C1E]">
                    {stage.governanceNote}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 07. PARTNERSHIP & CLOSING */}
      <section className="border-t border-[#E5E2DC] bg-[#F4F2ED]">
        <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <ScrollReveal>
            <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="text-xs font-medium tracking-[0.08em] text-[#6B1D2F]">
                  07. Partnership &amp; Commercial Desk
                </p>
                <h2 className="mt-3 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-semibold leading-[1.08] tracking-tight text-[#1C1C1E] [text-wrap:balance]">
                  Let&apos;s Build What Comes Next.
                </h2>
                <p className="prose-measure mt-4 text-[15px] leading-[1.65] text-[#5A5A60]">
                  Whether you are sourcing structured agricultural lots for overseas processing or onboarding an Indonesian production facility into our verified export network, our desk is ready.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <Link
                    to="/contact"
                    className="inline-flex items-center gap-2 rounded-sm bg-[#6B1D2F] px-6 py-3.5 text-xs font-semibold tracking-wide text-[#FAF9F6] transition-colors duration-200 hover:bg-[#521422] whitespace-nowrap shrink-0"
                  >
                    <span>Submit Buyer RFQ</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => onOpenLogin('external')}
                    className="inline-flex items-center justify-center rounded-sm border border-[#E5E2DC] bg-[#FAF9F6] px-5 py-3.5 text-xs font-semibold text-[#1C1C1E] transition-colors duration-200 hover:border-[#6B1D2F] hover:text-[#6B1D2F] whitespace-nowrap shrink-0"
                  >
                    Supplier Portal Onboarding
                  </button>
                </div>
              </div>

              <div className="rounded-sm border border-[#E5E2DC] bg-[#FAF9F6] p-6 lg:col-span-5">
                <p className="text-xs font-semibold text-[#1C1C1E]">Direct Commercial Desk</p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5A5A60]">
                  Speak directly with our Indonesian trade desk for sample dispatches, MOQ validation, or factory qualification.
                </p>
                <div className="mt-5 flex flex-col gap-3 text-xs">
                  {telHref && (
                    <a
                      href={telHref}
                      className="inline-flex items-center gap-2 font-semibold text-[#1C1C1E] hover:text-[#6B1D2F] transition-colors"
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
                      className="inline-flex items-center gap-2 font-semibold text-[#6B1D2F] hover:text-[#521422] transition-colors"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>WhatsApp Business {COMOVIA_ADMIN_PHONE_DISPLAY}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
};
