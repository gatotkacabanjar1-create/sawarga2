import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  AuditEntry,
  CurhatTicket,
  PendingChangeRequest,
} from '../../shared/types';
import {
  OperationType,
  db,
  handleFirestoreError,
} from './firebase';

export interface CloudOverrideRecord {
  fields: Record<string, string>;
  editedAt: string;
  editedBy: string;
}

export interface CloudAccountOverrideRecord {
  nama?: string;
  noHp?: string;
  jabatan?: string;
  pin?: string;
  paktaAcceptedAt?: string;
  updatedAt: string;
}

export interface CloudStateSnapshot {
  overrides: Record<string, CloudOverrideRecord>;
  auditLogs: AuditEntry[];
  changeRequests: PendingChangeRequest[];
  tickets: CurhatTicket[];
  accountOverrides: Record<string, CloudAccountOverrideRecord>;
}

export interface CloudSyncMeta {
  lastSyncedAt: string;
  overridesCount: number;
  auditLogsCount: number;
  changeRequestsCount: number;
  ticketsCount: number;
  accountOverridesCount: number;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
function sanitizeId(raw: string, fallback: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned && VALID_ID_RE.test(cleaned) ? cleaned : fallback;
}

function clampStr(value: unknown, maxLen: number): string {
  const str = typeof value === 'string' ? value : String(value ?? '');
  return str.slice(0, maxLen);
}

function clampMap(raw: Record<string, string> | undefined, maxKeys: number): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== 'object') return out;
  const entries = Object.entries(raw).slice(0, maxKeys);
  for (const [k, v] of entries) {
    out[k.slice(0, 100)] = clampStr(v, 500);
  }
  return out;
}

