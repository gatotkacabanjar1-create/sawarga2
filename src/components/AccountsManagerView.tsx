import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileCheck2,
  FolderArchive,
  KeyRound,
  Phone,
  RotateCcw,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  downloadPaktaIntegritas,
  fetchAdminAccounts,
  resetAdminAccount,
  updateAdminAccount,
} from '../lib/api';
import type { ManagedAccountRecord } from '../../shared/types';

interface AccountsManagerViewProps {
  onToast: (message: string) => void;
}

export const AccountsManagerView: React.FC<AccountsManagerViewProps> = ({ onToast }) => {
  const [accounts, setAccounts] = useState<ManagedAccountRecord[]>([]);
  const [adminAccount, setAdminAccount] = useState<Omit<ManagedAccountRecord, 'pin'> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingPakta, setDownloadingPakta] = useState<string | null>(null);

  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'RW' | 'RT'>('ALL');
  const [rwFilter, setRwFilter] = useState('ALL');
  const [showAllPins, setShowAllPins] = useState(false);

  // Edit modal state
  const [editingAccount, setEditingAccount] = useState<ManagedAccountRecord | null>(null);
  const [editNama, setEditNama] = useState('');
  const [editJabatan, setEditJabatan] = useState('');
  const [editNoHp, setEditNoHp] = useState('');
  const [editPin, setEditPin] = useState('');
  const [showModalPin, setShowModalPin] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminAccounts();
      setAccounts(res.accounts);
      setAdminAccount(res.adminAccount || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar akun RT/RW.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const rwOptions = useMemo(() => {
    return Array.from({ length: 25 }, (_, i) => String(i + 1).padStart(2, '0'));
  }, []);

  const filtered = useMemo(() => {
    const keyword = q.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (roleFilter !== 'ALL' && acc.role !== roleFilter) return false;
      if (rwFilter !== 'ALL' && acc.rw !== rwFilter) return false;
      if (keyword) {
        const hay = `${acc.kodeWilayah} ${acc.nama} ${acc.jabatan} ${acc.noHp}`.toLowerCase();
        if (!hay.includes(keyword)) return false;
      }
      return true;
    });
  }, [accounts, q, roleFilter, rwFilter]);

  const totalRw = useMemo(() => accounts.filter((a) => a.role === 'RW').length, [accounts]);
  const totalRt = useMemo(() => accounts.filter((a) => a.role === 'RT').length, [accounts]);
  const customizedCount = useMemo(() => accounts.filter((a) => a.isCustomized).length, [accounts]);
  const paktaAgreedCount = useMemo(
    () => accounts.filter((a) => Boolean(a.paktaAcceptedAt)).length,
    [accounts]
  );

  function formatShortDate(iso?: string): string {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  }

  function openEditModal(acc: ManagedAccountRecord) {
    setEditingAccount(acc);
    setEditNama(acc.nama);
    setEditJabatan(acc.jabatan);
    setEditNoHp(acc.noHp === '-' ? '' : acc.noHp);
    setEditPin(acc.pin);
    setShowModalPin(true);
    setModalError('');
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingAccount) return;
    setModalError('');

    if (!editNama.trim()) {
      setModalError('Nama pejabat wilayah tidak boleh kosong.');
      return;
    }
    if (!editJabatan.trim()) {
      setModalError('Jabatan tidak boleh kosong.');
      return;
    }
    if (editPin.trim().length < 4 || editPin.trim().length > 24) {
      setModalError('PIN harus terdiri dari 4 hingga 24 karakter.');
      return;
    }

    setSaving(true);
    try {
      const res = await updateAdminAccount(editingAccount.kodeWilayah, {
        nama: editNama.trim(),
        jabatan: editJabatan.trim(),
        noHp: editNoHp.trim() || '-',
        pin: editPin.trim(),
      });
      setAccounts((prev) =>
        prev.map((a) => (a.kodeWilayah === res.account.kodeWilayah ? res.account : a))
      );
      onToast(res.message);
      setEditingAccount(null);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Gagal memperbarui data akun.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDownloadPakta(
    tag: string,
    options?: Parameters<typeof downloadPaktaIntegritas>[0],
    successMsg?: string
  ) {
    setError('');
    setDownloadingPakta(tag);
    try {
      await downloadPaktaIntegritas(options);
      onToast(successMsg || 'Dokumen Pakta Integritas berhasil diunduh.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunduh Pakta Integritas.');
    } finally {
      setDownloadingPakta(null);
    }
  }

  async function handleResetDefault() {
    if (!editingAccount) return;
    setModalError('');
    setSaving(true);
    try {
      const res = await resetAdminAccount(editingAccount.kodeWilayah);
      setAccounts((prev) =>
        prev.map((a) => (a.kodeWilayah === res.account.kodeWilayah ? res.account : a))
      );
      onToast(res.message);
      setEditingAccount(null);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Gagal mengembalikan akun ke bawaan.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header & Summary KPIs */}
      <div className="bg-app-surface border border-app-border rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-app-primary flex items-center gap-2">
              <Users className="w-5 h-5" />
              Daftar &amp; Pengaturan Akun Ketua RW &amp; Ketua RT
            </h2>
            <p className="text-xs text-app-muted mt-1">
              Kelola nama pejabat wilayah, jabatan, nomor HP, dan PIN masuk untuk seluruh 25 Ketua RW dan 99 Ketua RT Kelurahan Mekarsari.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAllPins((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-lg transition-colors cursor-pointer"
          >
            {showAllPins ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showAllPins ? 'Samarkan PIN' : 'Tampilkan PIN'}
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="p-3.5 bg-app-alt border border-app-border rounded-lg">
            <div className="text-[11px] font-medium text-app-muted">Total Akun Wilayah</div>
            <div className="text-xl font-bold font-mono tabular-nums text-app-primary mt-0.5">
              {accounts.length}
            </div>
          </div>
          <div className="p-3.5 bg-app-alt border border-app-border rounded-lg">
            <div className="text-[11px] font-medium text-app-muted">Akun Ketua RW</div>
            <div className="text-xl font-bold font-mono tabular-nums text-app-primary mt-0.5">
              {totalRw}
            </div>
          </div>
          <div className="p-3.5 bg-app-alt border border-app-border rounded-lg">
            <div className="text-[11px] font-medium text-app-muted">Akun Ketua RT</div>
            <div className="text-xl font-bold font-mono tabular-nums text-app-primary mt-0.5">
              {totalRt}
            </div>
          </div>
          <div className="p-3.5 bg-[#ECF9F1] border border-[#BBE0C8] rounded-lg">
            <div className="text-[11px] font-medium text-[#1B7A43]">Akun Diperbarui</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#175D34] mt-0.5">
              {customizedCount}
            </div>
          </div>
        </div>
      </div>

      {/* Pakta Integritas Download Center (All Users: Admin + 25 RW + 99 RT) */}
      <div className="bg-app-surface border border-app-border rounded-xl p-5 shadow-xs space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <h3 className="text-sm sm:text-base font-bold text-app-primary flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-app-accent shrink-0" />
              Pakta Integritas Penggunaan Awal ({paktaAgreedCount}/{accounts.length} Akun RT/RW Setuju)
            </h3>
            <p className="text-xs text-app-muted leading-relaxed">
              Persetujuan satu kali saat pertama kali masuk sebagai kesediaan pertanggungjawaban keamanan dan pengelolaan data serta tidak menyalahgunakannya (
              {adminAccount ? adminAccount.nama : 'Admin Kelurahan'}, 25 Ketua RW, dan 99 Ketua RT). Dokumen cetak otomatis mencantumkan status persetujuan digital masing-masing akun.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            disabled={downloadingPakta !== null}
            onClick={() =>
              handleDownloadPakta(
                'ALL_HTML',
                { format: 'html', includeAdmin: true },
                `Pakta Integritas seluruh ${accounts.length + 1} pengguna (Admin, RW, dan RT) berhasil diunduh.`
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-app-primary hover:bg-app-primary-hover disabled:opacity-55 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {downloadingPakta === 'ALL_HTML'
              ? 'Menyiapkan Dokumen...'
              : `Unduh Semua Pakta (${accounts.length + 1} Pengguna · Siap Cetak / PDF)`}
          </button>

          <button
            type="button"
            disabled={downloadingPakta !== null}
            onClick={() =>
              handleDownloadPakta(
                'ALL_ZIP',
                { format: 'zip', includeAdmin: true },
                `Paket ZIP Pakta Integritas per akun (${accounts.length + 1} file) berhasil diunduh.`
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#175D34] bg-[#ECF9F1] hover:bg-[#DFF3E7] border border-[#BCE3CA] disabled:opacity-55 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderArchive className="w-3.5 h-3.5" />
            {downloadingPakta === 'ALL_ZIP'
              ? 'Membuat Arsip ZIP...'
              : 'Unduh Paket Per Akun (.ZIP)'}
          </button>

          <button
            type="button"
            disabled={downloadingPakta !== null}
            onClick={() =>
              handleDownloadPakta(
                'ADMIN_ONLY',
                { format: 'html', kodeWilayah: 'ADMIN' },
                'Pakta Integritas akun Admin Kelurahan berhasil diunduh.'
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border disabled:opacity-55 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            {downloadingPakta === 'ADMIN_ONLY' ? 'Mengunduh...' : 'Pakta Akun Admin'}
          </button>

          {(q || roleFilter !== 'ALL' || rwFilter !== 'ALL') && filtered.length > 0 && (
            <button
              type="button"
              disabled={downloadingPakta !== null}
              onClick={() =>
                handleDownloadPakta(
                  'FILTERED',
                  {
                    format: 'html',
                    role: roleFilter,
                    rw: rwFilter,
                    q: q.trim() || undefined,
                    includeAdmin: false,
                  },
                  `Pakta Integritas untuk ${filtered.length} akun sesuai filter berhasil diunduh.`
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#8C5B14] bg-[#FBF6EA] hover:bg-[#F5ECD7] border border-[#E8D2A3] disabled:opacity-55 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {downloadingPakta === 'FILTERED'
                ? 'Mengunduh...'
                : `Unduh Sesuai Filter (${filtered.length} Akun)`}
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-app-surface border border-app-border rounded-xl p-4 shadow-xs flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[220px]">
          <label className="block text-[11px] font-semibold text-app-muted mb-1">
            Cari Kode Wilayah / Nama / No. HP
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-app-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Contoh: RW05, ASEP, 0813..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary"
            />
          </div>
        </div>

        <div className="w-40">
          <label className="block text-[11px] font-semibold text-app-muted mb-1">
            Tingkatan Akun
          </label>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'ALL' | 'RW' | 'RT')}
            className="w-full px-3 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary"
          >
            <option value="ALL">Semua (RW &amp; RT)</option>
            <option value="RW">Ketua RW (25)</option>
            <option value="RT">Ketua RT (99)</option>
          </select>
        </div>

        <div className="w-40">
          <label className="block text-[11px] font-semibold text-app-muted mb-1">
            Filter RW
          </label>
          <select
            value={rwFilter}
            onChange={(e) => setRwFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary"
          >
            <option value="ALL">Semua RW (01–25)</option>
            {rwOptions.map((rw) => (
              <option key={rw} value={rw}>
                RW {rw}
              </option>
            ))}
          </select>
        </div>

        {(q || roleFilter !== 'ALL' || rwFilter !== 'ALL') && (
          <button
            type="button"
            onClick={() => {
              setQ('');
              setRoleFilter('ALL');
              setRwFilter('ALL');
            }}
            className="px-3 py-2 text-xs font-semibold text-app-muted hover:text-app-primary bg-app-alt border border-app-border rounded-lg cursor-pointer"
          >
            Reset Filter
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 text-xs font-medium text-[#A93232] bg-[#FDF2F2] border border-[#F2C6C6] rounded-lg">
          {error}
        </div>
      )}

      {/* Directory Table */}
      <div className="bg-app-surface border border-app-border rounded-xl shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-app-border-soft bg-app-alt flex items-center justify-between text-xs text-app-muted">
          <span>
            Menampilkan <strong className="text-app-primary font-mono tabular-nums">{filtered.length}</strong> dari{' '}
            <span className="font-mono tabular-nums">{accounts.length}</span> akun RT/RW
          </span>
          <span className="text-[11px] text-app-muted">
            Klik &ldquo;Ubah Akun&rdquo; untuk memperbarui nama pengurus, nomor HP, jabatan, atau PIN.
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-app-border-soft bg-app-input text-[11px] font-semibold text-app-muted uppercase tracking-wider">
                <th className="py-3 px-4">Kode Wilayah</th>
                <th className="py-3 px-4">Tingkatan</th>
                <th className="py-3 px-4">Jabatan</th>
                <th className="py-3 px-4">Nama Pejabat</th>
                <th className="py-3 px-4">No. HP</th>
                <th className="py-3 px-4">PIN</th>
                <th className="py-3 px-4">Pakta Awal</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-app-border-soft text-xs">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-app-muted">
                    Memuat daftar akun RT/RW Kelurahan Mekarsari...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-app-muted">
                    Tidak ada akun RT/RW yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filtered.map((acc) => (
                  <tr key={acc.kodeWilayah} className="hover:bg-app-alt/70 transition-colors">
                    <td className="py-2.5 px-4 font-mono font-bold text-app-primary whitespace-nowrap">
                      {acc.kodeWilayah}
                    </td>
                    <td className="py-2.5 px-4 text-app-text whitespace-nowrap">
                      {acc.role === 'RW' ? `Ketua RW ${acc.rw}` : `Ketua RT ${acc.rt}/${acc.rw}`}
                    </td>
                    <td className="py-2.5 px-4 text-app-text">{acc.jabatan}</td>
                    <td className="py-2.5 px-4 font-semibold text-app-text">{acc.nama}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-app-muted whitespace-nowrap">
                      {acc.noHp}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-app-text whitespace-nowrap">
                      {showAllPins ? acc.pin : '••••••'}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      {acc.paktaAcceptedAt ? (
                        <div>
                          <div className="font-semibold text-[#1B7A43]">Sudah Setuju</div>
                          <div className="text-[11px] text-app-muted font-mono tabular-nums">
                            {formatShortDate(acc.paktaAcceptedAt)}
                          </div>
                        </div>
                      ) : (
                        <span className="text-app-muted">Belum</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      {acc.isCustomized ? (
                        <span className="font-semibold text-[#1B7A43]">Diperbarui</span>
                      ) : (
                        <span className="text-app-muted">Standar</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={downloadingPakta !== null}
                          onClick={() =>
                            handleDownloadPakta(
                              `ROW_${acc.kodeWilayah}`,
                              { format: 'html', kodeWilayah: acc.kodeWilayah },
                              `Pakta Integritas ${acc.kodeWilayah} (${acc.nama}) berhasil diunduh.`
                            )
                          }
                          title={`Unduh Pakta Integritas untuk ${acc.kodeWilayah}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#175D34] bg-[#ECF9F1] hover:bg-[#DFF3E7] border border-[#BCE3CA] disabled:opacity-55 rounded-md transition-colors cursor-pointer"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" />
                          Pakta
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(acc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-md transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Ubah Akun
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Account Modal */}
      {editingAccount && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-app-surface border border-app-border rounded-xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-app-border-soft bg-app-alt flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-app-primary">
                  Ubah Akun Wilayah · <span className="font-mono">{editingAccount.kodeWilayah}</span>
                </h3>
                <p className="text-xs text-app-muted mt-0.5">
                  Perubahan langsung berlaku pada daftar wilayah, rekapitulasi, dan akses masuk.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                aria-label="Tutup"
                className="p-1 text-app-muted hover:text-app-text rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-4">
              {modalError && (
                <div className="p-3 text-xs text-[#A93232] bg-[#FDF2F2] border border-[#EFC3C3] rounded-lg">
                  {modalError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-app-text mb-1">
                  Nama Pejabat Wilayah
                </label>
                <input
                  type="text"
                  value={editNama}
                  onChange={(e) => setEditNama(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-app-text mb-1">
                  Jabatan
                </label>
                <input
                  type="text"
                  value={editJabatan}
                  onChange={(e) => setEditJabatan(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-app-text mb-1">
                  Nomor HP / WhatsApp
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-app-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={editNoHp}
                    onChange={(e) => setEditNoHp(e.target.value)}
                    placeholder="Contoh: 081234567890 (atau kosongkan)"
                    className="w-full pl-8 pr-3 py-2 text-xs font-mono bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-app-text mb-1">
                  PIN Masuk ({editingAccount.role === 'RW' ? 'Standar RW: 111111' : 'Standar RT: 222222'})
                </label>
                <div className="relative">
                  <KeyRound className="w-3.5 h-3.5 text-app-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showModalPin ? 'text' : 'password'}
                    value={editPin}
                    onChange={(e) => setEditPin(e.target.value)}
                    minLength={4}
                    maxLength={24}
                    className="w-full pl-8 pr-10 py-2 text-xs font-mono bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowModalPin((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-app-muted hover:text-app-primary cursor-pointer"
                    aria-label="Tampilkan atau sembunyikan PIN"
                  >
                    {showModalPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-app-border-soft">
                {editingAccount.isCustomized || editingAccount.paktaAcceptedAt ? (
                  <button
                    type="button"
                    onClick={handleResetDefault}
                    disabled={saving}
                    title="Mengembalikan PIN bawaan dan meminta persetujuan ulang Pakta Integritas pada login berikutnya"
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#9A6315] bg-[#FDF6E8] hover:bg-[#F9ECCF] border border-[#EBD1A0] rounded-lg cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset &amp; Minta Pakta Ulang
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingAccount(null)}
                    disabled={saving}
                    className="px-3.5 py-2 text-xs font-semibold text-app-muted bg-app-alt hover:bg-app-hover rounded-lg cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 text-xs font-semibold text-white bg-app-primary hover:bg-app-primary-hover disabled:opacity-50 rounded-lg cursor-pointer"
                  >
                    {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
