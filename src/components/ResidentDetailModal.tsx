import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Filter,
  History,
  MessageSquarePlus,
  PenLine,
  Save,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import {
  approveChangeRequest,
  fetchResidentDetail,
  rejectChangeRequest,
  updateResident,
} from '../lib/api';
import { getColumnSection } from '../../shared/bansos';
import type { AuditEntry, PendingChangeRequest, ResidentRow, UserRole } from '../../shared/types';

interface ResidentDetailModalProps {
  residentId: string;
  userRole: UserRole;
  onClose: () => void;
  onSaved: (message: string) => void;
  onOpenCurhatWithResident: (resident: ResidentRow) => void;
}

type ModalTab = 'ALL' | 'IDENTITAS' | 'DESIL' | 'BANTUAN';

export const ResidentDetailModal: React.FC<ResidentDetailModalProps> = ({
  residentId,
  userRole,
  onClose,
  onSaved,
  onOpenCurhatWithResident,
}) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [resident, setResident] = useState<ResidentRow | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [history, setHistory] = useState<AuditEntry[]>([]);
  const [pendingRequests, setPendingRequests] = useState<PendingChangeRequest[]>([]);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [reason, setReason] = useState('');
  const [activeTab, setActiveTab] = useState<ModalTab>('ALL');
  const [showSensitive, setShowSensitive] = useState(false);
  const [onlyPendingFields, setOnlyPendingFields] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const fieldBoxRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const reviewSectionRef = useRef<HTMLDivElement | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchResidentDetail(residentId);
      setResident(res.resident);
      setHeaders(res.headers);
      setHistory(res.history);
      setPendingRequests(res.pendingRequests || []);
      setFormValues({ ...res.resident.raw });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail warga.');
    } finally {
      setLoading(false);
    }
  }, [residentId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const pendingByField = useMemo(() => {
    const map = new Map<
      string,
      Array<{ request: PendingChangeRequest; before: string; after: string }>
    >();
    for (const reqItem of pendingRequests) {
      if (reqItem.status !== 'PENDING') continue;
      for (const ch of reqItem.changes) {
        const list = map.get(ch.field) || [];
        list.push({ request: reqItem, before: ch.before, after: ch.after });
        map.set(ch.field, list);
      }
    }
    return map;
  }, [pendingRequests]);

  const requestedFieldNames = useMemo(
    () => headers.filter((h) => pendingByField.has(h)),
    [headers, pendingByField]
  );

  useEffect(() => {
    if (onlyPendingFields && requestedFieldNames.length === 0) {
      setOnlyPendingFields(false);
    }
  }, [onlyPendingFields, requestedFieldNames.length]);

  const visibleHeaders = useMemo(() => {
    if (onlyPendingFields && requestedFieldNames.length > 0) {
      return requestedFieldNames;
    }
    if (activeTab === 'ALL') return headers;
    return headers.filter((h) => {
      const sec = getColumnSection(h);
      if (activeTab === 'IDENTITAS') return sec === 'identitas';
      if (activeTab === 'DESIL') return sec === 'desil';
      return sec === 'bantuan';
    });
  }, [headers, activeTab, onlyPendingFields, requestedFieldNames]);

  function scrollToFieldBox(fieldName: string) {
    if (onlyPendingFields && !pendingByField.has(fieldName)) {
      setOnlyPendingFields(false);
    }
    if (activeTab !== 'ALL') {
      setActiveTab('ALL');
    }
    setFocusedField(fieldName);
    setTimeout(() => {
      const el = fieldBoxRefs.current[fieldName];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
    setTimeout(() => {
      setFocusedField((prev) => (prev === fieldName ? null : prev));
    }, 2400);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!resident) return;
    setError('');
    setSuccessMsg('');

    const cleanReason = reason.trim();
    if (!cleanReason) {
      setError('Mohon isi alasan perubahan data agar dapat ditinjau dan tercatat rapi.');
      return;
    }

    setSaving(true);
    try {
      const res = await updateResident(resident.id, formValues, cleanReason);
      setReason('');
      if (res.status === 'PENDING_APPROVAL' && res.changeRequest) {
        setPendingRequests((prev) => [res.changeRequest!, ...prev]);
        setFormValues({ ...resident.raw });
        const msg =
          res.message ||
          `Usulan perubahan data berhasil diajukan ke Admin dengan No. Register ${res.changeRequest.registerNumber}.`;
        setSuccessMsg(msg);
        onSaved(msg);
      } else if (res.resident && res.auditEntry) {
        setResident(res.resident);
        setFormValues({ ...res.resident.raw });
        setHistory((prev) => [res.auditEntry!, ...prev]);
        const msg = res.message || 'Perubahan data warga berhasil disimpan ke Catatan Perubahan.';
        setSuccessMsg(msg);
        onSaved(msg);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan perbaikan.');
    } finally {
      setSaving(false);
    }
  }

  async function handleApprove(reqId: string) {
    setError('');
    setSuccessMsg('');
    setReviewingId(reqId);
    try {
      const res = await approveChangeRequest(reqId, reviewNotes[reqId]);
      setResident(res.resident);
      setFormValues({ ...res.resident.raw });
      setHistory((prev) => [res.auditEntry, ...prev]);
      setPendingRequests((prev) =>
        prev.map((item) => (item.id === reqId ? res.changeRequest : item))
      );
      setSuccessMsg(res.message);
      onSaved(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyetujui usulan.');
    } finally {
      setReviewingId(null);
    }
  }

  async function handleReject(reqId: string) {
    const note = (reviewNotes[reqId] || '').trim();
    if (!note) {
      setError('Mohon isi catatan singkat alasan penolakan sebelum menolak usulan.');
      return;
    }
    setError('');
    setSuccessMsg('');
    setReviewingId(reqId);
    try {
      const res = await rejectChangeRequest(reqId, note);
      setPendingRequests((prev) =>
        prev.map((item) => (item.id === reqId ? res.changeRequest : item))
      );
      setSuccessMsg(res.message);
      onSaved(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menolak usulan.');
    } finally {
      setReviewingId(null);
    }
  }

  const awaitingCount = pendingRequests.filter((p) => p.status === 'PENDING').length;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#16324F]/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-app-surface border border-app-border rounded-xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-app-border-soft bg-app-alt flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg sm:text-xl font-bold text-app-primary truncate">
                {loading ? 'Memuat Data Warga...' : resident?.nama || 'Detail Warga'}
              </h3>
              {resident?.isAnomaly && (
                <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#A93232]">
                  <AlertTriangle className="w-4 h-4" />
                  {userRole !== 'ADMIN' ? `Perlu cek: ${resident.anomalyReason}` : `Anomali: ${resident.anomalyReason}`}
                </span>
              )}
            </div>
            {resident && (
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs sm:text-sm text-app-muted">
                <span className="font-mono tabular-nums">
                  NIK: {showSensitive ? resident.nik : resident.nikMasked}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  KK: {showSensitive ? resident.kk : resident.kkMasked}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">RW {resident.rw} / RT {resident.rt}</span>
                <button
                  type="button"
                  onClick={() => setShowSensitive((s) => !s)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-app-primary bg-app-surface hover:bg-app-hover border border-app-border rounded-lg ml-1 cursor-pointer min-h-[34px]"
                >
                  {showSensitive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showSensitive ? 'Sembunyikan NIK/KK' : 'Lihat NIK/KK Lengkap'}
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {resident && (
              <button
                type="button"
                onClick={() => onOpenCurhatWithResident(resident)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-app-primary bg-app-hover hover:bg-app-alt border border-app-border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span className="hidden sm:inline">
                  {userRole !== 'ADMIN' ? 'Adukan ke SARI' : 'Curhat / Adukan ke Asisten SARI'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="p-2 text-app-muted hover:text-app-text hover:bg-app-hover rounded-lg transition-colors cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="px-5 py-2.5 border-b border-app-border-soft bg-app-input flex items-center gap-2 overflow-x-auto">
          {(
            userRole !== 'ADMIN'
              ? ([
                  { id: 'ALL', label: `Semua Data (${headers.length})` },
                  { id: 'IDENTITAS', label: 'Data Diri & Alamat' },
                  { id: 'DESIL', label: 'Kondisi Ekonomi' },
                  { id: 'BANTUAN', label: 'Daftar Bantuan' },
                ] as const)
              : ([
                  { id: 'ALL', label: `Semua (${headers.length} Kolom)` },
                  { id: 'IDENTITAS', label: 'Identitas & Wilayah' },
                  { id: 'DESIL', label: 'Desil & Kondisi' },
                  { id: 'BANTUAN', label: 'Bantuan 2024–2027' },
                ] as const)
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                activeTab === tab.id
                  ? 'bg-app-primary text-white'
                  : 'text-app-muted hover:bg-app-hover hover:text-app-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-6">
          {userRole !== 'ADMIN' && (
            <div className="p-4 text-sm text-[#78350F] bg-[#FBF6EA] border border-[#E7D4A3] rounded-xl flex items-start gap-2.5 leading-relaxed">
              <Clock className="w-5 h-5 shrink-0 mt-0.5 text-[#B8821B]" />
              <div>
                <span className="font-bold">Jangan khawatir salah pencet.</span> Ubah kotak yang keliru di bawah ini, tulis singkat alasannya di bagian paling bawah, lalu tekan tombol <strong>Kirim Usulan ke Admin</strong>. Data asli baru berubah setelah diperiksa Admin Kelurahan.
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 text-xs text-[#A93232] bg-[#FDF2F2] border border-[#EFC3C3] rounded-lg">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="p-3 text-xs text-[#175D34] bg-[#ECF9F1] border border-[#BBE0C8] rounded-lg">
              {successMsg}
            </div>
          )}

          {awaitingCount > 0 && requestedFieldNames.length > 0 && (
            <div className="p-3.5 bg-[#FEF7E6] border-2 border-[#D97706] rounded-xl space-y-2.5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="flex items-start gap-2 text-xs text-[#78350F]">
                  <PenLine className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
                  <div>
                    <div className="font-bold text-[#92400E]">
                      {userRole === 'ADMIN'
                        ? `Tanda Perubahan Diminta: ${requestedFieldNames.length} Box Kolom (${awaitingCount} Ajuan Menunggu Persetujuan)`
                        : `Terdapat ${requestedFieldNames.length} Box Kolom yang Sedang Diajukan Perubahan (${awaitingCount} Ajuan)`}
                    </div>
                    <div className="text-[11px] text-[#92400E]/90 mt-0.5">
                      Box yang diminta perubahan ditandai bingkai oranye-kuning dan label{' '}
                      <span className="font-bold">DIMINTA UBAH</span> di bawah ini agar mudah diperiksa.
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setOnlyPendingFields((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold rounded-lg border transition-colors cursor-pointer ${
                      onlyPendingFields
                        ? 'bg-[#D97706] text-white border-[#B45309]'
                        : 'bg-white text-[#92400E] border-[#D97706] hover:bg-[#FEF3C7]'
                    }`}
                  >
                    <Filter className="w-3 h-3" />
                    {onlyPendingFields
                      ? 'Tampilkan Semua Kolom'
                      : `Hanya Box Diminta Ubah (${requestedFieldNames.length})`}
                  </button>
                  {userRole === 'ADMIN' && (
                    <button
                      type="button"
                      onClick={() =>
                        reviewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-white bg-[#1B7A43] hover:bg-[#156336] rounded-lg transition-colors cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                      Ke Tombol Setujui / Tolak
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#F3D393]">
                <span className="text-[11px] font-semibold text-[#92400E]">Kolom diminta ubah:</span>
                {requestedFieldNames.map((fieldName) => (
                  <button
                    key={fieldName}
                    type="button"
                    onClick={() => scrollToFieldBox(fieldName)}
                    className="px-2 py-0.5 text-[11px] font-bold text-[#92400E] bg-white hover:bg-[#FEF3C7] border border-[#D97706] rounded cursor-pointer transition-colors"
                  >
                    {fieldName}
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-sm text-[#5A7492]">
              Memuat rincian Data Penduduk...
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {visibleHeaders.map((header) => {
                  const isSensitiveCol = header === 'NIK' || header === 'KK' || header === 'NO KK';
                  const rawVal = formValues[header] ?? '';
                  const displayVal =
                    isSensitiveCol && !showSensitive && rawVal === (resident?.raw[header] ?? '')
                      ? header === 'NIK'
                        ? resident?.nikMasked || rawVal
                        : resident?.kkMasked || rawVal
                      : rawVal;

                  const fieldPendingList = pendingByField.get(header) || [];
                  const hasPendingChange = fieldPendingList.length > 0;
                  const isLocallyModified = rawVal !== (resident?.raw[header] ?? '');
                  const isHighlightedFocus = focusedField === header;

                  return (
                    <div
                      key={header}
                      ref={(el) => {
                        fieldBoxRefs.current[header] = el;
                      }}
                      className={
                        hasPendingChange
                          ? `p-3 rounded-xl bg-[#FEF7E6] border-2 border-[#D97706] ring-2 ${
                              isHighlightedFocus ? 'ring-[#D97706] shadow-md' : 'ring-[#F59E0B]/20 shadow-xs'
                            } space-y-1.5 transition-all`
                          : isLocallyModified
                          ? 'p-2.5 rounded-xl bg-[#EFF6FE] border border-app-primary/60 space-y-1'
                          : 'space-y-1'
                      }
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <label
                          className={`block text-[11px] truncate ${
                            hasPendingChange ? 'font-bold text-[#92400E]' : 'font-semibold text-[#4A6583]'
                          }`}
                          title={header}
                        >
                          {header}
                        </label>
                        {hasPendingChange && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide bg-[#D97706] text-white rounded shrink-0">
                            <PenLine className="w-2.5 h-2.5" />
                            Diminta Ubah
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={displayVal}
                        readOnly={isSensitiveCol && !showSensitive}
                        onChange={(e) =>
                          setFormValues((prev) => ({
                            ...prev,
                            [header]: e.target.value,
                          }))
                        }
                        className={`w-full px-3 ${userRole !== 'ADMIN' ? 'py-2.5 text-sm min-h-[44px]' : 'py-2 text-xs'} rounded-lg focus:outline-none ${
                          hasPendingChange
                            ? 'bg-white text-[#78350F] font-semibold border-2 border-[#D97706] focus:border-[#B45309]'
                            : isSensitiveCol && !showSensitive
                            ? 'bg-[#E8F1FA] text-[#5A7492] border border-[#C7DBF0] font-mono focus:border-[#164B7E]'
                            : 'bg-[#EFF6FE] text-[#16324F] border border-[#BDD3EB] focus:border-[#164B7E]'
                        }`}
                      />
                      {hasPendingChange && (
                        <div className="space-y-1 pt-0.5">
                          {fieldPendingList.map((item, idx) => (
                            <div
                              key={`${item.request.id}-${idx}`}
                              className="p-2 bg-white/90 border border-[#E5A93B] rounded-lg text-[11px] space-y-1"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-semibold text-[#92400E]">
                                <span className="font-mono">{item.request.registerNumber}</span>
                                <span>Dari {item.request.requestedByCode}</span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1 text-[11px] leading-snug">
                                <span className="text-[#A93232] line-through bg-[#FDF2F2] px-1.5 py-0.5 rounded border border-[#EFC3C3]">
                                  {item.before || 'kosong'}
                                </span>
                                <span className="font-bold text-[#92400E]">&rarr;</span>
                                <span className="font-bold text-[#175D34] bg-[#ECF9F1] px-1.5 py-0.5 rounded border border-[#BBE0C8]">
                                  {item.after || 'kosong'}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Reason & Submit */}
              <div className="pt-5 border-t border-[#D6E6F7] space-y-4">
                <div>
                  <label className="block text-sm font-bold text-[#16324F] mb-1.5">
                    {userRole === 'ADMIN'
                      ? 'Alasan Pembaruan Data (Wajib diisi agar tercatat rapi)'
                      : 'Tulis Singkat Kenapa Data Diubah (Wajib Diisi)'}
                  </label>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Contoh: Pindah ke RT 02 RW 05 sesuai Kartu Keluarga baru"
                    className={`w-full px-3.5 ${userRole !== 'ADMIN' ? 'py-3 text-base min-h-[50px]' : 'py-2 text-sm'} bg-[#EFF6FE] border border-[#BDD3EB] rounded-xl text-[#16324F] focus:outline-none focus:ring-2 focus:ring-[#164B7E]/15 focus:border-[#164B7E]`}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className={`px-5 ${userRole !== 'ADMIN' ? 'py-3 text-sm min-h-[48px]' : 'py-2 text-xs'} font-bold text-[#4A6583] hover:text-[#16324F] bg-[#E8F1FA] rounded-xl transition-colors cursor-pointer`}
                  >
                    {userRole !== 'ADMIN' ? 'Tutup / Batal' : 'Tutup'}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className={`inline-flex items-center gap-2 px-6 ${userRole !== 'ADMIN' ? 'py-3 text-sm min-h-[48px]' : 'py-2 text-xs'} font-bold text-white bg-app-primary hover:bg-app-primary-hover disabled:opacity-60 rounded-xl transition-colors cursor-pointer`}
                  >
                    {userRole === 'ADMIN' ? <Save className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                    {saving
                      ? 'Sedang Mengirim...'
                      : userRole === 'ADMIN'
                      ? 'Simpan Pembaruan Data'
                      : 'Kirim Usulan ke Admin'}
                  </button>
                </div>
              </div>

              {/* Pending / Reviewed Proposals for this Citizen */}
              {pendingRequests.length > 0 && (
                <div ref={reviewSectionRef} className="pt-4 border-t border-app-border-soft">
                  <h4 className="text-xs font-semibold text-app-text flex items-center gap-1.5 mb-2.5">
                    <Clock className="w-3.5 h-3.5 text-[#B8821B]" />
                    Histori Ajuan Perubahan dari RT/RW ({pendingRequests.length}
                    {awaitingCount > 0 ? ` · ${awaitingCount} menunggu persetujuan` : ''})
                  </h4>
                  <div className="space-y-2.5">
                    {pendingRequests.map((reqItem) => {
                      const isPending = reqItem.status === 'PENDING';
                      const statusLabel =
                        isPending
                          ? 'Menunggu Persetujuan Admin'
                          : reqItem.status === 'APPROVED'
                          ? 'Disetujui & Diterapkan'
                          : 'Ditolak Admin';
                      const statusColor =
                        isPending
                          ? 'text-[#9A6315]'
                          : reqItem.status === 'APPROVED'
                          ? 'text-[#1B7A43]'
                          : 'text-[#A93232]';

                      return (
                        <div
                          key={reqItem.id}
                          className={`p-3 rounded-lg text-xs space-y-2 ${
                            isPending
                              ? 'bg-[#FEF7E6] border-2 border-[#D97706]'
                              : 'bg-app-input border border-app-border'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-app-muted flex flex-wrap items-center gap-1.5">
                              {reqItem.registerNumber && (
                                <span className="font-mono font-bold text-app-primary px-1.5 py-0.5 bg-app-alt border border-app-border rounded">
                                  {reqItem.registerNumber}
                                </span>
                              )}
                              <span>Diajukan oleh</span>
                              <span className="font-semibold text-app-primary">{reqItem.requestedByName}</span> (
                              {reqItem.requestedByCode})
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {new Date(reqItem.requestedAt).toLocaleString('id-ID')}
                              </span>
                            </div>
                            <span className={`font-semibold ${statusColor}`}>{statusLabel}</span>
                          </div>
                          <div className="text-app-text font-medium">Alasan pengajuan: {reqItem.reason}</div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {reqItem.changes.map((c, idx) => (
                              <div
                                key={idx}
                                className={`px-2.5 py-1.5 rounded text-[11px] ${
                                  isPending
                                    ? 'bg-white border border-[#E5A93B]'
                                    : 'bg-app-surface border border-app-border-soft text-app-muted'
                                }`}
                              >
                                <div className="font-bold text-app-primary mb-0.5">{c.field}</div>
                                <div className="flex flex-wrap items-center gap-1">
                                  <span className="line-through text-[#A93232] bg-[#FDF2F2] px-1.5 py-0.5 rounded border border-[#EFC3C3]">
                                    {c.before || 'kosong'}
                                  </span>
                                  <span className="font-bold text-[#92400E]">&rarr;</span>
                                  <span className="font-bold text-[#175D34] bg-[#ECF9F1] px-1.5 py-0.5 rounded border border-[#BBE0C8]">
                                    {c.after || 'kosong'}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                          {reqItem.reviewNote && (
                            <div className="text-[11px] text-app-text bg-app-surface border border-app-border-soft rounded px-2.5 py-1.5">
                              Catatan Admin ({reqItem.reviewedByName}): {reqItem.reviewNote}
                            </div>
                          )}

                          {userRole === 'ADMIN' && reqItem.status === 'PENDING' && (
                            <div className="pt-2 border-t border-app-border-soft flex flex-col sm:flex-row sm:items-center gap-2">
                              <input
                                type="text"
                                value={reviewNotes[reqItem.id] || ''}
                                onChange={(e) =>
                                  setReviewNotes((prev) => ({ ...prev, [reqItem.id]: e.target.value }))
                                }
                                placeholder="Catatan Admin (wajib diisi jika menolak)"
                                className="flex-1 px-2.5 py-1.5 text-xs bg-app-surface border border-app-border rounded-md text-app-text focus:outline-none focus:border-app-primary"
                              />
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  disabled={reviewingId === reqItem.id}
                                  onClick={() => handleApprove(reqItem.id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#1B7A43] hover:bg-[#156336] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Setujui
                                </button>
                                <button
                                  type="button"
                                  disabled={reviewingId === reqItem.id}
                                  onClick={() => handleReject(reqItem.id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#A93232] bg-[#FDF2F2] hover:bg-[#F9E3E3] border border-[#EFC3C3] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  Tolak
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Friendly Change History */}
              <div className="pt-4 border-t border-app-border-soft">
                <h4 className="text-xs font-semibold text-app-text flex items-center gap-1.5 mb-2.5">
                  <History className="w-3.5 h-3.5 text-app-primary" />
                  Catatan Perubahan Data Warga Ini ({history.length})
                </h4>
                {history.length === 0 ? (
                  <p className="text-xs text-app-muted">
                    Belum ada pembaruan data yang diterapkan untuk warga ini.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {history.map((h) => (
                      <div
                        key={h.id}
                        className="p-3 bg-app-input border border-app-border-soft rounded-lg text-xs space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center gap-2 text-app-muted">
                          {h.registerNumber && (
                            <span className="font-mono font-bold text-app-primary px-1.5 py-0.5 bg-app-alt border border-app-border rounded">
                              {h.registerNumber}
                            </span>
                          )}
                          <span>Diperbarui oleh</span>
                          <span className="font-semibold text-app-primary">{h.editedByName}</span>
                          <span>({h.editedByCode})</span>
                          {h.approvedByName && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#1B7A43] font-medium">
                                Disetujui {h.approvedByName}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {new Date(h.editedAt).toLocaleString('id-ID')}
                          </span>
                        </div>
                        <div className="text-app-text font-medium">Alasan pembaruan: {h.reason}</div>
                        <div className="text-app-muted space-y-0.5">
                          {h.changes.map((c, idx) => (
                            <div key={idx} className="text-[11px]">
                              <span className="font-semibold text-app-primary">{c.field}:</span>{' '}
                              sebelumnya &ldquo;{c.before || 'kosong'}&rdquo; → diubah menjadi &ldquo;{c.after || 'kosong'}&rdquo;
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};
