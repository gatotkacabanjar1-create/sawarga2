import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, X } from 'lucide-react';
import { changeMyPin } from '../lib/api';

interface ChangePinModalProps {
  kodeWilayah: string;
  nama: string;
  jabatan: string;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export const ChangePinModal: React.FC<ChangePinModalProps> = ({
  kodeWilayah,
  nama,
  jabatan,
  onClose,
  onSuccess,
}) => {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const cur = currentPin.trim();
    const next = newPin.trim();
    const conf = confirmPin.trim();

    if (!cur || !next || !conf) {
      setError('Semua kolom PIN wajib diisi.');
      return;
    }
    if (next.length < 4 || next.length > 24) {
      setError('PIN baru harus terdiri dari 4 hingga 24 karakter.');
      return;
    }
    if (next !== conf) {
      setError('Konfirmasi PIN baru tidak cocok.');
      return;
    }
    if (next === cur) {
      setError('PIN baru harus berbeda dari PIN saat ini.');
      return;
    }

    setSaving(true);
    try {
      const res = await changeMyPin(cur, next, conf);
      onSuccess(res.message);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah PIN.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-app-surface border border-app-border rounded-2xl w-full max-w-lg shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-app-border-soft bg-app-alt flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-app-primary flex items-center gap-2">
              <KeyRound className="w-5 h-5" />
              Ganti PIN Masuk
            </h3>
            <p className="text-sm text-app-muted mt-0.5">
              {jabatan} · {nama} (<span className="font-mono font-semibold">{kodeWilayah}</span>)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-2 text-app-muted hover:text-app-text hover:bg-app-hover rounded-lg cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3.5 text-sm font-semibold text-[#A93232] bg-[#FDF2F2] border border-[#EFC3C3] rounded-xl">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="curPin" className="block text-sm font-bold text-app-text mb-1.5">
              1. Ketik PIN Lama (Yang Sekarang)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-app-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="curPin"
                type={showCurrent ? 'text' : 'password'}
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value)}
                placeholder="Ketik PIN lama Anda"
                className="w-full pl-10 pr-24 py-3 text-base font-mono bg-app-input border border-app-border rounded-xl text-app-text focus:outline-none focus:border-app-primary min-h-[50px]"
                required
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                aria-label="Tampilkan PIN saat ini"
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-lg cursor-pointer"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                {showCurrent ? 'Tutup' : 'Lihat'}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="newPin" className="block text-sm font-bold text-app-text mb-1.5">
              2. Buat PIN Baru (Minimal 4 Angka/Huruf)
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-app-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="newPin"
                type={showNew ? 'text' : 'password'}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                minLength={4}
                maxLength={24}
                placeholder="Pilih PIN yang mudah diingat"
                className="w-full pl-10 pr-24 py-3 text-base font-mono bg-app-input border border-app-border rounded-xl text-app-text focus:outline-none focus:border-app-primary min-h-[50px]"
                required
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                aria-label="Tampilkan PIN baru"
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-lg cursor-pointer"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                {showNew ? 'Tutup' : 'Lihat'}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="confirmPin" className="block text-sm font-bold text-app-text mb-1.5">
              3. Ketik Ulang PIN Baru Sekali Lagi
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-app-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="confirmPin"
                type={showConfirm ? 'text' : 'password'}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
                minLength={4}
                maxLength={24}
                placeholder="Ulangi persis seperti di atas"
                className="w-full pl-10 pr-24 py-3 text-base font-mono bg-app-input border border-app-border rounded-xl text-app-text focus:outline-none focus:border-app-primary min-h-[50px]"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label="Tampilkan konfirmasi PIN baru"
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-lg cursor-pointer"
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                {showConfirm ? 'Tutup' : 'Lihat'}
              </button>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-app-border-soft">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-5 py-3 text-sm font-bold text-app-text bg-app-alt hover:bg-app-hover border border-app-border rounded-xl cursor-pointer min-h-[48px]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 text-sm font-bold text-white bg-app-primary hover:bg-app-primary-hover disabled:opacity-50 rounded-xl cursor-pointer min-h-[48px]"
            >
              {saving ? 'Menyimpan...' : 'Simpan PIN Baru'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
