import React from 'react';

export const COMOVIA_LOGO_SRC = '/assets/aistudio/file_0000000058689211b4637673c8dda68a_26487e09.png';
export const TBG_LOGO_SRC = '/assets/aistudio/unnamed_508414a3.jpg';

interface MarkProps {
  className?: string;
}

/**
 * Cropped official C-globe + golden arrow emblem extracted via CSS framing
 * directly from the official COMOVIA® PNG asset (1536x1024) so it stays
 * razor-sharp in compact headers with zero text peeking below the mark.
 */
export const ComoviaEmblem: React.FC<MarkProps> = ({ className = 'h-9' }) => {
  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden select-none bg-white ${className}`}
      style={{ aspectRatio: '811 / 465' }}
      aria-hidden="true"
    >
      <img
        src={COMOVIA_LOGO_SRC}
        alt=""
        draggable={false}
        className="pointer-events-none absolute max-w-none mix-blend-multiply"
        style={{
          width: '190%',
          height: 'auto',
          left: '-44.5%',
          top: '-8.6%',
        }}
      />
    </span>
  );
};

interface HeaderBrandProps {
  showSubtitle?: boolean;
  onClick?: () => void;
}

export const ComoviaHeaderBrand: React.FC<HeaderBrandProps> = ({
  showSubtitle = true,
}) => {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
      <ComoviaEmblem className="h-9 sm:h-10" />
      <span className="flex flex-col leading-none">
        <span className="inline-flex items-start font-display text-[22px] sm:text-2xl font-bold tracking-[0.06em] text-[#7A0913]">
          COMOVI<span className="text-[#C18B28]">A</span>
          <sup className="ml-0.5 mt-0.5 text-[9px] font-sans font-semibold text-[#7A0913]">
            ®
          </sup>
        </span>
        {showSubtitle && (
          <span className="mt-0.5 hidden sm:block text-[8.5px] font-semibold tracking-[0.14em] uppercase text-[#334155]">
            Global Commodity Partner
          </span>
        )}
      </span>
    </span>
  );
};

export const ComoviaFullLogo: React.FC<{ className?: string }> = ({
  className = 'h-24 w-auto',
}) => (
  <img
    src={COMOVIA_LOGO_SRC}
    alt="COMOVIA® — Global Commodity Partner, a brand of PT. Tunas Bertumbuh Group"
    className={`object-contain mix-blend-multiply ${className}`}
  />
);

export const TbgFullLogo: React.FC<{ className?: string }> = ({
  className = 'h-20 w-auto',
}) => (
  <img
    src={TBG_LOGO_SRC}
    alt="PT. Tunas Bertumbuh Group"
    className={`object-contain mix-blend-multiply ${className}`}
  />
);

export const TbgEmblemBadge: React.FC<{ className?: string }> = ({
  className = 'h-8 w-8',
}) => (
  <span
    className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-sm bg-white p-0.5 ring-1 ring-black/10 ${className}`}
    aria-hidden="true"
  >
    <img
      src={TBG_LOGO_SRC}
      alt=""
      className="h-full w-full object-contain mix-blend-multiply"
    />
  </span>
);
