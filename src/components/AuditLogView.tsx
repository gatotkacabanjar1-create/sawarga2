import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  History,
  PenLine,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import {
  approveChangeRequest,
  fetchAuditLogs,
  fetchChangeRequests,
  rejectChangeRequest,
} from '../lib/api';
import type { AuditEntry, PendingChangeRequest, UserRole } from '../../shared/types';

interface AuditLogViewProps {
  userRole: UserRole;
  onChanged?: (message?: string) => void;
  onSelectResident?: (residentId: string) => void;
}

type RequestFilter = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED';

export const AuditLogView: React.FC<AuditLogViewProps> = ({
  userRole,
  onChanged,
  onSelectResident,
}) => {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [requests, setRequests] = useState<PendingChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [filterStatus, setFilterStatus] = useState<RequestFilter>(
    userRole === 'ADMIN' ? 'PENDING' : 'ALL'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);
  const initializedFilterRef = useRef(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [reqRes, logRes] = await Promise.all([fetchChangeRequests(), fetchAuditLogs()]);
      setRequests(reqRes.requests);
      setLogs(logRes.logs);

      // For ADMIN on initial load: if there are no pending requests but historical ones exist, switch to ALL automatically
      if (!initializedFilterRef.current) {
        initializedFilterRef.current = true;
        if (userRole === 'ADMIN') {
          const hasPending = reqRes.requests.some((r) => r.status === 'PENDING');
          if (!hasPending && reqRes.requests.length > 0) {
            setFilterStatus('ALL');
          }
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Maaf, daftar ajuan dan catatan perubahan belum dapat dimuat.'
      );
    } finally {
      setLoading(false);
    }
  }, [userRole]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const pendingCount = useMemo(
    () => requests.filter((r) => r.status === 'PENDING').length,
    [requests]
  );
  const approvedCount = useMemo(
    () => requests.filter((r) => r.status === 'APPROVED').length,
    [requests]
  );
  const rejectedCount = useMemo(
    () => requests.filter((r) => r.status === 'REJECTED').length,
    [requests]
  );

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((r) => {
      if (filterStatus !== 'ALL' && r.status !== filterStatus) return false;
      if (!q) return true;
      const hay = `${r.registerNumber || ''} ${r.residentName} ${r.requestedByCode} ${r.requestedByName} RW${r.rw} RT${r.rt} ${r.reason}`.toLowerCase();
      return hay.includes(q);
    });
  }, [requests, filterStatus, searchQuery]);

  async function handleApprove(reqId: string) {
    setError('');
    setActionMsg('');
    setProcessingId(reqId);
    try {
      const res = await approveChangeRequest(reqId, reviewNotes[reqId]);
      setActionMsg(res.message);
      await loadData();
      onChanged?.(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyetujui ajuan perubahan.');
    } finally {
      setProcessingId(null);
    }
  }

  async function handleReject(reqId: string) {
    const note = (reviewNotes[reqId] || '').trim();
    if (!note) {
      setError('Mohon isi alasan penolakan terlebih dahulu agar Ketua RT/RW memahami tindak lanjutnya.');
      return;
    }
    setError('');
    setActionMsg('');
    setProcessingId(reqId);
    try {
      const res = await rejectChangeRequest(reqId, note);
      setActionMsg(res.message);
      await loadData();
      onChanged?.(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menolak ajuan perubahan.');
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {error && (
        <div className="p-3 text-xs font-medium text-[#A93232] bg-[#FDF2F2] border border-[#EFC3C3] rounded-lg">
          {error}
        </div>
      )}
      {actionMsg && (
        <div className="p-3 text-xs font-medium text-[#175D34] bg-[#ECF9F1] border border-[#BBE0C8] rounded-lg">
          {actionMsg}
        </div>
      )}

      {/* Summary Cards for Ajuan Perubahan */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-app-surface border border-app-border rounded-xl p-4">
          <div className="text-xs font-medium text-app-muted">Total Histori Ajuan</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-app-primary mt-1">
            {requests.length}
          </div>
          <div className="text-[11px] text-app-muted mt-0.5">Nomor register tercatat</div>
        </div>
        <div className="bg-app-surface border border-app-border rounded-xl p-4">
          <div className="text-xs font-medium text-app-muted">Menunggu Admin</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#9A6315] mt-1">
            {pendingCount}
          </div>
          <div className="text-[11px] text-app-muted mt-0.5">Perlu tinjauan persetujuan</div>
        </div>
        <div className="bg-app-surface border border-app-border rounded-xl p-4">
          <div className="text-xs font-medium text-app-muted">Disetujui &amp; Diterapkan</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#1B7A43] mt-1">
            {approvedCount}
          </div>
          <div className="text-[11px] text-app-muted mt-0.5">Data warga sudah diperbarui</div>
        </div>
        <div className="bg-app-surface border border-app-border rounded-xl p-4">
          <div className="text-xs font-medium text-app-muted">Ditolak Admin</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#A93232] mt-1">
            {rejectedCount}
          </div>
          <div className="text-[11px] text-app-muted mt-0.5">Disertai catatan perbaikan</div>
        </div>
      </div>

      {/* Dedicated Histori Ajuan Perubahan & Statusnya + Tombol Aksi Admin */}
      <div className="bg-app-surface border border-app-border rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-app-border-soft bg-app-alt flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-app-primary flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-app-accent" />
              {userRole === 'ADMIN'
                ? 'Daftar Histori Ajuan Perubahan & Statusnya'
                : 'Daftar Status Usulan Perbaikan Data'}
            </h2>
            <p className="text-xs sm:text-sm text-app-muted mt-1 leading-relaxed">
              {userRole === 'ADMIN'
                ? 'Semua ajuan perbaikan data dari Ketua RT/RW tercatat dengan Nomor Register. Tinjau rincian dan tekan tombol Setujui atau Tolak di bawah ini.'
                : 'Di sini Bapak/Ibu bisa melihat apakah usulan perbaikan data yang sudah dikirim sedang diperiksa, sudah disetujui, atau perlu diperbaiki ulang oleh Admin.'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs sm:text-sm font-mono tabular-nums text-[#9A6315] font-semibold">
              {pendingCount} {userRole === 'ADMIN' ? 'menunggu persetujuan' : 'sedang diperiksa'}
            </span>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold text-app-primary bg-app-surface hover:bg-app-hover border border-app-border rounded-xl transition-colors cursor-pointer min-h-[42px]"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              {userRole === 'ADMIN' ? 'Perbarui Daftar' : 'Segarkan'}
            </button>
          </div>
        </div>

        {/* Status Filter Tabs & Search by No. Register */}
        <div className="px-5 py-3.5 border-b border-app-border-soft bg-app-input flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto">
            {(
              userRole === 'ADMIN'
                ? ([
                    { id: 'ALL', label: `Semua Ajuan (${requests.length})` },
                    { id: 'PENDING', label: `Menunggu Admin (${pendingCount})` },
                    { id: 'APPROVED', label: `Disetujui (${approvedCount})` },
                    { id: 'REJECTED', label: `Ditolak (${rejectedCount})` },
                  ] as const)
                : ([
                    { id: 'ALL', label: `Semua (${requests.length})` },
                    { id: 'PENDING', label: `Sedang Diperiksa (${pendingCount})` },
                    { id: 'APPROVED', label: `Disetujui (${approvedCount})` },
                    { id: 'REJECTED', label: `Ditolak (${rejectedCount})` },
                  ] as const)
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterStatus(tab.id)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                  filterStatus === tab.id
                    ? 'bg-app-primary text-white'
                    : 'text-app-muted hover:bg-app-hover hover:text-app-primary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-app-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                userRole === 'ADMIN'
                  ? 'Cari No. Register, nama warga, pengaju...'
                  : 'Cari nama warga atau nomor usulan...'
              }
              className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-app-surface border border-app-border rounded-xl text-app-text focus:outline-none focus:border-app-primary min-h-[42px]"
            />
          </div>
        </div>

        {/* Summary Register Table (Admin quick scan only; RT/RW see friendly cards below) */}
        {!loading && filteredRequests.length > 0 && userRole === 'ADMIN' && (
          <div className="overflow-x-auto border-b border-app-border-soft">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-app-alt border-b border-app-border-soft text-[11px] font-semibold text-app-muted uppercase tracking-wider">
                  <th className="py-2.5 px-4 whitespace-nowrap">No. Register</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Tanggal Ajuan</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Warga &amp; Wilayah</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Pengaju</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Jml Kolom</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Status Ajuan</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Tinjau / Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-border-soft">
                {filteredRequests.map((item) => {
                  const isPending = item.status === 'PENDING';
                  const statusText =
                    isPending
                      ? 'Menunggu Persetujuan Admin'
                      : item.status === 'APPROVED'
                      ? 'Disetujui & Diterapkan'
                      : 'Ditolak Admin';
                  const statusColor =
                    isPending
                      ? 'text-[#9A6315]'
                      : item.status === 'APPROVED'
                      ? 'text-[#1B7A43]'
                      : 'text-[#A93232]';
                  return (
                    <tr
                      key={`tbl-${item.id}`}
                      className={
                        isPending
                          ? 'bg-[#FEF7E6]/75 hover:bg-[#FEF3D6] border-l-4 border-l-[#D97706]'
                          : 'hover:bg-app-hover/60'
                      }
                    >
                      <td className="py-2.5 px-4 font-mono font-bold text-app-primary whitespace-nowrap">
                        {item.registerNumber || item.id}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-app-muted whitespace-nowrap">
                        {new Date(item.requestedAt).toLocaleString('id-ID')}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-app-text">{item.residentName}</div>
                        <div className="text-[11px] font-mono text-app-muted">
                          RW {item.rw} / RT {item.rt}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="font-semibold text-app-primary">{item.requestedByCode}</div>
                        <div className="text-[11px] text-app-muted">{item.requestedByName}</div>
                      </td>
                      <td className="py-2.5 px-3 text-app-text">
                        <div className="font-mono font-semibold tabular-nums whitespace-nowrap">
                          {item.changes.length} kolom
                        </div>
                        <div className="text-[11px] text-[#92400E] font-medium max-w-[200px] truncate" title={item.changes.map((c) => c.field).join(', ')}>
                          {item.changes.map((c) => c.field).join(', ')}
                        </div>
                      </td>
                      <td className={`py-2.5 px-3 font-semibold whitespace-nowrap ${statusColor}`}>
                        {statusText}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {onSelectResident && (
                            <button
                              type="button"
                              onClick={() => onSelectResident(item.residentId)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded cursor-pointer"
                            >
                              <ExternalLink className="w-3 h-3" />
                              Detail Warga
                            </button>
                          )}
                          {userRole === 'ADMIN' && item.status === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                disabled={processingId === item.id}
                                onClick={() => handleApprove(item.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-[#1B7A43] hover:bg-[#156336] disabled:opacity-60 rounded cursor-pointer"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                Setujui
                              </button>
                              <button
                                type="button"
                                disabled={processingId === item.id}
                                onClick={() => handleReject(item.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#A93232] bg-[#FDF2F2] hover:bg-[#F9E3E3] border border-[#EFC3C3] disabled:opacity-60 rounded cursor-pointer"
                              >
                                <XCircle className="w-3 h-3" />
                                Tolak
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Detailed Proposal Cards with Field Diffs & Admin Review Input */}
        {loading ? (
          <div className="p-8 text-center text-sm text-app-muted">
            Sedang memuat daftar ajuan perubahan data...
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-app-text">
              {filterStatus === 'PENDING'
                ? 'Tidak ada ajuan perubahan yang sedang menunggu persetujuan.'
                : 'Belum ada histori ajuan perubahan pada kategori ini.'}
            </p>
            <p className="text-xs text-app-muted mt-1">
              {userRole === 'ADMIN'
                ? 'Saat Ketua RT atau Ketua RW mengajukan koreksi data warga, Nomor Register beserta tombol Setujui/Tolak akan muncul otomatis di sini.'
                : 'Ajukan perbaikan data warga melalui tab Data Penduduk untuk mendapatkan Nomor Register dan memantau status persetujuan Admin.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-app-border-soft">
            {filteredRequests.map((reqItem) => {
              const isPending = reqItem.status === 'PENDING';
              const statusText =
                isPending
                  ? 'Menunggu Persetujuan Admin'
                  : reqItem.status === 'APPROVED'
                  ? 'Disetujui & Sudah Diterapkan'
                  : 'Ditolak Admin';
              const statusClass =
                isPending
                  ? 'text-[#9A6315]'
                  : reqItem.status === 'APPROVED'
                  ? 'text-[#1B7A43]'
                  : 'text-[#A93232]';

              return (
                <div
                  key={reqItem.id}
                  className={`p-4 space-y-2.5 transition-colors ${
                    isPending
                      ? 'bg-[#FEF7E6]/65 hover:bg-[#FEF7E6] border-l-4 border-l-[#D97706]'
                      : 'hover:bg-app-input'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-app-text">
                      <span className="font-mono text-xs px-2 py-0.5 bg-app-alt border border-app-border rounded text-app-primary">
                        {reqItem.registerNumber || reqItem.id}
                      </span>
                      {isPending && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide bg-[#D97706] text-white rounded">
                          <PenLine className="w-2.5 h-2.5" />
                          {reqItem.changes.length} Box Diminta Ubah
                        </span>
                      )}
                      <span>
                        Ajuan untuk {reqItem.residentName}{' '}
                        <span className="font-mono text-xs text-app-muted font-normal">
                          (RW {reqItem.rw} / RT {reqItem.rt})
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className={`font-semibold ${statusClass}`}>{statusText}</span>
                      <span className="text-app-muted font-mono tabular-nums">
                        {new Date(reqItem.requestedAt).toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-app-muted">
                    <div>
                      Diajukan oleh{' '}
                      <span className="font-semibold text-app-primary">{reqItem.requestedByName}</span> (
                      {reqItem.requestedByCode})
                      <span aria-hidden="true"> · </span>
                      Alasan pengajuan:{' '}
                      <span className="text-app-text font-medium">{reqItem.reason}</span>
                    </div>
                    {onSelectResident && (
                      <button
                        type="button"
                        onClick={() => onSelectResident(reqItem.residentId)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-app-primary hover:underline cursor-pointer"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Buka Detail &amp; Box Warga
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {reqItem.changes.map((c, idx) => (
                      <div
                        key={idx}
                        className={
                          isPending
                            ? 'px-3 py-2 bg-white border-2 border-[#E5A93B] rounded-lg space-y-1 shadow-2xs'
                            : 'px-3 py-2 bg-app-input border border-app-border-soft rounded-lg space-y-1'
                        }
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[11px] font-bold ${
                              isPending ? 'text-[#92400E]' : 'text-app-primary'
                            }`}
                          >
                            {c.field}
                          </span>
                          {isPending && (
                            <span className="text-[10px] font-bold uppercase tracking-wide text-[#B45309] bg-[#FEF3C7] px-1.5 py-0.5 rounded border border-[#F3D393]">
                              Box Diminta Ubah
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="text-app-muted">Lama:</span>
                          <span className="line-through text-[#A93232] bg-[#FDF2F2] px-1.5 py-0.5 rounded border border-[#EFC3C3]">
                            {c.before || 'kosong'}
                          </span>
                          <span className="font-bold text-[#92400E]">&rarr;</span>
                          <span className="text-app-muted">Usulan:</span>
                          <span className="font-bold text-[#175D34] bg-[#ECF9F1] px-1.5 py-0.5 rounded border border-[#BBE0C8]">
                            {c.after || 'kosong'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {reqItem.reviewedAt && (
                    <div className="text-xs text-app-muted bg-app-alt border border-app-border rounded px-3 py-2">
                      Ditinjau oleh{' '}
                      <span className="font-semibold text-app-primary">{reqItem.reviewedByName}</span>{' '}
                      pada{' '}
                      <span className="font-mono tabular-nums">
                        {new Date(reqItem.reviewedAt).toLocaleString('id-ID')}
                      </span>
                      {reqItem.reviewNote && (
                        <>
                          <span aria-hidden="true"> · </span>
                          Catatan Admin:{' '}
                          <span className="font-medium text-app-text">{reqItem.reviewNote}</span>
                        </>
                      )}
                    </div>
                  )}

                  {userRole === 'ADMIN' && reqItem.status === 'PENDING' && (
                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-2">
                      <input
                        type="text"
                        value={reviewNotes[reqItem.id] || ''}
                        onChange={(e) =>
                          setReviewNotes((prev) => ({ ...prev, [reqItem.id]: e.target.value }))
                        }
                        placeholder="Catatan Admin (opsional saat setuju, wajib diisi jika menolak)"
                        className="flex-1 px-3 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={processingId === reqItem.id}
                          onClick={() => handleApprove(reqItem.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1B7A43] hover:bg-[#156336] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Setujui &amp; Terapkan
                        </button>
                        <button
                          type="button"
                          disabled={processingId === reqItem.id}
                          onClick={() => handleReject(reqItem.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#A93232] bg-[#FDF2F2] hover:bg-[#F9E3E3] border border-[#EFC3C3] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Tolak Usulan
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Applied Change History */}
      <div className="bg-app-surface border border-app-border rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-app-border-soft bg-app-alt flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-app-primary flex items-center gap-2">
              <History className="w-4 h-4" />
              Catatan Perubahan Data Warga Resmi
            </h2>
            <p className="text-xs text-app-muted mt-0.5">
              Rekam jejak pembaruan data yang sudah resmi diterapkan di Data Penduduk Kelurahan Mekarsari.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-app-muted">
            {logs.length} pembaruan tercatat
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-app-muted">
            Sedang memuat catatan perubahan...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-app-text">
              Belum ada pembaruan data yang resmi diterapkan saat ini.
            </p>
            <p className="text-xs text-app-muted mt-1">
              Pembaruan langsung dari Admin maupun ajuan RT/RW yang sudah disetujui akan otomatis tersimpan rapi di sini.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-app-border-soft">
            {logs.map((entry) => (
              <div key={entry.id} className="p-4 hover:bg-app-input space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-app-text">
                    {entry.registerNumber && (
                      <span className="font-mono text-xs px-2 py-0.5 bg-app-alt border border-app-border rounded text-app-primary">
                        {entry.registerNumber}
                      </span>
                    )}
                    <span>
                      Pembaruan data {entry.residentName}{' '}
                      <span className="font-mono text-xs text-app-muted font-normal">
                        (RW {entry.rw} / RT {entry.rt})
                      </span>
                    </span>
                  </div>
                  <div className="text-xs text-app-muted font-mono tabular-nums">
                    {new Date(entry.editedAt).toLocaleString('id-ID')}
                  </div>
                </div>
                <div className="text-xs text-app-muted">
                  Diperbarui oleh{' '}
                  <span className="font-semibold text-app-primary">{entry.editedByName}</span> (
                  {entry.editedByCode})
                  {entry.approvedByName && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span className="text-[#1B7A43] font-medium">
                        Disetujui oleh {entry.approvedByName}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true"> · </span>
                  Alasan pembaruan:{' '}
                  <span className="text-app-text font-medium">{entry.reason}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                  {entry.changes.map((c, i) => (
                    <div
                      key={i}
                      className="px-2.5 py-1.5 bg-app-input border border-app-border-soft rounded text-[11px] text-app-text"
                    >
                      <span className="font-semibold text-app-primary">{c.field}:</span>{' '}
                      sebelumnya &ldquo;{c.before || 'kosong'}&rdquo; → diubah menjadi &ldquo;
                      {c.after || 'kosong'}&rdquo;
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
