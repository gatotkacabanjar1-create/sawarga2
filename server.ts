import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import express from 'express';
import { GoogleGenAI } from '@google/genai';
import {
  ADMIN_ACCOUNT,
  RT_ACCOUNTS,
  RW_ACCOUNTS,
  findAccountByCode,
} from './shared/accounts.ts';
import { buildPaktaIntegritasDocumentHtml } from './shared/pakta.ts';
import {
  FOURTEEN_PROGRAMS,
  detectTerritoryAnomaly,
  getActivePrograms,
  getProgramsForYear,
  hasValue,
  isApbdAnyActive,
  isBelumAdaDesil,
  isDbhchtAnyActive,
  isDisDbhcht26Active,
  isLansia,
  isLansiaBansosActive,
  isPbiJkActive,
  isPkhActive,
  isRastraActive,
  isRekomBansos2027,
  isSembakoActive,
  maskIdentifier,
  matchesConditionFilter,
  matchesProgramFilter,
  matchesYearFilter,
  normalizeTerritoryNum,
  getDesilNumber,
} from './shared/bansos.ts';
import {
  buildFamilyGroups,
  normalizeKkValue,
  sortFamilyMembers,
} from './shared/family.ts';
import type {
  AuditEntry,
  ChartTerritoryPoint,
  CurhatTicket,
  ManagedAccountRecord,
  PendingChangeRequest,
  ProgramIntersectionBucket,
  RekapBansosResponse,
  RekapPenerimaDetailRow,
  RekapWilayahRow,
  ResidentRow,
  ResidentSummaryKpi,
  StatsSummaryResponse,
  TerritoryAccount,
  YearIntersectionReport,
} from './shared/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_VERCEL = Boolean(process.env.VERCEL);
const ROOT_DIR = process.cwd();
const CURRENT_FILE_PATH =
  typeof import.meta !== 'undefined' && typeof import.meta.url === 'string' && import.meta.url
    ? fileURLToPath(import.meta.url)
    : typeof __filename !== 'undefined'
      ? __filename
      : path.join(ROOT_DIR, 'server.ts');
const CURRENT_DIR = path.dirname(CURRENT_FILE_PATH);
const PROJECT_ROOT_CANDIDATES = Array.from(
  new Set([ROOT_DIR, CURRENT_DIR, path.resolve(CURRENT_DIR, '..')])
);

function findFirstExisting(relativePath: string): string {
  for (const base of PROJECT_ROOT_CANDIDATES) {
    const candidate = path.join(base, relativePath);
    if (fs.existsSync(candidate)) return candidate;
  }
  return path.join(ROOT_DIR, relativePath);
}

const OFFICIAL_CSV_RELATIVE =
  'public/assets/aistudio/maungsari_mekarsari_lengkap_2026-12-16_e4d94e61.csv';
const OFFICIAL_CSV_PATH = findFirstExisting(OFFICIAL_CSV_RELATIVE);
const SEED_DATA_DIR = findFirstExisting('data');
const DATA_DIR = IS_VERCEL ? path.join('/tmp', 'sawarga_data') : SEED_DATA_DIR;
const CUSTOM_CSV_PATH = path.join(DATA_DIR, 'custom_db.csv');
const EMPTY_FLAG_PATH = path.join(DATA_DIR, 'db_empty.flag');
const OVERRIDES_PATH = path.join(DATA_DIR, 'overrides.json');
const AUDIT_PATH = path.join(DATA_DIR, 'audit_logs.json');
const CHANGE_REQUESTS_PATH = path.join(DATA_DIR, 'change_requests.json');
const TICKETS_PATH = path.join(DATA_DIR, 'tickets.json');
const ACCOUNT_OVERRIDES_PATH = path.join(DATA_DIR, 'account_overrides.json');
const SECRET_PATH = path.join(DATA_DIR, 'session_secret.key');

function ensureDirSync(dirPath: string): void {
  try {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  } catch (err) {
    console.warn(`Warning: unable to create directory ${dirPath}:`, err);
  }
}

ensureDirSync(DATA_DIR);

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  try {
    if (fs.existsSync(SECRET_PATH)) {
      const existing = fs.readFileSync(SECRET_PATH, 'utf8').trim();
      if (existing) return existing;
    }
  } catch {
    // ignore read failure and generate a fresh secret
  }
  if (IS_VERCEL) {
    console.warn(
      'SESSION_SECRET is not set in Vercel environment variables. Using an ephemeral secret per instance; set SESSION_SECRET in Project Settings so logins persist across cold starts.'
    );
  }
  const generated = crypto.randomBytes(32).toString('hex');
  try {
    ensureDirSync(DATA_DIR);
    fs.writeFileSync(SECRET_PATH, generated, 'utf8');
  } catch {
    // keep in-memory secret if filesystem is read-only
  }
  return generated;
}

const SESSION_SECRET = getSessionSecret();

function signToken(kodeWilayah: string): string {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days
  const payload = Buffer.from(JSON.stringify({ kodeWilayah, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string | undefined): TerritoryAccount | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      kodeWilayah: string;
      exp: number;
    };
    if (Date.now() > parsed.exp) return null;
    return getEffectiveAccountByCode(parsed.kodeWilayah) ?? null;
  } catch {
    return null;
  }
}

// Persistent JSON helpers
function readJsonFile<T>(filePath: string, fallback: T): T {
  const candidates = IS_VERCEL
    ? [filePath, path.join(SEED_DATA_DIR, path.basename(filePath))]
    : [filePath];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        return JSON.parse(fs.readFileSync(candidate, 'utf8')) as T;
      }
    } catch {
      // ignore corrupted file and try next candidate
    }
  }
  return fallback;
}

function writeJsonFile(filePath: string, data: unknown): void {
  ensureDirSync(path.dirname(filePath));
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

interface OverrideRecord {
  fields: Record<string, string>;
  editedAt: string;
  editedBy: string;
}

interface AccountOverrideRecord {
  nama?: string;
  noHp?: string;
  jabatan?: string;
  pin?: string;
  paktaAcceptedAt?: string;
  updatedAt: string;
}

let overridesMap: Record<string, OverrideRecord> = readJsonFile(OVERRIDES_PATH, {});
let auditLogs: AuditEntry[] = readJsonFile(AUDIT_PATH, []);
let changeRequests: PendingChangeRequest[] = readJsonFile(CHANGE_REQUESTS_PATH, []);
let curhatTickets: CurhatTicket[] = readJsonFile(TICKETS_PATH, []);
let accountOverridesMap: Record<string, AccountOverrideRecord> = readJsonFile(ACCOUNT_OVERRIDES_PATH, {});

function generateChangeRegisterNumber(nowDate = new Date()): string {
  const ym = `${nowDate.getFullYear()}${String(nowDate.getMonth() + 1).padStart(2, '0')}`;
  let maxSeq = 0;
  for (const r of changeRequests) {
    const m = (r.registerNumber || '').match(/^REG-CHG-\d{6}-(\d+)$/);
    if (m) {
      const seq = parseInt(m[1], 10);
      if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
    }
  }
  const nextSeq = Math.max(maxSeq + 1, changeRequests.length + 1);
  return `REG-CHG-${ym}-${String(nextSeq).padStart(4, '0')}`;
}

function ensureChangeRequestRegisterNumbers(): void {
  let changed = false;
  // Assign oldest to newest so sequence numbers follow chronological order
  for (let i = changeRequests.length - 1; i >= 0; i--) {
    const item = changeRequests[i];
    if (!item.registerNumber) {
      const d = item.requestedAt ? new Date(item.requestedAt) : new Date();
      const ym = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
      const seq = changeRequests.length - i;
      item.registerNumber = `REG-CHG-${ym}-${String(seq).padStart(4, '0')}`;
      changed = true;
    }
  }
  if (changed) {
    writeJsonFile(CHANGE_REQUESTS_PATH, changeRequests);
  }
}
ensureChangeRequestRegisterNumbers();

function mergeAccount(acc: TerritoryAccount): ManagedAccountRecord {
  const key = acc.kodeWilayah.toUpperCase();
  const ov = accountOverridesMap[key];
  if (!ov) {
    return { ...acc, isCustomized: false };
  }
  const nama = ov.nama !== undefined ? ov.nama : acc.nama;
  const noHp = ov.noHp !== undefined ? ov.noHp : acc.noHp;
  const jabatan = ov.jabatan !== undefined ? ov.jabatan : acc.jabatan;
  const pin = ov.pin !== undefined ? ov.pin : acc.pin;
  const isCustomized =
    nama !== acc.nama ||
    noHp !== acc.noHp ||
    jabatan !== acc.jabatan ||
    pin !== acc.pin;
  return {
    ...acc,
    nama,
    noHp,
    jabatan,
    pin,
    ...(ov.paktaAcceptedAt ? { paktaAcceptedAt: ov.paktaAcceptedAt } : {}),
    isCustomized,
    updatedAt: ov.updatedAt,
  };
}

function getEffectiveRwAccounts(): ManagedAccountRecord[] {
  return RW_ACCOUNTS.map(mergeAccount);
}

function getEffectiveRtAccounts(): ManagedAccountRecord[] {
  return RT_ACCOUNTS.map(mergeAccount);
}

function getEffectiveAccountByCode(kode: string): TerritoryAccount | undefined {
  const base = findAccountByCode(kode);
  if (!base) return undefined;
  return mergeAccount(base);
}

interface ParsedDatabase {
  headers: string[];
  rows: ResidentRow[];
  isOfficialDb: boolean;
  isEmptyDb: boolean;
}

function detectDelimiter(headerLine: string): string {
  const semiCount = (headerLine.match(/;/g) || []).length;
  const commaCount = (headerLine.match(/,/g) || []).length;
  return semiCount >= commaCount ? ';' : ',';
}

function parseCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

function findHeaderKey(headers: string[], candidates: string[]): string | undefined {
  const upperMap = new Map(headers.map((h) => [h.trim().toUpperCase(), h]));
  for (const cand of candidates) {
    const found = upperMap.get(cand.toUpperCase());
    if (found) return found;
  }
  return undefined;
}

function computeFamilyKey(id: string, rawKk: string | undefined): { familyKey: string; hasKk: boolean } {
  const norm = normalizeKkValue(rawKk);
  if (!norm) {
    return { familyKey: `missing-${id}`, hasKk: false };
  }
  const digest = crypto.createHmac('sha256', SESSION_SECRET).update(norm).digest('hex').slice(0, 14);
  return { familyKey: `kk-${digest}`, hasKk: true };
}

function buildResidentRow(
  id: string,
  rowIndex: number,
  rawInput: Record<string, string>,
  headers: string[],
  override?: OverrideRecord
): ResidentRow {
  const raw: Record<string, string> = { ...rawInput };
  if (override?.fields) {
    for (const [k, v] of Object.entries(override.fields)) {
      raw[k] = v;
    }
  }

  const namaKey = findHeaderKey(headers, ['NAMA', 'NAMA LENGKAP', 'NAMA WARGA']) || headers[0] || 'NAMA';
  const nikKey = findHeaderKey(headers, ['NIK']) || 'NIK';
  const kkKey = findHeaderKey(headers, ['KK', 'NO KK', 'NO_KK']) || 'KK';
  const alamatKey = findHeaderKey(headers, ['ALAMAT', 'ALAMAT LENGKAP']) || 'ALAMAT';
  const rwKey = findHeaderKey(headers, ['RW']) || 'RW';
  const rtKey = findHeaderKey(headers, ['RT']) || 'RT';
  const hubKey = findHeaderKey(headers, ['HUBUNGAN KELUARGA', 'SHDK']) || 'HUBUNGAN KELUARGA';
  const noHubKey = findHeaderKey(headers, ['NO HUBUNGAN KELUARGA']) || 'NO HUBUNGAN KELUARGA';
  const usiaKey = findHeaderKey(headers, ['USIA', 'UMUR']) || 'USIA';
  const jkKey = findHeaderKey(headers, ['JENIS KELAMIN', 'JK']) || 'JENIS KELAMIN';

  const rwRaw = (raw[rwKey] || '').trim();
  const rtRaw = (raw[rtKey] || '').trim();
  const rwNorm = normalizeTerritoryNum(rwRaw);
  const rtNorm = normalizeTerritoryNum(rtRaw);
  const anomaly = detectTerritoryAnomaly(rwRaw, rtRaw);
  const activePrograms = getActivePrograms(raw);
  const { familyKey, hasKk } = computeFamilyKey(id, raw[kkKey]);

  return {
    id,
    rowIndex,
    raw,
    nama: (raw[namaKey] || '-').trim() || '-',
    nikMasked: maskIdentifier(raw[nikKey]),
    kkMasked: maskIdentifier(raw[kkKey]),
    familyKey,
    hasKk,
    hubunganKeluarga: (raw[hubKey] || '').trim(),
    noHubunganKeluarga: (raw[noHubKey] || '').trim(),
    usia: (raw[usiaKey] || '').trim(),
    jenisKelamin: (raw[jkKey] || '').trim(),
    alamat: (raw[alamatKey] || '-').trim() || '-',
    rw: rwNorm || '00',
    rt: rtNorm || '00',
    rwRaw,
    rtRaw,
    isAnomaly: anomaly.isAnomaly,
    anomalyReason: anomaly.reason,
    isEdited: Boolean(override),
    editedAt: override?.editedAt,
    editedBy: override?.editedBy,
    desilTw4: (raw['DESIL TW 4'] || raw['DESIL TW 3.1'] || raw['DESIL TW II'] || '-').trim() || '-',
    kategoriUsia: (raw['KATEGORI USIA'] || '-').trim() || '-',
    statusDtsen: (raw['STATUS DTSEN'] || '-').trim() || '-',
    disabilitas: (raw['DISABILITAS'] || '-').trim() || '-',
    activePrograms,
    hasAnyProgram: activePrograms.length > 0,
  };
}

function loadDatabase(): ParsedDatabase {
  const seedEmptyFlagPath = path.join(SEED_DATA_DIR, 'db_empty.flag');
  if (fs.existsSync(EMPTY_FLAG_PATH) || (IS_VERCEL && fs.existsSync(seedEmptyFlagPath))) {
    return { headers: [], rows: [], isOfficialDb: false, isEmptyDb: true };
  }

  const bundledOfficialCsvPath = path.join(
    CURRENT_DIR,
    'public',
    'assets',
    'aistudio',
    'maungsari_mekarsari_lengkap_2026-12-16_e4d94e61.csv'
  );
  const staticOfficialCsvPath = path.join(
    process.cwd(),
    'public',
    'assets',
    'aistudio',
    'maungsari_mekarsari_lengkap_2026-12-16_e4d94e61.csv'
  );
  const altOfficialCsvPath = path.join(
    CURRENT_DIR,
    '..',
    'public',
    'assets',
    'aistudio',
    'maungsari_mekarsari_lengkap_2026-12-16_e4d94e61.csv'
  );
  let csvPath = fs.existsSync(bundledOfficialCsvPath)
    ? bundledOfficialCsvPath
    : fs.existsSync(staticOfficialCsvPath)
      ? staticOfficialCsvPath
      : fs.existsSync(altOfficialCsvPath)
        ? altOfficialCsvPath
        : OFFICIAL_CSV_PATH;
  let isOfficialDb = true;
  const seedCustomCsvPath = path.join(SEED_DATA_DIR, 'custom_db.csv');
  if (fs.existsSync(CUSTOM_CSV_PATH)) {
    csvPath = CUSTOM_CSV_PATH;
    isOfficialDb = false;
  } else if (IS_VERCEL && fs.existsSync(seedCustomCsvPath)) {
    csvPath = seedCustomCsvPath;
    isOfficialDb = false;
  }

  if (!fs.existsSync(csvPath)) {
    return { headers: [], rows: [], isOfficialDb: false, isEmptyDb: true };
  }

  const content = fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, '');
  const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) {
    return { headers: [], rows: [], isOfficialDb, isEmptyDb: true };
  }

  const delimiter = detectDelimiter(lines[0]);
  const headers = parseCsvLine(lines[0], delimiter).map((h) => h.trim());
  const rows: ResidentRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i], delimiter);
    const raw: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      raw[headers[c]] = (values[c] ?? '').trim();
    }
    const id = `row-${i}`;
    rows.push(buildResidentRow(id, i, raw, headers, overridesMap[id]));
  }

  return { headers, rows, isOfficialDb, isEmptyDb: false };
}