export async function ensureAdminDoc(uid: string, email: string): Promise<void> {
  const adminRef = doc(db, 'admins', uid);
  try {
    const snap = await getDoc(adminRef);
    if (!snap.exists()) {
      await setDoc(adminRef, {
        userId: uid,
        email: clampStr(email, 200),
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    // Non-fatal if already exists or non-bootstrapped admin
    if (err instanceof Error && err.message.includes('permission-denied')) {
      return;
    }
    handleFirestoreError(err, OperationType.WRITE, `admins/${uid}`);
  }
}

export async function fetchCloudMeta(uid: string): Promise<CloudSyncMeta | null> {
  const metaPath = 'sawarga_meta/latest';
  try {
    const snap = await getDoc(doc(db, 'sawarga_meta', 'latest'));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (data.ownerUid !== uid) return null;
    return {
      lastSyncedAt: String(data.lastSyncedAt || ''),
      overridesCount: Number(data.overridesCount || 0),
      auditLogsCount: Number(data.auditLogsCount || 0),
      changeRequestsCount: Number(data.changeRequestsCount || 0),
      ticketsCount: Number(data.ticketsCount || 0),
      accountOverridesCount: Number(data.accountOverridesCount || 0),
    };
  } catch (err) {
    if (err instanceof Error && err.message.includes('permission-denied')) {
      return null;
    }
    handleFirestoreError(err, OperationType.GET, metaPath);
  }
}

type PendingOp = {
  collectionName: string;
  docId: string;
  data: Record<string, unknown>;
};

async function commitOperations(ops: PendingOp[]): Promise<void> {
  const CHUNK_SIZE = 350;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const op of chunk) {
      batch.set(doc(db, op.collectionName, op.docId), op.data);
    }
    try {
      await batch.commit();
    } catch (err) {
      const first = chunk[0];
      handleFirestoreError(
        err,
        OperationType.WRITE,
        first ? `${first.collectionName}/${first.docId}` : 'batch'
      );
    }
  }
}

export async function pushSnapshotToFirestore(
  uid: string,
  email: string,
  snapshot: CloudStateSnapshot
): Promise<CloudSyncMeta> {
  await ensureAdminDoc(uid, email);

  const ops: PendingOp[] = [];
  const nowIso = new Date().toISOString();

  // 1. Resident Overrides
  for (const [rawRowId, rec] of Object.entries(snapshot.overrides || {})) {
    const rowId = sanitizeId(rawRowId, `row-${ops.length + 1}`);
    ops.push({
      collectionName: 'sawarga_overrides',
      docId: rowId,
      data: {
        rowId,
        fields: clampMap(rec.fields, 80),
        editedAt: clampStr(rec.editedAt || nowIso, 64),
        editedBy: clampStr(rec.editedBy || 'ADMIN', 160),
        ownerUid: uid,
        updatedAt: serverTimestamp(),
      },
    });
  }

  // 2. Audit Logs (keep most recent 400 to respect free-tier quotas)
  const auditItems = (snapshot.auditLogs || []).slice(0, 400);
  for (let idx = 0; idx < auditItems.length; idx++) {
    const a = auditItems[idx];
    const id = sanitizeId(a.id || `audit-${idx}`, `audit-${idx}`);
    const payload: Record<string, unknown> = {
      id,
      residentId: clampStr(a.residentId, 128),
      residentName: clampStr(a.residentName, 200),
      rw: clampStr(a.rw, 32),
      rt: clampStr(a.rt, 32),
      editedByCode: clampStr(a.editedByCode, 64),
      editedByName: clampStr(a.editedByName, 200),
      editedAt: clampStr(a.editedAt || nowIso, 64),
      reason: clampStr(a.reason, 2000),
      changes: (a.changes || []).slice(0, 60).map((c) => ({
        field: clampStr(c.field, 100),
        before: clampStr(c.before, 500),
        after: clampStr(c.after, 500),
      })),
      ownerUid: uid,
      updatedAt: serverTimestamp(),
    };
    if (a.registerNumber) payload.registerNumber = clampStr(a.registerNumber, 80);
    if (a.approvedByCode) payload.approvedByCode = clampStr(a.approvedByCode, 64);
    if (a.approvedByName) payload.approvedByName = clampStr(a.approvedByName, 200);
    if (a.approvedAt) payload.approvedAt = clampStr(a.approvedAt, 64);
    ops.push({ collectionName: 'sawarga_audit_logs', docId: id, data: payload });
  }

  // 3. Change Requests
  const reqItems = (snapshot.changeRequests || []).slice(0, 400);
  for (let idx = 0; idx < reqItems.length; idx++) {
    const r = reqItems[idx];
    const id = sanitizeId(r.id || `req-${idx}`, `req-${idx}`);
    const payload: Record<string, unknown> = {
      id,
      registerNumber: clampStr(r.registerNumber || `REG-${idx}`, 80),
      residentId: clampStr(r.residentId, 128),
      residentName: clampStr(r.residentName, 200),
      rw: clampStr(r.rw, 32),
      rt: clampStr(r.rt, 32),
      requestedByCode: clampStr(r.requestedByCode, 64),
      requestedByName: clampStr(r.requestedByName, 200),
      requestedByRole: r.requestedByRole === 'RW' ? 'RW' : 'RT',
      requestedAt: clampStr(r.requestedAt || nowIso, 64),
      reason: clampStr(r.reason, 2000),
      changes: (r.changes || []).slice(0, 60).map((c) => ({
        field: clampStr(c.field, 100),
        before: clampStr(c.before, 500),
        after: clampStr(c.after, 500),
      })),
      status:
        r.status === 'APPROVED' || r.status === 'REJECTED' ? r.status : 'PENDING',
      ownerUid: uid,
      updatedAt: serverTimestamp(),
    };
    if (r.reviewedByCode) payload.reviewedByCode = clampStr(r.reviewedByCode, 64);
    if (r.reviewedByName) payload.reviewedByName = clampStr(r.reviewedByName, 200);
    if (r.reviewedAt) payload.reviewedAt = clampStr(r.reviewedAt, 64);
    if (r.reviewNote) payload.reviewNote = clampStr(r.reviewNote, 2000);
    ops.push({ collectionName: 'sawarga_change_requests', docId: id, data: payload });
  }

  // 4. Tickets
  const ticketItems = (snapshot.tickets || []).slice(0, 400);
  for (let idx = 0; idx < ticketItems.length; idx++) {
    const t = ticketItems[idx];
    const id = sanitizeId(t.id || `tkt-${idx}`, `tkt-${idx}`);
    const payload: Record<string, unknown> = {
      id,
      ticketNumber: clampStr(t.ticketNumber || `TKT-${idx}`, 80),
      createdAt: clampStr(t.createdAt || nowIso, 64),
      createdByCode: clampStr(t.createdByCode, 64),
      createdByName: clampStr(t.createdByName, 200),
      rw: clampStr(t.rw, 32),
      rt: clampStr(t.rt, 32),
      kategori: clampStr(t.kategori, 160),
      keluhan: clampStr(t.keluhan, 4000),
      prioritas:
        t.prioritas === 'Tinggi' || t.prioritas === 'Rendah' ? t.prioritas : 'Sedang',
      ringkasanTanggapan: clampStr(t.ringkasanTanggapan, 4000),
      langkahTindakLanjut: (t.langkahTindakLanjut || [])
        .slice(0, 20)
        .map((s) => clampStr(s, 400)),
      status:
        t.status === 'Terjadwal Verifikasi' || t.status === 'Selesai'
          ? t.status
          : 'Diproses',
      ownerUid: uid,
      updatedAt: serverTimestamp(),
    };
    if (t.residentId) payload.residentId = clampStr(t.residentId, 128);
    if (t.residentName) payload.residentName = clampStr(t.residentName, 200);
    if (t.residentNikMasked) payload.residentNikMasked = clampStr(t.residentNikMasked, 64);
    ops.push({ collectionName: 'sawarga_tickets', docId: id, data: payload });
  }

  // 5. Account Overrides
  const accEntries = Object.entries(snapshot.accountOverrides || {});
  for (const [rawCode, rec] of accEntries) {
    const kodeWilayah = sanitizeId(rawCode, 'ACC');
    const payload: Record<string, unknown> = {
      kodeWilayah,
      accountUpdatedAt: clampStr(rec.updatedAt || nowIso, 64),
      ownerUid: uid,
      updatedAt: serverTimestamp(),
    };
    if (typeof rec.nama === 'string') payload.nama = clampStr(rec.nama, 200);
    if (typeof rec.noHp === 'string') payload.noHp = clampStr(rec.noHp, 40);
    if (typeof rec.jabatan === 'string') payload.jabatan = clampStr(rec.jabatan, 200);
    if (typeof rec.pin === 'string') payload.pin = clampStr(rec.pin, 64);
    if (typeof rec.paktaAcceptedAt === 'string' && rec.paktaAcceptedAt) {
      payload.paktaAcceptedAt = clampStr(rec.paktaAcceptedAt, 64);
    }
    ops.push({ collectionName: 'sawarga_account_overrides', docId: kodeWilayah, data: payload });
  }

  const meta: CloudSyncMeta = {
    lastSyncedAt: nowIso,
    overridesCount: Object.keys(snapshot.overrides || {}).length,
    auditLogsCount: auditItems.length,
    changeRequestsCount: reqItems.length,
    ticketsCount: ticketItems.length,
    accountOverridesCount: accEntries.length,
  };

  ops.push({
    collectionName: 'sawarga_meta',
    docId: 'latest',
    data: {
      ...meta,
      ownerUid: uid,
      updatedAt: serverTimestamp(),
    },
  });

  await commitOperations(ops);
  return meta;
}

async function listOwnedDocs(collectionName: string, uid: string, maxDocs = 500) {
  try {
    const q = query(
      collection(db, collectionName),
      where('ownerUid', '==', uid),
      limit(maxDocs)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, data: d.data() }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, collectionName);
  }
}

