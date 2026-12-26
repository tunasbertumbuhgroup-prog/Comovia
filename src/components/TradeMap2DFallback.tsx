import React from 'react';

export interface TradeHub {
  id: string;
  city: string;
  portCode: string;
  region: string;
  lat: number;
  lon: number;
  x: number;
  y: number;
  commodityFocus: string;
  isOrigin?: boolean;
}

export const TRADE_HUBS: TradeHub[] = [
  { id: 'muria', city: 'Semarang / Muria', portCode: 'IDSRG', region: 'Central Java (Origin)', lat: -6.97, lon: 110.42, x: 765, y: 268, commodityFocus: 'Coffee · Sugar · Briquette', isOrigin: true },
  { id: 'surabaya', city: 'Surabaya / Bitung', portCode: 'IDSUB', region: 'East Java & Sulawesi', lat: -7.25, lon: 112.75, x: 785, y: 274, commodityFocus: 'VCO · Copra', isOrigin: true },
  { id: 'singapore', city: 'Singapore', portCode: 'SGSIN', region: 'ASEAN Hub', lat: 1.35, lon: 103.82, x: 745, y: 238, commodityFocus: 'Transshipment & Regional' },
  { id: 'tokyo', city: 'Tokyo / Yokohama', portCode: 'JPYOK', region: 'East Asia', lat: 35.44, lon: 139.64, x: 845, y: 142, commodityFocus: 'Coconut Sugar · Coffee' },
  { id: 'dubai', city: 'Jebel Ali (Dubai)', portCode: 'AEDXB', region: 'Middle East', lat: 25.01, lon: 55.06, x: 615, y: 185, commodityFocus: 'Charcoal Briquette · Coffee' },
  { id: 'rotterdam', city: 'Rotterdam', portCode: 'NLRTM', region: 'Western Europe', lat: 51.92, lon: 4.48, x: 478, y: 104, commodityFocus: 'Muria Coffee · VCO' },
  { id: 'hamburg', city: 'Hamburg', portCode: 'DEHAM', region: 'Northern Europe', lat: 53.55, lon: 9.99, x: 492, y: 98, commodityFocus: 'Virgin Coconut Oil' },
  { id: 'ny', city: 'New York / Savannah', portCode: 'USNYC', region: 'North America', lat: 40.71, lon: -74.0, x: 245, y: 132, commodityFocus: 'Organic Coconut Sugar' },
  { id: 'sydney', city: 'Sydney', portCode: 'AUSYD', region: 'Oceania', lat: -33.86, lon: 151.21, x: 878, y: 342, commodityFocus: 'Charcoal Briquette · Coffee' },
];

interface Props {
  activeHubId?: string;
  onSelectHub?: (hub: TradeHub) => void;
}

export const TradeMap2DFallback: React.FC<Props> = ({ activeHubId, onSelectHub }) => {
  const origin = TRADE_HUBS[0];

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#0B1220] p-4">
      <svg
        viewBox="0 0 960 440"
        className="h-full w-full max-w-[920px]"
        role="img"
        aria-label="Global maritime trade corridors originating from Central Java and Sulawesi, Indonesia"
      >
        <defs>
          <radialGradient id="originGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#932A41" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#932A41" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle longitude/latitude grid */}
        {Array.from({ length: 7 }).map((_, i) => (
          <line
            key={`lat-${i}`}
            x1="0"
            y1={55 + i * 55}
            x2="960"
            y2={55 + i * 55}
            stroke="#C5A25D"
            strokeOpacity="0.08"
            strokeWidth="1"
          />
        ))}
        {Array.from({ length: 11 }).map((_, i) => (
          <line
            key={`lon-${i}`}
            x1={80 + i * 80}
            y1="0"
            x2={80 + i * 80}
            y2="440"
            stroke="#C5A25D"
            strokeOpacity="0.08"
            strokeWidth="1"
          />
        ))}

        {/* Stylized geometric landmass silhouettes */}
        <g fill="#162136" stroke="#C5A25D" strokeOpacity="0.22" strokeWidth="1">
          {/* North America */}
          <path d="M90,70 L280,55 L310,125 L265,175 L210,195 L165,170 L110,130 Z" />
          {/* South America */}
          <path d="M235,220 L315,240 L325,315 L275,388 L245,355 L228,280 Z" />
          {/* Europe */}
          <path d="M445,75 L540,68 L560,125 L495,142 L448,130 Z" />
          {/* Africa */}
          <path d="M450,152 L555,155 L585,235 L540,340 L488,332 L455,240 Z" />
          {/* Asia */}
          <path d="M555,68 L825,65 L865,135 L795,215 L695,225 L615,205 L560,145 Z" />
          {/* Indonesia Archipelago */}
          <path d="M720,256 L795,258 L825,274 L750,278 Z" fill="#23324F" />
          {/* Australia */}
          <path d="M790,305 L895,302 L912,355 L848,378 L792,348 Z" />
        </g>

        {/* Maritime Arcs from Origin */}
        {TRADE_HUBS.filter((h) => !h.isOrigin).map((hub) => {
          const midX = (origin.x + hub.x) / 2;
          const arcLift = Math.min(95, Math.abs(origin.x - hub.x) * 0.22);
          const midY = Math.min(origin.y, hub.y) - arcLift;
          const isSelected = activeHubId === hub.id;
          return (
            <path
              key={hub.id}
              d={`M${origin.x},${origin.y} Q${midX},${midY} ${hub.x},${hub.y}`}
              fill="none"
              stroke={isSelected ? '#DAC088' : '#C5A25D'}
              strokeOpacity={isSelected ? 0.95 : 0.45}
              strokeWidth={isSelected ? 2 : 1.25}
              strokeDasharray={isSelected ? undefined : '4 4'}
            />
          );
        })}

        {/* Origin Beacon */}
        <circle cx={origin.x} cy={origin.y} r="24" fill="url(#originGlow)" />

        {/* Hub Markers */}
        {TRADE_HUBS.map((hub) => {
          const active = activeHubId === hub.id;
          return (
            <g
              key={hub.id}
              onClick={() => onSelectHub?.(hub)}
              className="cursor-pointer"
            >
              <circle
                cx={hub.x}
                cy={hub.y}
                r={hub.isOrigin ? 6 : active ? 6 : 4}
                fill={hub.isOrigin ? '#932A41' : active ? '#F8F8F6' : '#C5A25D'}
                stroke={hub.isOrigin ? '#DAC088' : '#0B1220'}
                strokeWidth="1.5"
              />
              <text
                x={hub.x + (hub.x > 790 ? -8 : 9)}
                y={hub.y + (hub.isOrigin && hub.id === 'surabaya' ? 14 : 4)}
                textAnchor={hub.x > 790 ? 'end' : 'start'}
                fill={hub.isOrigin || active ? '#F8F8F6' : '#94A3B8'}
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
              >
                {hub.portCode}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
