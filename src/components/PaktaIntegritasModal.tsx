import React, { useState } from 'react';
import { CheckCircle2, LogOut, ShieldCheck } from 'lucide-react';
import { acceptPaktaIntegritas } from '../lib/api';
import { SawargaLogo } from './SawargaLogo';
import type { TerritoryAccount } from '../../shared/types';

interface PaktaIntegritasModalProps {
  account: Omit<TerritoryAccount, 'pin'>;
  onAccepted: (updatedAccount: Omit<TerritoryAccount, 'pin'>, message: string) => void;
  onLogout: () => void;
}

function formatRoleLabel(role: TerritoryAccount['role']): string {
  if (role === 'ADMIN') return 'Admin / Operator Kelurahan Mekarsari';
  if (role === 'RW') return 'Ketua Rukun Warga (RW)';
  return 'Ketua Rukun Tetangga (RT)';
}

function formatScopeLabel(account: Omit<TerritoryAccount, 'pin'>): string {
  if (account.role === 'ADMIN') {
    return 'Seluruh Wilayah Kelurahan Mekarsari (RW 01–25)';
  }
  if (account.role === 'RW') {
    return `Wilayah RW ${account.rw} Kelurahan Mekarsari`;
  }
  return `Wilayah RT ${account.rt} / RW ${account.rw} Kelurahan Mekarsari`;
}

