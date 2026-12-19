export type UserRole = 'ADMIN' | 'RW' | 'RT';

export interface TerritoryAccount {
  kodeWilayah: string;
  role: UserRole;
  rw: string; // "01".."25" or "ALL"
  rt: string; // "01".."06" or "ALL"
  nama: string;
  noHp: string;
  jabatan: string;
  pin: string;
  paktaAcceptedAt?: string;
}

export interface AuthSession {
  token: string;
  account: Omit<TerritoryAccount, 'pin'>;
}

export interface ResidentRow {
  id: string;
  rowIndex: number;
  raw: Record<string, string>;
  // Computed helpers for fast UI rendering
  nama: string;
  nikMasked: string;
  kkMasked: string;
  nik?: string; // Only populated in detail view
  kk?: string; // Only populated in detail view
  familyKey?: string; // Non-reversible hash grouping residents with same KK
  hasKk?: boolean;
  hubunganKeluarga?: string;
  noHubunganKeluarga?: string;
  usia?: string;
  jenisKelamin?: string;
  alamat: string;
  rw: string; // Normalized "01" or "00" or "28"
  rt: string; // Normalized "01" or "00" or ""
  rwRaw: string;
  rtRaw: string;
  isAnomaly: boolean;
  anomalyReason: string;
  isEdited: boolean;
  editedAt?: string;
  editedBy?: string;
  pendingChangeCount?: number;
  pendingFields?: string[];
  desilTw4: string;
  kategoriUsia: string;
  statusDtsen: string;
  disabilitas: string;
  activePrograms: string[];
  hasAnyProgram: boolean;
}

export type ResidentGroupBy = 'family' | 'individual';

export interface FamilyFolderGroup {
  familyKey: string;
  kkMasked: string;
  hasKk: boolean;
  headName: string;
  headIsExplicit: boolean;
  members: ResidentRow[];
  matchedCount: number;
  totalInFamily: number;
  rw: string;
  rt: string;
  alamat: string;
  desilTw4: string;
  activeProgramsUnion: string[];
  beneficiaryCount: number;
  lansiaCount: number;
  disabilitasCount: number;
  anomalyCount: number;
  pendingCount: number;
  editedCount: number;
  isMixedTerritory: boolean;
}

export interface ResidentSummaryKpi {
  totalWarga: number;
  totalKk: number;
  totalLansia: number;
  penerimaBantuan: number;
  cakupanBantuanPersen: number;
  desil12Count: number;
  belumAdaDesilCount: number;
  anomaliCount: number;
  editedCount: number;
}

export interface ResidentFilterParams {
  q?: string;
  year?: string; // '' | '2024' | '2025' | '2026' | '2027'
  program?: string;
  condition?: string;
  rw?: string;
  rt?: string;
  anomalyOnly?: boolean;
  editedOnly?: boolean;
  groupBy?: ResidentGroupBy;
  page?: number;
  pageSize?: number;
}

export interface ResidentsResponse {
  rows: ResidentRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  groupBy?: ResidentGroupBy;
  totalFamilies?: number;
  familyTotalCounts?: Record<string, number>;
  headers: string[];
  isOfficialDb: boolean;
  isEmptyDb: boolean;
  kpi: ResidentSummaryKpi;
  availableRws: string[];
  availableRts: string[];
}

export interface AuditEntry {
  id: string;
  registerNumber?: string;
  residentId: string;
  residentName: string;
  rw: string;
  rt: string;
  editedByCode: string;
  editedByName: string;
  editedAt: string;
  reason: string;
  approvedByCode?: string;
  approvedByName?: string;
  approvedAt?: string;
  changes: Array<{
    field: string;
    before: string;
    after: string;
  }>;
}

