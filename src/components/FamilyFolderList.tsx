import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FileEdit,
  Folder,
  FolderOpen,
  Loader2,
  PenLine,
  Users,
} from 'lucide-react';
import { fetchFamilyMembers } from '../lib/api';
import { buildFamilyGroups, formatRelationLabel } from '../../shared/family';
import type { ResidentRow, UserRole } from '../../shared/types';
import type { DisplayModeId } from '../lib/theme';

interface FamilyFolderListProps {
  rows: ResidentRow[];
  familyTotalCounts?: Record<string, number>;
  loading: boolean;
  isEmptyDb: boolean;
  isSimpleMode: boolean;
  userRole?: UserRole;
  displayMode?: DisplayModeId;
  expandedKeys: Set<string>;
  onToggleKey: (familyKey: string) => void;
  onSelectRow: (row: ResidentRow) => void;
}

export const FamilyFolderList: React.FC<FamilyFolderListProps> = ({
  rows,
  familyTotalCounts,
  loading,
  isEmptyDb,
  isSimpleMode,
  userRole,
  displayMode = 'standar',
  expandedKeys,
  onToggleKey,
  onSelectRow,
}) => {
  const [fullMembersByKey, setFullMembersByKey] = useState<Record<string, ResidentRow[]>>({});
  const [loadingFullKey, setLoadingFullKey] = useState<string | null>(null);
  const [fullErrorByKey, setFullErrorByKey] = useState<Record<string, string>>({});
  const [showFullByKey, setShowFullByKey] = useState<Record<string, boolean>>({});

  const groups = useMemo(
    () => buildFamilyGroups(rows, familyTotalCounts),
    [rows, familyTotalCounts]
  );

  const isCompact = displayMode === 'ringkas';

  async function handleToggleFullFamily(familyKey: string) {
    const currentlyShown = Boolean(showFullByKey[familyKey]);
    if (currentlyShown) {
      setShowFullByKey((prev) => ({ ...prev, [familyKey]: false }));
      return;
    }

    if (fullMembersByKey[familyKey]) {
      setShowFullByKey((prev) => ({ ...prev, [familyKey]: true }));
      return;
    }

    setLoadingFullKey(familyKey);
    setFullErrorByKey((prev) => ({ ...prev, [familyKey]: '' }));
    try {
      const res = await fetchFamilyMembers(familyKey);
      setFullMembersByKey((prev) => ({ ...prev, [familyKey]: res.members }));
      setShowFullByKey((prev) => ({ ...prev, [familyKey]: true }));
    } catch (err) {
      setFullErrorByKey((prev) => ({
        ...prev,
        [familyKey]:
          err instanceof Error ? err.message : 'Gagal memuat seluruh anggota keluarga.',
      }));
    } finally {
      setLoadingFullKey(null);
    }
  }

  if (loading) {
    return (
      <div className="p-3 sm:p-4 space-y-3 bg-app-alt/40">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div key={idx} className="animate-pulse">
            <div className="h-6 w-48 bg-app-alt border-t border-x border-app-border-soft rounded-t-lg" />
            <div className="p-4 bg-app-surface border border-app-border-soft rounded-b-xl rounded-tr-xl space-y-2">
              <div className="h-4 w-64 bg-app-alt rounded" />
              <div className="h-3 w-80 max-w-full bg-app-alt rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="py-12 px-4 text-center">
        <Folder className="w-8 h-8 text-app-muted/70 mx-auto mb-2" />
        <p className="text-sm font-bold text-app-text">
          {isEmptyDb
            ? isSimpleMode
              ? 'Belum ada data warga saat ini.'
              : 'Database Data Penduduk sedang kosong.'
            : isSimpleMode
            ? 'Keluarga atau warga tidak ditemukan.'
            : 'Tidak ada folder keluarga (KK) yang sesuai dengan filter.'}
        </p>
        <p className="text-xs text-app-muted mt-1">
          {isEmptyDb
            ? 'Admin Kelurahan dapat mengunggah file CSV atau memulihkan database resmi Mekarsari.'
            : 'Coba ubah kata kunci pencarian atau tekan tombol Semua Warga untuk menampilkan ulang.'}
        </p>
      </div>
    );
  }

  return (
    <div
      className={`${isCompact ? 'p-2.5 sm:p-3 space-y-2.5' : 'p-3 sm:p-4 space-y-3.5'} bg-app-alt/35`}
      data-testid="family-folder-list"
    >
      {groups.map((group) => {
        const isOpen = expandedKeys.has(group.familyKey);
        const isFilteredSubset = group.matchedCount < group.totalInFamily;
        const showingFull = Boolean(showFullByKey[group.familyKey] && fullMembersByKey[group.familyKey]);
        const matchedIds = new Set(group.members.map((m) => m.id));
        const displayedMembers = showingFull
          ? fullMembersByKey[group.familyKey]
          : group.members;

        const hasPending = group.pendingCount > 0;
        const hasAnomaly = group.anomalyCount > 0;

        const tabBorderClass = isOpen
          ? hasPending
            ? 'border-[#D97706] bg-[#FEF7E6]'
            : 'border-app-primary bg-app-surface'
          : hasPending
          ? 'border-[#D97706]/80 bg-[#FEF7E6]/85'
          : hasAnomaly
          ? 'border-[#DC2626]/60 bg-[#FDF2F2]/80'
          : 'border-app-border bg-app-alt';

        const bodyBorderClass = isOpen
          ? hasPending
            ? 'border-[#D97706] bg-app-surface'
            : 'border-app-primary bg-app-surface'
          : hasPending
          ? 'border-[#D97706]/80 bg-[#FEF7E6]/50 hover:border-[#B45309]'
          : hasAnomaly
          ? 'border-[#DC2626]/60 bg-[#FDF2F2]/40 hover:border-[#DC2626]'
          : 'border-app-border bg-app-surface hover:border-app-primary';

        return (
          <article
            key={group.familyKey}
            className="transition-colors"
            data-testid="family-folder-item"
            data-expanded={isOpen ? 'true' : 'false'}
          >
            {/* Physical-Style Folder Tab Ear */}
            <div className="flex items-end justify-between gap-2">
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg border-t border-x text-[11px] font-mono tabular-nums -mb-px relative z-10 max-w-full ${tabBorderClass}`}
              >
                {isOpen ? (
                  <FolderOpen className="w-3.5 h-3.5 text-app-primary shrink-0" />
                ) : (
                  <Folder className="w-3.5 h-3.5 text-app-primary shrink-0" />
                )}
                <span className="font-semibold text-app-primary truncate">
                  {group.hasKk ? `KK ${group.kkMasked}` : 'Tanpa No. KK'}
                </span>
                <span aria-hidden="true" className="text-app-muted">·</span>
                <span className="font-sans font-semibold text-app-text whitespace-nowrap shrink-0">
                  {isFilteredSubset
                    ? `${group.matchedCount} dari ${group.totalInFamily} anggota`
                    : `${group.totalInFamily} anggota`}
                </span>
              </div>

              {(hasPending || hasAnomaly || group.isMixedTerritory) && (
                <div className="hidden sm:flex items-center gap-2 pb-1 text-[11px] font-semibold">
                  {hasPending && (
                    <span className="inline-flex items-center gap-1 text-[#92400E]">
                      <PenLine className="w-3 h-3 shrink-0" />
                      {group.pendingCount} usulan menunggu
                    </span>
                  )}
                  {hasAnomaly && (
                    <span className="inline-flex items-center gap-1 text-[#A93232]">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      Perlu cek RT/RW
                    </span>
                  )}
                  {group.isMixedTerritory && (
                    <span className="text-[#92400E]">Campur RT/RW</span>
                  )}
                </div>
              )}
            </div>

            {/* Folder Main Container */}
            <div className={`border rounded-b-xl rounded-tr-xl overflow-hidden transition-colors ${bodyBorderClass}`}>
              {/* Folder Header Trigger (Native Button for Accessibility) */}
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => onToggleKey(group.familyKey)}
                className={`w-full text-left flex flex-col lg:flex-row lg:items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isCompact ? 'px-3 py-2.5' : 'px-3.5 sm:px-4 py-3'
                } ${isOpen ? 'bg-app-alt/65 border-b border-app-border-soft' : 'hover:bg-app-hover/40'}`}
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-sm sm:text-[15px] font-bold text-app-primary leading-snug">
                      {group.headName}
                    </span>
                    <span className="text-[11px] font-medium text-app-muted">
                      {group.headIsExplicit ? 'Kepala Keluarga' : 'Perwakilan keluarga'}
                    </span>
                    {group.editedCount > 0 && (
                      <span
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-app-primary"
                        title={`${group.editedCount} anggota telah diperbaiki`}
                      >
                        <FileEdit className="w-3 h-3 shrink-0" />
                        Diperbaiki
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-app-muted">
                    <span className="font-mono font-semibold text-app-text tabular-nums">
                      RW {group.rw} / RT {group.rt}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate max-w-[360px]" title={group.alamat}>
                      {group.alamat}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-app-text tabular-nums">
                      {group.desilTw4}
                    </span>
                    {group.lansiaCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-app-text">{group.lansiaCount} lansia</span>
                      </>
                    )}
                    {group.disabilitasCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#9A6315] font-medium">
                          {group.disabilitasCount} disabilitas
                        </span>
                      </>
                    )}
                  </div>

                  {(hasPending || hasAnomaly || group.isMixedTerritory) && (
                    <div className="flex sm:hidden flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5 text-[11px] font-semibold">
                      {hasPending && (
                        <span className="inline-flex items-center gap-1 text-[#92400E]">
                          <PenLine className="w-3 h-3 shrink-0" />
                          {group.pendingCount} usulan
                        </span>
                      )}
                      {hasAnomaly && (
                        <span className="inline-flex items-center gap-1 text-[#A93232]">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          Perlu cek RT/RW
                        </span>
                      )}
                      {group.isMixedTerritory && (
                        <span className="text-[#92400E]">Campur RT/RW</span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
                  <div className="text-xs lg:text-right min-w-0">
                    <div
                      className={`font-semibold truncate max-w-[260px] ${
                        group.activeProgramsUnion.length > 0
                          ? 'text-[#175D34]'
                          : 'text-app-muted'
                      }`}
                      title={group.activeProgramsUnion.join(', ')}
                    >
                      {group.activeProgramsUnion.length > 0
                        ? group.activeProgramsUnion.join(' · ')
                        : 'Belum ada bantuan'}
                    </div>
                    <div className="text-[11px] text-app-muted font-mono tabular-nums">
                      {group.beneficiaryCount}/{group.matchedCount} penerima aktif
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-app-primary bg-app-surface border border-app-border rounded-lg whitespace-nowrap shrink-0">
                    {isOpen ? 'Tutup' : 'Buka'}
                    {isOpen ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </span>
                </div>
              </button>

              {/* Expanded Folder Contents: Ordered Family Members */}
              {isOpen && (
                <div>
                  <div className="divide-y divide-app-border-soft">
                    {displayedMembers.map((member) => {
                      const memberPending = (member.pendingChangeCount || 0) > 0;
                      const pendingFields = member.pendingFields || [];
                      const isMatched = !showingFull || matchedIds.has(member.id);
                      const relationLabel = formatRelationLabel(member);
                      const ageNum = (member.usia || member.raw?.['USIA'] || '').trim();
                      const genderShort = (member.jenisKelamin || member.raw?.['JENIS KELAMIN'] || '').trim();

                      return (
                        <div
                          key={member.id}
                          className={`grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.9fr)_minmax(0,0.8fr)_minmax(0,1fr)_auto] items-start lg:items-center gap-x-3 gap-y-1.5 transition-colors ${
                            isCompact ? 'px-3 py-2' : 'px-3.5 sm:px-4 py-2.5'
                          } ${
                            memberPending
                              ? 'bg-[#FEF7E6]/75'
                              : member.isAnomaly
                              ? 'bg-[#FDF2F2]/55'
                              : !isMatched
                              ? 'bg-app-alt/30'
                              : 'hover:bg-app-hover/40'
                          }`}
                        >
                          {/* Col 1: Nama & Hubungan Keluarga */}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                              <span
                                className={`text-sm font-semibold leading-snug ${
                                  isMatched ? 'text-app-text' : 'text-app-muted'
                                }`}
                              >
                                {member.nama}
                              </span>
                              {member.isEdited && (
                                <span
                                  title={`Diperbaiki pada ${member.editedAt || ''}`}
                                  className="inline-flex shrink-0"
                                >
                                  <FileEdit className="w-3.5 h-3.5 text-app-primary" />
                                </span>
                              )}
                              {memberPending && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#92400E]">
                                  <PenLine className="w-3 h-3 shrink-0" />
                                  {isSimpleMode
                                    ? 'Diajukan'
                                    : `${pendingFields.length || member.pendingChangeCount} box`}
                                </span>
                              )}
                              {showingFull && !isMatched && (
                                <span className="text-[11px] text-app-muted">
                                  (di luar filter)
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-app-muted flex flex-wrap items-center gap-x-1.5">
                              <span
                                className={
                                  relationLabel === 'Kepala Keluarga'
                                    ? 'font-semibold text-app-primary'
                                    : 'font-medium text-app-text/85'
                                }
                              >
                                {relationLabel}
                              </span>
                              {ageNum && ageNum !== '-' && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">{ageNum} th</span>
                                </>
                              )}
                              {genderShort && genderShort !== '-' && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{genderShort}</span>
                                </>
                              )}
                              {member.disabilitas && member.disabilitas !== '-' && member.disabilitas.toUpperCase() !== '#N/A' && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[#9A6315] font-medium">
                                    {member.disabilitas}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Col 2: NIK (masked) & Wilayah */}
                          <div className="text-xs font-mono tabular-nums text-app-muted">
                            <div className="text-app-text">NIK {member.nikMasked}</div>
                            <div>
                              RW {member.rw} / RT {member.rt}
                              {member.isAnomaly && (
                                <span className="ml-1.5 font-sans font-semibold text-[#A93232]">
                                  · {isSimpleMode ? 'Perlu Cek' : member.anomalyReason}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Col 3: Status DTSEN & Desil */}
                          <div className="text-xs">
                            <div
                              className={
                                member.statusDtsen.toUpperCase().includes('NON AKTIF')
                                  ? 'text-[#A93232] font-semibold'
                                  : member.statusDtsen.toUpperCase().includes('AKTIF')
                                  ? 'text-[#175D34] font-semibold'
                                  : 'text-app-muted'
                              }
                            >
                              {member.statusDtsen}
                            </div>
                            <div className="text-app-muted tabular-nums">
                              {member.desilTw4}
                            </div>
                          </div>

                          {/* Col 4: Program Bantuan */}
                          <div className="text-xs">
                            {member.activePrograms.length > 0 ? (
                              <span className="font-semibold text-[#175D34] leading-snug">
                                {member.activePrograms.join(' · ')}
                              </span>
                            ) : (
                              <span className="text-app-muted">Belum terima bantuan</span>
                            )}
                          </div>

                          {/* Col 5: Action */}
                          <div className="flex lg:justify-end pt-1 lg:pt-0">
                            <button
                              type="button"
                              onClick={() => onSelectRow(member)}
                              aria-label={`Lihat atau perbaiki data ${member.nama}`}
                              className={`inline-flex items-center justify-center px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
                                memberPending && userRole === 'ADMIN'
                                  ? 'text-white bg-[#D97706] hover:bg-[#B45309]'
                                  : isSimpleMode
                                  ? 'text-white bg-app-primary hover:bg-app-primary-hover'
                                  : 'text-app-primary bg-app-alt hover:bg-app-hover border border-app-border'
                              }`}
                            >
                              {memberPending && userRole === 'ADMIN'
                                ? 'Tinjau'
                                : isSimpleMode
                                ? 'Lihat / Perbaiki'
                                : 'Detail & Perbaiki'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Partial Family Filter Notice + Full KK Toggle */}
                  {isFilteredSubset && (
                    <div className="px-3.5 sm:px-4 py-2 bg-app-alt/65 border-t border-app-border-soft flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 text-app-muted">
                        <Users className="w-3.5 h-3.5 shrink-0 text-app-primary" />
                        <span>
                          {showingFull
                            ? `Menampilkan seluruh ${displayedMembers.length} anggota KK (${group.matchedCount} cocok filter).`
                            : `Menampilkan ${group.matchedCount} dari ${group.totalInFamily} anggota KK yang cocok filter.`}
                        </span>
                        {fullErrorByKey[group.familyKey] && (
                          <span className="text-[#A93232] font-semibold">
                            · {fullErrorByKey[group.familyKey]}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={loadingFullKey === group.familyKey}
                        onClick={() => handleToggleFullFamily(group.familyKey)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-app-primary bg-app-surface hover:bg-app-hover border border-app-border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                      >
                        {loadingFullKey === group.familyKey && (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        )}
                        {showingFull
                          ? 'Hanya yang cocok'
                          : `Tampilkan ${group.totalInFamily} anggota KK`}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
};
