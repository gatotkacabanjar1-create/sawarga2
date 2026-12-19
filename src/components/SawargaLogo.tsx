import React, { useId } from 'react';

interface SawargaLogoProps {
  /** Pixel width & height (square viewBox, transparent — no box!) */
  size?: number;
  /** Subtle luminous halo for dark hero banners (no square box) */
  medallion?: boolean;
  className?: string;
}

/**
 * Refined frameless emblem for SAWARGA SEJAHTERA (Kelurahan Mekarsari, Kota Banjar).
 * Transparent SVG — zero box, crisp at any size, representing heaven (surga) &
 * people's prosperity (kesejahteraan rakyat):
 *   - Radiant Golden Sun & Halo  : cahaya surga, berkah, & harapan (Sejahtera)
 *   - Sapphire Sky Cradle Wings  : naungan damai, amanah, & perlindungan (Sarana)
 *   - Layered Emerald Hills/Leaf : kesuburan Mekarsari & kemakmuran rakyat (Warga)
 *   - Crimson Harmony Ribbon     : persatuan & pelayanan penuh kasih (Akses)
 */
export const SawargaLogo: React.FC<SawargaLogoProps> = ({
  size = 46,
  medallion = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const sunId = `swg-sun-${uid}`;
  const haloId = `swg-halo-${uid}`;
  const blueLId = `swg-bl-${uid}`;
  const blueRId = `swg-br-${uid}`;
  const greenLId = `swg-gl-${uid}`;
  const greenRId = `swg-gr-${uid}`;
  const redId = `swg-red-${uid}`;

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 select-none ${
        medallion ? 'drop-shadow-[0_4px_16px_rgba(255,224,115,0.45)]' : ''
      } ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 120 120"
        width="100%"
        height="100%"
        role="img"
        aria-label="Logo SAWARGA SEJAHTERA Kelurahan Mekarsari"
        className="overflow-visible"
      >
        <defs>
          {/* Soft heavenly light halo */}
          <radialGradient id={haloId} cx="50%" cy="34%" r="48%">
            <stop offset="0%" stopColor={medallion ? '#FFF5B8' : '#FFE066'} stopOpacity={medallion ? '0.58' : '0.32'} />
            <stop offset="55%" stopColor="#F5A623" stopOpacity={medallion ? '0.2' : '0.08'} />
            <stop offset="100%" stopColor="#F5A623" stopOpacity="0" />
          </radialGradient>

          {/* Radiant golden sun */}
          <linearGradient id={sunId} x1="25%" y1="0%" x2="75%" y2="100%">
            <stop offset="0%" stopColor="#FFE98A" />
            <stop offset="48%" stopColor="#F5A400" />
            <stop offset="100%" stopColor="#D67C00" />
          </linearGradient>

          {/* Serene sapphire sky wings */}
          <linearGradient id={blueLId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={medallion ? '#5CB0FF' : '#2570D8'} />
            <stop offset="100%" stopColor={medallion ? '#1A5BB8' : '#0A3D8A'} />
          </linearGradient>
          <linearGradient id={blueRId} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={medallion ? '#5CB0FF' : '#2570D8'} />
            <stop offset="100%" stopColor={medallion ? '#1A5BB8' : '#0A3D8A'} />
          </linearGradient>

          {/* Lush fertile emerald hills */}
          <linearGradient id={greenLId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={medallion ? '#4ADE80' : '#1AA856'} />
            <stop offset="100%" stopColor={medallion ? '#0E7C3F' : '#096331'} />
          </linearGradient>
          <linearGradient id={greenRId} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={medallion ? '#34D399' : '#15994E'} />
            <stop offset="100%" stopColor={medallion ? '#0B6934' : '#075429'} />
          </linearGradient>

          {/* Warm crimson harmony ribbon */}
          <linearGradient id={redId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={medallion ? '#F43F5E' : '#B51732'} />
            <stop offset="50%" stopColor={medallion ? '#FF5E78' : '#DE2444'} />
            <stop offset="100%" stopColor={medallion ? '#F43F5E' : '#B51732'} />
          </linearGradient>
        </defs>

        {/* Heavenly glow aura (no box) */}
        <circle cx="60" cy="40" r="46" fill={`url(#${haloId})`} />

        {/* Subtle delicate sky rays above sun (cahaya surga) */}
        <path
          d="M60 6 L60 12 M38 14 L41.5 18.5 M82 14 L78.5 18.5 M25 28 L30 30.5 M95 28 L90 30.5"
          stroke={medallion ? '#FFE98A' : '#E89A00'}
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity={medallion ? '0.95' : '0.82'}
        />

        {/* Radiant Golden Sun */}
        <circle cx="60" cy="34" r="16.5" fill={`url(#${sunId})`} />

        {/* Graceful Sapphire Cradle Wings (open hands / peaceful sky dome) */}
        <path
          d="M11 63 C10 42 22 25 36 18 C32 39 40 55 59.5 58 C44 61 27 62 11 63 Z"
          fill={`url(#${blueLId})`}
        />
        <path
          d="M109 63 C110 42 98 25 84 18 C88 39 80 55 60.5 58 C76 61 93 62 109 63 Z"
          fill={`url(#${blueRId})`}
        />

        {/* Thin luminous sky inner highlight arch */}
        <path
          d="M36 53 C44 60 52 62 60 62 C68 62 76 60 84 53"
          fill="none"
          stroke={medallion ? '#BAE6FD' : '#FFFFFF'}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Fertile Emerald Hills / Blooming Mekarsari Leaves */}
        <path
          d="M12 68 C31 64 49 71 61 84 C47 91 31 92 17 85 C13 80 12 74 12 68 Z"
          fill={`url(#${greenLId})`}
        />
        <path
          d="M108 68 C87 62 63 70 48 87 C65 93 87 92 101 84 C106 79 108 74 108 68 Z"
          fill={`url(#${greenRId})`}
        />

        {/* Delicate white negative-space crest dividing the two hills */}
        <path
          d="M11 67.5 C31 62 50 69 62.5 83"
          fill="none"
          stroke={medallion ? 'rgba(10,37,64,0.35)' : '#FFFFFF'}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M46 89 C62 69 85 61 109 67"
          fill="none"
          stroke={medallion ? 'rgba(10,37,64,0.35)' : '#FFFFFF'}
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Graceful Crimson Unity & Compassion Ribbon */}
        <path
          d="M15 89 C42 104 78 104 105 89 L103 99 C76 113 44 113 17 99 Z"
          fill={`url(#${redId})`}
        />

        {/* Delicate golden shimmer hairline along bottom ribbon */}
        <path
          d="M20 93.5 C45 106.5 75 106.5 100 93.5"
          fill="none"
          stroke="#FFE98A"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.7"
        />
      </svg>
    </span>
  );
};
