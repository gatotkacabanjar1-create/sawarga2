import React from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  KeyRound,
  LogOut,
  MessageCircleHeart,
  Search,
  ShieldCheck,
  UserPen,
} from 'lucide-react';
import type { ResidentSummaryKpi, TerritoryAccount } from '../../shared/types';

interface RtRwHomeViewProps {
  account: Omit<TerritoryAccount, 'pin'>;
  kpi: ResidentSummaryKpi;
  loadingKpi?: boolean;
  pendingApprovalCount: number;
  onOpenData: (quickMode?: 'ALL' | 'BELUM_TERIMA' | 'LANSIA' | 'ANOMALI') => void;
  onOpenRekap: () => void;
  onOpenStatusUsulan: () => void;
  onOpenCurhat: () => void;
  onOpenGuide: () => void;
  onOpenChangePin: () => void;
  onLogout: () => void;
}

export const RtRwHomeView: React.FC<RtRwHomeViewProps> = ({
  account,
  kpi,
  loadingKpi,
  pendingApprovalCount,
  onOpenData,
  onOpenRekap,
  onOpenStatusUsulan,
  onOpenCurhat,
  onOpenGuide,
  onOpenChangePin,
  onLogout,
}) => {
  const fmt = (n: number) => n.toLocaleString('id-ID');
  const isRw = account.role === 'RW';
  const wilayahText = isRw
    ? `Seluruh warga di RW ${account.rw}`
    : `Hanya warga di RT ${account.rt} / RW ${account.rw}`;

  const menuCards = [
    {
      id: 'cari-warga',
      title: 'Cari Data Warga',
      desc: isRw
        ? 'Lihat daftar warga di RW Anda, cari nama, atau cek siapa yang sudah dapat bantuan.'
        : 'Lihat daftar warga di RT Anda, cari nama, atau cek siapa yang sudah dapat bantuan.',
      actionLabel: 'Buka Daftar Warga',
      icon: Search,
      onClick: () => onOpenData('ALL'),
      highlight: true,
    },
    {
      id: 'perbaiki-data',
      title: 'Usulkan Perbaikan Data',
      desc: 'Kalau ada alamat, nomor RT/RW, atau keterangan warga yang keliru, usulkan perbaikannya di sini.',
      actionLabel: 'Pilih Warga untuk Diperbaiki',
      icon: UserPen,
      onClick: () => onOpenData('ANOMALI'),
      badgeText:
        kpi.anomaliCount > 0 ? `${fmt(kpi.anomaliCount)} data perlu dicek` : undefined,
      highlight: false,
    },
    {
      id: 'status-usulan',
      title: 'Cek Hasil Usulan Saya',
      desc: 'Lihat apakah usulan perbaikan data yang sudah dikirim disetujui atau masih diperiksa Admin.',
      actionLabel: 'Lihat Status Usulan',
      icon: ClipboardCheck,
      onClick: onOpenStatusUsulan,
      badgeText:
        pendingApprovalCount > 0
          ? `${pendingApprovalCount} sedang diperiksa Admin`
          : undefined,
      highlight: false,
    },
    {
      id: 'grafik-laporan',
      title: 'Grafik & Simpan Laporan',
      desc: isRw
        ? 'Lihat gambar grafik bantuan per RT dan simpan daftar penerima ke HP atau komputer.'
        : 'Lihat gambar grafik bantuan di RT Anda dan simpan daftar penerima ke HP atau komputer.',
      actionLabel: 'Buka Grafik & Laporan',
      icon: BarChart3,
      onClick: onOpenRekap,
      highlight: false,
    },
    {
      id: 'tanya-sari',
      title: 'Tanya Asisten SARI',
      desc: 'Bingung soal aturan bantuan sosial atau ada keluhan warga? Tanyakan dengan bahasa biasa.',
      actionLabel: 'Mulai Tanya Jawab',
      icon: MessageCircleHeart,
      onClick: onOpenCurhat,
      highlight: false,
    },
    {
      id: 'cara-pakai',
      title: 'Cara Pakai Aplikasi',
      desc: 'Langkah penggunaan aplikasi untuk ' + (isRw ? 'Ketua RW.' : 'Ketua RT.'),
      actionLabel: 'Baca Panduan',
      icon: BookOpen,
      onClick: onOpenGuide,
      highlight: false,
    },
  ];

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Friendly Welcome Greeting Banner (Compact) */}
      <section className="bg-app-surface border border-app-border rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-app-muted">
            {isRw ? 'Halaman Utama Ketua RW' : 'Halaman Utama Ketua RT'}
            <span aria-hidden="true"> · </span>
            <span>{wilayahText}</span>
          </div>
          <h1 className="text-lg sm:text-2xl font-bold text-app-primary tracking-tight leading-snug">
            Selamat datang, Bapak/Ibu {account.nama}
          </h1>
          <p className="text-xs sm:text-sm text-app-text max-w-2xl leading-snug">
            Pilih menu di bawah sesuai keperluan. Setiap usulan perbaikan diperiksa dulu oleh Admin Kelurahan sehingga data utama tetap aman.
          </p>
        </div>

        {/* 3 Compact Quick Summary Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onOpenData('ALL')}
            className="text-left px-3 py-2.5 sm:px-4 sm:py-3 bg-app-alt hover:bg-app-hover border border-app-border rounded-xl transition-colors cursor-pointer"
          >
            <div className="text-[11px] sm:text-xs font-bold text-app-primary truncate">
              Warga Terdaftar
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-app-primary leading-tight">
                {loadingKpi ? '—' : fmt(kpi.totalWarga)}
              </span>
              <span className="text-[11px] text-app-muted tabular-nums">
                {loadingKpi ? '' : `${fmt(kpi.totalKk)} KK`}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenData('ALL')}
            className="text-left px-3 py-2.5 sm:px-4 sm:py-3 bg-[#E0F5E9] hover:bg-[#CDEFD9] border border-[#166A38] rounded-xl transition-colors cursor-pointer"
          >
            <div className="text-[11px] sm:text-xs font-bold text-[#0B4724] truncate">
              Terima Bantuan
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-[#0B4724] leading-tight">
                {loadingKpi ? '—' : fmt(kpi.penerimaBantuan)}
              </span>
              <span className="text-[11px] font-semibold text-[#115830] tabular-nums">
                {loadingKpi ? '' : `${kpi.cakupanBantuanPersen}%`}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenData(kpi.anomaliCount > 0 ? 'ANOMALI' : 'BELUM_TERIMA')}
            className="col-span-2 sm:col-span-1 text-left px-3 py-2.5 sm:px-4 sm:py-3 bg-[#FFF1CE] hover:bg-[#FDE6AD] border border-[#B36B00] rounded-xl transition-colors cursor-pointer"
          >
            <div className="text-[11px] sm:text-xs font-bold text-[#5E3600] truncate">
              {kpi.anomaliCount > 0 ? 'Data Perlu Diperbaiki' : 'Warga Lansia (60+)'}
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-[#5E3600] leading-tight">
                {loadingKpi ? '—' : fmt(kpi.anomaliCount > 0 ? kpi.anomaliCount : kpi.totalLansia)}
              </span>
              <span className="text-[11px] font-medium text-[#6B3E00]">
                {kpi.anomaliCount > 0 ? 'RT/RW kosong / 00' : 'lihat daftar'}
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* Compact Friendly Action Grid */}
      <section className="space-y-2">
        <h2 className="text-sm sm:text-base font-bold text-app-primary px-0.5">
          Menu Utama
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
          {menuCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={card.onClick}
                className={`group text-left rounded-xl p-3.5 sm:p-4 border transition-colors flex flex-col justify-between gap-2.5 cursor-pointer ${
                  card.highlight
                    ? 'bg-app-primary text-white border-app-primary hover:bg-app-primary-hover'
                    : 'bg-app-surface text-app-text border-app-border hover:bg-app-hover'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2.5">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        card.highlight
                          ? 'bg-white/15 text-white'
                          : 'bg-app-alt text-app-primary border border-app-border-soft'
                      }`}
                    >
                      <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    {card.badgeText && (
                      <span
                        className={`text-[11px] font-extrabold leading-tight text-right ${
                          card.highlight ? 'text-[#FFE066]' : 'text-[#7A4300]'
                        }`}
                      >
                        {card.badgeText}
                      </span>
                    )}
                  </div>

                  <div className="space-y-0.5">
                    <h3
                      className={`text-sm sm:text-base font-extrabold leading-snug ${
                        card.highlight ? 'text-white' : 'text-app-primary'
                      }`}
                    >
                      {card.title}
                    </h3>
                    <p
                      className={`text-xs leading-snug line-clamp-2 ${
                        card.highlight ? 'text-white/95' : 'text-app-muted'
                      }`}
                    >
                      {card.desc}
                    </p>
                  </div>
                </div>

                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-bold pt-2 border-t ${
                    card.highlight
                      ? 'text-white border-white/20'
                      : 'text-app-primary border-app-border-soft'
                  }`}
                >
                  <span>{card.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Compact Reassurance & Account Buttons */}
      <section className="bg-app-surface border border-app-border rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 max-w-2xl">
          <ShieldCheck className="w-5 h-5 text-[#1B7A43] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <h3 className="text-xs sm:text-sm font-bold text-app-primary">
              Keamanan Akun &amp; Bantuan
            </h3>
            <p className="text-[11px] sm:text-xs text-app-muted leading-snug">
              Ganti PIN secara berkala agar data warga aman. Bila lupa PIN atau butuh bantuan, hubungi Operator Kelurahan Mekarsari.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenChangePin}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-lg transition-colors cursor-pointer min-h-[38px]"
          >
            <KeyRound className="w-3.5 h-3.5" />
            Ganti PIN
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#A93232] bg-[#FDF2F2] hover:bg-[#F9E3E3] border border-[#EFC3C3] rounded-lg transition-colors cursor-pointer min-h-[38px]"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </section>
    </div>
  );
};