let db: ParsedDatabase = loadDatabase();

function scopeRowsForAccount(rows: ResidentRow[], account: TerritoryAccount): ResidentRow[] {
  if (account.role === 'ADMIN') return rows;
  if (account.role === 'RW') {
    return rows.filter((r) => r.rw === account.rw);
  }
  return rows.filter((r) => r.rw === account.rw && r.rt === account.rt);
}

function canAccountAccessRow(account: TerritoryAccount, row: ResidentRow): boolean {
  if (account.role === 'ADMIN') return true;
  if (account.role === 'RW') return row.rw === account.rw;
  return row.rw === account.rw && row.rt === account.rt;
}

function computeKpi(rows: ResidentRow[]): ResidentSummaryKpi {
  const kkSet = new Set<string>();
  let totalLansia = 0;
  let penerimaBantuan = 0;
  let desil12Count = 0;
  let belumAdaDesilCount = 0;
  let anomaliCount = 0;
  let editedCount = 0;

  for (const r of rows) {
    const kk = (r.raw['KK'] || r.raw['NO KK'] || '').trim();
    if (kk && kk !== '-') kkSet.add(kk);
    if (isLansia(r.raw)) totalLansia++;
    if (r.hasAnyProgram) penerimaBantuan++;
    const d = getDesilNumber(r.raw);
    if (d !== null && (d === 1 || d === 2)) desil12Count++;
    if (isBelumAdaDesil(r.raw)) belumAdaDesilCount++;
    if (r.isAnomaly) anomaliCount++;
    if (r.isEdited) editedCount++;
  }

  const totalWarga = rows.length;
  const cakupanBantuanPersen = totalWarga > 0 ? Math.round((penerimaBantuan / totalWarga) * 1000) / 10 : 0;

  return {
    totalWarga,
    totalKk: kkSet.size,
    totalLansia,
    penerimaBantuan,
    cakupanBantuanPersen,
    desil12Count,
    belumAdaDesilCount,
    anomaliCount,
    editedCount,
  };
}

function filterResidents(
  rows: ResidentRow[],
  query: {
    q?: string;
    year?: string;
    program?: string;
    condition?: string;
    rw?: string;
    rt?: string;
    anomalyOnly?: boolean;
    editedOnly?: boolean;
  }
): ResidentRow[] {
  const qLower = (query.q || '').trim().toLowerCase();
  const rwFilter = query.rw && query.rw !== 'ALL' ? normalizeTerritoryNum(query.rw) : '';
  const rtFilter = query.rt && query.rt !== 'ALL' ? normalizeTerritoryNum(query.rt) : '';

  return rows.filter((r) => {
    if (rwFilter && r.rw !== rwFilter) return false;
    if (rtFilter && r.rt !== rtFilter) return false;
    if (query.anomalyOnly && !r.isAnomaly) return false;
    if (query.editedOnly && !r.isEdited) return false;
    if (query.year && query.year !== 'ALL' && !matchesYearFilter(r.raw, query.year)) return false;
    if (query.program && query.program !== 'ALL' && !matchesProgramFilter(r.raw, query.program)) return false;
    if (query.condition && query.condition !== 'ALL' && !matchesConditionFilter(r.raw, query.condition)) return false;

    if (qLower) {
      const nikRaw = (r.raw['NIK'] || '').toLowerCase();
      const kkRaw = (r.raw['KK'] || '').toLowerCase();
      const match =
        r.nama.toLowerCase().includes(qLower) ||
        r.alamat.toLowerCase().includes(qLower) ||
        nikRaw.includes(qLower) ||
        kkRaw.includes(qLower) ||
        `rw ${r.rw}`.includes(qLower) ||
        `rt ${r.rt}`.includes(qLower);
      if (!match) return false;
    }

    return true;
  });
}