export const PaktaIntegritasModal: React.FC<PaktaIntegritasModalProps> = ({
  account,
  onAccepted,
  onLogout,
}) => {
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const roleClause =
    account.role === 'ADMIN'
      ? 'Menjalankan kewenangan verifikasi, persetujuan perubahan data RT/RW, pengelolaan akun wilayah, serta pengelolaan basis data secara objektif dan dapat dipertanggungjawabkan.'
      : 'Mengajukan koreksi data warga berdasarkan kondisi faktual di lapangan melalui alur resmi ke Admin Kelurahan.';

  const clauses = [
    {
      title: 'Keamanan & Kerahasiaan Data',
      text: 'Menjaga keamanan dan kerahasiaan data pribadi warga (NIK, Nomor KK, alamat, peringkat Desil, status DTSEN, riwayat bansos, dan aduan warga) serta tidak menyebarkannya di luar kepentingan pelayanan kelurahan.',
    },
    {
      title: 'Pengelolaan Data Sebagaimana Mestinya',
      text: `Menggunakan akses akun (${account.kodeWilayah}) hanya untuk pendataan, verifikasi, dan pelayanan warga sesuai kewenangan wilayah tugas. ${roleClause}`,
    },
    {
      title: 'Kerahasiaan Akun & PIN',
      text: 'Menjaga kerahasiaan PIN pribadi, segera mengganti PIN standar bila belum diganti, dan tidak memindahtangankan akun kepada pihak yang tidak berwenang.',
    },
    {
      title: 'Tidak Menyalahgunakan Data',
      text: 'Tidak memanipulasi, menghapus tanpa dasar, atau menyalahgunakan data kependudukan maupun status bantuan sosial untuk kepentingan pribadi, keluarga, atau kelompok tertentu.',
    },
    {
      title: 'Pertanggungjawaban',
      text: 'Bersedia bertanggung jawab penuh serta menerima pencabutan hak akses dan sanksi sesuai ketentuan yang berlaku apabila melanggar komitmen ini.',
    },
  ];

  async function handleConfirm() {
    if (!agreed) {
      setError('Silakan centang pernyataan persetujuan terlebih dahulu.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await acceptPaktaIntegritas();
      onAccepted(res.account, res.message);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan persetujuan Pakta Integritas.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="min-h-screen bg-app-canvas flex flex-col justify-center items-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pakta-modal-title"
    >
      <div className="w-full max-w-2xl bg-app-surface border border-app-border rounded-2xl shadow-lg overflow-hidden">
        {/* Top 4-Color Civic Bar */}
        <div className="flex h-1.5 w-full" aria-hidden="true">
          <div className="flex-1 bg-[#0F47A8]" />
          <div className="flex-1 bg-[#C61D3A]" />
          <div className="flex-1 bg-[#0B7A3A]" />
          <div className="flex-1 bg-[#B56500]" />
        </div>

        {/* Header */}
        <div className="px-5 py-5 sm:px-7 border-b border-app-border-soft bg-app-alt flex items-start gap-3.5">
          <SawargaLogo size={44} className="shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-app-accent">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Persetujuan Penggunaan Pertama Kali</span>
            </div>
            <h1
              id="pakta-modal-title"
              className="text-lg sm:text-xl font-extrabold text-app-primary leading-snug"
            >
              Pakta Integritas SAWARGA SEJAHTERA
            </h1>
            <p className="text-xs sm:text-sm text-app-muted leading-relaxed">
              Pernyataan ini hanya diminta satu kali saat pertama kali menggunakan akun sebagai kesediaan pertanggungjawaban atas keamanan dan pengelolaan data.
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="px-5 py-5 sm:px-7 space-y-5 max-h-[68vh] overflow-y-auto">
          {/* Account Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-app-alt border border-app-border-soft text-xs sm:text-sm">
            <div>
              <div className="text-[11px] font-semibold text-app-muted uppercase tracking-wide">
                Nama Pengguna
              </div>
              <div className="font-bold text-app-text mt-0.5">{account.nama}</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-app-muted uppercase tracking-wide">
                Kode Wilayah
              </div>
              <div className="font-mono font-bold text-app-primary mt-0.5">
                {account.kodeWilayah}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-app-muted uppercase tracking-wide">
                Peran / Jabatan
              </div>
              <div className="font-medium text-app-text mt-0.5">
                {account.jabatan} · {formatRoleLabel(account.role)}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-app-muted uppercase tracking-wide">
                Wilayah Tugas
              </div>
              <div className="font-medium text-app-text mt-0.5">
                {formatScopeLabel(account)}
              </div>
            </div>
          </div>

          {/* Clauses */}
          <div className="space-y-3">
            <h2 className="text-xs sm:text-sm font-bold text-app-primary">
              Dengan melanjutkan ke aplikasi, saya menyatakan bersedia:
            </h2>
            <ol className="space-y-2.5 text-xs sm:text-sm text-app-text leading-relaxed list-decimal pl-5">
              {clauses.map((clause) => (
                <li key={clause.title}>
                  <strong className="text-app-primary">{clause.title}:</strong> {clause.text}
                </li>
              ))}
            </ol>
          </div>

          {error && (
            <div className="p-3 text-xs sm:text-sm font-semibold text-[#A93232] bg-[#FDF2F2] border border-[#EFC3C3] rounded-xl">
              {error}
            </div>
          )}

          {/* Consent Checkbox */}
          <label
            htmlFor="pakta-agree-checkbox"
            className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
              agreed
                ? 'bg-[#ECF9F1] border-[#88CCA2]'
                : 'bg-app-input border-app-border hover:border-app-primary'
            }`}
          >
            <input
              id="pakta-agree-checkbox"
              type="checkbox"
              checked={agreed}
              onChange={(e) => {
                setAgreed(e.target.checked);
                if (error) setError('');
              }}
              className="mt-0.5 w-4 h-4 accent-[#0B7A3A] shrink-0 cursor-pointer"
            />
            <span className="text-xs sm:text-sm font-semibold text-app-text leading-relaxed">
              Saya telah membaca dan menyetujui Pakta Integritas ini serta siap bertanggung jawab atas keamanan, pengelolaan data sebagaimana mestinya, dan tidak menyalahgunakannya.
            </span>
          </label>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 sm:px-7 border-t border-app-border-soft bg-app-alt flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onLogout}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-app-muted hover:text-[#A93232] bg-app-surface hover:bg-[#FDF2F2] border border-app-border rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting || !agreed}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-app-primary hover:bg-app-primary-hover disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors cursor-pointer shadow-xs"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? 'Menyimpan Persetujuan...' : 'Setuju & Masuk Aplikasi'}
          </button>
        </div>
      </div>
    </div>
  );
};
