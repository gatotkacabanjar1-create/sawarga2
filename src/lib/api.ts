import type {
  AuditEntry,
  AuthSession,
  CurhatTicket,
  ManagedAccountRecord,
  PendingChangeRequest,
  RekapBansosResponse,
  RekapFilterParams,
  ResidentFilterParams,
  ResidentRow,
  ResidentsResponse,
  StatsSummaryResponse,
  TerritoryAccount,
} from '../../shared/types';

const TOKEN_STORAGE_KEY = 'sawarga_sejahtera_token';

export function getSavedToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function saveToken(token: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getSavedToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    data = { error: text };
  }

  if (!res.ok) {
    const errMsg = typeof data.error === 'string' ? data.error : `Permintaan gagal (${res.status})`;
    throw new Error(errMsg);
  }

  return data as T;
}

export async function loginWithCode(kodeWilayah: string, pin: string): Promise<AuthSession> {
  return apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ kodeWilayah, pin }),
  });
}

export async function fetchMe(): Promise<{ account: Omit<TerritoryAccount, 'pin'> }> {
  return apiFetch('/api/auth/me');
}

export async function changeMyPin(
  currentPin: string,
  newPin: string,
  confirmPin: string
): Promise<{ message: string }> {
  return apiFetch('/api/auth/change-pin', {
    method: 'POST',
    body: JSON.stringify({ currentPin, newPin, confirmPin }),
  });
}

export async function acceptPaktaIntegritas(): Promise<{
  account: Omit<TerritoryAccount, 'pin'>;
  message: string;
}> {
  return apiFetch('/api/auth/accept-pakta', {
    method: 'POST',
    body: JSON.stringify({ agreed: true }),
  });
}

export async function fetchResidents(params: ResidentFilterParams): Promise<ResidentsResponse> {
  const search = new URLSearchParams();
  if (params.q) search.set('q', params.q);
  if (params.year) search.set('year', params.year);
  if (params.program) search.set('program', params.program);
  if (params.condition) search.set('condition', params.condition);
  if (params.rw) search.set('rw', params.rw);
  if (params.rt) search.set('rt', params.rt);
  if (params.anomalyOnly) search.set('anomalyOnly', 'true');
  if (params.editedOnly) search.set('editedOnly', 'true');
  if (params.groupBy) search.set('groupBy', params.groupBy);
  if (params.page) search.set('page', String(params.page));
  if (params.pageSize) search.set('pageSize', String(params.pageSize));

  return apiFetch(`/api/residents?${search.toString()}`);
}

export async function fetchFamilyMembers(familyKey: string): Promise<{
  familyKey: string;
  members: ResidentRow[];
  totalInFamily: number;
}> {
  return apiFetch(`/api/residents/family/${encodeURIComponent(familyKey)}`);
}

export async function fetchResidentDetail(id: string): Promise<{
  resident: ResidentRow;
  headers: string[];
  history: AuditEntry[];
  pendingRequests: PendingChangeRequest[];
}> {
  return apiFetch(`/api/residents/${encodeURIComponent(id)}`);
}

export async function updateResident(
  id: string,
  updates: Record<string, string>,
  reason: string
): Promise<{
  status: 'APPLIED' | 'PENDING_APPROVAL';
  resident?: ResidentRow;
  auditEntry?: AuditEntry;
  changeRequest?: PendingChangeRequest;
  message?: string;
}> {
  return apiFetch(`/api/residents/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ updates, reason }),
  });
}

export async function fetchStatsSummary(): Promise<StatsSummaryResponse> {
  return apiFetch('/api/stats/summary');
}

export async function fetchRekapBansos(
  scope: 'rt' | 'rw' | 'kelurahan',
  rw?: string,
  rt?: string,
  filters?: RekapFilterParams
): Promise<RekapBansosResponse> {
  const search = new URLSearchParams({ scope });
  if (rw) search.set('rw', rw);
  if (rt) search.set('rt', rt);
  if (filters?.q) search.set('q', filters.q);
  if (filters?.year && filters.year !== 'ALL') search.set('year', filters.year);
  if (filters?.program && filters.program !== 'ALL') search.set('program', filters.program);
  if (filters?.condition && filters.condition !== 'ALL') search.set('condition', filters.condition);
  if (filters?.anomalyOnly) search.set('anomalyOnly', 'true');
  return apiFetch(`/api/rekap/bansos?${search.toString()}`);
}

export async function fetchAuditLogs(): Promise<{ logs: AuditEntry[] }> {
  return apiFetch('/api/audit');
}

export async function fetchChangeRequests(): Promise<{
  requests: PendingChangeRequest[];
  pendingCount: number;
}> {
  return apiFetch('/api/change-requests');
}

export async function approveChangeRequest(
  id: string,
  reviewNote?: string
): Promise<{
  changeRequest: PendingChangeRequest;
  resident: ResidentRow;
  auditEntry: AuditEntry;
  message: string;
}> {
  return apiFetch(`/api/change-requests/${encodeURIComponent(id)}/approve`, {
    method: 'POST',
    body: JSON.stringify({ reviewNote }),
  });
}

export async function rejectChangeRequest(
  id: string,
  reviewNote: string
): Promise<{
  changeRequest: PendingChangeRequest;
  message: string;
}> {
  return apiFetch(`/api/change-requests/${encodeURIComponent(id)}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reviewNote }),
  });
}

