import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  FileEdit,
  FolderOpen,
  List,
  PenLine,
} from 'lucide-react';
import { buildFamilyGroups } from '../../shared/family';
import { FamilyFolderList } from './FamilyFolderList';
import type { ResidentGroupBy, ResidentRow, UserRole } from '../../shared/types';
import type { DisplayModeId } from '../lib/theme';

interface ResidentTableProps {
  rows: ResidentRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  totalFamilies?: number;
  familyTotalCounts?: Record<string, number>;
  viewMode: ResidentGroupBy;
  onViewModeChange: (nextMode: ResidentGroupBy) => void;
  isFiltered?: boolean;
  loading: boolean;
  isEmptyDb: boolean;
  isOfficialDb: boolean;
  userRole?: UserRole;
  displayMode?: DisplayModeId;
  onPageChange: (nextPage: number) => void;
  onSelectRow: (row: ResidentRow) => void;
}

export const ResidentTable: React.FC<ResidentTableProps> = ({
  rows,
  total,
  page,
  pageSize,
  totalPages,
  totalFamilies,
  familyTotalCounts,
  viewMode,
  onViewModeChange,
  isFiltered = false,
  loading,
  isEmptyDb,
  isOfficialDb,
  userRole,
  displayMode = 'standar',
  onPageChange,
  onSelectRow,
}) => {
  const isFamilyMode = viewMode === 'family';
  const totalUnits = isFamilyMode ? (totalFamilies ?? 0) : total;
  const startItem = totalUnits === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(totalUnits, page * pageSize);
  const isRtRwRole = Boolean(userRole && userRole !== 'ADMIN');
  const isSimpleMode = isRtRwRole || displayMode === 'ramah';
  const showCards = !isFamilyMode && (displayMode === 'ramah' || (displayMode === 'standar' && isRtRwRole));
  const isForceCards = !isFamilyMode && displayMode === 'ramah';

  const familyKeysOnPage = useMemo(() => {
    if (!isFamilyMode) return [];
    return buildFamilyGroups(rows, familyTotalCounts).map((g) => g.familyKey);
  }, [isFamilyMode, rows, familyTotalCounts]);

  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(() => new Set());

  // Smart default expansion: expand all when narrow filter returns <= 10 folders, otherwise expand first 2
  const pageSignature = `${page}-${isFiltered ? 'f' : 'n'}-${familyKeysOnPage.join(',')}`;
  useEffect(() => {
    if (!isFamilyMode || familyKeysOnPage.length === 0) {
      setExpandedKeys(new Set());
      return;
    }
    if (isFiltered && familyKeysOnPage.length <= 10) {
      setExpandedKeys(new Set(familyKeysOnPage));
    } else {
      setExpandedKeys(new Set(familyKeysOnPage.slice(0, 2)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFamilyMode, pageSignature]);

  function handleToggleKey(key: string) {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const allExpanded =
    familyKeysOnPage.length > 0 && familyKeysOnPage.every((k) => expandedKeys.has(k));

  return (
    <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden">
      {/* Table Top Metadata Bar & View Switcher */}
      <div className="px-3.5 sm:px-4 py-2.5 border-b border-app-border-soft flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm min-w-0">
          <h2 className={`font-bold ${isSimpleMode ? 'text-app-primary' : 'text-app-text'}`}>
            {isFamilyMode
              ? isSimpleMode
                ? 'Folder Keluarga (KK)'
                : 'Data Penduduk · Folder KK'
              : isSimpleMode
              ? 'Daftar Warga'
              : 'Data Penduduk'}
          </h2>
          <span aria-hidden="true" className="text-app-muted">·</span>
          <span className="text-xs text-app-muted font-mono tabular-nums">
            {isFamilyMode && typeof totalFamilies === 'number'
              ? `${totalFamilies.toLocaleString('id-ID')} KK · ${total.toLocaleString('id-ID')} warga`
              : `${total.toLocaleString('id-ID')} warga`}
          </span>
          {!isSimpleMode && (
            <>
              <span aria-hidden="true" className="text-app-muted hidden xl:inline">·</span>
              <span className="text-[11px] text-app-muted hidden xl:inline">
                {isEmptyDb
                  ? 'Database kosong'
                  : isOfficialDb
                  ? 'Database Resmi Mekarsari'
                  : 'CSV Unggahan Admin'}
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isFamilyMode && familyKeysOnPage.length > 0 && !loading && (
            <button
              type="button"
              onClick={() => {
                if (allExpanded) {
                  setExpandedKeys(new Set());
                } else {
                  setExpandedKeys(new Set(familyKeysOnPage));
                }
              }}
              className="px-2.5 py-1.5 text-xs font-semibold text-app-primary hover:bg-app-hover bg-app-surface border border-app-border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px]"
            >
              {allExpanded ? 'Tutup Semua' : 'Buka Semua'}
            </button>
          )}

          {/* Segmented View Toggle: Folder KK vs Daftar Warga */}
          <div
            role="group"
            aria-label="Pilih mode tampilan data penduduk"
            className="inline-flex items-center p-0.5 bg-app-alt border border-app-border rounded-lg"
          >
            <button
              type="button"
              aria-pressed={isFamilyMode}
              onClick={() => onViewModeChange('family')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[32px] ${
                isFamilyMode
                  ? 'bg-app-primary text-white shadow-2xs'
                  : 'text-app-muted hover:text-app-primary'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5 shrink-0" />
              Folder KK
            </button>
            <button
              type="button"
              aria-pressed={!isFamilyMode}
              onClick={() => onViewModeChange('individual')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[32px] ${
                !isFamilyMode
                  ? 'bg-app-primary text-white shadow-2xs'
                  : 'text-app-muted hover:text-app-primary'
              }`}
            >
              <List className="w-3.5 h-3.5 shrink-0" />
              Daftar Warga
            </button>
          </div>

          <div className="text-[11px] sm:text-xs text-app-muted font-mono tabular-nums hidden sm:block">
            {startItem.toLocaleString('id-ID')}–{endItem.toLocaleString('id-ID')} / {totalUnits.toLocaleString('id-ID')}
            {isFamilyMode ? ' KK' : ''}
          </div>
        </div>
      </div>

      {/* Compact Helper Hint */}
      {rows.length > 0 && !loading && (isFamilyMode || isSimpleMode) && (
        <div className="px-3.5 sm:px-4 py-1.5 bg-app-alt/70 border-b border-app-border-soft text-xs text-app-muted">
          {isFamilyMode
            ? 'Warga dikelompokkan per Nomor KK (Kepala Keluarga di urutan paling atas). Ketuk folder untuk membuka atau menutup anggota keluarga.'
            : 'Ketuk warga untuk melihat detail atau mengusulkan perbaikan.'}
        </div>
      )}

      {/* Family Folder View */}
      {isFamilyMode && (
        <FamilyFolderList
          rows={rows}
          familyTotalCounts={familyTotalCounts}
          loading={loading}
          isEmptyDb={isEmptyDb}
          isSimpleMode={isSimpleMode}
          userRole={userRole}
          displayMode={displayMode}
          expandedKeys={expandedKeys}
          onToggleKey={handleToggleKey}
          onSelectRow={onSelectRow}
        />
      )}

      {/* Compact Card Layout (Always shown in Ramah mode, Mobile/Tablet in Standar for RT/RW) */}
      {showCards && (
        <div
          className={
            isForceCards
              ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 p-3 bg-app-alt/35'
              : 'lg:hidden divide-y divide-app-border-soft'
          }
        >
          {loading ? (
            Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className={`p-3 animate-pulse space-y-1.5 ${isForceCards ? 'rounded-xl border border-app-border bg-app-surface' : ''}`}
              >
                <div className="h-4 w-40 bg-app-alt rounded" />
                <div className="h-3 w-28 bg-app-alt rounded" />
                <div className="h-7 w-full bg-app-alt rounded-lg" />
              </div>
            ))
          ) : rows.length === 0 ? (
            <div className={`py-8 px-4 text-center space-y-1 ${isForceCards ? 'sm:col-span-2 xl:col-span-3' : ''}`}>
              <p className="text-sm font-bold text-app-text">
                {isEmptyDb ? 'Belum ada data warga saat ini.' : 'Nama warga tidak ditemukan.'}
              </p>
              <p className="text-xs text-app-muted">
                {isEmptyDb
                  ? 'Silakan hubungi Admin Kelurahan Mekarsari.'
                  : 'Coba periksa ejaan nama atau tekan Semua Warga.'}
              </p>
            </div>
          ) : (
            rows.map((row) => {
              const hasPending = (row.pendingChangeCount || 0) > 0;
              return (
                <div
                  key={`card-${row.id}`}
                  onClick={() => onSelectRow(row)}
                  className={`p-3 space-y-1.5 cursor-pointer transition-colors ${
                    isForceCards
                      ? 'rounded-xl border flex flex-col justify-between shadow-2xs '
                      : ''
                  }${
                    hasPending
                      ? isForceCards
                        ? 'border-[#D97706] bg-[#FEF7E6]/85 hover:bg-[#FEF3D6]'
                        : 'bg-[#FEF7E6]/80 hover:bg-[#FEF3D6]'
                      : row.isAnomaly
                      ? isForceCards
                        ? 'border-[#DC2626]/60 bg-[#FDF2F2]/80 hover:bg-[#FDF2F2]'
                        : 'bg-[#FDF2F2]/60 hover:bg-app-hover/60'
                      : isForceCards
                      ? 'border-app-border bg-app-surface hover:border-app-primary'
                      : 'hover:bg-app-hover/50'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-app-primary leading-snug truncate">
                          {row.nama}
                        </div>
                        <div className="text-[11px] text-app-muted font-mono tabular-nums">
                          RW {row.rw} / RT {row.rt} · {row.kategoriUsia}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectRow(row);
                        }}
                        className={`px-2.5 py-1.5 text-[11px] font-bold text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[32px] ${
                          hasPending && userRole === 'ADMIN'
                            ? 'bg-[#D97706] hover:bg-[#B45309]'
                            : 'bg-app-primary hover:bg-app-primary-hover'
                        }`}
                      >
                        {hasPending && userRole === 'ADMIN' ? 'Tinjau' : 'Detail'}
                      </button>
                    </div>

                    {row.isAnomaly && (
                      <div className="text-[11px] font-bold text-[#A93232] flex items-center gap-1 leading-tight">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{row.anomalyReason}</span>
                      </div>
                    )}

                    {hasPending && (
                      <div className="text-[11px] font-bold text-[#92400E] flex items-center gap-1 leading-tight">
                        <PenLine className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Usulan diperiksa Admin</span>
                      </div>
                    )}

                    <div className="text-xs text-app-text truncate" title={row.alamat}>
                      <span className="text-app-muted">Alamat: </span>
                      <span>{row.alamat}</span>
                    </div>

                    <div className="text-xs truncate">
                      <span className="text-app-muted">Bantuan: </span>
                      <span className={row.activePrograms.length > 0 ? 'font-bold text-[#175D34]' : 'text-app-muted'}>
                        {row.activePrograms.length > 0
                          ? row.activePrograms.join(', ')
                          : 'Belum ada'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Responsive Table (Hidden in Family Folder mode and Ramah mode; desktop in Standar for RT/RW; always shown in Padat or Standar Admin) */}
      <div
        className={
          isFamilyMode || isForceCards
            ? 'hidden'
            : displayMode === 'standar' && isRtRwRole
            ? 'overflow-x-auto hidden lg:block'
            : 'overflow-x-auto'
        }
      >
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className={`bg-app-alt border-b border-app-border font-semibold text-app-muted ${isSimpleMode ? 'text-xs' : 'text-[11px] uppercase tracking-wider'}`}>
              <th className="py-3 px-4 whitespace-nowrap">{isSimpleMode ? 'Nama Warga' : 'Nama Warga'}</th>
              <th className="py-3 px-3 whitespace-nowrap">NIK / No. KK</th>
              <th className="py-3 px-3 whitespace-nowrap">{isSimpleMode ? 'Alamat & RT/RW' : 'Wilayah & Alamat'}</th>
              <th className="py-3 px-3 whitespace-nowrap">{isSimpleMode ? 'Usia & Kelompok' : 'Usia & Desil TW 4'}</th>
              <th className="py-3 px-3 whitespace-nowrap">{isSimpleMode ? 'Status Data' : 'Status DTSEN'}</th>
              <th className="py-3 px-3 whitespace-nowrap">{isSimpleMode ? 'Bantuan Diterima' : 'Program Bantuan'}</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">{isSimpleMode ? 'Tindakan' : 'Aksi'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-app-border-soft text-sm">
            {loading ? (
              Array.from({ length: 8 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  <td className="py-3.5 px-4"><div className="h-4 w-36 bg-app-alt rounded" /></td>
                  <td className="py-3.5 px-3"><div className="h-4 w-32 bg-app-alt rounded" /></td>
                  <td className="py-3.5 px-3"><div className="h-4 w-44 bg-app-alt rounded" /></td>
                  <td className="py-3.5 px-3"><div className="h-4 w-28 bg-app-alt rounded" /></td>
                  <td className="py-3.5 px-3"><div className="h-4 w-28 bg-app-alt rounded" /></td>
                  <td className="py-3.5 px-3"><div className="h-4 w-32 bg-app-alt rounded" /></td>
                  <td className="py-3.5 px-4"><div className="h-7 w-20 ml-auto bg-app-alt rounded" /></td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 px-4 text-center">
                  <p className="text-sm font-medium text-app-text">
                    {isEmptyDb
                      ? 'Database Data Penduduk sedang kosong.'
                      : 'Tidak ada data warga yang sesuai dengan filter yang dipilih.'}
                  </p>
                  <p className="text-xs text-app-muted mt-1">
                    {isEmptyDb
                      ? 'Admin Kelurahan dapat mengunggah file CSV baru atau memulihkan database resmi Mekarsari melalui menu Kelola CSV.'
                      : 'Coba ubah kata kunci pencarian atau tekan tombol Semua Warga untuk menampilkan ulang.'}
                  </p>
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const hasPending = (row.pendingChangeCount || 0) > 0;
                const pendingFields = row.pendingFields || [];
                return (
                <tr
                  key={row.id}
                  onClick={() => onSelectRow(row)}
                  className={`transition-colors cursor-pointer ${
                    hasPending
                      ? 'bg-[#FEF7E6]/75 hover:bg-[#FEF3D6] border-l-4 border-l-[#D97706]'
                      : row.isAnomaly
                      ? 'bg-[#FDF2F2]/50 hover:bg-app-hover/60'
                      : 'hover:bg-app-hover/60'
                  }`}
                >
                  <td className="py-3.5 px-4 align-top">
                    <div className="font-semibold text-app-text flex items-center gap-1.5 flex-wrap">
                      <span>{row.nama}</span>
                      {row.isEdited && (
                        <span
                          title={`Diperbaiki pada ${row.editedAt || ''}`}
                          className="inline-flex shrink-0"
                        >
                          <FileEdit className="w-3.5 h-3.5 text-app-primary" />
                        </span>
                      )}
                      {hasPending && (
                        <span
                          title={
                            pendingFields.length > 0
                              ? `Box diminta ubah: ${pendingFields.join(', ')}`
                              : 'Ada ajuan perubahan menunggu persetujuan'
                          }
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide bg-[#D97706] text-white rounded shrink-0"
                        >
                          <PenLine className="w-2.5 h-2.5" />
                          {isSimpleMode
                            ? 'Sedang Diajukan'
                            : `Diminta Ubah (${pendingFields.length || row.pendingChangeCount} box)`}
                        </span>
                      )}
                    </div>
                    {hasPending && pendingFields.length > 0 && (
                      <div className="text-[11px] font-semibold text-[#92400E] mt-0.5 max-w-[240px] truncate" title={pendingFields.join(', ')}>
                        Box: {pendingFields.join(', ')}
                      </div>
                    )}
                    {row.disabilitas && row.disabilitas !== '-' && (
                      <div className="text-xs text-[#9A6315] mt-0.5">{row.disabilitas}</div>
                    )}
                  </td>

                  <td className="py-3.5 px-3 align-top font-mono text-xs tabular-nums text-app-text">
                    <div>NIK: {row.nikMasked}</div>
                    <div className="text-app-muted mt-0.5">KK: {row.kkMasked}</div>
                  </td>

                  <td className="py-3.5 px-3 align-top">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-app-primary font-mono tabular-nums">
                      <span>RW {row.rw} / RT {row.rt}</span>
                      {row.isAnomaly && (
                        <span className="inline-flex items-center gap-1 text-[#A93232] font-sans font-medium">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          {isSimpleMode ? 'Perlu Cek' : `Anomali (${row.anomalyReason})`}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-app-muted mt-0.5 max-w-[240px] truncate" title={row.alamat}>
                      {row.alamat}
                    </div>
                  </td>

                  <td className="py-3.5 px-3 align-top text-xs">
                    <div className="font-semibold text-app-text">{row.desilTw4}</div>
                    <div className="text-app-muted mt-0.5">{row.kategoriUsia}</div>
                  </td>

                  <td className="py-3.5 px-3 align-top text-xs">
                    <div
                      className={
                        row.statusDtsen.toUpperCase().includes('NON AKTIF')
                          ? 'text-[#A93232] font-medium'
                          : row.statusDtsen.toUpperCase().includes('AKTIF')
                          ? 'text-[#1B7A43] font-medium'
                          : 'text-app-muted'
                      }
                    >
                      {row.statusDtsen}
                    </div>
                  </td>

                  <td className="py-3.5 px-3 align-top text-xs">
                    {row.activePrograms.length > 0 ? (
                      <div className="text-app-primary font-medium leading-relaxed max-w-[220px]">
                        {row.activePrograms.join(' · ')}
                      </div>
                    ) : (
                      <span className="text-app-muted">Belum terima bantuan</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 align-top text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectRow(row);
                      }}
                      className={
                        hasPending && userRole === 'ADMIN'
                          ? 'px-2.5 py-1.5 text-xs font-bold text-white bg-[#D97706] hover:bg-[#B45309] border border-[#B45309] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer'
                          : isSimpleMode
                          ? 'px-3.5 py-2 text-xs font-bold text-white bg-app-primary hover:bg-app-primary-hover rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]'
                          : 'px-2.5 py-1.5 text-xs font-semibold text-app-primary hover:bg-app-hover bg-app-alt border border-app-border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer'
                      }
                    >
                      {hasPending && userRole === 'ADMIN'
                        ? 'Tinjau Box Ubah'
                        : isSimpleMode
                        ? 'Lihat / Perbaiki'
                        : 'Detail & Perbaiki'}
                    </button>
                  </td>
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar */}
      <div className="px-3.5 sm:px-4 py-2.5 border-t border-app-border-soft bg-app-alt flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-app-muted font-mono tabular-nums">
          Hal. {page}/{totalPages}
          {isFamilyMode
            ? ` (${pageSize} KK/hal · ${totalUnits.toLocaleString('id-ID')} KK)`
            : !isSimpleMode
            ? ` (${pageSize}/hal)`
            : ''}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => onPageChange(page - 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-app-primary bg-app-surface border border-app-border rounded-lg hover:bg-app-hover disabled:opacity-45 transition-colors cursor-pointer min-h-[36px]"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Sebelumnya
          </button>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => onPageChange(page + 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-app-primary bg-app-surface border border-app-border rounded-lg hover:bg-app-hover disabled:opacity-45 transition-colors cursor-pointer min-h-[36px]"
          >
            Berikutnya
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
