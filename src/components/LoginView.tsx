import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, Users } from 'lucide-react';
import { loginWithCode } from '../lib/api';
import type { FontScaleId, ThemeId } from '../lib/theme';
import { ThemePicker } from './ThemePicker';
import { FontScalePicker } from './FontScalePicker';
import { SawargaTitle } from './SawargaTitle';
import { SawargaLogo } from './SawargaLogo';
import { TechBannerBg } from './TechBannerBg';
import type { AuthSession } from '../../shared/types';

interface LoginViewProps {
  themeId: ThemeId;
  onChangeTheme: (nextId: ThemeId) => void;
  fontScale: FontScaleId;
  onChangeFontScale: (nextId: FontScaleId) => void;
  onSuccess: (session: AuthSession) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  themeId,
  onChangeTheme,
  fontScale,
  onChangeFontScale,
  onSuccess,
}) => {
  const [kodeWilayah, setKodeWilayah] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await loginWithCode(kodeWilayah.trim().toUpperCase(), pin.trim());
      onSuccess(session);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal masuk. Mohon periksa kembali Kode Wilayah dan PIN Anda.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-app-canvas flex flex-col justify-between">
      {/* Top 4-Color Acronym Accent Bar (Biru · Merah · Hijau · Emas) */}
      <div className="flex h-2 w-full" aria-hidden="true">
        <div className="flex-1 bg-[#0F47A8]" />
        <div className="flex-1 bg-[#C61D3A]" />
        <div className="flex-1 bg-[#0B7A3A]" />
        <div className="flex-1 bg-[#B56500]" />
      </div>

      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-5 flex flex-wrap items-center justify-end gap-2.5">
        <FontScalePicker fontScale={fontScale} onChange={onChangeFontScale} />
        <ThemePicker themeId={themeId} onChange={onChangeTheme} />
      </div>

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column: High-Tech Title Banner & Login Form */}
        <section className="lg:col-span-6 bg-app-surface border border-app-border rounded-2xl overflow-hidden shadow-sm">
          {/* Sleek High-Tech Rising-Welfare Title Banner */}
          <div className="relative overflow-hidden px-5 py-6 sm:px-7 sm:py-7 text-white bg-gradient-to-br from-[#041226] via-[#0B3568] to-[#0B4A48] border-b-2 border-[#FFD84D]/40">
            <TechBannerBg />
            <div className="relative z-10 flex items-center gap-4 sm:gap-5">
              <SawargaLogo size={102} medallion className="shrink-0" />
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-[32px] leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
                  <SawargaTitle variant="stacked" inverted showFlourish showLegend />
                </h1>
                <p className="text-xs sm:text-[13px] font-medium text-[#E0F2FE] mt-2 leading-snug">
                  Layanan Data Warga · Kelurahan Mekarsari, Kota Banjar
                </p>
              </div>
            </div>
            {/* Bottom 4-color glowing hairline */}
            <div className="absolute bottom-0 inset-x-0 flex h-[3px]" aria-hidden="true">
              <div className="flex-1 bg-[#72C2FF]" />
              <div className="flex-1 bg-[#FF7A8F]" />
              <div className="flex-1 bg-[#5CEB8D]" />
              <div className="flex-1 bg-[#FFD84D]" />
            </div>
          </div>

          <div className="p-5 sm:p-7">
            <div>
              <h2 className="text-lg font-bold text-app-text">
                Masuk ke Aplikasi
              </h2>
              <p className="text-sm text-app-muted mt-1 leading-relaxed">
                Ikuti 2 langkah mudah di bawah ini untuk membuka data warga di wilayah Bapak/Ibu.
              </p>
            </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="kodeWilayah" className="block text-sm font-bold text-app-text mb-1.5">
                Langkah 1 — Ketik Kode Wilayah
              </label>
              <div className="relative">
                <KeyRound className="w-5 h-5 text-app-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="kodeWilayah"
                  type="text"
                  autoComplete="username"
                  value={kodeWilayah}
                  onChange={(e) => setKodeWilayah(e.target.value.toUpperCase())}
                  placeholder="Contoh: RW05 atau RW05-RT02"
                  className="w-full pl-11 pr-4 py-3.5 text-base font-mono bg-app-input border border-app-border rounded-xl text-app-text focus:outline-none focus:ring-2 focus:ring-app-primary/20 focus:border-app-primary min-h-[52px]"
                  required
                />
              </div>
              <p className="text-xs text-app-muted mt-1.5">
                Huruf kecil atau besar sama saja. Otomatis dirapikan oleh aplikasi.
              </p>
            </div>

            <div>
              <label htmlFor="pinInput" className="block text-sm font-bold text-app-text mb-1.5">
                Langkah 2 — Ketik PIN Rahasia
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-app-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="pinInput"
                  type={showPin ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Ketik PIN Anda di sini"
                  className="w-full pl-11 pr-28 py-3.5 text-base font-mono bg-app-input border border-app-border rounded-xl text-app-text focus:outline-none focus:ring-2 focus:ring-app-primary/20 focus:border-app-primary min-h-[52px]"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  aria-label={showPin ? 'Sembunyikan PIN' : 'Lihat PIN'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-lg cursor-pointer"
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  {showPin ? 'Tutup' : 'Lihat'}
                </button>
              </div>
              <p className="text-xs text-app-muted mt-1.5">
                Tekan tombol <strong>Lihat</strong> untuk memastikan PIN yang diketik sudah benar.
              </p>
            </div>

            {error && (
              <div className="p-3.5 text-sm font-semibold text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-xl">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-5 bg-app-primary hover:bg-app-primary-hover disabled:opacity-60 text-white text-base font-bold rounded-xl transition-colors cursor-pointer min-h-[54px]"
            >
              {loading ? 'Sedang Memeriksa...' : 'Masuk Sekarang'}
            </button>
          </form>
          </div>
        </section>

        {/* Right column: Friendly Territory Access Guidance (No Direct/Quick Login) */}
        <section className="lg:col-span-6 bg-app-surface border border-app-border rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
          <div>
            <h2 className="text-lg font-bold text-app-text flex items-center gap-2">
              <Users className="w-5 h-5 text-app-primary" />
              Petunjuk Cara Masuk
            </h2>
            <p className="text-sm text-app-muted mt-1 leading-relaxed">
              Demi menjaga kerahasiaan warga, Bapak/Ibu hanya dapat melihat data sesuai wilayah tugas masing-masing.
            </p>
          </div>

          <div className="space-y-3.5 text-sm text-app-muted leading-relaxed">
            <div className="p-4 bg-app-alt border border-app-border rounded-xl">
              <div className="font-bold text-app-primary mb-1">
                1. Untuk Bapak/Ibu Ketua RW (RW 01 – 25)
              </div>
              Ketik <span className="font-mono font-bold text-app-text">RW</span> diikuti nomor RW. Contoh format:{' '}
              <span className="font-mono font-bold text-app-text">RW01</span> sampai{' '}
              <span className="font-mono font-bold text-app-text">RW25</span>, lalu ketik PIN Ketua RW.
            </div>

            <div className="p-4 bg-app-alt border border-app-border rounded-xl">
              <div className="font-bold text-app-primary mb-1">
                2. Untuk Bapak/Ibu Ketua RT (99 RT)
              </div>
              Ketik nomor RW dan RT dipisah tanda strip. Contoh format:{' '}
              <span className="font-mono font-bold text-app-text">RW01-RT01</span> hingga{' '}
              <span className="font-mono font-bold text-app-text">RW25-RT04</span>, lalu ketik PIN Ketua RT.
            </div>

            <div className="p-4 bg-app-input border border-app-border-soft rounded-xl">
              <div className="font-bold text-app-text mb-1">
                Lupa PIN atau Kesulitan Masuk?
              </div>
              Tidak perlu bingung. Silakan hubungi Operator Kantor Kelurahan Mekarsari untuk dibantu cek atau buat ulang PIN baru.
            </div>

            <div className="p-4 bg-app-input border border-app-border-soft rounded-xl">
              <div className="font-bold text-app-text mb-1">
                Huruf Terlalu Kecil?
              </div>
              Gunakan tombol <strong>Huruf: Normal / Besar / Sangat Besar</strong> di kanan atas layar agar tulisan nyaman dibaca.
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-app-border bg-app-surface py-4 px-6 text-center text-xs sm:text-sm font-medium text-app-text">
        <SawargaTitle /> · <span className="font-bold text-[#0F47A8]">S</span>arana{' '}
        <span className="font-bold text-[#C61D3A]">A</span>kses{' '}
        <span className="font-bold text-[#0B7A3A]">Warga</span> Menuju{' '}
        <span className="font-bold text-[#B56500]">Sejahtera</span> · Kelurahan Mekarsari, Kota Banjar
      </footer>
    </div>
  );
};