export async function pullSnapshotFromFirestore(uid: string): Promise<CloudStateSnapshot> {
  const [overrideDocs, auditDocs, reqDocs, ticketDocs, accDocs] = await Promise.all([
    listOwnedDocs('sawarga_overrides', uid, 500),
    listOwnedDocs('sawarga_audit_logs', uid, 500),
    listOwnedDocs('sawarga_change_requests', uid, 500),
    listOwnedDocs('sawarga_tickets', uid, 500),
    listOwnedDocs('sawarga_account_overrides', uid, 200),
  ]);

  const overrides: Record<string, CloudOverrideRecord> = {};
  for (const d of overrideDocs) {
    overrides[String(d.data.rowId || d.id)] = {
      fields: (d.data.fields || {}) as Record<string, string>,
      editedAt: String(d.data.editedAt || ''),
      editedBy: String(d.data.editedBy || 'ADMIN'),
    };
  }

  const auditLogs: AuditEntry[] = auditDocs
    .map((d) => {
      const x = d.data;
      return {
        id: String(x.id || d.id),
        registerNumber: x.registerNumber ? String(x.registerNumber) : undefined,
        residentId: String(x.residentId || ''),
        residentName: String(x.residentName || ''),
        rw: String(x.rw || ''),
        rt: String(x.rt || ''),
        editedByCode: String(x.editedByCode || ''),
        editedByName: String(x.editedByName || ''),
        editedAt: String(x.editedAt || ''),
        reason: String(x.reason || ''),
        approvedByCode: x.approvedByCode ? String(x.approvedByCode) : undefined,
        approvedByName: x.approvedByName ? String(x.approvedByName) : undefined,
        approvedAt: x.approvedAt ? String(x.approvedAt) : undefined,
        changes: Array.isArray(x.changes) ? x.changes : [],
      } as AuditEntry;
    })
    .sort((a, b) => (b.editedAt || '').localeCompare(a.editedAt || ''));

  const changeRequests: PendingChangeRequest[] = reqDocs
    .map((d) => {
      const x = d.data;
      return {
        id: String(x.id || d.id),
        registerNumber: String(x.registerNumber || ''),
        residentId: String(x.residentId || ''),
        residentName: String(x.residentName || ''),
        rw: String(x.rw || ''),
        rt: String(x.rt || ''),
        requestedByCode: String(x.requestedByCode || ''),
        requestedByName: String(x.requestedByName || ''),
        requestedByRole: x.requestedByRole === 'RW' ? 'RW' : 'RT',
        requestedAt: String(x.requestedAt || ''),
        reason: String(x.reason || ''),
        changes: Array.isArray(x.changes) ? x.changes : [],
        status:
          x.status === 'APPROVED' || x.status === 'REJECTED' ? x.status : 'PENDING',
        reviewedByCode: x.reviewedByCode ? String(x.reviewedByCode) : undefined,
        reviewedByName: x.reviewedByName ? String(x.reviewedByName) : undefined,
        reviewedAt: x.reviewedAt ? String(x.reviewedAt) : undefined,
        reviewNote: x.reviewNote ? String(x.reviewNote) : undefined,
      } as PendingChangeRequest;
    })
    .sort((a, b) => (b.requestedAt || '').localeCompare(a.requestedAt || ''));

  const tickets: CurhatTicket[] = ticketDocs
    .map((d) => {
      const x = d.data;
      return {
        id: String(x.id || d.id),
        ticketNumber: String(x.ticketNumber || ''),
        createdAt: String(x.createdAt || ''),
        createdByCode: String(x.createdByCode || ''),
        createdByName: String(x.createdByName || ''),
        rw: String(x.rw || ''),
        rt: String(x.rt || ''),
        kategori: String(x.kategori || ''),
        residentId: x.residentId ? String(x.residentId) : undefined,
        residentName: x.residentName ? String(x.residentName) : undefined,
        residentNikMasked: x.residentNikMasked ? String(x.residentNikMasked) : undefined,
        keluhan: String(x.keluhan || ''),
        prioritas:
          x.prioritas === 'Tinggi' || x.prioritas === 'Rendah' ? x.prioritas : 'Sedang',
        ringkasanTanggapan: String(x.ringkasanTanggapan || ''),
        langkahTindakLanjut: Array.isArray(x.langkahTindakLanjut)
          ? x.langkahTindakLanjut.map(String)
          : [],
        status:
          x.status === 'Terjadwal Verifikasi' || x.status === 'Selesai'
            ? x.status
            : 'Diproses',
      } as CurhatTicket;
    })
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  const accountOverrides: Record<string, CloudAccountOverrideRecord> = {};
  for (const d of accDocs) {
    const x = d.data;
    const code = String(x.kodeWilayah || d.id);
    accountOverrides[code] = {
      ...(typeof x.nama === 'string' ? { nama: x.nama } : {}),
      ...(typeof x.noHp === 'string' ? { noHp: x.noHp } : {}),
      ...(typeof x.jabatan === 'string' ? { jabatan: x.jabatan } : {}),
      ...(typeof x.pin === 'string' ? { pin: x.pin } : {}),
      ...(typeof x.paktaAcceptedAt === 'string' && x.paktaAcceptedAt
        ? { paktaAcceptedAt: x.paktaAcceptedAt }
        : {}),
      updatedAt: String(x.accountUpdatedAt || ''),
    };
  }

  return {
    overrides,
    auditLogs,
    changeRequests,
    tickets,
    accountOverrides,
  };
}
