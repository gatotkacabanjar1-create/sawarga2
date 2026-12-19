import React, { useRef, useState } from 'react';
import { Lock, RotateCcw, ShieldAlert, Trash2, Upload, X } from 'lucide-react';
import { clearCsvDatabase, restoreOfficialDatabase, uploadCustomCsv } from '../lib/api';
import { CloudBackupPanel } from './CloudBackupPanel';

interface CsvManagerModalProps {
  onClose: () => void;
  onUpdated: (message: string) => void;
}

export const CsvManagerModal: React.FC<CsvManagerModalProps> = ({ onClose, onUpdated }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Security gate state for Restore Official DB
  const [showRestoreGuard, setShowRestoreGuard] = useState(false);
  const [restorePin, setRestorePin] = useState('');
  const [restoreConfirm, setRestoreConfirm] = useState('');

  // Security gate state for Clear DB
  const [showClearGuard, setShowClearGuard] = useState(false);
  const [clearPin, setClearPin] = useState('');
  const [clearConfirm, setClearConfirm] = useState('');

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const text = await file.text();
      const res = await uploadCustomCsv(text);
      onUpdated(res.message);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah file CSV.');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function handleRestore(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!restorePin.trim()) {
      setError('Masukkan PIN Admin terlebih dahulu untuk memulihkan database resmi.');
      return;
    }
    if (restoreConfirm.trim().toUpperCase() !== 'PULIHKAN') {
      setError('Ketik kata konfirmasi PULIHKAN untuk melanjutkan pemulihan database.');
      return;
    }
    setBusy(true);
    try {
      const res = await restoreOfficialDatabase(restorePin.trim(), restoreConfirm.trim().toUpperCase());
      onUpdated(res.message);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memulihkan database resmi.');
    } finally {
      setBusy(false);
    }
  }

  async function handleClear(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!clearPin.trim()) {
      setError('Masukkan PIN Admin terlebih dahulu untuk mengosongkan database.');
      return;
    }
    if (clearConfirm.trim().toUpperCase() !== 'KOSONGKAN') {
      setError('Ketik kata konfirmasi KOSONGKAN untuk melanjutkan pengosongan database.');
      return;
    }
    setBusy(true);
    try {
      const res = await clearCsvDatabase(clearPin.trim(), clearConfirm.trim().toUpperCase());
      onUpdated(res.message);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengosongkan database.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-app-surface border border-app-border rounded-xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-app-border-soft bg-app-alt flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-app-primary">
              Kelola Database CSV (Khusus Admin Kelurahan)
            </h3>
            <p className="text-xs text-app-muted mt-0.5">
              Unggah file CSV baru (pemisah ; atau ,), pulihkan data resmi Mekarsari, atau kosongkan database.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 text-app-muted hover:text-app-text rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 text-xs text-[#A93232] bg-[#FDF2F2] border border-[#EFC3C3] rounded-lg">
              {error}
            </div>
          )}

          <CloudBackupPanel
            onRestored={(msg) => {
              onUpdated(msg);
            }}
          />

          {/* 1. Upload CSV */}
          <div className="p-4 bg-app-input border border-app-border rounded-lg space-y-2">
            <div className="text-sm font-semibold text-app-text">1. Unggah File CSV Baru</div>
            <p className="text-xs text-app-muted">
              Kolom tabel Data Penduduk dan filter akan menyesuaikan otomatis dengan struktur CSV yang diunggah.
            </p>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileUpload}
              disabled={busy}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-app-primary hover:bg-app-primary-hover disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              {busy ? 'Memproses...' : 'Pilih & Unggah File CSV'}
            </button>
          </div>

          {/* 2. Restore Official with Security Gate */}
          <div className="p-4 bg-[#ECF9F1] border border-[#BBE0C8] rounded-lg space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold text-[#175D34]">
                2. Pulihkan Database Resmi Mekarsari
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B7A43]">
                <Lock className="w-3.5 h-3.5" />
                Dilindungi PIN
              </span>
            </div>
            <p className="text-xs text-[#1B7A43]">
              Mengembalikan data master resmi Kelurahan Mekarsari (45 kolom Data Penduduk lengkap) dan mengatur ulang CSV unggahan.
            </p>

            {!showRestoreGuard ? (
              <button
                type="button"
                onClick={() => {
                  setShowRestoreGuard(true);
                  setShowClearGuard(false);
                  setError('');
                }}
                disabled={busy}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1B7A43] hover:bg-[#156336] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Pulihkan Database Resmi Mekarsari
              </button>
            ) : (
              <form
                onSubmit={handleRestore}
                className="p-3 bg-app-surface border border-[#BBE0C8] rounded-lg space-y-2.5"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#175D34]">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  Verifikasi Keamanan Admin Diperlukan
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#175D34] mb-1">
                      PIN Admin
                    </label>
                    <input
                      type="password"
                      value={restorePin}
                      onChange={(e) => setRestorePin(e.target.value)}
                      placeholder="Masukkan PIN Admin"
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-app-input border border-[#BBE0C8] rounded-md focus:outline-none focus:border-[#1B7A43]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#175D34] mb-1">
                      Ketik: PULIHKAN
                    </label>
                    <input
                      type="text"
                      value={restoreConfirm}
                      onChange={(e) => setRestoreConfirm(e.target.value.toUpperCase())}
                      placeholder="PULIHKAN"
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-app-input border border-[#BBE0C8] rounded-md focus:outline-none focus:border-[#1B7A43]"
                      required
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1B7A43] hover:bg-[#156336] disabled:opacity-50 rounded-md cursor-pointer"
                  >
                    {busy ? 'Memulihkan...' : 'Konfirmasi Pulihkan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowRestoreGuard(false);
                      setRestorePin('');
                      setRestoreConfirm('');
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-app-muted bg-app-alt rounded-md cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* 3. Clear Database with Security Gate */}
          <div className="p-4 bg-[#FDF2F2] border border-[#EFC3C3] rounded-lg space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold text-[#9B2C2C]">
                3. Kosongkan Data & Kolom
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A93232]">
                <Lock className="w-3.5 h-3.5" />
                Dilindungi PIN
              </span>
            </div>
            <p className="text-xs text-[#A93232]">
              Menghapus seluruh baris dan kolom aktif sementara hingga file CSV baru diunggah atau database resmi dipulihkan.
            </p>

            {!showClearGuard ? (
              <button
                type="button"
                onClick={() => {
                  setShowClearGuard(true);
                  setShowRestoreGuard(false);
                  setError('');
                }}
                disabled={busy}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#A93232] bg-app-surface hover:bg-[#F9E3E3] border border-[#E5AEAE] rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Kosongkan Database
              </button>
            ) : (
              <form
                onSubmit={handleClear}
                className="p-3 bg-app-surface border border-[#E5AEAE] rounded-lg space-y-2.5"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9B2C2C]">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  Tindakan Sensitif: Masukkan PIN Admin &amp; Konfirmasi
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#9B2C2C] mb-1">
                      PIN Admin
                    </label>
                    <input
                      type="password"
                      value={clearPin}
                      onChange={(e) => setClearPin(e.target.value)}
                      placeholder="Masukkan PIN Admin"
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#FDF7F7] border border-[#E5AEAE] rounded-md focus:outline-none focus:border-[#A93232]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#9B2C2C] mb-1">
                      Ketik: KOSONGKAN
                    </label>
                    <input
                      type="text"
                      value={clearConfirm}
                      onChange={(e) => setClearConfirm(e.target.value.toUpperCase())}
                      placeholder="KOSONGKAN"
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#FDF7F7] border border-[#E5AEAE] rounded-md focus:outline-none focus:border-[#A93232]"
                      required
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#A93232] hover:bg-[#8E2626] disabled:opacity-50 rounded-md cursor-pointer"
                  >
                    {busy ? 'Mengosongkan...' : 'Konfirmasi Kosongkan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowClearGuard(false);
                      setClearPin('');
                      setClearConfirm('');
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-app-muted bg-app-alt rounded-md cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