function escapeCsvCell(val: string): string {
  const s = (val ?? '').replace(/\r?\n/g, ' ');
  if (s.includes(';') || s.includes('"')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32Buffer(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createZipBuffer(entries: Array<{ name: string; data: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const crc = crc32Buffer(entry.data);
    const compressed = zlib.deflateRawSync(entry.data);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // Local file header signature
    localHeader.writeUInt16LE(20, 4); // Version needed to extract (2.0)
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(8, 8); // Compression method 8 (DEFLATE)
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(entry.data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // Extra field length

    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // Central directory header signature
    centralHeader.writeUInt16LE(20, 4); // Version made by
    centralHeader.writeUInt16LE(20, 6); // Version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(8, 10); // DEFLATE
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(entry.data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // Extra length
    centralHeader.writeUInt16LE(0, 32); // Comment length
    centralHeader.writeUInt16LE(0, 34); // Disk number
    centralHeader.writeUInt16LE(0, 36); // Internal attrs
    centralHeader.writeUInt32LE(0, 38); // External attrs
    centralHeader.writeUInt32LE(offset, 42); // Relative offset of local header

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralSize = centralParts.reduce((sum, b) => sum + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // End of central directory signature
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

function sortTerritoryCodes(codes: string[]): string[] {
  return [...codes].sort((a, b) => {
    const na = parseInt(a, 10);
    const nb = parseInt(b, 10);
    if (!isNaN(na) && !isNaN(nb) && na !== nb) return na - nb;
    return a.localeCompare(b);
  });
}

function hasExtraRekapFilter(query: {
  year?: string;
  program?: string;
  condition?: string;
  anomalyOnly?: boolean;
  q?: string;
}): boolean {
  return Boolean(
    (query.year && query.year !== 'ALL') ||
      (query.program && query.program !== 'ALL') ||
      (query.condition && query.condition !== 'ALL') ||
      query.anomalyOnly ||
      (query.q && query.q.trim().length > 0)
  );
}

function buildRtRekapCsvLines(rows: ResidentRow[], onlyActiveDefault: boolean): string[] {
  const list = onlyActiveDefault
    ? rows.filter((r) => r.hasAnyProgram || isRekomBansos2027(r.raw))
    : rows;
  const lines: string[] = [
    [
      'NO',
      'NAMA WARGA',
      'NIK (TERSAMAR)',
      'NO KK (TERSAMAR)',
      'ALAMAT',
      'RW',
      'RT',
      'USIA',
      'KATEGORI USIA',
      'DESIL TW 4',
      'STATUS DTSEN',
      'PROGRAM BANSOS AKTIF',
      'REKOMENDASI 2027',
    ].join(';'),
  ];
  list.forEach((r, idx) => {
    lines.push(
      [
        String(idx + 1),
        escapeCsvCell(r.nama),
        escapeCsvCell(r.nikMasked),
        escapeCsvCell(r.kkMasked),
        escapeCsvCell(r.alamat),
        r.rw || '-',
        r.rt || '-',
        escapeCsvCell(r.raw['USIA'] || '-'),
        escapeCsvCell(r.kategoriUsia),
        escapeCsvCell(r.desilTw4),
        escapeCsvCell(r.statusDtsen),
        escapeCsvCell(r.activePrograms.join(', ') || '-'),
        escapeCsvCell(
          r.raw['CEK REKOMENDASI 2027'] || r.raw['REKOMENDASI BANSOS KELUARGA/INDIVIDU'] || '-'
        ),
      ].join(';')
    );
  });
  return lines;
}

function buildRwSummaryCsvLines(rwCode: string, rwRows: ResidentRow[]): string[] {
  const lines: string[] = [
    [
      'RW',
      'RT',
      'KETUA RT',
      'TOTAL WARGA',
      'TOTAL KK',
      'PENERIMA BANSOS AKTIF',
      'CAKUPAN (%)',
      'PBI-JK',
      'PKH',
      'SEMBAKO / BPNT',
      'RASTRA 2026',
      'APBD/DBHCHT',
      'LANSIA BANSOS',
      'DESIL 1-2',
      'REKOMENDASI 2027',
    ].join(';'),
  ];
  const effRts = getEffectiveRtAccounts();
  const effRws = getEffectiveRwAccounts();
  const rts = sortTerritoryCodes(Array.from(new Set(rwRows.map((r) => r.rt))));
  for (const rt of rts) {
    const list = rwRows.filter((r) => r.rt === rt);
    const rtAcc = effRts.find((a) => a.rw === rwCode && a.rt === rt);
    const pt = buildChartPoint(`RT ${rt}`, `RT ${rt}`, rtAcc?.nama, false, list);
    const k = computeKpi(list);
    lines.push(
      [
        `RW ${rwCode}`,
        `RT ${rt || 'KOSONG'}`,
        escapeCsvCell(rtAcc?.nama || '-'),
        String(pt.totalWarga),
        String(k.totalKk),
        String(pt.penerimaAktif),
        String(pt.cakupanPersen).replace('.', ','),
        String(pt.pbiJk),
        String(pt.pkh),
        String(pt.sembako),
        String(pt.rastra),
        String(pt.apbdDbhcht),
        String(list.filter((r) => isLansiaBansosActive(r.raw)).length),
        String(pt.desil12),
        String(pt.rekomendasi2027),
      ].join(';')
    );
  }
  const totalPt = buildChartPoint(`RW ${rwCode}`, `TOTAL RW ${rwCode}`, '', false, rwRows);
  const totalKpi = computeKpi(rwRows);
  lines.push(
    [
      `TOTAL RW ${rwCode}`,
      'SEMUA RT',
      escapeCsvCell(effRws.find((a) => a.rw === rwCode)?.nama || '-'),
      String(totalPt.totalWarga),
      String(totalKpi.totalKk),
      String(totalPt.penerimaAktif),
      String(totalPt.cakupanPersen).replace('.', ','),
      String(totalPt.pbiJk),
      String(totalPt.pkh),
      String(totalPt.sembako),
      String(totalPt.rastra),
      String(totalPt.apbdDbhcht),
      String(rwRows.filter((r) => isLansiaBansosActive(r.raw)).length),
      String(totalPt.desil12),
      String(totalPt.rekomendasi2027),
    ].join(';')
  );
  return lines;
}

function buildKelurahanSummaryCsvLines(rows: ResidentRow[]): string[] {
  const lines: string[] = [
    [
      'RW',
      'KETUA RW',
      'TOTAL WARGA',
      'TOTAL KK',
      'PENERIMA BANSOS AKTIF',
      'CAKUPAN (%)',
      'PBI-JK',
      'PKH',
      'SEMBAKO / BPNT',
      'RASTRA 2026',
      'APBD 2024-2025',
      'DBHCHT 2024-2025',
      'LANSIA BANSOS 2026',
      'DISABILITAS DBHCHT 2026',
      'DESIL 1-2',
      'REKOMENDASI 2027',
    ].join(';'),
  ];
  const effRws = getEffectiveRwAccounts();
  const rws = sortTerritoryCodes(Array.from(new Set(rows.map((r) => r.rw))));
  for (const rw of rws) {
    const list = rows.filter((r) => r.rw === rw);
    const rwAcc = effRws.find((a) => a.rw === rw);
    const pt = buildChartPoint(`RW ${rw}`, `RW ${rw}`, rwAcc?.nama, false, list);
    const k = computeKpi(list);
    lines.push(
      [
        `RW ${rw}`,
        escapeCsvCell(rwAcc?.nama || (rw === '00' || rw === '28' ? 'Anomali Wilayah' : '-')),
        String(pt.totalWarga),
        String(k.totalKk),
        String(pt.penerimaAktif),
        String(pt.cakupanPersen).replace('.', ','),
        String(pt.pbiJk),
        String(pt.pkh),
        String(pt.sembako),
        String(pt.rastra),
        String(list.filter((r) => isApbdAnyActive(r.raw)).length),
        String(list.filter((r) => isDbhchtAnyActive(r.raw)).length),
        String(list.filter((r) => isLansiaBansosActive(r.raw)).length),
        String(list.filter((r) => isDisDbhcht26Active(r.raw)).length),
        String(pt.desil12),
        String(pt.rekomendasi2027),
      ].join(';')
    );
  }
  const grandKpi = computeKpi(rows);
  const grandPt = buildChartPoint('KELURAHAN', 'TOTAL KELURAHAN MEKARSARI', '', false, rows);
  lines.push(
    [
      'TOTAL SATU KELURAHAN MEKARSARI',
      'Kelurahan Mekarsari',
      String(grandPt.totalWarga),
      String(grandKpi.totalKk),
      String(grandPt.penerimaAktif),
      String(grandPt.cakupanPersen).replace('.', ','),
      String(grandPt.pbiJk),
      String(grandPt.pkh),
      String(grandPt.sembako),
      String(grandPt.rastra),
      String(rows.filter((r) => isApbdAnyActive(r.raw)).length),
      String(rows.filter((r) => isDbhchtAnyActive(r.raw)).length),
      String(rows.filter((r) => isLansiaBansosActive(r.raw)).length),
      String(rows.filter((r) => isDisDbhcht26Active(r.raw)).length),
      String(grandPt.desil12),
      String(grandPt.rekomendasi2027),
    ].join(';')
  );
  return lines;
}

// Gemini client initialization (server-side only)
function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

let hydrogenCooldownUntil = 0;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getErrStatus(err: unknown): number | undefined {
  if (err && typeof err === 'object') {
    const anyErr = err as { status?: unknown; code?: unknown; message?: unknown };
    if (typeof anyErr.status === 'number') return anyErr.status;
    if (typeof anyErr.code === 'number') return anyErr.code;
    if (typeof anyErr.message === 'string') {
      const m = anyErr.message.match(/^(\d{3})\b/);
      if (m) return parseInt(m[1], 10);
    }
  }
  return undefined;
}

function extractInteractionText(interaction: unknown): string {
  if (!interaction || typeof interaction !== 'object') return '';
  const obj = interaction as {
    output_text?: unknown;
    steps?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
  };
  if (typeof obj.output_text === 'string' && obj.output_text.trim()) {
    return obj.output_text.trim();
  }
  if (Array.isArray(obj.steps)) {
    const parts: string[] = [];
    for (const step of obj.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block?.type === 'text' && typeof block.text === 'string' && block.text.trim()) {
            parts.push(block.text);
          }
        }
      }
    }
    return parts.join('\n').trim();
  }
  return '';
}

function extractJsonObject(rawText: string): Record<string, unknown> {
  const cleaned = rawText.trim();
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenced ? fenced[1] : cleaned;
  const objMatch = candidate.match(/\{[\s\S]*\}/);
  return JSON.parse(objMatch ? objMatch[0] : candidate) as Record<string, unknown>;
}

function formatSariErrorMessage(err: unknown): { status: number; message: string } {
  const status = getErrStatus(err);
  const rawMsg = err instanceof Error ? err.message : String(err || '');

  if (status === 401 || status === 403 || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('API_KEY_INVALID')) {
    return {
      status: 502,
      message: 'Konfigurasi API key Gemini belum valid atau tidak diizinkan. Periksa GEMINI_API_KEY di panel Settings > Secrets.',
    };
  }
  if (status === 429 || rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('Rate limit')) {
    return {
      status: 429,
      message: 'Kuota permintaan Asisten SARI sedang mencapai batas sementara. Silakan coba beberapa saat lagi atau tingkatkan kuota di Settings > Secrets.',
    };
  }
  if (status === 503 || rawMsg.includes('high demand') || rawMsg.includes('UNAVAILABLE')) {
    return {
      status: 503,
      message: 'Server AI Asisten SARI sedang mengalami lonjakan permintaan. Silakan kirim ulang pesan Anda dalam beberapa detik.',
    };
  }
  return {
    status: 502,
    message: `Asisten SARI sedang mengalami kendala teknis${rawMsg ? `: ${rawMsg}` : '.'}`,
  };
}

async function runSariInteraction(
  ai: GoogleGenAI,
  params: {
    input: string;
    system_instruction: string;
    response_format?: {
      type: 'text';
      mime_type: 'application/json';
      schema: Record<string, unknown>;
    };
  }
): Promise<string> {
  const now = Date.now();
  const tryModels: Array<{ model: string; useLowThinking: boolean }> =
    now < hydrogenCooldownUntil
      ? [{ model: 'gemini-3.5-flash-lite', useLowThinking: false }]
      : [
          { model: 'gemini-4-hydrogen', useLowThinking: true },
          { model: 'gemini-3.5-flash-lite', useLowThinking: false },
        ];

  let lastErr: unknown = null;

  for (const candidate of tryModels) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const interaction = await ai.interactions.create({
          model: candidate.model,
          input: params.input,
          system_instruction: params.system_instruction,
          ...(candidate.useLowThinking ? { generation_config: { thinking_level: 'low' as const } } : {}),
          ...(params.response_format ? { response_format: params.response_format } : {}),
          store: false,
        });
        const text = extractInteractionText(interaction);
        if (!text) {
          throw new Error('Model mengembalikan respons kosong.');
        }
        return text;
      } catch (err) {
        lastErr = err;
        const st = getErrStatus(err);
        if (candidate.model === 'gemini-4-hydrogen' && (st === 429 || st === 503 || st === 404)) {
          hydrogenCooldownUntil = Date.now() + 10 * 60 * 1000;
          if (st === 429 || st === 404) {
            break; // Immediately fall back to gemini-3.5-flash-lite
          }
        }
        if ((st === 503 || st === 500) && attempt === 0) {
          await sleep(600);
          continue;
        }
        break;
      }
    }
  }

  throw lastErr || new Error('Gagal menghubungi Asisten SARI.');
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  // Auth middleware
  function requireAuth(
    req: express.Request & { account?: TerritoryAccount },
    res: express.Response,
    next: express.NextFunction
  ) {
    const authHeader = req.headers.authorization;
    const tokenFromHeader = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const tokenFromQuery = typeof req.query.token === 'string' ? req.query.token : undefined;
    const account = verifyToken(tokenFromHeader || tokenFromQuery);
    if (!account) {
      res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.' });
      return;
    }
    req.account = account;
    next();
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'sawarga-sejahtera-api' });
  });

  // Public quick-accounts endpoint disabled to prevent exposing privileged accounts or PIN hints
  app.get('/api/auth/quick-accounts', (_req, res) => {
    res.json({ accounts: [] });
  });

  function safePinEqual(a: string, b: string): boolean {
    const aBuf = Buffer.from(a, 'utf8');
    const bBuf = Buffer.from(b, 'utf8');
    if (aBuf.length !== bBuf.length) return false;
    return crypto.timingSafeEqual(aBuf, bBuf);
  }

  app.post('/api/auth/login', (req, res) => {
    const { kodeWilayah, pin } = req.body as { kodeWilayah?: string; pin?: string };
    if (!kodeWilayah || !pin || typeof kodeWilayah !== 'string' || typeof pin !== 'string') {
      res.status(400).json({ error: 'Kode Wilayah dan PIN wajib diisi.' });
      return;
    }
    const account = getEffectiveAccountByCode(kodeWilayah);
    if (!account || !safePinEqual(account.pin, pin.trim())) {
      res.status(401).json({ error: 'Kode Wilayah atau PIN tidak sesuai.' });
      return;
    }
    const token = signToken(account.kodeWilayah);
    const { pin: _pin, ...safeAccount } = account;
    res.json({ token, account: safeAccount });
  });

  app.get('/api/auth/me', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const { pin: _pin, ...safeAccount } = req.account!;
    res.json({ account: safeAccount });
  });

  app.post('/api/auth/change-pin', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    const { currentPin, newPin, confirmPin } = (req.body || {}) as {
      currentPin?: string;
      newPin?: string;
      confirmPin?: string;
    };

    if (typeof currentPin !== 'string' || typeof newPin !== 'string' || typeof confirmPin !== 'string') {
      res.status(400).json({ error: 'PIN saat ini, PIN baru, dan konfirmasi PIN wajib diisi.' });
      return;
    }

    const cur = currentPin.trim();
    const next = newPin.trim();
    const conf = confirmPin.trim();

    if (!cur || !next || !conf) {
      res.status(400).json({ error: 'Semua kolom PIN wajib diisi.' });
      return;
    }
    if (!safePinEqual(account.pin, cur)) {
      res.status(403).json({ error: 'PIN saat ini tidak sesuai.' });
      return;
    }
    if (next.length < 4 || next.length > 24) {
      res.status(400).json({ error: 'PIN baru harus terdiri dari 4 hingga 24 karakter.' });
      return;
    }
    if (next !== conf) {
      res.status(400).json({ error: 'Konfirmasi PIN baru tidak cocok.' });
      return;
    }
    if (next === cur) {
      res.status(400).json({ error: 'PIN baru harus berbeda dari PIN saat ini.' });
      return;
    }

    const kode = account.kodeWilayah.toUpperCase();
    const base = findAccountByCode(kode);
    if (!base) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }

    const existing = accountOverridesMap[kode];
    const mergedNama = existing?.nama ?? base.nama;
    const mergedNoHp = existing?.noHp ?? base.noHp;
    const mergedJabatan = existing?.jabatan ?? base.jabatan;

    const isSameAsDefault =
      mergedNama === base.nama &&
      mergedNoHp === base.noHp &&
      mergedJabatan === base.jabatan &&
      next === base.pin &&
      !existing?.paktaAcceptedAt;

    if (isSameAsDefault) {
      delete accountOverridesMap[kode];
    } else {
      accountOverridesMap[kode] = {
        ...(existing || {}),
        pin: next,
        updatedAt: new Date().toISOString(),
      };
    }
    writeJsonFile(ACCOUNT_OVERRIDES_PATH, accountOverridesMap);

    res.json({
      message: `PIN untuk akun ${kode} berhasil diperbarui. Gunakan PIN baru pada sesi masuk berikutnya.`,
    });
  });

  // First-time Pakta Integritas consent (recorded once per account on initial use)
  app.post('/api/auth/accept-pakta', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    const { agreed } = (req.body || {}) as { agreed?: boolean };
    if (agreed !== true) {
      res.status(400).json({ error: 'Silakan centang pernyataan persetujuan Pakta Integritas terlebih dahulu.' });
      return;
    }

    const kode = account.kodeWilayah.toUpperCase();
    const base = findAccountByCode(kode);
    if (!base) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }

    const existing = accountOverridesMap[kode];
    const nowIso = new Date().toISOString();
    const acceptedAt = existing?.paktaAcceptedAt || nowIso;

    accountOverridesMap[kode] = {
      ...(existing || {}),
      paktaAcceptedAt: acceptedAt,
      updatedAt: nowIso,
    };
    writeJsonFile(ACCOUNT_OVERRIDES_PATH, accountOverridesMap);

    const { pin: _pin, ...safeAccount } = mergeAccount(base);
    res.json({
      account: safeAccount,
      message: 'Pakta Integritas penggunaan awal berhasil dicatat. Selamat bertugas di SAWARGA SEJAHTERA.',
    });
  });

  function buildPendingMaps() {
    const pendingReqCountByResident = new Map<string, number>();
    const pendingFieldsByResident = new Map<string, Set<string>>();
    for (const reqItem of changeRequests) {
      if (reqItem.status !== 'PENDING') continue;
      pendingReqCountByResident.set(
        reqItem.residentId,
        (pendingReqCountByResident.get(reqItem.residentId) || 0) + 1
      );
      let fieldSet = pendingFieldsByResident.get(reqItem.residentId);
      if (!fieldSet) {
        fieldSet = new Set<string>();
        pendingFieldsByResident.set(reqItem.residentId, fieldSet);
      }
      for (const ch of reqItem.changes) {
        fieldSet.add(ch.field);
      }
    }
    return { pendingReqCountByResident, pendingFieldsByResident };
  }

  function attachPendingInfo(
    row: ResidentRow,
    pendingReqCountByResident: Map<string, number>,
    pendingFieldsByResident: Map<string, Set<string>>
  ): ResidentRow {
    const pendingCount = pendingReqCountByResident.get(row.id) || 0;
    const pendingFieldSet = pendingFieldsByResident.get(row.id);
    if (pendingCount === 0) return row;
    return {
      ...row,
      pendingChangeCount: pendingCount,
      pendingFields: pendingFieldSet ? Array.from(pendingFieldSet) : [],
    };
  }

  // Resident list & filtering
  app.get('/api/residents', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    const scoped = scopeRowsForAccount(db.rows, account);

    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const year = typeof req.query.year === 'string' ? req.query.year : 'ALL';
    const program = typeof req.query.program === 'string' ? req.query.program : 'ALL';
    const condition = typeof req.query.condition === 'string' ? req.query.condition : 'ALL';
    const rw = typeof req.query.rw === 'string' ? req.query.rw : 'ALL';
    const rt = typeof req.query.rt === 'string' ? req.query.rt : 'ALL';
    const anomalyOnly = req.query.anomalyOnly === 'true';
    const editedOnly = req.query.editedOnly === 'true';
    const groupBy = req.query.groupBy === 'family' ? 'family' : 'individual';
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const defaultSize = groupBy === 'family' ? 20 : 50;
    const maxSize = groupBy === 'family' ? 60 : 100;
    const minSize = groupBy === 'family' ? 5 : 10;
    const pageSize = Math.min(maxSize, Math.max(minSize, parseInt(String(req.query.pageSize || String(defaultSize)), 10) || defaultSize));

    const filtered = filterResidents(scoped, { q, year, program, condition, rw, rt, anomalyOnly, editedOnly });
    const total = filtered.length;
    const { pendingReqCountByResident, pendingFieldsByResident } = buildPendingMaps();

    const availableRws = Array.from(new Set(scoped.map((r) => r.rw))).sort((a, b) => Number(a) - Number(b));
    const scopedForRt = rw !== 'ALL' ? scoped.filter((r) => r.rw === normalizeTerritoryNum(rw)) : scoped;
    const availableRts = Array.from(new Set(scopedForRt.map((r) => r.rt))).sort((a, b) => Number(a) - Number(b));

    if (groupBy === 'family') {
      const scopedFamilyCounts = new Map<string, number>();
      for (const r of scoped) {
        if (!r.familyKey) continue;
        scopedFamilyCounts.set(r.familyKey, (scopedFamilyCounts.get(r.familyKey) || 0) + 1);
      }

      const filteredWithPending = filtered.map((r) =>
        attachPendingInfo(r, pendingReqCountByResident, pendingFieldsByResident)
      );
      const groups = buildFamilyGroups(filteredWithPending);
      const totalFamilies = groups.length;
      const totalPages = Math.max(1, Math.ceil(totalFamilies / pageSize));
      const safePage = Math.min(page, totalPages);
      const startIdx = (safePage - 1) * pageSize;
      const pagedGroups = groups.slice(startIdx, startIdx + pageSize);

      const pagedRows: ResidentRow[] = [];
      const familyTotalCounts: Record<string, number> = {};
      for (const grp of pagedGroups) {
        familyTotalCounts[grp.familyKey] = scopedFamilyCounts.get(grp.familyKey) || grp.members.length;
        for (const m of grp.members) {
          pagedRows.push(m);
        }
      }

      res.json({
        rows: pagedRows,
        total,
        page: safePage,
        pageSize,
        totalPages,
        groupBy: 'family',
        totalFamilies,
        familyTotalCounts,
        headers: db.headers,
        isOfficialDb: db.isOfficialDb,
        isEmptyDb: db.isEmptyDb,
        kpi: computeKpi(scoped),
        availableRws,
        availableRts,
      });
      return;
    }

    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const startIdx = (safePage - 1) * pageSize;

    const pagedRows = filtered
      .slice(startIdx, startIdx + pageSize)
      .map((r) => attachPendingInfo(r, pendingReqCountByResident, pendingFieldsByResident));

    res.json({
      rows: pagedRows,
      total,
      page: safePage,
      pageSize,
      totalPages,
      groupBy: 'individual',
      headers: db.headers,
      isOfficialDb: db.isOfficialDb,
      isEmptyDb: db.isEmptyDb,
      kpi: computeKpi(scoped),
      availableRws,
      availableRts,
    });
  });

  // Full family members lookup by non-reversible familyKey (strictly scoped by account territory)
  app.get('/api/residents/family/:familyKey', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    const familyKey = String(req.params.familyKey || '').trim();
    if (!familyKey) {
      res.status(400).json({ error: 'Kode keluarga tidak valid.' });
      return;
    }
    const scoped = scopeRowsForAccount(db.rows, account);
    const { pendingReqCountByResident, pendingFieldsByResident } = buildPendingMaps();
    const members = sortFamilyMembers(
      scoped
        .filter((r) => r.familyKey === familyKey)
        .map((r) => attachPendingInfo(r, pendingReqCountByResident, pendingFieldsByResident))
    );
    if (members.length === 0) {
      res.status(404).json({ error: 'Data keluarga tidak ditemukan atau berada di luar wilayah Anda.' });
      return;
    }
    res.json({ familyKey, members, totalInFamily: members.length });
  });

  // Resident detail (unmasked NIK/KK available on explicit request)
  app.get('/api/residents/:id', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    const row = db.rows.find((r) => r.id === req.params.id);
    if (!row) {
      res.status(404).json({ error: 'Data warga tidak ditemukan.' });
      return;
    }
    if (!canAccountAccessRow(account, row)) {
      res.status(403).json({ error: 'Anda tidak memiliki akses ke wilayah warga ini.' });
      return;
    }
    const nikKey = findHeaderKey(db.headers, ['NIK']) || 'NIK';
    const kkKey = findHeaderKey(db.headers, ['KK', 'NO KK', 'NO_KK']) || 'KK';

    const detail: ResidentRow = {
      ...row,
      nik: row.raw[nikKey] || '-',
      kk: row.raw[kkKey] || '-',
    };
    const history = auditLogs.filter((a) => a.residentId === row.id);
    const pendingRequests = changeRequests.filter((c) => c.residentId === row.id);
    res.json({ resident: detail, headers: db.headers, history, pendingRequests });
  });

  // Update resident (ADMIN applies immediately; RT/RW submits approval request for ADMIN)
  app.patch('/api/residents/:id', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    const idx = db.rows.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Data warga tidak ditemukan.' });
      return;
    }
    const existing = db.rows[idx];
    if (!canAccountAccessRow(account, existing)) {
      res.status(403).json({ error: 'Anda tidak berwenang mengubah data warga di luar wilayah Anda.' });
      return;
    }

    const { updates, reason } = req.body as {
      updates?: Record<string, string>;
      reason?: string;
    };

    if (!updates || typeof updates !== 'object') {
      res.status(400).json({ error: 'Perubahan kolom tidak valid.' });
      return;
    }
    const cleanReason = (reason || '').trim();
    if (!cleanReason) {
      res.status(400).json({ error: 'Alasan perbaikan wajib diisi untuk pencatatan perubahan.' });
      return;
    }

    const changes: Array<{ field: string; before: string; after: string }> = [];
    const prevOverride = overridesMap[existing.id]?.fields ?? {};
    const mergedFields: Record<string, string> = { ...prevOverride };

    for (const [field, newValue] of Object.entries(updates)) {
      if (!db.headers.includes(field)) continue;
      const before = existing.raw[field] ?? '';
      const after = String(newValue ?? '').trim();
      if (before !== after) {
        changes.push({ field, before, after });
        mergedFields[field] = after;
      }
    }

    if (changes.length === 0) {
      res.status(400).json({ error: 'Tidak ada perubahan nilai kolom yang terdeteksi.' });
      return;
    }

    const nowIso = new Date().toISOString();

    // Ketua RT / Ketua RW must get Admin Kelurahan approval before live data changes
    if (account.role !== 'ADMIN') {
      const registerNumber = generateChangeRegisterNumber(new Date(nowIso));
      const changeRequest: PendingChangeRequest = {
        id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        registerNumber,
        residentId: existing.id,
        residentName: existing.nama,
        rw: existing.rw,
        rt: existing.rt,
        requestedByCode: account.kodeWilayah,
        requestedByName: account.nama,
        requestedByRole: account.role,
        requestedAt: nowIso,
        reason: cleanReason,
        changes,
        status: 'PENDING',
      };
      changeRequests.unshift(changeRequest);
      writeJsonFile(CHANGE_REQUESTS_PATH, changeRequests);

      res.status(202).json({
        status: 'PENDING_APPROVAL',
        changeRequest,
        message: `Usulan perubahan data berhasil diajukan ke Admin dengan No. Register ${registerNumber}.`,
      });
      return;
    }

    const overrideRec: OverrideRecord = {
      fields: mergedFields,
      editedAt: nowIso,
      editedBy: `${account.kodeWilayah} (${account.nama})`,
    };
    overridesMap[existing.id] = overrideRec;
    writeJsonFile(OVERRIDES_PATH, overridesMap);

    const updatedRow = buildResidentRow(existing.id, existing.rowIndex, existing.raw, db.headers, overrideRec);
    db.rows[idx] = updatedRow;

    const auditEntry: AuditEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      residentId: existing.id,
      residentName: updatedRow.nama,
      rw: updatedRow.rw,
      rt: updatedRow.rt,
      editedByCode: account.kodeWilayah,
      editedByName: account.nama,
      editedAt: nowIso,
      reason: cleanReason,
      changes,
    };
    auditLogs.unshift(auditEntry);
    writeJsonFile(AUDIT_PATH, auditLogs);

    const nikKey = findHeaderKey(db.headers, ['NIK']) || 'NIK';
    const kkKey = findHeaderKey(db.headers, ['KK', 'NO KK', 'NO_KK']) || 'KK';

    res.json({
      status: 'APPLIED',
      resident: {
        ...updatedRow,
        nik: updatedRow.raw[nikKey] || '-',
        kk: updatedRow.raw[kkKey] || '-',
      },
      auditEntry,
      message: 'Pembaruan data warga berhasil disimpan ke Catatan Perubahan.',
    });
  });

  // Territory-scoped Rekapitulasi & Recharts Stats
  app.get('/api/stats/summary', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    const scoped = scopeRowsForAccount(db.rows, account);
    const kpi = computeKpi(scoped);

    let pbiJkAktif = 0;
    const usiaMap = new Map<string, number>();
    const desilMap = new Map<string, number>();
    const progCounts = FOURTEEN_PROGRAMS.map((p) => ({
      key: p.key,
      name: p.name,
      year: p.year,
      count: 0,
    }));

    for (const r of scoped) {
      if (isPbiJkActive(r.raw)) pbiJkAktif++;
      const u = (r.raw['KATEGORI USIA'] || 'Tidak Tercatat').trim() || 'Tidak Tercatat';
      usiaMap.set(u, (usiaMap.get(u) || 0) + 1);

      const dRaw = (r.raw['DESIL TW 4'] || '').trim();
      const dLabel =
        !dRaw || dRaw === '-' || dRaw === '#N/A' || dRaw.toUpperCase().includes('BELUM')
          ? 'Belum Ada Desil'
          : dRaw;
      desilMap.set(dLabel, (desilMap.get(dLabel) || 0) + 1);

      for (let i = 0; i < FOURTEEN_PROGRAMS.length; i++) {
        if (FOURTEEN_PROGRAMS[i].check(r.raw)) {
          progCounts[i].count++;
        }
      }
    }

    const kategoriUsiaDist = Array.from(usiaMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    const desilOrder = (name: string) => {
      if (name === 'Belum Ada Desil') return 99;
      const m = name.match(/\d+/);
      return m ? parseInt(m[0], 10) : 50;
    };
    const desilTw4Dist = Array.from(desilMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => desilOrder(a.name) - desilOrder(b.name));

    // Chart data strictly scoped to user's territory!
    const chartData: ChartTerritoryPoint[] = [];
    let scopeLabel = 'Kelurahan Mekarsari (Seluruh RW 01–25)';
    let chartModeLabel = 'Perbandingan Antar RW (RW 01–25)';

    if (account.role === 'ADMIN') {
      const byRw = new Map<string, ResidentRow[]>();
      for (let i = 1; i <= 25; i++) {
        byRw.set(String(i).padStart(2, '0'), []);
      }
      for (const r of scoped) {
        const key = r.rw || '00';
        if (!byRw.has(key)) byRw.set(key, []);
        byRw.get(key)!.push(r);
      }

      const effRws = getEffectiveRwAccounts();
      for (const [rwCode, list] of byRw.entries()) {
        const rwNum = parseInt(rwCode, 10);
        const isAnom = isNaN(rwNum) || rwNum < 1 || rwNum > 25;
        const rwAccount = effRws.find((a) => a.rw === rwCode);
        chartData.push(
          buildChartPoint(
            `RW ${rwCode}`,
            isAnom ? `Anomali RW ${rwCode}` : `RW ${rwCode}`,
            rwAccount?.nama,
            isAnom,
            list
          )
        );
      }
    } else if (account.role === 'RW') {
      scopeLabel = `Wilayah RW ${account.rw} · Ketua RW ${account.nama}`;
      chartModeLabel = `Perbandingan Antar RT di RW ${account.rw}`;
      const officialRts = getEffectiveRtAccounts().filter((a) => a.rw === account.rw);
      const byRt = new Map<string, ResidentRow[]>();
      for (const rtAcc of officialRts) {
        byRt.set(rtAcc.rt, []);
      }
      for (const r of scoped) {
        const key = r.rt || '00';
        if (!byRt.has(key)) byRt.set(key, []);
        byRt.get(key)!.push(r);
      }
      for (const [rtCode, list] of byRt.entries()) {
        const rtAcc = officialRts.find((a) => a.rt === rtCode);
        const rtNum = parseInt(rtCode, 10);
        const isAnom = !rtAcc || isNaN(rtNum) || rtNum < 1;
        chartData.push(
          buildChartPoint(
            `RT ${rtCode}`,
            isAnom ? `RT ${rtCode} (Luar Daftar)` : `RT ${rtCode}`,
            rtAcc?.nama,
            isAnom,
            list
          )
        );
      }
    } else {
      // Ketua RT: breakdown specifically for their RT by grouping citizens into Desil / Kategori Wilayah RT
      scopeLabel = `Wilayah RT ${account.rt} / RW ${account.rw} · Ketua RT ${account.nama}`;
      chartModeLabel = `Cakupan Program & Desil di RT ${account.rt} / RW ${account.rw}`;

      const segments: Array<{ code: string; label: string; rows: ResidentRow[]; isAnomaly: boolean }> = [
        {
          code: 'ALL_RT',
          label: `Seluruh RT ${account.rt}`,
          rows: scoped,
          isAnomaly: false,
        },
        {
          code: 'DESIL_1_2',
          label: 'Desil 1–2',
          rows: scoped.filter((r) => {
            const d = getDesilNumber(r.raw);
            return d === 1 || d === 2;
          }),
          isAnomaly: false,
        },
        {
          code: 'DESIL_3_4',
          label: 'Desil 3–4',
          rows: scoped.filter((r) => {
            const d = getDesilNumber(r.raw);
            return d === 3 || d === 4;
          }),
          isAnomaly: false,
        },
        {
          code: 'DESIL_5_10',
          label: 'Desil 5–10',
          rows: scoped.filter((r) => {
            const d = getDesilNumber(r.raw);
            return d !== null && d >= 5;
          }),
          isAnomaly: false,
        },
        {
          code: 'BELUM_DESIL',
          label: 'Belum Desil',
          rows: scoped.filter((r) => isBelumAdaDesil(r.raw)),
          isAnomaly: false,
        },
        {
          code: 'LANSIA',
          label: 'Lansia (60+)',
          rows: scoped.filter((r) => isLansia(r.raw)),
          isAnomaly: false,
        },
      ];

      for (const seg of segments) {
        chartData.push(buildChartPoint(seg.code, seg.label, account.nama, seg.isAnomaly, seg.rows));
      }
    }

    const yearlyIntersections = computeYearlyIntersections(scoped);

    const payload: StatsSummaryResponse = {
      scopeRole: account.role,
      scopeLabel,
      kpi,
      pbiJkAktif,
      kategoriUsiaDist,
      desilTw4Dist,
      programCoverage: progCounts,
      chartData,
      chartModeLabel,
      yearlyIntersections,
    };

    res.json(payload);
  });

  // Download CSV Irisan Program Per Tahun (Tanpa Hitung Ganda)
  app.get('/api/export/irisan-program', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    const scoped = scopeRowsForAccount(db.rows, account);
    const reports = computeYearlyIntersections(scoped);
    const reqYear = typeof req.query.year === 'string' ? req.query.year : '2026';
    const report = reports.find((r) => r.year === reqYear) || reports[0];

    const lines: string[] = [
      ['TAHUN', 'KOMBINASI IRISAN PROGRAM', 'JUMLAH PROGRAM', 'WARGA UNIK (TANPA GANDA)', 'KK UNIK', 'PERSENTASE (%)'].join(';'),
    ];
    for (const b of report.buckets) {
      lines.push(
        [
          escapeCsvCell(report.label),
          escapeCsvCell(b.kombinasi),
          String(b.jumlahProgram),
          String(b.jumlahWarga),
          String(b.jumlahKk),
          String(b.persenDariUnik).replace('.', ','),
        ].join(';')
      );
    }
    lines.push(
      [
        escapeCsvCell(report.label),
        'TOTAL PENERIMA UNIK (BERSIH / TANPA HITUNG GANDA)',
        '-',
        String(report.penerimaUnik),
        String(report.kkUnik),
        '100',
      ].join(';')
    );
    lines.push(
      [
        escapeCsvCell(report.label),
        'TOTAL KEPESERTAAN PROGRAM (KOTOR / BISA GANDA)',
        '-',
        String(report.totalKepesertaanKotor),
        '-',
        '-',
      ].join(';')
    );
    lines.push(
      [
        escapeCsvCell(report.label),
        'POTENSI HITUNG GANDA YANG DIHINDARI',
        '-',
        String(report.selisihDuplikasi),
        '-',
        '-',
      ].join(';')
    );

    const csvContent = '\uFEFF' + lines.join('\r\n');
    const filename = `irisan_program_${report.year.toLowerCase()}_${account.kodeWilayah.toLowerCase()}_${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);
  });

  // Export filtered CSV
  app.get('/api/export/filtered', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    const scoped = scopeRowsForAccount(db.rows, account);

    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const year = typeof req.query.year === 'string' ? req.query.year : 'ALL';
    const program = typeof req.query.program === 'string' ? req.query.program : 'ALL';
    const condition = typeof req.query.condition === 'string' ? req.query.condition : 'ALL';
    const rw = typeof req.query.rw === 'string' ? req.query.rw : 'ALL';
    const rt = typeof req.query.rt === 'string' ? req.query.rt : 'ALL';
    const anomalyOnly = req.query.anomalyOnly === 'true';
    const editedOnly = req.query.editedOnly === 'true';

    const filtered = filterResidents(scoped, { q, year, program, condition, rw, rt, anomalyOnly, editedOnly });
    const headers = db.headers;
    const lines = [headers.map(escapeCsvCell).join(';')];
    for (const r of filtered) {
      lines.push(headers.map((h) => escapeCsvCell(r.raw[h] ?? '')).join(';'));
    }

    const csvContent = '\uFEFF' + lines.join('\r\n');
    const filename = `sawarga_data_${account.kodeWilayah.toLowerCase()}_${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);
  });

  // Download Rekap Penerima Bansos (per RT, per RW, or Satu Kelurahan for Admin, now supports full filters!)
  app.get('/api/export/rekap-bansos', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    const requestedScope = typeof req.query.scope === 'string' ? req.query.scope : 'auto';
    const targetRw = typeof req.query.rw === 'string' ? normalizeTerritoryNum(req.query.rw) : '';
    const targetRt = typeof req.query.rt === 'string' ? normalizeTerritoryNum(req.query.rt) : '';

    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const year = typeof req.query.year === 'string' ? req.query.year : 'ALL';
    const program = typeof req.query.program === 'string' ? req.query.program : 'ALL';
    const condition = typeof req.query.condition === 'string' ? req.query.condition : 'ALL';
    const anomalyOnly = req.query.anomalyOnly === 'true';

    // Enforce RBAC strictly
    let effectiveScope: 'rt' | 'rw' | 'kelurahan' = 'rt';
    if (requestedScope === 'kelurahan') {
      if (account.role !== 'ADMIN') {
        res.status(403).json({ error: 'Rekap satu kelurahan hanya dapat diunduh oleh Admin Kelurahan.' });
        return;
      }
      effectiveScope = 'kelurahan';
    } else if (requestedScope === 'rw') {
      if (account.role === 'RT') {
        res.status(403).json({ error: 'Ketua RT hanya dapat mengunduh rekap wilayah RT-nya.' });
        return;
      }
      effectiveScope = 'rw';
    } else if (requestedScope === 'rt') {
      effectiveScope = 'rt';
    } else {
      effectiveScope = account.role === 'ADMIN' ? 'kelurahan' : account.role === 'RW' ? 'rw' : 'rt';
    }

    const scoped = scopeRowsForAccount(db.rows, account);
    let workingRows = filterResidents(scoped, { q, year, program, condition, anomalyOnly });
    if (account.role === 'ADMIN' && targetRw && targetRw !== 'ALL') {
      workingRows = workingRows.filter((r) => r.rw === targetRw);
    }
    if ((account.role === 'ADMIN' || account.role === 'RW') && targetRt && targetRt !== 'ALL') {
      workingRows = workingRows.filter((r) => r.rt === targetRt);
    }

    let lines: string[] = [];
    const dateStr = new Date().toISOString().slice(0, 10);
    let filename = `rekap_bansos_${effectiveScope}_${account.kodeWilayah.toLowerCase()}_${dateStr}.csv`;

    if (effectiveScope === 'kelurahan') {
      lines = buildKelurahanSummaryCsvLines(workingRows);
      filename = `rekap_bansos_kelurahan_mekarsari_${dateStr}.csv`;
    } else if (effectiveScope === 'rw') {
      const rwCode = account.role === 'RW' ? account.rw : targetRw && targetRw !== 'ALL' ? targetRw : '01';
      const rwRows = workingRows.filter((r) => r.rw === rwCode);
      lines = buildRwSummaryCsvLines(rwCode, rwRows);
      filename = `rekap_bansos_rw${rwCode}_${dateStr}.csv`;
    } else {
      const rtCode = account.role === 'RT' ? account.rt : targetRt;
      const rwCode = account.role === 'RT' ? account.rw : targetRw;
      const extraFilterActive = hasExtraRekapFilter({ year, program, condition, anomalyOnly, q });
      lines = buildRtRekapCsvLines(workingRows, !extraFilterActive);
      filename = `rekap_penerima_bansos_rt${rtCode || 'all'}_rw${rwCode || 'all'}_${dateStr}.csv`;
    }

    const csvContent = '\uFEFF' + lines.join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);
  });

  // Download Paket Per RW dengan file CSV masing-masing RT (.zip)
  app.get('/api/export/rw-bundle', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    if (account.role === 'RT') {
      res.status(403).json({ error: 'Paket per RW hanya tersedia untuk Admin Kelurahan dan Ketua RW.' });
      return;
    }

    const reqRw = typeof req.query.rw === 'string' ? req.query.rw.trim() : 'ALL';
    const targetRw =
      account.role === 'RW'
        ? account.rw
        : !reqRw || reqRw.toUpperCase() === 'ALL'
        ? 'ALL'
        : normalizeTerritoryNum(reqRw);
    const reqRt = typeof req.query.rt === 'string' ? req.query.rt.trim() : 'ALL';
    const targetRt = !reqRt || reqRt.toUpperCase() === 'ALL' ? 'ALL' : normalizeTerritoryNum(reqRt);

    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const year = typeof req.query.year === 'string' ? req.query.year : 'ALL';
    const program = typeof req.query.program === 'string' ? req.query.program : 'ALL';
    const condition = typeof req.query.condition === 'string' ? req.query.condition : 'ALL';
    const anomalyOnly = req.query.anomalyOnly === 'true';
    const bundleMode = req.query.bundleMode === 'data' ? 'data' : 'rekap';

    const scoped = scopeRowsForAccount(db.rows, account);
    let filtered = filterResidents(scoped, {
      q,
      year,
      program,
      condition,
      anomalyOnly,
      rw: targetRw,
      rt: targetRt,
    });

    if (filtered.length === 0) {
      res.status(400).json({ error: 'Tidak ada data warga yang sesuai dengan filter yang dipilih untuk diunduh.' });
      return;
    }

    const extraFilterActive = hasExtraRekapFilter({ year, program, condition, anomalyOnly, q });
    const rwList = sortTerritoryCodes(Array.from(new Set(filtered.map((r) => r.rw))));
    const entries: Array<{ name: string; data: Buffer }> = [];
    const headers = db.headers;

    if (targetRw === 'ALL' && rwList.length > 1) {
      const kelLines = buildKelurahanSummaryCsvLines(filtered);
      entries.push({
        name: '00_REKAP_KELURAHAN_MEKARSARI.csv',
        data: Buffer.from('\uFEFF' + kelLines.join('\r\n'), 'utf8'),
      });
    }

    for (const rwCode of rwList) {
      const rwRows = filtered.filter((r) => r.rw === rwCode);
      const rwLabel = rwCode || 'KOSONG';
      const prefix = rwList.length > 1 ? `RW_${rwLabel}/` : '';

      const rwSummaryLines = buildRwSummaryCsvLines(rwLabel, rwRows);
      entries.push({
        name: `${prefix}00_REKAP_RW${rwLabel}.csv`,
        data: Buffer.from('\uFEFF' + rwSummaryLines.join('\r\n'), 'utf8'),
      });

      const rtList = sortTerritoryCodes(Array.from(new Set(rwRows.map((r) => r.rt))));
      for (const rtCode of rtList) {
        const rtRows = rwRows.filter((r) => r.rt === rtCode);
        const rtLabel = rtCode || 'KOSONG';
        let fileLines: string[];

        if (bundleMode === 'data') {
          fileLines = [headers.map(escapeCsvCell).join(';')];
          for (const r of rtRows) {
            fileLines.push(headers.map((h) => escapeCsvCell(r.raw[h] ?? '')).join(';'));
          }
        } else {
          fileLines = buildRtRekapCsvLines(rtRows, !extraFilterActive);
        }

        entries.push({
          name: `${prefix}RW${rwLabel}_RT${rtLabel}.csv`,
          data: Buffer.from('\uFEFF' + fileLines.join('\r\n'), 'utf8'),
        });
      }
    }

    const zipBuf = createZipBuffer(entries);
    const dateStr = new Date().toISOString().slice(0, 10);
    const rwSlug = targetRw === 'ALL' ? 'semua_rw' : `rw${targetRw}`;
    const modeSlug = bundleMode === 'data' ? 'data_penduduk' : 'rekap_bansos';
    const filename = `paket_${modeSlug}_${rwSlug}_per_rt_${dateStr}.zip`;

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(zipBuf);
  });

  // Live JSON Rekap Penerima Bansos for on-screen display (supports filters)
  app.get('/api/rekap/bansos', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    const availableScopes: Array<'rt' | 'rw' | 'kelurahan'> =
      account.role === 'ADMIN'
        ? ['kelurahan', 'rw', 'rt']
        : account.role === 'RW'
        ? ['rw', 'rt']
        : ['rt'];

    const reqScope = typeof req.query.scope === 'string' ? req.query.scope : availableScopes[0];
    const effectiveScope: 'rt' | 'rw' | 'kelurahan' =
      reqScope === 'kelurahan' && account.role === 'ADMIN'
        ? 'kelurahan'
        : reqScope === 'rw' && (account.role === 'ADMIN' || account.role === 'RW')
        ? 'rw'
        : 'rt';

    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const year = typeof req.query.year === 'string' ? req.query.year : 'ALL';
    const program = typeof req.query.program === 'string' ? req.query.program : 'ALL';
    const condition = typeof req.query.condition === 'string' ? req.query.condition : 'ALL';
    const anomalyOnly = req.query.anomalyOnly === 'true';

    const scoped = scopeRowsForAccount(db.rows, account);
    const availableRws = sortTerritoryCodes(Array.from(new Set(scoped.map((r) => r.rw))));

    const selectedRw =
      account.role === 'ADMIN'
        ? typeof req.query.rw === 'string' && req.query.rw && req.query.rw !== 'ALL'
          ? normalizeTerritoryNum(req.query.rw)
          : availableRws[0] || '01'
        : account.rw;

    const rwBaseRows = scoped.filter((r) => r.rw === selectedRw);
    const availableRts = sortTerritoryCodes(Array.from(new Set(rwBaseRows.map((r) => r.rt))));

    const selectedRt =
      account.role === 'RT'
        ? account.rt
        : typeof req.query.rt === 'string' && req.query.rt && req.query.rt !== 'ALL'
        ? normalizeTerritoryNum(req.query.rt)
        : availableRts[0] || '01';

    const filteredScoped = filterResidents(scoped, { q, year, program, condition, anomalyOnly });
    const rwScopedRows = filteredScoped.filter((r) => r.rw === selectedRw);
    const extraFilterActive = hasExtraRekapFilter({ year, program, condition, anomalyOnly, q });

    const buildWilayahRow = (
      kode: string,
      namaWilayah: string,
      ketua: string,
      list: ResidentRow[],
      isTotal = false
    ): RekapWilayahRow => {
      const pt = buildChartPoint(kode, namaWilayah, ketua, false, list);
      const k = computeKpi(list);
      return {
        kode,
        namaWilayah,
        ketua,
        totalWarga: pt.totalWarga,
        totalKk: k.totalKk,
        penerimaAktif: pt.penerimaAktif,
        cakupanPersen: pt.cakupanPersen,
        pbiJk: pt.pbiJk,
        pkh: pt.pkh,
        sembako: pt.sembako,
        rastra: pt.rastra,
        apbd: list.filter((r) => isApbdAnyActive(r.raw)).length,
        dbhcht: list.filter((r) => isDbhchtAnyActive(r.raw)).length,
        lansiaBansos: list.filter((r) => isLansiaBansosActive(r.raw)).length,
        disabilitasBansos: list.filter((r) => isDisDbhcht26Active(r.raw)).length,
        desil12: pt.desil12,
        rekomendasi2027: pt.rekomendasi2027,
        isTotal,
      };
    };

    const summaryRows: RekapWilayahRow[] = [];
    let recipientRows: RekapPenerimaDetailRow[] = [];
    let totalRecipients = 0;

    const effRws = getEffectiveRwAccounts();
    const effRts = getEffectiveRtAccounts();

    if (effectiveScope === 'kelurahan') {
      const rws = sortTerritoryCodes(Array.from(new Set(filteredScoped.map((r) => r.rw))));
      for (const rw of rws) {
        const list = filteredScoped.filter((r) => r.rw === rw);
        const rwAcc = effRws.find((a) => a.rw === rw);
        summaryRows.push(
          buildWilayahRow(
            `RW ${rw}`,
            rw === '00' || Number(rw) > 25 ? `Anomali RW ${rw}` : `RW ${rw}`,
            rwAcc?.nama || '-',
            list
          )
        );
      }
      summaryRows.push(
        buildWilayahRow('KELURAHAN', 'TOTAL SATU KELURAHAN MEKARSARI', 'Kelurahan Mekarsari', filteredScoped, true)
      );
    } else if (effectiveScope === 'rw') {
      const rts = sortTerritoryCodes(Array.from(new Set(rwScopedRows.map((r) => r.rt))));
      for (const rt of rts) {
        const list = rwScopedRows.filter((r) => r.rt === rt);
        const rtAcc = effRts.find((a) => a.rw === selectedRw && a.rt === rt);
        summaryRows.push(
          buildWilayahRow(`RT ${rt}`, `RT ${rt} / RW ${selectedRw}`, rtAcc?.nama || '-', list)
        );
      }
      const rwAcc = effRws.find((a) => a.rw === selectedRw);
      summaryRows.push(
        buildWilayahRow(
          `TOTAL RW ${selectedRw}`,
          `TOTAL RW ${selectedRw}`,
          rwAcc?.nama || '-',
          rwScopedRows,
          true
        )
      );
    } else {
      const rtRows =
        account.role === 'RT'
          ? filteredScoped
          : rwScopedRows.filter((r) => r.rt === selectedRt);
      const rtAcc = effRts.find((a) => a.rw === selectedRw && a.rt === selectedRt);
      summaryRows.push(
        buildWilayahRow(
          `RT ${selectedRt}`,
          `RT ${selectedRt} / RW ${selectedRw}`,
          rtAcc?.nama || account.nama,
          rtRows,
          true
        )
      );
      const activeRecipients = extraFilterActive
        ? rtRows
        : rtRows.filter((r) => r.hasAnyProgram || isRekomBansos2027(r.raw));
      totalRecipients = activeRecipients.length;
      recipientRows = activeRecipients.slice(0, 100).map((r) => ({
        id: r.id,
        nama: r.nama,
        nikMasked: r.nikMasked,
        kkMasked: r.kkMasked,
        alamat: r.alamat,
        rw: r.rw,
        rt: r.rt,
        usia: r.raw['USIA'] || '-',
        kategoriUsia: r.kategoriUsia,
        desilTw4: r.desilTw4,
        statusDtsen: r.statusDtsen,
        programAktif: r.activePrograms,
        rekomendasi2027: r.raw['CEK REKOMENDASI 2027'] || r.raw['REKOMENDASI BANSOS KELUARGA/INDIVIDU'] || '-',
      }));
    }

    const payload: RekapBansosResponse = {
      scope: effectiveScope,
      availableScopes,
      selectedRw,
      selectedRt,
      availableRws,
      availableRts,
      summaryRows,
      recipientRows,
      totalRecipients,
      filteredTotalRows: filteredScoped.length,
    };
    res.json(payload);
  });

  // ADMIN-ONLY CSV management endpoints
  app.post('/api/admin/csv/upload', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    if (account.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Admin Kelurahan yang dapat mengunggah database CSV baru.' });
      return;
    }
    const { csvText } = req.body as { csvText?: string };
    if (!csvText || typeof csvText !== 'string' || csvText.trim().length === 0) {
      res.status(400).json({ error: 'Konten file CSV kosong atau tidak valid.' });
      return;
    }
    ensureDirSync(DATA_DIR);
    if (fs.existsSync(EMPTY_FLAG_PATH)) fs.unlinkSync(EMPTY_FLAG_PATH);
    fs.writeFileSync(CUSTOM_CSV_PATH, csvText, 'utf8');
    overridesMap = {};
    writeJsonFile(OVERRIDES_PATH, overridesMap);
    changeRequests = [];
    writeJsonFile(CHANGE_REQUESTS_PATH, changeRequests);
    db = loadDatabase();
    res.json({
      message: `Database baru berhasil diunggah (${db.rows.length} baris, ${db.headers.length} kolom).`,
      totalRows: db.rows.length,
      headers: db.headers,
    });
  });

  app.post('/api/admin/csv/clear', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    if (account.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Admin Kelurahan yang dapat mengosongkan database.' });
      return;
    }
    const { pin, confirmText } = (req.body || {}) as { pin?: string; confirmText?: string };
    if (!pin || pin.trim() !== account.pin) {
      res.status(403).json({ error: 'PIN Admin tidak sesuai. Pengosongan database dibatalkan.' });
      return;
    }
    if ((confirmText || '').trim().toUpperCase() !== 'KOSONGKAN') {
      res.status(400).json({ error: 'Ketik kata konfirmasi KOSONGKAN dengan benar untuk melanjutkan.' });
      return;
    }
    ensureDirSync(DATA_DIR);
    fs.writeFileSync(EMPTY_FLAG_PATH, 'empty', 'utf8');
    if (fs.existsSync(CUSTOM_CSV_PATH)) fs.unlinkSync(CUSTOM_CSV_PATH);
    overridesMap = {};
    writeJsonFile(OVERRIDES_PATH, overridesMap);
    changeRequests = [];
    writeJsonFile(CHANGE_REQUESTS_PATH, changeRequests);
    db = loadDatabase();
    res.json({ message: 'Database dan kolom berhasil dikosongkan.' });
  });

  app.post('/api/admin/csv/restore', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    if (account.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Admin Kelurahan yang dapat memulihkan database resmi Mekarsari.' });
      return;
    }
    const { pin, confirmText } = (req.body || {}) as { pin?: string; confirmText?: string };
    if (!pin || pin.trim() !== account.pin) {
      res.status(403).json({ error: 'PIN Admin tidak sesuai. Pemulihan database dibatalkan.' });
      return;
    }
    if ((confirmText || '').trim().toUpperCase() !== 'PULIHKAN') {
      res.status(400).json({ error: 'Ketik kata konfirmasi PULIHKAN dengan benar untuk melanjutkan.' });
      return;
    }
    if (fs.existsSync(EMPTY_FLAG_PATH)) fs.unlinkSync(EMPTY_FLAG_PATH);
    if (fs.existsSync(CUSTOM_CSV_PATH)) fs.unlinkSync(CUSTOM_CSV_PATH);
    overridesMap = {};
    writeJsonFile(OVERRIDES_PATH, overridesMap);
    changeRequests = [];
    writeJsonFile(CHANGE_REQUESTS_PATH, changeRequests);
    db = loadDatabase();
    res.json({
      message: `Database resmi Kelurahan Mekarsari dipulihkan (${db.rows.length} warga, ${db.headers.length} kolom).`,
      totalRows: db.rows.length,
    });
  });

  // ADMIN-ONLY Cloud Backup & Restore endpoints (synced with Firebase Firestore)
  app.get('/api/admin/cloud-state', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    if (account.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Admin Kelurahan yang dapat mengakses cadangan cloud.' });
      return;
    }
    res.json({
      overrides: overridesMap,
      auditLogs,
      changeRequests,
      tickets: curhatTickets,
      accountOverrides: accountOverridesMap,
      counts: {
        overridesCount: Object.keys(overridesMap).length,
        auditLogsCount: auditLogs.length,
        changeRequestsCount: changeRequests.length,
        ticketsCount: curhatTickets.length,
        accountOverridesCount: Object.keys(accountOverridesMap).length,
      },
    });
  });

  app.post('/api/admin/cloud-state/restore', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    if (account.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Admin Kelurahan yang dapat memulihkan cadangan cloud.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const isSafeKey = (k: string) => k !== '__proto__' && k !== 'constructor' && k !== 'prototype';

    if (body.overrides && typeof body.overrides === 'object' && !Array.isArray(body.overrides)) {
      const nextOverrides: Record<string, OverrideRecord> = {};
      for (const [k, v] of Object.entries(body.overrides as Record<string, unknown>)) {
        if (!isSafeKey(k) || !v || typeof v !== 'object') continue;
        const rec = v as Partial<OverrideRecord>;
        if (!rec.fields || typeof rec.fields !== 'object') continue;
        const safeFields: Record<string, string> = {};
        for (const [fk, fv] of Object.entries(rec.fields as Record<string, unknown>)) {
          if (!isSafeKey(fk)) continue;
          safeFields[fk] = typeof fv === 'string' ? fv : String(fv ?? '');
        }
        nextOverrides[k] = {
          fields: safeFields,
          editedAt: typeof rec.editedAt === 'string' ? rec.editedAt : new Date().toISOString(),
          editedBy: typeof rec.editedBy === 'string' ? rec.editedBy : 'ADMIN',
        };
      }
      overridesMap = nextOverrides;
      writeJsonFile(OVERRIDES_PATH, overridesMap);
    }

    if (Array.isArray(body.auditLogs)) {
      auditLogs = body.auditLogs.slice(0, 1000) as AuditEntry[];
      writeJsonFile(AUDIT_PATH, auditLogs);
    }

    if (Array.isArray(body.changeRequests)) {
      changeRequests = body.changeRequests.slice(0, 1000) as PendingChangeRequest[];
      writeJsonFile(CHANGE_REQUESTS_PATH, changeRequests);
    }

    if (Array.isArray(body.tickets)) {
      curhatTickets = body.tickets.slice(0, 1000) as CurhatTicket[];
      writeJsonFile(TICKETS_PATH, curhatTickets);
    }

    if (body.accountOverrides && typeof body.accountOverrides === 'object' && !Array.isArray(body.accountOverrides)) {
      const nextAcc: Record<string, AccountOverrideRecord> = {};
      for (const [k, v] of Object.entries(body.accountOverrides as Record<string, unknown>)) {
        if (!isSafeKey(k) || !v || typeof v !== 'object') continue;
        const rec = v as Partial<AccountOverrideRecord>;
        nextAcc[k] = {
          ...(typeof rec.nama === 'string' ? { nama: rec.nama } : {}),
          ...(typeof rec.noHp === 'string' ? { noHp: rec.noHp } : {}),
          ...(typeof rec.jabatan === 'string' ? { jabatan: rec.jabatan } : {}),
          ...(typeof rec.pin === 'string' ? { pin: rec.pin } : {}),
          ...(typeof rec.paktaAcceptedAt === 'string' && rec.paktaAcceptedAt
            ? { paktaAcceptedAt: rec.paktaAcceptedAt }
            : {}),
          updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : new Date().toISOString(),
        };
      }
      accountOverridesMap = nextAcc;
      writeJsonFile(ACCOUNT_OVERRIDES_PATH, accountOverridesMap);
    }

    db = loadDatabase();
    const counts = {
      overridesCount: Object.keys(overridesMap).length,
      auditLogsCount: auditLogs.length,
      changeRequestsCount: changeRequests.length,
      ticketsCount: curhatTickets.length,
      accountOverridesCount: Object.keys(accountOverridesMap).length,
    };
    res.json({
      message: `Data cloud dipulihkan (${counts.overridesCount} edit warga, ${counts.changeRequestsCount} usulan, ${counts.auditLogsCount} riwayat, ${counts.ticketsCount} tiket, ${counts.accountOverridesCount} akun).`,
      counts,
    });
  });

  // ADMIN-ONLY Account Directory & Update endpoints (25 Ketua RW + 99 Ketua RT)
  app.get('/api/admin/accounts', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    if (account.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Admin Kelurahan yang dapat mengakses daftar dan perubahan akun RT/RW.' });
      return;
    }
    const rws = getEffectiveRwAccounts();
    const rts = getEffectiveRtAccounts();
    const all = [...rws, ...rts];
    const { pin: _adminPin, ...safeAdminAccount } = mergeAccount(ADMIN_ACCOUNT);
    res.json({
      accounts: all,
      adminAccount: safeAdminAccount,
      totalRw: rws.length,
      totalRt: rts.length,
      customizedCount: all.filter((a) => a.isCustomized).length,
    });
  });

  app.patch('/api/admin/accounts/:kodeWilayah', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    if (account.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Admin Kelurahan yang dapat mengubah data akun RT/RW.' });
      return;
    }
    const kode = String(req.params.kodeWilayah || '').trim().toUpperCase();
    const base = findAccountByCode(kode);
    if (!base || base.role === 'ADMIN') {
      res.status(404).json({ error: 'Akun RT/RW tidak ditemukan.' });
      return;
    }
    const { nama, noHp, jabatan, pin } = (req.body || {}) as {
      nama?: string;
      noHp?: string;
      jabatan?: string;
      pin?: string;
    };

    const nextNama = typeof nama === 'string' ? nama.trim() : mergeAccount(base).nama;
    const nextNoHp = typeof noHp === 'string' ? (noHp.trim() || '-') : mergeAccount(base).noHp;
    const nextJabatan = typeof jabatan === 'string' ? jabatan.trim() : mergeAccount(base).jabatan;
    const currentEffective = mergeAccount(base);
    const nextPin = typeof pin === 'string' && pin.trim().length > 0 ? pin.trim() : currentEffective.pin;

    if (!nextNama) {
      res.status(400).json({ error: 'Nama pejabat wilayah tidak boleh kosong.' });
      return;
    }
    if (!nextJabatan) {
      res.status(400).json({ error: 'Jabatan wilayah tidak boleh kosong.' });
      return;
    }
    if (nextPin.length < 4 || nextPin.length > 24) {
      res.status(400).json({ error: 'PIN harus terdiri dari 4 hingga 24 karakter.' });
      return;
    }

    const existingOv = accountOverridesMap[kode];
    const isSameAsDefault =
      nextNama === base.nama &&
      nextNoHp === base.noHp &&
      nextJabatan === base.jabatan &&
      nextPin === base.pin &&
      !existingOv?.paktaAcceptedAt;

    if (isSameAsDefault) {
      delete accountOverridesMap[kode];
    } else {
      accountOverridesMap[kode] = {
        nama: nextNama,
        noHp: nextNoHp,
        jabatan: nextJabatan,
        pin: nextPin,
        ...(existingOv?.paktaAcceptedAt ? { paktaAcceptedAt: existingOv.paktaAcceptedAt } : {}),
        updatedAt: new Date().toISOString(),
      };
    }
    writeJsonFile(ACCOUNT_OVERRIDES_PATH, accountOverridesMap);

    const updated = mergeAccount(base);
    res.json({
      message: `Data akun ${updated.kodeWilayah} (${updated.nama}) berhasil diperbarui.`,
      account: updated,
    });
  });

  app.post('/api/admin/accounts/:kodeWilayah/reset', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    if (account.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Admin Kelurahan yang dapat mengatur ulang akun RT/RW.' });
      return;
    }
    const kode = String(req.params.kodeWilayah || '').trim().toUpperCase();
    const base = findAccountByCode(kode);
    if (!base || base.role === 'ADMIN') {
      res.status(404).json({ error: 'Akun RT/RW tidak ditemukan.' });
      return;
    }
    delete accountOverridesMap[kode];
    writeJsonFile(ACCOUNT_OVERRIDES_PATH, accountOverridesMap);
    const restored = mergeAccount(base);
    res.json({
      message: `Akun ${restored.kodeWilayah} direset ke pengaturan awal (PIN ${restored.role === 'RW' ? 'RW' : 'RT'} standar dan wajib menyetujui ulang Pakta Integritas saat masuk pertama).`,
      account: restored,
    });
  });

  // ADMIN-ONLY Download Pakta Integritas (Single, Filtered, or All Application Users)
  app.get('/api/admin/pakta-integritas/download', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    if (account.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Admin Kelurahan yang dapat mengunduh Pakta Integritas pengguna.' });
      return;
    }

    const format = req.query.format === 'zip' ? 'zip' : 'html';
    const kodeParam = typeof req.query.kodeWilayah === 'string' ? req.query.kodeWilayah.trim().toUpperCase() : '';
    const roleFilter = typeof req.query.role === 'string' ? req.query.role.trim().toUpperCase() : 'ALL';
    const rwFilter = typeof req.query.rw === 'string' && req.query.rw !== 'ALL' ? normalizeTerritoryNum(req.query.rw) : 'ALL';
    const qLower = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const includeAdmin = req.query.includeAdmin !== 'false';

    const sanitizeAcc = (acc: TerritoryAccount) => {
      const { pin: _pin, ...safe } = acc;
      return safe;
    };

    const allUsers = [
      sanitizeAcc(mergeAccount(ADMIN_ACCOUNT)),
      ...getEffectiveRwAccounts().map(sanitizeAcc),
      ...getEffectiveRtAccounts().map(sanitizeAcc),
    ];

    let targetAccounts = allUsers;
    let titleLabel = 'Pakta Integritas Seluruh Pengguna Aplikasi SAWARGA SEJAHTERA';
    let slug = 'seluruh_pengguna';

    if (kodeParam) {
      const found = allUsers.find((u) => u.kodeWilayah.toUpperCase() === kodeParam);
      if (!found) {
        res.status(404).json({ error: `Akun pengguna ${kodeParam} tidak ditemukan.` });
        return;
      }
      targetAccounts = [found];
      titleLabel = `Pakta Integritas ${found.kodeWilayah} (${found.nama})`;
      slug = found.kodeWilayah.toLowerCase();
    } else {
      targetAccounts = allUsers.filter((acc) => {
        if (acc.role === 'ADMIN') {
          if (roleFilter === 'ADMIN') return true;
          if (roleFilter !== 'ALL' || rwFilter !== 'ALL' || qLower || !includeAdmin) return false;
          return true;
        }
        if (roleFilter !== 'ALL' && acc.role !== roleFilter) return false;
        if (rwFilter !== 'ALL' && acc.rw !== rwFilter) return false;
        if (qLower) {
          const hay = `${acc.kodeWilayah} ${acc.nama} ${acc.jabatan} ${acc.noHp}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      });

      if (targetAccounts.length === 0) {
        res.status(400).json({ error: 'Tidak ada pengguna yang sesuai dengan filter untuk diunduh Pakta Integritasnya.' });
        return;
      }

      if (roleFilter !== 'ALL' || rwFilter !== 'ALL' || qLower) {
        const parts: string[] = [];
        if (roleFilter !== 'ALL') parts.push(`Peran ${roleFilter}`);
        if (rwFilter !== 'ALL') parts.push(`RW ${rwFilter}`);
        if (qLower) parts.push(`Pencarian "${qLower}"`);
        titleLabel = `Pakta Integritas Pengguna (${parts.join(' · ')})`;
        slug = `terfilter_${roleFilter.toLowerCase()}_${rwFilter === 'ALL' ? 'semua_rw' : `rw${rwFilter}`}`;
      }
    }

    const dateStr = new Date().toISOString().slice(0, 10);

    if (format === 'zip') {
      const entries = targetAccounts.map((acc) => {
        const docHtml = buildPaktaIntegritasDocumentHtml(
          [acc],
          `Pakta Integritas ${acc.kodeWilayah} — ${acc.nama}`
        );
        let folder = '';
        if (acc.role === 'ADMIN') {
          folder = '00_ADMIN/';
        } else if (acc.role === 'RW') {
          folder = '01_KETUA_RW/';
        } else {
          folder = `02_KETUA_RT/RW_${acc.rw}/`;
        }
        const safeName = acc.nama.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32);
        const filename = `${folder}Pakta_Integritas_${acc.kodeWilayah}${safeName ? `_${safeName}` : ''}.html`;
        return {
          name: filename,
          data: Buffer.from(docHtml, 'utf8'),
        };
      });

      const zipBuf = createZipBuffer(entries);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="paket_pakta_integritas_${slug}_${dateStr}.zip"`);
      res.send(zipBuf);
      return;
    }

    const htmlDoc = buildPaktaIntegritasDocumentHtml(targetAccounts, titleLabel);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="pakta_integritas_${slug}_${dateStr}.html"`);
    res.send(htmlDoc);
  });

  // Change requests (usulan perubahan dari Ketua RT/RW yang memerlukan persetujuan Admin)
  app.get('/api/change-requests', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    const scopedRequests = changeRequests.filter((r) => {
      if (account.role === 'ADMIN') return true;
      if (r.requestedByCode === account.kodeWilayah) return true;
      if (account.role === 'RW') return r.rw === account.rw;
      return r.rw === account.rw && r.rt === account.rt;
    });
    const pendingCount = scopedRequests.filter((r) => r.status === 'PENDING').length;
    res.json({ requests: scopedRequests.slice(0, 500), pendingCount });
  });

  app.post('/api/change-requests/:id/approve', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    if (account.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Admin Kelurahan yang berwenang menyetujui usulan perubahan data.' });
      return;
    }
    const reqItem = changeRequests.find((r) => r.id === req.params.id);
    if (!reqItem) {
      res.status(404).json({ error: 'Usulan perubahan data tidak ditemukan.' });
      return;
    }
    if (reqItem.status !== 'PENDING') {
      res.status(400).json({ error: `Usulan ini sudah berstatus ${reqItem.status}.` });
      return;
    }

    const idx = db.rows.findIndex((r) => r.id === reqItem.residentId);
    if (idx === -1) {
      res.status(404).json({ error: 'Data warga terkait tidak lagi ditemukan di database aktif.' });
      return;
    }

    const existing = db.rows[idx];
    const prevOverride = overridesMap[existing.id]?.fields ?? {};
    const mergedFields: Record<string, string> = { ...prevOverride };
    const appliedChanges: Array<{ field: string; before: string; after: string }> = [];

    for (const c of reqItem.changes) {
      if (!db.headers.includes(c.field)) continue;
      const currentVal = existing.raw[c.field] ?? '';
      mergedFields[c.field] = c.after;
      appliedChanges.push({
        field: c.field,
        before: currentVal,
        after: c.after,
      });
    }

    const nowIso = new Date().toISOString();
    const overrideRec: OverrideRecord = {
      fields: mergedFields,
      editedAt: nowIso,
      editedBy: `${reqItem.requestedByCode} (${reqItem.requestedByName}) · Disetujui ${account.kodeWilayah}`,
    };
    overridesMap[existing.id] = overrideRec;
    writeJsonFile(OVERRIDES_PATH, overridesMap);

    const updatedRow = buildResidentRow(existing.id, existing.rowIndex, existing.raw, db.headers, overrideRec);
    db.rows[idx] = updatedRow;

    const cleanNote = typeof req.body?.reviewNote === 'string' ? req.body.reviewNote.trim() : '';

    reqItem.status = 'APPROVED';
    reqItem.reviewedByCode = account.kodeWilayah;
    reqItem.reviewedByName = account.nama;
    reqItem.reviewedAt = nowIso;
    if (cleanNote) reqItem.reviewNote = cleanNote;
    writeJsonFile(CHANGE_REQUESTS_PATH, changeRequests);

    const auditEntry: AuditEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      registerNumber: reqItem.registerNumber,
      residentId: existing.id,
      residentName: updatedRow.nama,
      rw: updatedRow.rw,
      rt: updatedRow.rt,
      editedByCode: reqItem.requestedByCode,
      editedByName: reqItem.requestedByName,
      editedAt: nowIso,
      reason: reqItem.reason,
      approvedByCode: account.kodeWilayah,
      approvedByName: account.nama,
      approvedAt: nowIso,
      changes: appliedChanges.length > 0 ? appliedChanges : reqItem.changes,
    };
    auditLogs.unshift(auditEntry);
    writeJsonFile(AUDIT_PATH, auditLogs);

    const nikKey = findHeaderKey(db.headers, ['NIK']) || 'NIK';
    const kkKey = findHeaderKey(db.headers, ['KK', 'NO KK', 'NO_KK']) || 'KK';

    res.json({
      changeRequest: reqItem,
      resident: {
        ...updatedRow,
        nik: updatedRow.raw[nikKey] || '-',
        kk: updatedRow.raw[kkKey] || '-',
      },
      auditEntry,
      message: `Ajuan ${reqItem.registerNumber} dari ${reqItem.requestedByCode} telah disetujui dan diterapkan ke data warga.`,
    });
  });

  app.post('/api/change-requests/:id/reject', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    if (account.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Admin Kelurahan yang berwenang menolak usulan perubahan data.' });
      return;
    }
    const reqItem = changeRequests.find((r) => r.id === req.params.id);
    if (!reqItem) {
      res.status(404).json({ error: 'Usulan perubahan data tidak ditemukan.' });
      return;
    }
    if (reqItem.status !== 'PENDING') {
      res.status(400).json({ error: `Usulan ini sudah berstatus ${reqItem.status}.` });
      return;
    }

    const cleanNote = typeof req.body?.reviewNote === 'string' ? req.body.reviewNote.trim() : '';
    if (!cleanNote) {
      res.status(400).json({ error: 'Mohon isi alasan penolakan agar Ketua RT/RW mengetahui tindak lanjutnya.' });
      return;
    }

    reqItem.status = 'REJECTED';
    reqItem.reviewedByCode = account.kodeWilayah;
    reqItem.reviewedByName = account.nama;
    reqItem.reviewedAt = new Date().toISOString();
    reqItem.reviewNote = cleanNote;
    writeJsonFile(CHANGE_REQUESTS_PATH, changeRequests);

    res.json({
      changeRequest: reqItem,
      message: `Ajuan ${reqItem.registerNumber} dari ${reqItem.requestedByCode} ditolak. Data warga tetap tidak berubah.`,
    });
  });

  // Audit logs
  app.get('/api/audit', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    const filtered = auditLogs.filter((a) => {
      if (account.role === 'ADMIN') return true;
      if (account.role === 'RW') return a.rw === account.rw;
      return a.rw === account.rw && a.rt === account.rt;
    });
    res.json({ logs: filtered.slice(0, 100) });
  });

  // Asisten SARI AI Chat endpoint
  app.post('/api/ai/curhat', requireAuth, async (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    const { message, history } = req.body as {
      message?: string;
      history?: Array<{ sender: 'user' | 'sari'; text: string }>;
    };

    if (!message || !message.trim()) {
      res.status(400).json({ error: 'Pesan curhat atau pertanyaan tidak boleh kosong.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Layanan Asisten SARI belum mendapatkan konfigurasi GEMINI_API_KEY di server.',
      });
      return;
    }

    const scoped = scopeRowsForAccount(db.rows, account);
    const kpi = computeKpi(scoped);
    const scopedPendingCount = changeRequests.filter((r) => {
      if (r.status !== 'PENDING') return false;
      if (account.role === 'ADMIN') return true;
      if (account.role === 'RW') return r.rw === account.rw;
      return r.rw === account.rw && r.rt === account.rt;
    }).length;

    const systemInstruction = `Kamu adalah "Asisten SARI", asisten pendamping sosial resmi di portal SAWARGA SEJAHTERA (Sarana Akses Warga Menuju Sejahtera) untuk Kelurahan Mekarsari, Kota Banjar.

Profil Pengguna & Kondisi Wilayah Saat Ini:
- Jabatan: ${account.jabatan}
- Nama Pejabat: ${account.nama}
- Kode Wilayah: ${account.kodeWilayah}
- Data Terkini Wilayah: Total Warga ${kpi.totalWarga}, Total KK ${kpi.totalKk}, Lansia ${kpi.totalLansia}, Penerima Bansos Aktif ${kpi.penerimaBantuan} (${kpi.cakupanBantuanPersen}%), Desil 1-2 sebanyak ${kpi.desil12Count}, Belum Ada Desil ${kpi.belumAdaDesilCount}, Anomali Wilayah ${kpi.anomaliCount}, Usulan Perubahan Menunggu Persetujuan Admin ${scopedPendingCount}.

Pengetahuan Portal & Aturan Kerja (Gunakan sebagai acuan tepat):
- Menu portal: **Data Penduduk** (filter, pencarian, dan ubah kolom warga), **Rekapitulasi** (grafik wilayah, Analisis Irisan Program Tanpa Hitung Ganda, dan Download Rekap Bansos), **Curhat & Pengaduan**, serta **Catatan Perubahan**.
- Aturan edit data: Ketua RT dan Ketua RW mengajukan usulan perbaikan data lewat detail warga di menu **Data Penduduk** disertai alasan, lalu perubahan baru berlaku setelah disetujui **Admin Kelurahan** di menu **Catatan Perubahan**. Admin Kelurahan dapat menerapkan langsung.
- Program bantuan & aturan: DTSEN (Desil 1–4 prioritas bantuan), PBI-JK (JKN iuran pemerintah), PKH, Sembako/BPNT, Rastra, Bantuan APBD & DBHCHT Kota Banjar, Lansia APBD/DBHCHT, Disabilitas DBHCHT, serta Rekomendasi 2027.

Gaya Penulisan (WAJIB DIPATUHI agar sangat nyaman dibaca):
1. Gunakan Bahasa Indonesia yang hangat, ramah, empatik, ringkas, dan mudah dipahami Ketua RT/RW maupun warga.
2. JANGAN pernah menggunakan istilah "klayen".
3. Format jawaban dengan struktur rapi:
   - Mulai dengan sapaan singkat + jawaban inti langsung (1–2 kalimat).
   - Gunakan maksimal 2–3 subjudul berformat "### Judul Bagian".
   - Gunakan daftar bernomor ("1. ", "2. ") untuk langkah praktis atau bullet ("- ") yang ringkas.
   - Jangan gunakan tabel markdown lebar; jaga paragraf pendek agar enak dibaca di layar HP maupun laptop.`;

    const historyContext = Array.isArray(history) && history.length > 0
      ? history
          .slice(-6)
          .map((m) => `${m.sender === 'user' ? account.jabatan : 'Asisten SARI'}: ${m.text}`)
          .join('\n\n')
      : '';

    const fullInput = historyContext
      ? `Riwayat percakapan singkat:\n${historyContext}\n\nPertanyaan/Curhat terbaru dari ${account.jabatan}:\n${message.trim()}`
      : message.trim();

    try {
      const reply = await runSariInteraction(ai, {
        input: fullInput,
        system_instruction: systemInstruction,
      });
      res.json({ reply });
    } catch (err) {
      const formatted = formatSariErrorMessage(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Curhat & Pengaduan Tickets
  app.get('/api/tickets', requireAuth, (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    const visible = curhatTickets.filter((t) => {
      if (account.role === 'ADMIN') return true;
      if (account.role === 'RW') return t.rw === account.rw;
      return t.rw === account.rw && t.rt === account.rt;
    });
    res.json({ tickets: visible });
  });

  app.post('/api/tickets', requireAuth, async (req: express.Request & { account?: TerritoryAccount }, res) => {
    const account = req.account!;
    const { kategori, keluhan, residentId } = req.body as {
      kategori?: string;
      keluhan?: string;
      residentId?: string;
    };

    if (!keluhan || !keluhan.trim()) {
      res.status(400).json({ error: 'Uraian curhat atau pengaduan wajib diisi.' });
      return;
    }

    let linkedResident: ResidentRow | undefined;
    if (residentId) {
      linkedResident = db.rows.find((r) => r.id === residentId);
      if (!linkedResident || !canAccountAccessRow(account, linkedResident)) {
        res.status(403).json({ error: 'Warga tertaut tidak berada di wilayah Anda.' });
        return;
      }
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Layanan Asisten SARI belum mendapatkan konfigurasi GEMINI_API_KEY di server.',
      });
      return;
    }

    const residentContext = linkedResident
      ? `Data Warga Tertaut: Nama ${linkedResident.nama}, RW ${linkedResident.rw}/RT ${linkedResident.rt}, Desil TW 4: ${linkedResident.desilTw4}, Status DTSEN: ${linkedResident.statusDtsen}, Usia: ${linkedResident.kategoriUsia}, Program Aktif: ${linkedResident.activePrograms.join(', ') || 'Belum ada'}, Anomali Wilayah: ${linkedResident.isAnomaly ? linkedResident.anomalyReason : 'Tidak ada'}.`
      : 'Tidak ada warga spesifik yang ditautkan (curhat/pengaduan umum wilayah).';

    try {
      const rawJsonText = await runSariInteraction(ai, {
        system_instruction:
          'Kamu adalah Asisten SARI, sistem pendamping pengaduan warga Kelurahan Mekarsari (portal SAWARGA SEJAHTERA). Berikan analisis prioritas, tanggapan hangat yang menenangkan & jelas, serta 3-4 langkah tindak lanjut konkret bagi Ketua RT/RW atau Admin Kelurahan. Ingat bahwa koreksi data oleh Ketua RT/RW diajukan lewat Data Penduduk dan disetujui Admin Kelurahan di Catatan Perubahan. Jangan pernah menyebut kata "klayen".',
        input: `Pelapor: ${account.jabatan} (${account.nama}, ${account.kodeWilayah})
Kategori: ${kategori || 'Curhat & Pengaduan Bansos'}
${residentContext}
Isi Curhat/Pengaduan: ${keluhan.trim()}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              prioritas: {
                type: 'string',
                description: 'Pilih salah satu: Tinggi, Sedang, atau Rendah',
              },
              ringkasanTanggapan: {
                type: 'string',
                description: 'Tanggapan ramah, empatik, dan mudah dibaca oleh Ketua RT/RW (2-4 kalimat jelas).',
              },
              langkahTindakLanjut: {
                type: 'array',
                items: { type: 'string' },
                description: '3 sampai 4 langkah tindak lanjut praktis yang konkret.',
              },
            },
            required: ['prioritas', 'ringkasanTanggapan', 'langkahTindakLanjut'],
          },
        },
      });

      const parsed = extractJsonObject(rawJsonText) as {
        prioritas?: string;
        ringkasanTanggapan?: string;
        langkahTindakLanjut?: string[];
      };

      const prioRaw = (parsed.prioritas || 'Sedang').trim();
      const prioritas: 'Tinggi' | 'Sedang' | 'Rendah' =
        prioRaw === 'Tinggi' || prioRaw === 'Rendah' ? prioRaw : 'Sedang';

      const seq = String(curhatTickets.length + 1).padStart(4, '0');
      const ticket: CurhatTicket = {
        id: `tkt-${Date.now()}`,
        ticketNumber: `SWG-2026-${seq}`,
        createdAt: new Date().toISOString(),
        createdByCode: account.kodeWilayah,
        createdByName: account.nama,
        rw: linkedResident?.rw || (account.rw === 'ALL' ? '00' : account.rw),
        rt: linkedResident?.rt || (account.rt === 'ALL' ? '00' : account.rt),
        kategori: kategori || 'Curhat & Pengaduan Bansos',
        residentId: linkedResident?.id,
        residentName: linkedResident?.nama,
        residentNikMasked: linkedResident?.nikMasked,
        keluhan: keluhan.trim(),
        prioritas,
        ringkasanTanggapan:
          parsed.ringkasanTanggapan ||
          'Terima kasih telah menyampaikan laporan warga. Tim pendamping kelurahan akan membantu memverifikasi data terkait.',
        langkahTindakLanjut:
          Array.isArray(parsed.langkahTindakLanjut) && parsed.langkahTindakLanjut.length > 0
            ? parsed.langkahTindakLanjut
            : ['Verifikasi dokumen KK/KTP warga di lapangan', 'Ajukan pembaruan kolom wilayah atau desil bila diperlukan', 'Koordinasikan usulan dengan Admin Kelurahan Mekarsari'],
        status: prioritas === 'Tinggi' ? 'Terjadwal Verifikasi' : 'Diproses',
      };

      curhatTickets.unshift(ticket);
      writeJsonFile(TICKETS_PATH, curhatTickets);
      res.status(201).json({ ticket });
    } catch (err) {
      const formatted = formatSariErrorMessage(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  return app;
}

export const app = createApiApp();
export default app;

async function startServer() {
  // Mount Vite middlewares in dev, or serve static dist in production
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(ROOT_DIR, 'dist/index.html'));
  if (isProd) {
    app.use(express.static(path.join(ROOT_DIR, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(ROOT_DIR, 'dist/index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SAWARGA SEJAHTERA server running on http://localhost:${PORT} (${db.rows.length} warga loaded)`);
  });
}

function buildChartPoint(
  code: string,
  label: string,
  officialName: string | undefined,
  isAnomaly: boolean,
  list: ResidentRow[]
): ChartTerritoryPoint {
  const totalWarga = list.length;
  let penerimaAktif = 0;
  let pbiJk = 0;
  let sembako = 0;
  let pkh = 0;
  let rastra = 0;
  let apbdDbhcht = 0;
  let rekomendasi2027 = 0;
  let desil12 = 0;

  for (const r of list) {
    if (r.hasAnyProgram) penerimaAktif++;
    if (isPbiJkActive(r.raw)) pbiJk++;
    if (isSembakoActive(r.raw)) sembako++;
    if (isPkhActive(r.raw)) pkh++;
    if (isRastraActive(r.raw)) rastra++;
    if (isApbdAnyActive(r.raw) || isDbhchtAnyActive(r.raw)) apbdDbhcht++;
    if (isRekomBansos2027(r.raw)) rekomendasi2027++;
    const d = getDesilNumber(r.raw);
    if (d === 1 || d === 2) desil12++;
  }

  const cakupanPersen = totalWarga > 0 ? Math.round((penerimaAktif / totalWarga) * 1000) / 10 : 0;
  return {
    code,
    label,
    officialName,
    isAnomaly,
    totalWarga,
    penerimaAktif,
    cakupanPersen,
    pbiJk,
    sembako,
    pkh,
    rastra,
    apbdDbhcht,
    rekomendasi2027,
    desil12,
  };
}

function computeYearlyIntersections(rows: ResidentRow[]): YearIntersectionReport[] {
  const configs: Array<{ year: '2026' | '2025' | '2024' | '2027' | 'ALL'; label: string }> = [
    { year: '2026', label: 'Tahun 2026' },
    { year: '2025', label: 'Tahun 2025' },
    { year: '2024', label: 'Tahun 2024' },
    { year: '2027', label: 'Rekomendasi 2027' },
    { year: 'ALL', label: 'Lintas Tahun (2024–2027)' },
  ];

  return configs.map(({ year, label }) => {
    const bucketMap = new Map<
      string,
      { programs: string[]; count: number; kks: Set<string> }
    >();
    const uniqueKkSet = new Set<string>();
    let penerimaUnik = 0;
    let totalKepesertaanKotor = 0;
    let penerimaTunggal = 0;
    let penerimaGanda = 0;

    for (const r of rows) {
      const progs = getProgramsForYear(r.raw, year);
      if (progs.length === 0) continue;

      penerimaUnik++;
      totalKepesertaanKotor += progs.length;
      if (progs.length === 1) penerimaTunggal++;
      else penerimaGanda++;

      const kk = (r.raw['KK'] || r.raw['NO KK'] || '').trim();
      if (kk && kk !== '-') uniqueKkSet.add(kk);

      const key = progs.length === 1 ? `${progs[0]} saja` : progs.join(' + ');
      let entry = bucketMap.get(key);
      if (!entry) {
        entry = { programs: progs, count: 0, kks: new Set<string>() };
        bucketMap.set(key, entry);
      }
      entry.count++;
      if (kk && kk !== '-') entry.kks.add(kk);
    }

    const buckets: ProgramIntersectionBucket[] = Array.from(bucketMap.entries())
      .map(([kombinasi, info]) => ({
        kombinasi,
        programs: info.programs,
        jumlahProgram: info.programs.length,
        jumlahWarga: info.count,
        jumlahKk: info.kks.size,
        persenDariUnik: penerimaUnik > 0 ? Math.round((info.count / penerimaUnik) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.jumlahWarga - a.jumlahWarga);

    return {
      year,
      label,
      penerimaUnik,
      kkUnik: uniqueKkSet.size,
      totalKepesertaanKotor,
      selisihDuplikasi: Math.max(0, totalKepesertaanKotor - penerimaUnik),
      penerimaTunggal,
      penerimaGanda,
      buckets,
    };
  });
}

const isDirectRun =
  !IS_VERCEL &&
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(CURRENT_FILE_PATH);

if (isDirectRun) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