export async function uploadCustomCsv(csvText: string): Promise<{ message: string; totalRows: number }> {
  return apiFetch('/api/admin/csv/upload', {
    method: 'POST',
    body: JSON.stringify({ csvText }),
  });
}

export async function clearCsvDatabase(
  pin: string,
  confirmText: string
): Promise<{ message: string }> {
  return apiFetch('/api/admin/csv/clear', {
    method: 'POST',
    body: JSON.stringify({ pin, confirmText }),
  });
}

export async function restoreOfficialDatabase(
  pin: string,
  confirmText: string
): Promise<{ message: string; totalRows: number }> {
  return apiFetch('/api/admin/csv/restore', {
    method: 'POST',
    body: JSON.stringify({ pin, confirmText }),
  });
}

export interface ServerCloudStateResponse {
  overrides: Record<string, { fields: Record<string, string>; editedAt: string; editedBy: string }>;
  auditLogs: AuditEntry[];
  changeRequests: PendingChangeRequest[];
  tickets: CurhatTicket[];
  accountOverrides: Record<
    string,
    {
      nama?: string;
      noHp?: string;
      jabatan?: string;
      pin?: string;
      paktaAcceptedAt?: string;
      updatedAt: string;
    }
  >;
  counts: {
    overridesCount: number;
    auditLogsCount: number;
    changeRequestsCount: number;
    ticketsCount: number;
    accountOverridesCount: number;
  };
}

export async function fetchCloudState(): Promise<ServerCloudStateResponse> {
  return apiFetch('/api/admin/cloud-state');
}

export async function restoreCloudState(
  snapshot: Omit<ServerCloudStateResponse, 'counts'>
): Promise<{ message: string; counts: ServerCloudStateResponse['counts'] }> {
  return apiFetch('/api/admin/cloud-state/restore', {
    method: 'POST',
    body: JSON.stringify(snapshot),
  });
}

export async function fetchAdminAccounts(): Promise<{
  accounts: ManagedAccountRecord[];
  adminAccount?: Omit<ManagedAccountRecord, 'pin'>;
  totalRw: number;
  totalRt: number;
  customizedCount: number;
}> {
  return apiFetch('/api/admin/accounts');
}

export async function downloadPaktaIntegritas(options?: {
  format?: 'html' | 'zip';
  kodeWilayah?: string;
  role?: 'ALL' | 'ADMIN' | 'RW' | 'RT';
  rw?: string;
  q?: string;
  includeAdmin?: boolean;
}): Promise<void> {
  const search = new URLSearchParams();
  const format = options?.format || 'html';
  search.set('format', format);
  if (options?.kodeWilayah) search.set('kodeWilayah', options.kodeWilayah);
  if (options?.role && options.role !== 'ALL') search.set('role', options.role);
  if (options?.rw && options.rw !== 'ALL') search.set('rw', options.rw);
  if (options?.q) search.set('q', options.q);
  if (options?.includeAdmin === false) search.set('includeAdmin', 'false');

  const fallback =
    format === 'zip'
      ? 'paket_pakta_integritas_sawarga.zip'
      : 'pakta_integritas_sawarga.html';
  await downloadBlobUrl(`/api/admin/pakta-integritas/download?${search.toString()}`, fallback);
}

export async function updateAdminAccount(
  kodeWilayah: string,
  payload: { nama: string; noHp: string; jabatan: string; pin: string }
): Promise<{ message: string; account: ManagedAccountRecord }> {
  return apiFetch(`/api/admin/accounts/${encodeURIComponent(kodeWilayah)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function resetAdminAccount(
  kodeWilayah: string
): Promise<{ message: string; account: ManagedAccountRecord }> {
  return apiFetch(`/api/admin/accounts/${encodeURIComponent(kodeWilayah)}/reset`, {
    method: 'POST',
  });
}

export async function sendCurhatToSari(
  message: string,
  history: Array<{ sender: 'user' | 'sari'; text: string }>
): Promise<{ reply: string }> {
  return apiFetch('/api/ai/curhat', {
    method: 'POST',
    body: JSON.stringify({ message, history }),
  });
}

export async function fetchTickets(): Promise<{ tickets: CurhatTicket[] }> {
  return apiFetch('/api/tickets');
}

export async function createCurhatTicket(payload: {
  kategori: string;
  keluhan: string;
  residentId?: string;
}): Promise<{ ticket: CurhatTicket }> {
  return apiFetch('/api/tickets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function downloadBlobUrl(url: string, fallbackFilename: string): Promise<void> {
  const token = getSavedToken();
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    const errText = await res.text();
    let msg = errText;
    try {
      const parsed = JSON.parse(errText) as { error?: string };
      if (parsed && typeof parsed.error === 'string') msg = parsed.error;
    } catch {
      // keep raw text
    }
    throw new Error(msg || 'Gagal mengunduh file.');
  }
  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : fallbackFilename;

  const link = document.createElement('a');
  const objectUrl = URL.createObjectURL(blob);
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
