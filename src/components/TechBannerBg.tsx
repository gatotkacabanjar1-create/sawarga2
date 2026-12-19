import React, { useId } from 'react';

interface TechBannerBgProps {
  /** Use compact geometry for slim sticky header bar */
  compact?: boolean;
}

/**
 * Pure SVG high-tech civic backdrop representing:
 * - Precision perspective grid & connected citizen network nodes (teknologi terintegrasi)
 * - Luminous ascending growth curve & subtle step bars (peningkatan kapasitas kesejahteraan)
 * - Soft sapphire, emerald, and golden aurora glow (damai, tumbuh, sejahtera)
 */
export const TechBannerBg: React.FC<TechBannerBgProps> = ({ compact = false }) => {
  const uid = useId().replace(/:/g, '');
  const gridId = `swg-grid-${uid}`;
  const curveGradId = `swg-curve-${uid}`;
  const areaGradId = `swg-area-${uid}`;
  const glowBlueId = `swg-gb-${uid}`;
  const glowGreenId = `swg-gg-${uid}`;
  const glowGoldId = `swg-go-${uid}`;

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full select-none"
      viewBox={compact ? '0 0 1200 72' : '0 0 640 200'}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern
          id={gridId}
          width={compact ? '28' : '32'}
          height={compact ? '28' : '32'}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={compact ? 'M 28 0 L 0 0 0 28' : 'M 32 0 L 0 0 0 32'}
            fill="none"
            stroke="#72C2FF"
            strokeWidth="0.6"
            strokeOpacity="0.16"
          />
          <circle cx="0" cy="0" r="0.9" fill="#BAE6FD" fillOpacity="0.28" />
        </pattern>

        <linearGradient id={curveGradId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.35" />
          <stop offset="52%" stopColor="#34D399" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#FDE047" stopOpacity="0.95" />
        </linearGradient>

        <linearGradient id={areaGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#041226" stopOpacity="0" />
        </linearGradient>

        <radialGradient id={glowBlueId} cx="18%" cy="22%" r="48%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </radialGradient>

        <radialGradient id={glowGreenId} cx="76%" cy="70%" r="50%">
          <stop offset="0%" stopColor="#10B981" stopOpacity="0.30" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
        </radialGradient>

        <radialGradient id={glowGoldId} cx="90%" cy="18%" r="36%">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft Aurora Glows */}
      <rect width="100%" height="100%" fill={`url(#${glowBlueId})`} />
      <rect width="100%" height="100%" fill={`url(#${glowGreenId})`} />
      <rect width="100%" height="100%" fill={`url(#${glowGoldId})`} />

      {/* Subtle Precision Tech Grid */}
      <rect width="100%" height="100%" fill={`url(#${gridId})`} />

      {compact ? (
        <>
          {/* Ascending digital wave (right side of header) */}
          <path
            d="M 520 68 C 660 62, 760 44, 900 36 C 1020 29, 1110 18, 1200 10 L 1200 72 L 520 72 Z"
            fill={`url(#${areaGradId})`}
          />
          <path
            d="M 520 68 C 660 62, 760 44, 900 36 C 1020 29, 1110 18, 1200 10"
            fill="none"
            stroke={`url(#${curveGradId})`}
            strokeWidth="1.6"
          />
          {/* Subtle circuit nodes */}
          <g fill="#E0F2FE" fillOpacity="0.55" stroke="#72C2FF" strokeOpacity="0.28" strokeWidth="0.8">
            <line x1="78" y1="16" x2="148" y2="52" />
            <line x1="148" y1="52" x2="230" y2="22" />
            <line x1="910" y1="35" x2="995" y2="18" />
            <line x1="995" y1="18" x2="1085" y2="30" />
            <circle cx="78" cy="16" r="2" />
            <circle cx="148" cy="52" r="2.2" />
            <circle cx="230" cy="22" r="1.8" />
            <circle cx="910" cy="35" r="2.4" fill="#6EE7B7" />
            <circle cx="995" cy="18" r="2" fill="#FDE047" />
            <circle cx="1085" cy="30" r="2.2" fill="#BAE6FD" />
          </g>
        </>
      ) : (
        <>
          {/* Subtle Rising Welfare Capacity Bars (right-aligned background motif) */}
          <g fill="#5CEB8D" fillOpacity="0.11">
            <rect x="444" y="152" width="16" height="48" rx="3" />
            <rect x="470" y="136" width="16" height="64" rx="3" />
            <rect x="496" y="118" width="16" height="82" rx="3" />
            <rect x="522" y="96" width="16" height="104" rx="3" />
            <rect x="548" y="74" width="16" height="126" rx="3" />
            <rect x="574" y="50" width="16" height="150" rx="3" />
            <rect x="600" y="28" width="16" height="172" rx="3" fill="#FFD84D" fillOpacity="0.16" />
          </g>

          {/* Ascending Luminous Growth Trajectory Curve */}
          <path
            d="M 160 198 C 280 184, 370 156, 468 118 C 534 92, 582 54, 636 16 L 640 200 L 160 200 Z"
            fill={`url(#${areaGradId})`}
          />
          <path
            d="M 160 198 C 280 184, 370 156, 468 118 C 534 92, 582 54, 636 16"
            fill="none"
            stroke={`url(#${curveGradId})`}
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          {/* Secondary subtle orbital signal arc */}
          <path
            d="M -20 146 C 120 96, 260 140, 410 74 C 500 34, 570 18, 650 8"
            fill="none"
            stroke="#72C2FF"
            strokeWidth="1"
            strokeDasharray="4 6"
            strokeOpacity="0.34"
          />

          {/* Subtle Connected Tech Constellation (Warga · RT · RW · Kelurahan) */}
          <g stroke="#72C2FF" strokeOpacity="0.28" strokeWidth="1">
            <line x1="42" y1="36" x2="108" y2="18" />
            <line x1="108" y1="18" x2="178" y2="54" />
            <line x1="42" y1="36" x2="90" y2="162" />
            <line x1="394" y1="54" x2="468" y2="118" />
            <line x1="468" y1="118" x2="548" y2="74" />
            <line x1="548" y1="74" x2="608" y2="28" />
          </g>
          <circle cx="42" cy="36" r="2.6" fill="#72C2FF" fillOpacity="0.7" />
          <circle cx="108" cy="18" r="2.2" fill="#BAE6FD" fillOpacity="0.65" />
          <circle cx="178" cy="54" r="2" fill="#5CEB8D" fillOpacity="0.55" />
          <circle cx="394" cy="54" r="2.4" fill="#72C2FF" fillOpacity="0.6" />
          <circle cx="468" cy="118" r="3.6" fill="#5CEB8D" fillOpacity="0.9" />
          <circle cx="548" cy="74" r="3.6" fill="#86EFAC" fillOpacity="0.92" />
          <circle cx="608" cy="28" r="4.8" fill="#FFD84D" fillOpacity="0.95" />
          <circle cx="608" cy="28" r="9.5" fill="none" stroke="#FFD84D" strokeOpacity="0.4" strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
};
