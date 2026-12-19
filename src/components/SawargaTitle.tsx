import React from 'react';

interface SawargaTitleProps {
  /** Use vivid bright tones when placed over dark hero/primary banners */
  inverted?: boolean;
  /** Optionally render the color-matched acronym meaning directly below */
  showLegend?: boolean;
  /** Visual styling variant */
  variant?: 'compact' | 'artistic' | 'stacked';
  /** Show delicate 4-color ornamental flourish below the wordmark */
  showFlourish?: boolean;
  /** Optional className for the main wordmark text */
  className?: string;
  /** Optional className for the legend row */
  legendClassName?: string;
}

/**
 * Artistic wordmark for SAWARGA SEJAHTERA using sculptural Fraunces display
 * typography with 4 maximally distinct, high-contrast color families:
 *   S         = Biru Safir    (#0F47A8 / #72C2FF) -> Sarana
 *   A         = Merah Delima  (#C61D3A / #FF7A8F) -> Akses
 *   WARGA     = Hijau Zamrud  (#0B7A3A / #5CEB8D) -> Warga
 *   SEJAHTERA = Kuning Emas   (#B56500 / #FFD84D) -> Sejahtera
 */
export const SawargaTitle: React.FC<SawargaTitleProps> = ({
  inverted = false,
  showLegend = false,
  variant = 'compact',
  showFlourish = false,
  className = '',
  legendClassName = '',
}) => {
  const cSarana = inverted ? 'text-[#72C2FF]' : 'text-[#0F47A8]';
  const cAkses = inverted ? 'text-[#FF7A8F]' : 'text-[#C61D3A]';
  const cWarga = inverted ? 'text-[#5CEB8D]' : 'text-[#0B7A3A]';
  const cSejahtera = inverted ? 'text-[#FFD84D]' : 'text-[#B56500]';
  const cMuted = inverted ? 'text-white' : 'text-app-text';

  const bSarana = inverted ? 'bg-[#72C2FF]' : 'bg-[#0F47A8]';
  const bAkses = inverted ? 'bg-[#FF7A8F]' : 'bg-[#C61D3A]';
  const bWarga = inverted ? 'bg-[#5CEB8D]' : 'bg-[#0B7A3A]';
  const bSejahtera = inverted ? 'bg-[#FFD84D]' : 'bg-[#B56500]';

  const flourishEl = showFlourish ? (
    <span
      aria-hidden="true"
      className="flex items-center gap-1.5 mt-2 w-full max-w-[260px]"
    >
      <span className={`h-[3px] flex-1 rounded-full ${bSarana}`} />
      <span className={`h-[3px] w-4 rounded-full ${bAkses}`} />
      <span className={`w-2 h-2 rotate-45 shrink-0 ${bSejahtera}`} />
      <span className={`h-[3px] w-4 rounded-full ${bWarga}`} />
      <span className={`h-[3px] flex-1 rounded-full ${bSejahtera}`} />
    </span>
  ) : null;

  const legendEl = showLegend ? (
    <span
      className={`inline-flex flex-wrap items-center gap-x-1 text-xs sm:text-sm font-bold leading-snug mt-1.5 tracking-normal ${cMuted} ${legendClassName}`}
    >
      <span>
        <span className={cSarana}>S</span>arana
      </span>
      <span aria-hidden="true" className="opacity-55">·</span>
      <span>
        <span className={cAkses}>A</span>kses
      </span>
      <span aria-hidden="true" className="opacity-55">·</span>
      <span className={cWarga}>Warga</span>
      <span className="font-medium italic">Menuju</span>
      <span className={cSejahtera}>Sejahtera</span>
    </span>
  ) : null;

  if (variant === 'stacked') {
    return (
      <span className="inline-flex flex-col items-start">
        <span
          className={`font-display font-black tracking-[-0.025em] leading-[0.98] ${className}`}
        >
          <span className="block">
            <span
              className={`${cSarana} inline-block italic pr-0.5 drop-shadow-[0_1px_0_rgba(0,0,0,0.08)]`}
            >
              S
            </span>
            <span
              className={`${cAkses} inline-block pr-0.5 drop-shadow-[0_1px_0_rgba(0,0,0,0.08)]`}
            >
              A
            </span>
            <span className={cWarga}>WARGA</span>
          </span>
          <span className="block mt-1">
            <span className={`${cSejahtera} tracking-[0.03em] text-[0.78em] uppercase italic`}>
              Sejahtera
            </span>
          </span>
        </span>
        {flourishEl}
        {legendEl}
      </span>
    );
  }

  if (variant === 'artistic') {
    return (
      <span className="inline-flex flex-col items-start">
        <span
          className={`font-display font-black tracking-[-0.02em] leading-[1.08] ${className}`}
        >
          <span className={`${cSarana} italic pr-[1px]`}>S</span>
          <span className={`${cAkses} pr-[1px]`}>A</span>
          <span className={cWarga}>WARGA</span>{' '}
          <span className={`${cSejahtera} italic`}>SEJAHTERA</span>
        </span>
        {flourishEl}
        {legendEl}
      </span>
    );
  }

  return (
    <span className={showLegend || showFlourish ? 'inline-flex flex-col' : 'inline'}>
      <span className={`font-display font-extrabold tracking-[-0.015em] ${className}`}>
        <span className={`${cSarana} italic pr-[1px]`}>S</span>
        <span className={`${cAkses} pr-[1px]`}>A</span>
        <span className={cWarga}>WARGA</span>{' '}
        <span className={`${cSejahtera} italic`}>SEJAHTERA</span>
      </span>
      {flourishEl}
      {legendEl}
    </span>
  );
};
