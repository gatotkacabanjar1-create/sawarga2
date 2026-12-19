import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  CopyCheck,
  Download,
  FileSignature,
  FileText,
  Home,
  Layers,
  Lock,
  MapPinOff,
  Maximize2,
  MessageSquareWarning,
  Minimize2,
  Palette,
  Printer,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Type,
  Users,
  X,
} from 'lucide-react';
import {
  PRESENTATION_SLIDES,
  buildStandalonePresentationHtml,
  type PresentationSlide,
} from '../lib/presentationData';
import { PORTAL_THEMES } from '../lib/theme';
import { SawargaTitle } from './SawargaTitle';
import { SawargaLogo } from './SawargaLogo';

interface PresentationViewProps {
  onClose?: () => void;
  onToast?: (message: string) => void;
}

const IMG_HERO_MEKARSARI = '/src/assets/images/presentation_hero_mekarsari_1797694333253.jpg';
const IMG_DIGITAL_HELPER = '/src/assets/images/presentation_digital_helper_1797694335437.jpg';
const IMG_GOTONG_ROYONG = '/src/assets/images/presentation_gotong_royong_1797694334124.jpg';

const SafeSlideImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
  fallbackLabel: string;
}> = ({ src, alt, className = '', fallbackLabel }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-app-primary/15 text-app-primary p-6 text-center ${className}`}
      >
        <ShieldCheck className="w-10 h-10 mb-2 opacity-70" />
        <span className="text-xs font-semibold opacity-80">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

const SlideHeaderMeta: React.FC<{
  slide: PresentationSlide;
  totalSlides: number;
  inverted?: boolean;
}> = ({ slide, totalSlides, inverted = false }) => (
  <div
    className={`relative z-10 flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b text-xs ${
      inverted
        ? 'border-white/20 text-white/95'
        : 'border-app-border text-app-muted'
    }`}
  >
    <div className="flex items-center gap-2 font-medium">
      <SawargaLogo size={32} medallion={inverted} />
      <SawargaTitle inverted={inverted} variant="compact" />
      <span aria-hidden="true">·</span>
      <span>Pemerintah Kelurahan Mekarsari, Kota Banjar</span>
    </div>
    <div className="flex items-center gap-2 font-mono tabular-nums font-bold">
      <span className={inverted ? 'text-[#F7CE76]' : 'text-app-primary'}>
        Slide {slide.number} / {String(totalSlides).padStart(2, '0')}
      </span>
      <span aria-hidden="true" className={inverted ? 'text-white/40' : 'text-app-muted'}>
        ·
      </span>
      <span className={`font-sans font-semibold ${inverted ? 'text-white/95' : 'text-app-muted'}`}>
        {slide.section}
      </span>
    </div>
  </div>
);

const SlideFooterMeta: React.FC<{
  slide: PresentationSlide;
  totalSlides: number;
  inverted?: boolean;
}> = ({ slide, totalSlides, inverted = false }) => (
  <div
    className={`relative z-10 pt-3 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] ${
      inverted
        ? 'border-white/20 text-white/75'
        : 'border-app-border text-app-muted'
    }`}
  >
    <span>Inovasi Pelayanan Kependudukan &amp; Bantuan Sosial · Kelurahan Mekarsari</span>
    <span className="font-mono tabular-nums font-semibold">
      Halaman {slide.number} dari {String(totalSlides).padStart(2, '0')}
    </span>
  </div>
);

const SlideCanvas: React.FC<{ slide: PresentationSlide; totalSlides: number }> = ({
  slide,
  totalSlides,
}) => {
  // === SLIDE 01: DRAMATIC HERO COVER ===
  if (slide.layout === 'cover') {
    return (
      <div className="relative overflow-hidden bg-app-primary text-white border border-app-primary rounded-2xl p-6 sm:p-9 lg:p-11 min-h-[540px] lg:min-h-[600px] flex flex-col justify-between gap-7 shadow-md">
        <SafeSlideImage
          src={IMG_HERO_MEKARSARI}
          alt="Pemandangan pagi Kelurahan Mekarsari yang asri dan tertata"
          fallbackLabel="Kelurahan Mekarsari, Kota Banjar"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#0A2540]/92 via-app-primary/82 to-[#0A2540]/72"
        />

        <SlideHeaderMeta slide={slide} totalSlides={totalSlides} inverted />

        <div className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#F7CE76]">
              Sosialisasi Program Inovasi · Kota Banjar
            </div>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 sm:gap-5">
              <SawargaLogo size={116} medallion className="shrink-0" />
              <h2 className="text-4xl sm:text-5xl lg:text-[56px] leading-[1.02] text-white">
                <SawargaTitle
                  variant="stacked"
                  inverted
                  showFlourish
                  showLegend
                  legendClassName="!text-sm sm:!text-base !mt-2 !tracking-normal !font-bold"
                />
              </h2>
            </div>
            <p className="text-sm sm:text-base lg:text-lg text-white leading-relaxed max-w-2xl">
              {slide.subtitle}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/95 font-medium">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#F7CE76]" />
                Ramah Usia 50+
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#F7CE76]" />
                Bebas Hitung Ganda
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#F7CE76]" />
                Aman Per Wilayah
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-white/25 bg-white/10 backdrop-blur-xs shadow-lg">
              <div className="aspect-[16/10] w-full overflow-hidden">
                <SafeSlideImage
                  src={IMG_HERO_MEKARSARI}
                  alt="Lingkungan asri dan tertib di Kelurahan Mekarsari"
                  fallbackLabel="Kelurahan Mekarsari"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="px-4 py-2.5 text-xs text-white flex items-center justify-between gap-2">
                <span className="font-semibold">Kelurahan Mekarsari</span>
                <span className="text-[#F7CE76] font-mono font-bold">2024 – 2027</span>
              </div>
            </div>
          </div>
        </div>

        {slide.kpis && (
          <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {slide.kpis.map((item) => (
              <div
                key={item.label}
                className="p-4 rounded-xl bg-white/12 border border-white/22 backdrop-blur-xs space-y-1"
              >
                <div className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-[#F7CE76]">
                  {item.value}
                </div>
                <div className="text-xs sm:text-sm font-bold text-white">{item.label}</div>
                <div className="text-[11px] text-white/95">{item.note}</div>
              </div>
            ))}
          </div>
        )}

        <SlideFooterMeta slide={slide} totalSlides={totalSlides} inverted />
      </div>
    );
  }

  // === SLIDE 10: DRAMATIC CLOSING BANNER ===
  if (slide.layout === 'closing') {
    return (
      <div className="relative overflow-hidden bg-app-primary text-white border border-app-primary rounded-2xl p-6 sm:p-9 lg:p-11 min-h-[540px] lg:min-h-[600px] flex flex-col justify-between gap-6 shadow-md">
        <SafeSlideImage
          src={IMG_HERO_MEKARSARI}
          alt="Ilustrasi suasana pagi Kelurahan Mekarsari"
          fallbackLabel="Kelurahan Mekarsari"
          className="absolute inset-0 w-full h-full object-cover opacity-28"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-tr from-[#0A2540]/95 via-app-primary/85 to-[#0A2540]/78"
        />

        <SlideHeaderMeta slide={slide} totalSlides={totalSlides} inverted />

        <div className="relative z-10 flex-1 flex flex-col justify-center gap-6">
          <div className="max-w-3xl space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-[0.15em] text-[#F7CE76]">
              Terima Kasih &amp; Mari Bergerak Bersama
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-white text-balance">
              {slide.title}
            </h2>
            <p className="text-sm sm:text-base text-white/95 leading-relaxed">
              {slide.subtitle}
            </p>
          </div>

          {slide.kpis && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {slide.kpis.map((item) => (
                <div
                  key={item.label}
                  className="p-4 rounded-xl bg-white/12 border border-white/22 backdrop-blur-xs space-y-1"
                >
                  <div className="text-lg sm:text-xl font-extrabold text-[#F7CE76]">
                    {item.value}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-white">{item.label}</div>
                  <div className="text-[11px] text-white/95">{item.note}</div>
                </div>
              ))}
            </div>
          )}

          {slide.highlights && (
            <div className="p-4 sm:p-5 rounded-xl bg-black/25 border border-white/20 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#F7CE76]">
                Rencana Tindak Lanjut Bersama
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {slide.highlights.map((h, i) => (
                  <div key={h} className="flex items-start gap-2.5 text-xs sm:text-sm text-white/95 leading-snug">
                    <span className="font-mono font-extrabold text-[#F7CE76] shrink-0">
                      0{i + 1}
                    </span>
                    <span>{h}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <SlideFooterMeta slide={slide} totalSlides={totalSlides} inverted />
      </div>
    );
  }

  // === SHARED WHITE CANVAS SHELL FOR SLIDES 02–09 ===
  const challengeIcons = [CopyCheck, MapPinOff, ShieldAlert, MessageSquareWarning];
  const challengeTones = [
    'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
    'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
    'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]',
    'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
  ];
  const pillarIcons = [Lock, Layers, ClipboardCheck, Sparkles];
  const featureIcons = [Home, Type, Smartphone, Palette];

  return (
    <div className="bg-app-surface border border-app-border rounded-2xl p-6 sm:p-8 lg:p-10 min-h-[540px] lg:min-h-[600px] flex flex-col justify-between gap-6 shadow-sm">
      <SlideHeaderMeta slide={slide} totalSlides={totalSlides} />

      <div className="flex-1 flex flex-col justify-center gap-5">
        {/* Slide Heading Block */}
        <div className="space-y-1.5 max-w-4xl">
          <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-app-accent">
            {slide.section}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-app-primary leading-snug text-balance">
            {slide.title}
          </h2>
          <p className="text-xs sm:text-sm md:text-[15px] text-app-muted leading-relaxed max-w-3xl">
            {slide.subtitle}
          </p>
        </div>

        {/* === SLIDE 02: CHALLENGES 4-CARD GRID === */}
        {slide.layout === 'grid4' && slide.points && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {slide.points.map((pt, i) => {
                const Icon = challengeIcons[i % challengeIcons.length];
                const tone = challengeTones[i % challengeTones.length];
                return (
                  <div
                    key={pt.title}
                    className="p-4 sm:p-5 bg-app-alt border border-app-border rounded-xl flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${tone}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="text-[11px] font-mono font-bold text-app-muted">
                          Tantangan {pt.index}
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-app-text leading-snug">
                          {pt.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-app-muted leading-relaxed">
                          {pt.description}
                        </p>
                      </div>
                    </div>
                    {pt.meta && (
                      <div className="pt-2.5 border-t border-app-border text-[11px] font-semibold text-app-primary">
                        {pt.meta}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="px-4 py-3 rounded-xl bg-app-alt border border-app-border flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-app-primary">
                Solusi Hadir: SAWARGA SEJAHTERA menyatukan seluruh kebutuhan itu dalam 1 portal sederhana.
              </span>
              <span className="text-app-muted font-medium">Mudah dipahami · Aman · Bebas hitung ganda</span>
            </div>
          </div>
        )}

        {/* === SLIDE 03: 4 PILLARS + EDITORIAL PHOTO === */}
        {slide.layout === 'pillars' && slide.points && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between rounded-xl overflow-hidden border border-app-border bg-app-alt">
              <div className="aspect-[4/3] w-full overflow-hidden flex-1">
                <SafeSlideImage
                  src={IMG_DIGITAL_HELPER}
                  alt="Dua pengurus warga senior tersenyum melihat layar tablet bersama di teras rumah"
                  fallbackLabel="Gotong Royong Digital Kelurahan Mekarsari"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-3.5 space-y-0.5 bg-app-alt border-t border-app-border">
                <div className="text-xs font-bold text-app-primary">
                  Teknologi yang Mendampingi, Bukan Menyulitkan
                </div>
                <div className="text-[11px] text-app-muted">
                  Dirancang nyaman untuk Ketua RT, Ketua RW, dan Operator Kelurahan Mekarsari.
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 gap-3">
              {slide.points.map((pt, i) => {
                const Icon = pillarIcons[i % pillarIcons.length];
                return (
                  <div
                    key={pt.title}
                    className="p-3.5 sm:p-4 rounded-xl bg-app-alt border border-app-border flex items-start gap-3.5"
                  >
                    <div className="w-9 h-9 rounded-lg bg-app-primary text-white flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono font-extrabold text-app-accent">
                          Pilar {pt.index}
                        </span>
                        <h3 className="text-sm sm:text-[15px] font-bold text-app-primary">
                          {pt.title}
                        </h3>
                      </div>
                      <p className="text-xs sm:text-[13px] text-app-muted leading-relaxed">
                        {pt.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* === SLIDE 04: 3-TIER HIERARCHY PYRAMID + SECURITY === */}
        {slide.layout === 'roles' && slide.points && (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-2.5">
              {slide.points.map((role, idx) => {
                const widthClass =
                  idx === 0
                    ? 'w-full lg:w-[68%] bg-app-primary text-white border-app-primary'
                    : idx === 1
                    ? 'w-full lg:w-[84%] bg-app-alt text-app-primary border-app-border'
                    : 'w-full bg-[#ECF9F1] text-[#14532D] border-[#96CFAF]';
                const mutedClass =
                  idx === 0 ? 'text-white/95' : idx === 1 ? 'text-app-muted' : 'text-[#166534]';
                return (
                  <div
                    key={role.index}
                    className={`rounded-xl border px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${widthClass}`}
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-mono font-extrabold opacity-90">
                          {role.index}
                        </span>
                        <h3 className="text-sm sm:text-base font-extrabold">{role.title}</h3>
                      </div>
                      <p className={`text-xs leading-relaxed ${mutedClass}`}>{role.description}</p>
                    </div>
                    {role.meta && (
                      <div
                        className={`text-[11px] font-mono font-bold shrink-0 sm:text-right ${
                          idx === 0 ? 'text-[#F7CE76]' : idx === 1 ? 'text-app-primary' : 'text-[#14532D]'
                        }`}
                      >
                        {role.meta}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {slide.highlights && (
              <div className="p-4 bg-app-alt border border-app-border rounded-xl space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-app-primary">
                  <FileSignature className="w-4 h-4 text-app-accent" />
                  <span>Pengamanan Data &amp; Pakta Integritas Awal</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {slide.highlights.map((h) => (
                    <div key={h} className="flex items-start gap-2 text-xs text-app-text leading-snug">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#1B7A43] shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* === SLIDE 05: 50+ FRIENDLY MOCKUP + 6 LIVE THEME SWATCHES === */}
        {slide.layout === 'features_split' && slide.points && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-6 grid grid-cols-1 gap-2.5">
              {slide.points.map((pt, i) => {
                const Icon = featureIcons[i % featureIcons.length];
                return (
                  <div
                    key={pt.title}
                    className="p-3.5 rounded-xl bg-app-alt border border-app-border flex items-start gap-3"
                  >
                    <div className="w-8 h-8 rounded-lg bg-app-alt border border-app-border text-app-primary flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <h3 className="text-sm font-bold text-app-primary">{pt.title}</h3>
                      <p className="text-xs text-app-muted leading-relaxed">{pt.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-6 p-4 rounded-xl bg-app-alt border border-app-border flex flex-col justify-between gap-4">
              {/* Miniature Big-Button RT/RW Beranda */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-app-primary">
                    Contoh Beranda Ketua RT / RW (Tombol Besar)
                  </span>
                  <span className="font-mono text-[11px] font-bold text-app-accent">A / A+ / A++</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-white border border-app-border space-y-1">
                    <div className="w-7 h-7 rounded-lg bg-[#144A82] text-white flex items-center justify-center">
                      <Search className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-xs font-extrabold text-[#142B44]">Cari Data Warga</div>
                    <div className="text-[11px] text-[#466280]">Ketik nama atau alamat</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-app-border space-y-1">
                    <div className="w-7 h-7 rounded-lg bg-[#146238] text-white flex items-center justify-center">
                      <BarChart3 className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-xs font-extrabold text-[#142B44]">Cek Bantuan &amp; Grafik</div>
                    <div className="text-[11px] text-[#466280]">Lihat jumlah penerima</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-app-border space-y-1">
                    <div className="w-7 h-7 rounded-lg bg-[#B45309] text-white flex items-center justify-center">
                      <ClipboardCheck className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-xs font-extrabold text-[#142B44]">Ajukan Ubah Data</div>
                    <div className="text-[11px] text-[#466280]">Kirim usulan ke Admin</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-app-border space-y-1">
                    <div className="w-7 h-7 rounded-lg bg-[#0F5B69] text-white flex items-center justify-center">
                      <Sparkles className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-xs font-extrabold text-[#142B44]">Tanya Asisten SARI</div>
                    <div className="text-[11px] text-[#466280]">Panduan &amp; aduan warga</div>
                  </div>
                </div>
              </div>

              {/* 8 Live Miniature Color Theme Preview Cards (4 Tegas + 4 Soft) */}
              <div className="space-y-2 pt-3 border-t border-app-border">
                <div className="text-xs font-bold text-app-primary">
                  8 Pilihan Warna Layar (4 Tegas &amp; 4 Soft)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PORTAL_THEMES.map((t) => (
                    <div
                      key={t.id}
                      title={t.name}
                      className="rounded-lg bg-white border border-app-border p-1.5 space-y-1"
                    >
                      <div
                        className="h-7 rounded-md p-1 flex flex-col justify-between border border-black/15"
                        style={{ backgroundColor: t.canvasHex }}
                      >
                        <div
                          className="h-1.5 w-full rounded-sm"
                          style={{ backgroundColor: t.primaryHex }}
                        />
                        <div className="flex items-center gap-1">
                          <div className="h-2.5 flex-1 rounded-xs bg-white/95" />
                          <div
                            className="h-2.5 w-3 rounded-xs"
                            style={{ backgroundColor: t.accentHex }}
                          />
                        </div>
                      </div>
                      <div className="text-[10px] font-bold text-[#142B44] truncate text-center leading-tight">
                        {t.name}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* === SLIDE 06: SVG BAR CHART + VENN DIAGRAM === */}
        {slide.layout === 'analytics' && slide.points && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Bar Chart Illustration */}
              <div className="lg:col-span-7 p-4 rounded-xl bg-app-canvas/60 border border-app-border space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-app-primary">
                    Ilustrasi Grafik Penerima per Wilayah (Klik Batang → Daftar Warga)
                  </span>
                  <span className="text-[11px] text-app-muted">Muda: Total · Tua: Aktif</span>
                </div>
                <svg
                  viewBox="0 0 420 135"
                  className="w-full h-[135px]"
                  role="img"
                  aria-label="Ilustrasi grafik batang perbandingan penerima bantuan sosial antar RW"
                >
                  <line x1="20" y1="108" x2="404" y2="108" stroke="var(--app-border)" strokeWidth="1.5" />
                  {[
                    { lbl: 'RW01', tot: 68, act: 48, x: 32 },
                    { lbl: 'RW05', tot: 88, act: 66, x: 96 },
                    { lbl: 'RW08', tot: 58, act: 40, x: 160 },
                    { lbl: 'RW12', tot: 78, act: 56, x: 224 },
                    { lbl: 'RW19', tot: 64, act: 44, x: 288 },
                    { lbl: 'RW24', tot: 74, act: 54, x: 352 },
                  ].map((b) => (
                    <g key={b.lbl}>
                      <rect
                        x={b.x}
                        y={108 - b.tot}
                        width="40"
                        height={b.tot}
                        rx="6"
                        fill="var(--app-accent)"
                        fillOpacity="0.35"
                      />
                      <rect
                        x={b.x}
                        y={108 - b.act}
                        width="40"
                        height={b.act}
                        rx="6"
                        fill="var(--app-primary)"
                      />
                      <text
                        x={b.x + 20}
                        y="125"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill="var(--app-muted)"
                      >
                        {b.lbl}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              {/* Venn Diagram Illustration */}
              <div className="lg:col-span-5 p-4 rounded-xl bg-app-alt border border-app-border flex flex-col justify-between gap-2">
                <div className="text-xs font-bold text-app-primary">
                  Ilustrasi Irisan Program (Bebas Hitung Ganda)
                </div>
                <svg
                  viewBox="0 0 320 120"
                  className="w-full h-[120px]"
                  role="img"
                  aria-label="Diagram Venn irisan antara program PKH, Sembako, dan PBI-JK"
                >
                  <circle
                    cx="112"
                    cy="58"
                    r="44"
                    fill="#144A82"
                    fillOpacity="0.22"
                    stroke="#144A82"
                    strokeWidth="2"
                  />
                  <circle
                    cx="162"
                    cy="58"
                    r="44"
                    fill="#C88312"
                    fillOpacity="0.25"
                    stroke="#B45309"
                    strokeWidth="2"
                  />
                  <circle
                    cx="208"
                    cy="58"
                    r="38"
                    fill="#146238"
                    fillOpacity="0.22"
                    stroke="#146238"
                    strokeWidth="2"
                  />
                  <text x="86" y="62" textAnchor="middle" fontSize="11" fontWeight="800" fill="#144A82">
                    PKH
                  </text>
                  <text x="160" y="61" textAnchor="middle" fontSize="10" fontWeight="800" fill="#78350F">
                    Irisan
                  </text>
                  <text x="224" y="62" textAnchor="middle" fontSize="10" fontWeight="800" fill="#146238">
                    PBI-JK
                  </text>
                </svg>
                <div className="text-[11px] text-center text-app-muted leading-snug">
                  Warga di 2–3 program sekaligus tetap dihitung{' '}
                  <strong className="text-app-primary">1 penerima unik</strong>.
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {slide.points.map((pt) => (
                <div
                  key={pt.title}
                  className="p-4 rounded-xl bg-app-alt border border-app-border flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="text-[11px] font-mono font-bold text-app-accent">{pt.index}</div>
                    <h3 className="text-sm font-bold text-app-primary">{pt.title}</h3>
                    <p className="text-xs text-app-muted leading-relaxed">{pt.description}</p>
                  </div>
                  {pt.meta && (
                    <div className="pt-2 border-t border-app-border text-[11px] font-semibold text-app-primary">
                      {pt.meta}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* === SLIDE 07: 4-STEP WORKFLOW + LIVE AMBER BOX PREVIEW === */}
        {slide.layout === 'workflow' && slide.flowSteps && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {slide.flowSteps.map((step, i) => (
                <div
                  key={step.step}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-2.5 ${
                    i === 2
                      ? 'bg-[#FEF7E6] border-[#D97706]'
                      : 'bg-app-alt border-app-border'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1 text-[11px] font-semibold">
                      <span className={`font-mono font-bold ${i === 2 ? 'text-[#92400E]' : 'text-app-accent'}`}>
                        {step.step}
                      </span>
                      <span className={i === 2 ? 'text-[#B45309]' : 'text-app-muted'}>
                        {step.actor}
                      </span>
                    </div>
                    <h3 className={`text-sm font-bold ${i === 2 ? 'text-[#78350F]' : 'text-app-primary'}`}>
                      {step.title}
                    </h3>
                    <p className={`text-xs leading-relaxed ${i === 2 ? 'text-[#92400E]' : 'text-app-muted'}`}>
                      {step.detail}
                    </p>
                  </div>
                  {i < slide.flowSteps!.length - 1 && (
                    <div className="hidden lg:flex justify-end text-app-muted">
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Live Miniature Mockup of the Orange-Amber Admin Review Box */}
            <div className="rounded-xl bg-[#FEF7E6] border-2 border-[#D97706] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-extrabold uppercase tracking-wider text-[#92400E]">
                    Contoh Tampilan di Akun Admin
                  </span>
                  <span className="text-[#B45309]" aria-hidden="true">·</span>
                  <span className="font-mono font-bold text-[#78350F]">REG-CHG-202612-0012</span>
                  <span className="text-[#92400E]">Warga Contoh (Usulan Ketua RT 02)</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <span className="px-3 py-1 rounded-lg bg-[#146238] text-white">
                    Setujui &amp; Terapkan
                  </span>
                  <span className="px-3 py-1 rounded-lg bg-white text-[#9A1B1B] border border-[#DCA5A5]">
                    Tolak
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <div className="p-3 rounded-lg bg-[#FFFDF7] border border-[#F59E0B] space-y-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#92400E]">
                    Kolom RW · Diminta Ubah
                  </div>
                  <div className="text-xs font-bold flex flex-wrap items-center gap-1.5">
                    <span className="text-[#475569] line-through">Lama: RW 00</span>
                    <span className="text-[#B45309]">→</span>
                    <span className="text-[#146238]">Usulan: RW 05</span>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#FFFDF7] border border-[#F59E0B] space-y-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#92400E]">
                    Kolom RT · Diminta Ubah
                  </div>
                  <div className="text-xs font-bold flex flex-wrap items-center gap-1.5">
                    <span className="text-[#475569] line-through">Lama: Kosong</span>
                    <span className="text-[#B45309]">→</span>
                    <span className="text-[#146238]">Usulan: RT 02</span>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#FFFDF7] border border-[#F59E0B] space-y-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#92400E]">
                    Alasan Ketua RT
                  </div>
                  <div className="text-xs text-[#78350F] font-medium">
                    Disesuaikan dengan Kartu Keluarga domisili terbaru warga.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* === SLIDE 08: ASISTEN SARI + FRIENDLY CHAT PREVIEW === */}
        {slide.layout === 'sari' && slide.points && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between gap-3">
              <div className="grid grid-cols-1 gap-2.5">
                {slide.points.map((pt) => (
                  <div
                    key={pt.title}
                    className="p-3.5 rounded-xl bg-app-alt border border-app-border space-y-1"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono font-bold text-app-accent">
                        {pt.index}
                      </span>
                      <h3 className="text-sm font-bold text-app-primary">{pt.title}</h3>
                    </div>
                    <p className="text-xs text-app-muted leading-relaxed">{pt.description}</p>
                  </div>
                ))}
              </div>
              {slide.highlights && (
                <div className="p-3.5 rounded-xl bg-app-alt border border-app-border space-y-1.5">
                  {slide.highlights.map((h) => (
                    <div key={h} className="flex items-start gap-2 text-xs text-app-text">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#1B7A43] shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-6 p-4 sm:p-5 rounded-xl bg-app-alt border border-app-border flex flex-col justify-center gap-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-app-border">
                <div className="flex items-center gap-2 text-xs font-bold text-app-primary">
                  <Sparkles className="w-4 h-4 text-app-accent" />
                  <span>Contoh Percakapan dengan Asisten SARI</span>
                </div>
                <span className="text-[11px] text-app-muted">Bahasa Santun &amp; Jelas</span>
              </div>

              <div className="self-end max-w-[92%] p-3 rounded-xl bg-white border border-app-border text-xs text-app-text leading-relaxed shadow-2xs">
                <div className="text-[10px] font-bold text-app-muted mb-0.5">Ketua RT 02</div>
                “Bu SARI, ada warga lansia tinggal sendiri tetapi belum punya Desil. Apa yang harus kami lakukan?”
              </div>

              <div className="self-start max-w-[95%] p-3 rounded-xl bg-app-primary text-white text-xs leading-relaxed shadow-2xs">
                <div className="text-[10px] font-bold text-[#F7CE76] mb-0.5">Asisten SARI</div>
                “Baik Pak RT, terima kasih sudah peduli pada warga lansia tersebut. Mari kita siapkan fotokopi KK &amp; KTP, lalu catat pengaduannya agar Operator Kelurahan meninjau prioritas pendataan.”
              </div>

              <div className="p-3 rounded-xl bg-[#ECF9F1] border border-[#96CFAF] text-xs text-[#14532D] space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                  <span className="font-mono">Tiket: SWG-2026-0014</span>
                  <span>Prioritas: Sedang</span>
                </div>
                <div className="text-[11px] text-[#166534]">
                  Tindak lanjut: Cek KK · Foto kondisi rumah bila perlu · Teruskan ke Kelurahan
                </div>
              </div>
            </div>
          </div>
        )}

        {/* === SLIDE 09: ONBOARDING + WARM COMMUNITY PHOTO === */}
        {slide.layout === 'onboarding' && slide.points && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7 grid grid-cols-1 gap-2.5">
              {slide.points.map((pt) => (
                <div
                  key={pt.title}
                  className="p-3.5 rounded-xl bg-app-alt border border-app-border flex items-start gap-3"
                >
                  <div className="w-8 h-8 rounded-full bg-app-primary text-white font-mono text-xs font-extrabold flex items-center justify-center shrink-0">
                    {pt.index}
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <h3 className="text-sm font-bold text-app-primary">{pt.title}</h3>
                    <p className="text-xs text-app-muted leading-relaxed">{pt.description}</p>
                    {pt.meta && (
                      <div className="text-[11px] font-semibold text-app-accent pt-0.5">
                        Tips: {pt.meta}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between rounded-xl overflow-hidden border border-app-border bg-app-alt">
              <div className="aspect-[4/3] w-full overflow-hidden flex-1">
                <SafeSlideImage
                  src={IMG_GOTONG_ROYONG}
                  alt="Para tokoh masyarakat dan pengurus warga berdiskusi hangat di pendopo"
                  fallbackLabel="Gotong Royong Pengurus RW & RT Mekarsari"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 space-y-1 bg-app-alt border-t border-app-border">
                <div className="flex items-center gap-1.5 text-xs font-bold text-app-primary">
                  <Users className="w-4 h-4 text-app-accent" />
                  <span>Tidak Perlu Takut Salah Tekan</span>
                </div>
                <p className="text-[11px] text-app-muted leading-relaxed">
                  Usulan perbaikan selalu dicek Admin terlebih dahulu, dan Operator Kelurahan siap mendampingi Bapak/Ibu hingga lancar.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      <SlideFooterMeta slide={slide} totalSlides={totalSlides} />
    </div>
  );
};

export const PresentationView: React.FC<PresentationViewProps> = ({ onClose, onToast }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const totalSlides = PRESENTATION_SLIDES.length;
  const activeSlide = PRESENTATION_SLIDES[currentIndex];
  const progressPct = ((currentIndex + 1) / totalSlides) * 100;

  const goPrev = useCallback(() => {
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const goNext = useCallback(() => {
    setCurrentIndex((prev) => Math.min(totalSlides - 1, prev + 1));
  }, [totalSlides]);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
          setIsFullscreen(true);
        } else {
          setIsFullscreen((v) => !v);
        }
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Home') {
        e.preventDefault();
        setCurrentIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setCurrentIndex(totalSlides - 1);
      } else if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else if (isFullscreen) {
          setIsFullscreen(false);
        } else if (onClose) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, isFullscreen, onClose, totalSlides]);

  function handleDownloadHtml() {
    const html = buildStandalonePresentationHtml();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Presentasi_Sosialisasi_SAWARGA_SEJAHTERA.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onToast?.('File presentasi offline (.HTML) yang sudah diperbarui berhasil diunduh.');
  }

  function handlePrintSlides() {
    window.print();
  }

  const wrapperClass = isFullscreen
    ? 'fixed inset-0 z-50 bg-app-canvas overflow-y-auto p-4 sm:p-6 space-y-4'
    : 'space-y-4';

  return (
    <div ref={containerRef} className={wrapperClass}>
      {/* Interactive Presenter Toolbar */}
      <div className="print:hidden bg-app-surface border border-app-border rounded-xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-app-primary truncate">
              Presentasi Pengenalan &amp; Sosialisasi Program Inovasi
            </div>
            <div className="text-xs text-app-muted mt-0.5">
              Tekan panah kiri/kanan pada keyboard atau klik nomor slide di bawah saat memaparkan.
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowNotes((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showNotes
                  ? 'bg-app-primary text-white border-app-primary'
                  : 'bg-app-alt text-app-primary border-app-border hover:bg-app-hover'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              {showNotes ? 'Sembunyikan Naskah' : 'Tampilkan Naskah'}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              {isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
            </button>

            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#175D34] bg-[#ECF9F1] hover:bg-[#DFF3E7] border border-[#BCE3CA] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh Slide (.HTML)
            </button>

            <button
              type="button"
              onClick={handlePrintSlides}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak / PDF
            </button>

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-app-text bg-app-canvas hover:bg-app-hover border border-app-border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Tutup
              </button>
            )}
          </div>
        </div>

        {/* Smooth Progress Bar */}
        <div className="h-1.5 w-full bg-app-canvas" aria-hidden="true">
          <div
            className="h-full bg-gradient-to-r from-app-primary to-app-accent transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Main Slide Grid */}
      <div className="print:hidden grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {!isFullscreen && (
          <aside className="lg:col-span-3 bg-app-surface border border-app-border rounded-xl p-3 space-y-1">
            <div className="px-2 py-1.5 text-[11px] font-bold text-app-muted uppercase tracking-wider">
              Daftar Slide ({totalSlides})
            </div>
            <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible pb-1 lg:pb-0">
              {PRESENTATION_SLIDES.map((s, idx) => {
                const active = idx === currentIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`text-left px-2.5 py-2 rounded-lg text-xs transition-colors shrink-0 lg:shrink flex items-start gap-2 cursor-pointer ${
                      active
                        ? 'bg-app-primary text-white font-bold shadow-2xs'
                        : 'text-app-text hover:bg-app-alt'
                    }`}
                  >
                    <span
                      className={`font-mono tabular-nums shrink-0 ${
                        active ? 'text-[#F7CE76]' : 'text-app-muted'
                      }`}
                    >
                      {s.number}
                    </span>
                    <span className="truncate lg:whitespace-normal leading-snug">{s.section}</span>
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        {/* Active Slide Stage + Bottom Nav + Optional Speaker Notes */}
        <div
          className={`${
            isFullscreen ? 'lg:col-span-12 max-w-6xl w-full mx-auto' : 'lg:col-span-9'
          } space-y-3.5`}
        >
          <div key={activeSlide.id} className="slide-reveal">
            <SlideCanvas slide={activeSlide} totalSlides={totalSlides} />
          </div>

          {/* Bottom Navigation Bar with Interactive Jump Dots */}
          <div className="bg-app-surface border border-app-border rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={goPrev}
              disabled={currentIndex === 0}
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-bold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-lg disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Sebelumnya
            </button>

            <div className="flex flex-wrap items-center justify-center gap-1.5" aria-label="Pilih nomor slide">
              {PRESENTATION_SLIDES.map((s, idx) => {
                const active = idx === currentIndex;
                return (
                  <button
                    key={`jump-${s.id}`}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    title={`Slide ${s.number}: ${s.section}`}
                    aria-label={`Buka Slide ${s.number}: ${s.section}`}
                    className={`w-7 h-7 rounded-md font-mono text-[11px] font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-app-primary text-white shadow-2xs scale-105'
                        : 'bg-app-alt text-app-muted border border-app-border hover:bg-app-hover hover:text-app-primary'
                    }`}
                  >
                    {s.number}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={goNext}
              disabled={currentIndex === totalSlides - 1}
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-bold text-white bg-app-primary hover:bg-app-primary-hover disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Berikutnya
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Toggleable Speaker Notes */}
          {showNotes && (
            <div className="bg-app-surface border border-app-border rounded-xl p-4 space-y-1.5">
              <div className="text-xs font-bold text-app-primary">
                Naskah / Catatan Pembicara Sosialisasi (Slide {activeSlide.number})
              </div>
              <p className="text-xs sm:text-sm text-app-text leading-relaxed">
                {activeSlide.speakerNotes}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Print-Only View: All 10 Slides Laid Out Cleanly One Per Page */}
      <div className="hidden print:block space-y-6">
        {PRESENTATION_SLIDES.map((slide) => (
          <div key={`print-${slide.id}`} className="print:break-after-page">
            <SlideCanvas slide={slide} totalSlides={totalSlides} />
          </div>
        ))}
      </div>
    </div>
  );
};
