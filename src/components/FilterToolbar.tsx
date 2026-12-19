import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  FileSpreadsheet,
  FolderArchive,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { ResidentFilterParams, UserRole } from '../../shared/types';

interface FilterToolbarProps {
  role: UserRole;
  userRw: string;
  userRt: string;
  filters: ResidentFilterParams;
  onChange: (next: ResidentFilterParams) => void;
  onReset: () => void;
  availableRws: string[];
  availableRts: string[];
  onExportFiltered: () => void;
  onExportRekap: (scope: 'rt' | 'rw' | 'kelurahan') => void;
  onExportRwBundle?: () => void;
  onOpenCsvModal?: () => void;
  exporting?: boolean;
}

export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  role,
  userRw,
  userRt,
  filters,
  onChange,
  onReset,
  availableRws,
  availableRts,
  onExportFiltered,
  onExportRekap,
  onExportRwBundle,
  onOpenCsvModal,
  exporting,
}) => {
  const isSimpleMode = role !== 'ADMIN';
  const [showAdvanced, setShowAdvanced] = useState(!isSimpleMode);

  const update = (patch: Partial<ResidentFilterParams>) => {
    onChange({ ...filters, ...patch, page: 1 });
  };

  const hasActiveFilter =
    Boolean(filters.q) ||
    (filters.year && filters.year !== 'ALL') ||
    (filters.program && filters.program !== 'ALL') ||
    (filters.condition && filters.condition !== 'ALL') ||
    (role === 'RW' && filters.rt && filters.rt !== 'ALL') ||
    Boolean(filters.anomalyOnly);

  if (isSimpleMode) {
    return (
      <div className="bg-app-surface border border-app-border rounded-xl p-3 sm:p-3.5 space-y-2.5">
        {/* Compact Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-app-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="simpleSearch"
            type="text"
            aria-label="Cari nama warga, alamat, atau NIK"
            value={filters.q || ''}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="Ketik nama warga, alamat, atau NIK..."
            className="w-full pl-9 pr-16 py-2 text-sm bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary min-h-[40px]"
          />
          {filters.q && (
            <button
              type="button"
              onClick={() => update({ q: '' })}
              className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-md cursor-pointer"
            >
              <X className="w-3 h-3" />
              Hapus
            </button>
          )}
        </div>

        {/* Compact One-Tap Quick Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onReset}
            className={`px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors cursor-pointer min-h-[34px] ${
              !hasActiveFilter
                ? 'bg-app-primary text-white border-app-primary'
                : 'bg-app-alt text-app-text border-app-border hover:bg-app-hover'
            }`}
          >
            Semua Warga
          </button>
          <button
            type="button"
            onClick={() => update({ condition: 'LANSIA', program: 'ALL', anomalyOnly: false })}
            className={`px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors cursor-pointer min-h-[34px] ${
              filters.condition === 'LANSIA'
                ? 'bg-app-primary text-white border-app-primary'
                : 'bg-app-alt text-app-text border-app-border hover:bg-app-hover'
            }`}
          >
            Lansia (60+)
          </button>
          <button
            type="button"
            onClick={() => update({ program: 'BELUM_TERIMA', condition: 'ALL', anomalyOnly: false })}
            className={`px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors cursor-pointer min-h-[34px] ${
              filters.program === 'BELUM_TERIMA'
                ? 'bg-app-primary text-white border-app-primary'
                : 'bg-app-alt text-app-text border-app-border hover:bg-app-hover'
            }`}
          >
            Belum Bantuan
          </button>
          <button
            type="button"
            onClick={() => update({ anomalyOnly: !filters.anomalyOnly })}
            className={`px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors cursor-pointer min-h-[34px] ${
              filters.anomalyOnly
                ? 'bg-[#A93232] text-white border-[#A93232]'
                : 'bg-[#FDF2F2] text-[#A93232] border-[#EFC3C3] hover:bg-[#F9E3E3]'
            }`}
          >
            Data Salah (00)
          </button>
        </div>

        {/* Toggle More Filters + Compact Download Actions */}
        <div className="pt-2 border-t border-app-border-soft flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-app-primary bg-app-surface hover:bg-app-hover border border-app-border rounded-lg transition-colors cursor-pointer min-h-[34px]"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {showAdvanced ? 'Tutup Saring' : 'Saring Lengkap'}
              {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-app-muted hover:text-app-primary bg-app-alt border border-app-border rounded-lg transition-colors cursor-pointer min-h-[34px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onExportFiltered}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px]"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>

            <button
              type="button"
              onClick={() => onExportRekap(role === 'RT' ? 'rt' : 'rw')}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-[#175D34] bg-[#ECF9F1] hover:bg-[#DFF3E7] border border-[#BCE3CA] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px]"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              {role === 'RT' ? `Rekap RT ${userRt}` : `Rekap RW ${userRw}`}
            </button>

            {role === 'RW' && onExportRwBundle && (
              <button
                type="button"
                onClick={onExportRwBundle}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-app-primary bg-app-canvas hover:bg-app-hover border border-app-border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px]"
              >
                <FolderArchive className="w-3.5 h-3.5" />
                Paket ZIP
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Advanced Dropdowns */}
        {showAdvanced && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-app-border-soft">
            <div>
              <label className="block text-[11px] font-semibold text-app-text mb-1">
                Tahun Bantuan
              </label>
              <select
                value={filters.year || 'ALL'}
                onChange={(e) => update({ year: e.target.value })}
                className="w-full px-2.5 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary min-h-[38px]"
              >
                <option value="ALL">Semua Tahun</option>
                <option value="2024">2024 (APBD / DBHCHT)</option>
                <option value="2025">2025 (APBD / DBHCHT)</option>
                <option value="2026">2026 (PKH / Sembako / Rastra / PBI)</option>
                <option value="2027">2027 (Usulan &amp; Rekomendasi)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-app-text mb-1">
                Jenis Bantuan
              </label>
              <select
                value={filters.program || 'ALL'}
                onChange={(e) => update({ program: e.target.value })}
                className="w-full px-2.5 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary min-h-[38px]"
              >
                <option value="ALL">Semua Jenis</option>
                <option value="PKH">PKH</option>
                <option value="SEMBAKO">Sembako / BPNT</option>
                <option value="RASTRA">Rastra (Beras)</option>
                <option value="PBI-JK">PBI-JK (BPJS Gratis)</option>
                <option value="APBD">Bantuan APBD</option>
                <option value="DBHCHT">Bantuan DBHCHT</option>
                <option value="LANSIA_BANSOS">Bantuan Lansia</option>
                <option value="DIS_DBHCHT">Bantuan Disabilitas</option>
                <option value="REKOM_BANSOS_2027">Usulan Bansos 2027</option>
                <option value="BELUM_TERIMA">Belum Dapat Bantuan</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-app-text mb-1">
                Kondisi Warga
              </label>
              <select
                value={filters.condition || 'ALL'}
                onChange={(e) => update({ condition: e.target.value })}
                className="w-full px-2.5 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary min-h-[38px]"
              >
                <option value="ALL">Semua Kondisi</option>
                <option value="DESIL_1_2">Desil 1–2</option>
                <option value="DESIL_3_4">Desil 3–4</option>
                <option value="DESIL_5_10">Desil 5–10</option>
                <option value="BELUM_DESIL">Belum Ada Desil</option>
                <option value="LANSIA">Lansia (60+)</option>
                <option value="DEWASA">Dewasa (18–59)</option>
                <option value="ANAK_BALITA">Anak / Balita (0–17)</option>
                <option value="DISABILITAS">Disabilitas</option>
                <option value="DTSEN_NONAKTIF">Non-Aktif</option>
                <option value="RENTAN_KESEHATAN">Rentan Kesehatan</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-app-text mb-1">
                Pilih RT
              </label>
              <select
                value={role === 'RT' ? userRt : filters.rt || 'ALL'}
                disabled={role === 'RT'}
                onChange={(e) => update({ rt: e.target.value })}
                className="w-full px-2.5 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text disabled:opacity-70 focus:outline-none focus:border-app-primary min-h-[38px]"
              >
                {role === 'RT' ? (
                  <option value={userRt}>RT {userRt}</option>
                ) : (
                  <>
                    <option value="ALL">Semua RT</option>
                    {availableRts.map((rt) => (
                      <option key={rt} value={rt}>
                        RT {rt} {rt === '00' || !rt ? '(Kosong)' : ''}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-app-surface border border-app-border rounded-xl p-3 sm:p-3.5 space-y-2.5">
      {/* Row 1: Search & Action Buttons (Admin Mode) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="relative flex-1 max-w-xl">
          <Search className="w-4 h-4 text-app-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.q || ''}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="Cari nama warga, NIK, nomor KK, atau alamat..."
            className="w-full pl-9 pr-3 py-1.5 text-sm bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:ring-2 focus:ring-app-primary/20 focus:border-app-primary min-h-[38px]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportFiltered}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download CSV Terfilter
          </button>

          <button
            type="button"
            onClick={() => onExportRekap('rt')}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1B7A43] bg-[#ECF9F1] hover:bg-[#DFF3E7] border border-[#BCE3CA] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Download Rekap Bansos RT
          </button>

          <button
            type="button"
            onClick={() => onExportRekap('rw')}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Download Rekap Bansos RW
          </button>

          {onExportRwBundle && (
            <button
              type="button"
              onClick={onExportRwBundle}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#175D34] bg-[#ECF9F1] hover:bg-[#DFF3E7] border border-[#BCE3CA] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderArchive className="w-3.5 h-3.5" />
              {filters.rw && filters.rw !== 'ALL'
                ? `Download Paket RW ${filters.rw} (Per RT .ZIP)`
                : 'Download Paket Per RW (File Per RT .ZIP)'}
            </button>
          )}

          <button
            type="button"
            onClick={() => onExportRekap('kelurahan')}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#8C5B14] bg-[#FBF6EA] hover:bg-[#F5ECD7] border border-[#E8D2A3] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Download Rekap Satu Kelurahan
          </button>

          {onOpenCsvModal && (
            <button
              type="button"
              onClick={onOpenCsvModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-app-primary hover:bg-app-primary-hover rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kelola CSV
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Multi-dimensional Filters */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2 border-t border-app-border-soft">
        <div>
          <label className="block text-[11px] font-semibold text-app-muted mb-1">
            Tahun Program
          </label>
          <select
            value={filters.year || 'ALL'}
            onChange={(e) => update({ year: e.target.value })}
            className="w-full px-2.5 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary"
          >
            <option value="ALL">Semua Tahun</option>
            <option value="2024">2024 (APBD / DBHCHT)</option>
            <option value="2025">2025 (APBD / DBHCHT / Tw IV)</option>
            <option value="2026">2026 (PKH / Sembako / Rastra / PBI)</option>
            <option value="2027">2027 (Rekomendasi &amp; Progis)</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-app-muted mb-1">
            Program Bantuan
          </label>
          <select
            value={filters.program || 'ALL'}
            onChange={(e) => update({ program: e.target.value })}
            className="w-full px-2.5 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary"
          >
            <option value="ALL">Semua Program</option>
            <option value="PKH">PKH</option>
            <option value="SEMBAKO">Sembako / BPNT</option>
            <option value="RASTRA">Rastra</option>
            <option value="PBI-JK">PBI-JK (JKN)</option>
            <option value="APBD">APBD (2024–2025)</option>
            <option value="DBHCHT">DBHCHT (2024–2025)</option>
            <option value="LANSIA_BANSOS">Lansia APBD / DBHCHT</option>
            <option value="DIS_DBHCHT">Disabilitas DBHCHT</option>
            <option value="REKOM_BANSOS_2027">Rekomendasi Bansos 2027</option>
            <option value="REKOM_PROGIS_2027">Rekomendasi Progis 2027</option>
            <option value="BELUM_TERIMA">Belum Terima Bantuan</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-app-muted mb-1">
            Kondisi &amp; Kategori Warga
          </label>
          <select
            value={filters.condition || 'ALL'}
            onChange={(e) => update({ condition: e.target.value })}
            className="w-full px-2.5 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary"
          >
            <option value="ALL">Semua Kondisi</option>
            <option value="DESIL_1_2">Desil 1–2</option>
            <option value="DESIL_3_4">Desil 3–4</option>
            <option value="DESIL_5_10">Desil 5–10</option>
            <option value="BELUM_DESIL">Belum Ada Desil / #N/A / -</option>
            <option value="LANSIA">Lansia (60+)</option>
            <option value="DEWASA">Dewasa (18–59)</option>
            <option value="ANAK_BALITA">Anak / Balita (0–17)</option>
            <option value="DISABILITAS">Penyandang Disabilitas</option>
            <option value="DTSEN_NONAKTIF">Status DTSEN Non-Aktif</option>
            <option value="RENTAN_KESEHATAN">Rentan Kesehatan</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-app-muted mb-1">
            Filter RW
          </label>
          <select
            value={filters.rw || 'ALL'}
            onChange={(e) => update({ rw: e.target.value, rt: 'ALL' })}
            className="w-full px-2.5 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary"
          >
            <option value="ALL">Semua RW</option>
            {availableRws.map((rw) => (
              <option key={rw} value={rw}>
                RW {rw} {rw === '00' || Number(rw) > 25 ? '(Anomali)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-app-muted mb-1">
            Filter RT
          </label>
          <select
            value={filters.rt || 'ALL'}
            onChange={(e) => update({ rt: e.target.value })}
            className="w-full px-2.5 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary"
          >
            <option value="ALL">Semua RT</option>
            {availableRts.map((rt) => (
              <option key={rt} value={rt}>
                RT {rt} {rt === '00' || !rt ? '(Kosong/Anomali)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => update({ anomalyOnly: !filters.anomalyOnly })}
            className={`flex-1 py-2 px-2.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filters.anomalyOnly
                ? 'bg-[#FDF2F2] text-[#A93232] border-[#EFC3C3]'
                : 'bg-app-input text-app-muted border-app-border hover:text-app-primary'
            }`}
          >
            {filters.anomalyOnly ? 'Anomali Aktif' : 'Cek Anomali'}
          </button>
          <button
            type="button"
            onClick={onReset}
            title="Atur ulang semua filter"
            className="p-2 text-app-muted hover:text-app-primary bg-app-input border border-app-border rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