export type ChangeRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface PendingChangeRequest {
  id: string;
  registerNumber: string;
  residentId: string;
  residentName: string;
  rw: string;
  rt: string;
  requestedByCode: string;
  requestedByName: string;
  requestedByRole: 'RT' | 'RW';
  requestedAt: string;
  reason: string;
  changes: Array<{
    field: string;
    before: string;
    after: string;
  }>;
  status: ChangeRequestStatus;
  reviewedByCode?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface ChartTerritoryPoint {
  code: string; // e.g. "RW 01" or "RT 01" or "Program"
  label: string;
  officialName?: string;
  isAnomaly: boolean;
  totalWarga: number;
  penerimaAktif: number;
  cakupanPersen: number;
  pbiJk: number;
  sembako: number;
  pkh: number;
  rastra: number;
  apbdDbhcht: number;
  rekomendasi2027: number;
  desil12: number;
}

export interface StatsSummaryResponse {
  scopeRole: UserRole;
  scopeLabel: string;
  kpi: ResidentSummaryKpi;
  pbiJkAktif: number;
  kategoriUsiaDist: Array<{ name: string; count: number }>;
  desilTw4Dist: Array<{ name: string; count: number }>;
  programCoverage: Array<{ key: string; name: string; count: number; year: string }>;
  chartData: ChartTerritoryPoint[];
  chartModeLabel: string;
  yearlyIntersections: YearIntersectionReport[];
}

export interface CurhatMessage {
  id: string;
  sender: 'user' | 'sari';
  text: string;
  timestamp: string;
}

export interface CurhatTicket {
  id: string;
  ticketNumber: string;
  createdAt: string;
  createdByCode: string;
  createdByName: string;
  rw: string;
  rt: string;
  kategori: string;
  residentId?: string;
  residentName?: string;
  residentNikMasked?: string;
  keluhan: string;
  prioritas: 'Tinggi' | 'Sedang' | 'Rendah';
  ringkasanTanggapan: string;
  langkahTindakLanjut: string[];
  status: 'Diproses' | 'Terjadwal Verifikasi' | 'Selesai';
}

export interface RekapWilayahRow {
  kode: string;
  namaWilayah: string;
  ketua: string;
  totalWarga: number;
  totalKk: number;
  penerimaAktif: number;
  cakupanPersen: number;
  pbiJk: number;
  pkh: number;
  sembako: number;
  rastra: number;
  apbd: number;
  dbhcht: number;
  lansiaBansos: number;
  disabilitasBansos: number;
  desil12: number;
  rekomendasi2027: number;
  isTotal?: boolean;
}

export interface RekapPenerimaDetailRow {
  id: string;
  nama: string;
  nikMasked: string;
  kkMasked: string;
  alamat: string;
  rw: string;
  rt: string;
  usia: string;
  kategoriUsia: string;
  desilTw4: string;
  statusDtsen: string;
  programAktif: string[];
  rekomendasi2027: string;
}

export interface ProgramIntersectionBucket {
  kombinasi: string;
  programs: string[];
  jumlahProgram: number;
  jumlahWarga: number;
  jumlahKk: number;
  persenDariUnik: number;
}

export interface YearIntersectionReport {
  year: '2024' | '2025' | '2026' | '2027' | 'ALL';
  label: string;
  penerimaUnik: number;
  kkUnik: number;
  totalKepesertaanKotor: number;
  selisihDuplikasi: number;
  penerimaTunggal: number;
  penerimaGanda: number;
  buckets: ProgramIntersectionBucket[];
}

export interface RekapFilterParams {
  rw?: string;
  rt?: string;
  year?: string;
  program?: string;
  condition?: string;
  anomalyOnly?: boolean;
  q?: string;
}

export interface RekapBansosResponse {
  scope: 'rt' | 'rw' | 'kelurahan';
  availableScopes: Array<'rt' | 'rw' | 'kelurahan'>;
  selectedRw: string;
  selectedRt: string;
  availableRws: string[];
  availableRts: string[];
  summaryRows: RekapWilayahRow[];
  recipientRows: RekapPenerimaDetailRow[];
  totalRecipients: number;
  filteredTotalRows?: number;
}

export interface ManagedAccountRecord extends TerritoryAccount {
  isCustomized: boolean;
  updatedAt?: string;
}



