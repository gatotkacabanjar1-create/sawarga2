import { isDisabilitas, isLansia } from './bansos.ts';
import type { FamilyFolderGroup, ResidentRow } from './types.ts';

const MISSING_KK_VALUES = new Set(['', '-', '#N/A', 'N/A', '0', 'NULL', 'NONE']);

export function normalizeKkValue(rawKk: string | undefined): string {
  const cleaned = (rawKk || '').trim().replace(/\s+/g, '');
  if (!cleaned) return '';
  if (MISSING_KK_VALUES.has(cleaned.toUpperCase())) return '';
  if (/^0+$/.test(cleaned)) return '';
  return cleaned;
}

export function getRelationshipRank(
  hubungan?: string,
  noHubungan?: string
): number {
  const hub = (hubungan || '').trim().toLowerCase();
  if (hub.includes('kepala')) return 1;
  if (hub.includes('istri') || hub.includes('suami')) return 2;
  if (hub.includes('anak')) return 3;
  if (hub.includes('cucu')) return 4;
  if (hub.includes('orangtua') || hub.includes('orang tua') || hub.includes('mertua')) return 5;
  if (hub.includes('famili') || hub.includes('lain')) return 6;
  if (hub.includes('pembantu') || hub.includes('sopir')) return 7;
  if (hub.includes('blm') || hub.includes('belum')) return 8;

  const num = parseInt((noHubungan || '').trim(), 10);
  if (!isNaN(num) && num >= 1 && num <= 9) return num;
  return 9;
}

function parseAge(row: ResidentRow): number {
  const rawAge = row.usia ?? row.raw?.['USIA'] ?? '';
  const n = parseInt(String(rawAge).trim(), 10);
  return isNaN(n) ? -1 : n;
}

export function sortFamilyMembers(rows: ResidentRow[]): ResidentRow[] {
  return [...rows].sort((a, b) => {
    const rankA = getRelationshipRank(
      a.hubunganKeluarga ?? a.raw?.['HUBUNGAN KELUARGA'],
      a.noHubunganKeluarga ?? a.raw?.['NO HUBUNGAN KELUARGA']
    );
    const rankB = getRelationshipRank(
      b.hubunganKeluarga ?? b.raw?.['HUBUNGAN KELUARGA'],
      b.noHubunganKeluarga ?? b.raw?.['NO HUBUNGAN KELUARGA']
    );
    if (rankA !== rankB) return rankA - rankB;

    const ageA = parseAge(a);
    const ageB = parseAge(b);
    if (ageA !== ageB) return ageB - ageA; // Oldest first within same relationship rank

    return (a.nama || '').localeCompare(b.nama || '', 'id');
  });
}

function pickBestDesil(members: ResidentRow[], head: ResidentRow): string {
  const headDesil = (head.desilTw4 || '').trim();
  if (headDesil && headDesil !== '-' && headDesil.toUpperCase() !== '#N/A') {
    return headDesil;
  }
  const counts = new Map<string, number>();
  for (const m of members) {
    const d = (m.desilTw4 || '').trim();
    if (d && d !== '-' && d.toUpperCase() !== '#N/A') {
      counts.set(d, (counts.get(d) || 0) + 1);
    }
  }
  let best = '-';
  let bestCount = 0;
  for (const [val, cnt] of counts) {
    if (cnt > bestCount) {
      best = val;
      bestCount = cnt;
    }
  }
  return best;
}

export function getEffectiveFamilyKey(row: ResidentRow): string {
  if (row.familyKey) return row.familyKey;
  if (row.kkMasked && row.kkMasked !== '-') return `mask-${row.kkMasked}`;
  return `missing-${row.id}`;
}

export function buildFamilyGroups(
  rows: ResidentRow[],
  totalMembersMap?: Record<string, number>
): FamilyFolderGroup[] {
  const buckets = new Map<string, ResidentRow[]>();

  for (const row of rows) {
    const key = getEffectiveFamilyKey(row);
    let list = buckets.get(key);
    if (!list) {
      list = [];
      buckets.set(key, list);
    }
    list.push(row);
  }

  const groups: FamilyFolderGroup[] = [];

  for (const [familyKey, membersRaw] of buckets) {
    const members = sortFamilyMembers(membersRaw);
    const explicitHead = members.find((m) =>
      (m.hubunganKeluarga ?? m.raw?.['HUBUNGAN KELUARGA'] ?? '')
        .trim()
        .toLowerCase()
        .includes('kepala')
    );
    const head = explicitHead || members[0];
    const hasKk =
      typeof head.hasKk === 'boolean'
        ? head.hasKk
        : Boolean(head.kkMasked && head.kkMasked !== '-' && !familyKey.startsWith('missing-'));

    const programSet = new Set<string>();
    const territorySet = new Set<string>();
    let beneficiaryCount = 0;
    let lansiaCount = 0;
    let disabilitasCount = 0;
    let anomalyCount = 0;
    let pendingCount = 0;
    let editedCount = 0;

    for (const m of members) {
      if (m.hasAnyProgram) beneficiaryCount++;
      for (const p of m.activePrograms) {
        programSet.add(p);
      }
      const hasRawUsia = Boolean(m.raw && (m.raw['KATEGORI USIA'] || m.raw['USIA']));
      const memberAge = parseAge(m);
      if (
        hasRawUsia
          ? isLansia(m.raw)
          : (m.kategoriUsia || '').toUpperCase().includes('LANSIA') || memberAge >= 60
      ) {
        lansiaCount++;
      }
      const hasRawDis = Boolean(m.raw && 'DISABILITAS' in m.raw);
      if (
        hasRawDis
          ? isDisabilitas(m.raw)
          : Boolean(
              m.disabilitas &&
                m.disabilitas !== '-' &&
                m.disabilitas.toUpperCase() !== '#N/A' &&
                m.disabilitas.toUpperCase() !== 'TIDAK'
            )
      ) {
        disabilitasCount++;
      }
      if (m.isAnomaly) anomalyCount++;
      if ((m.pendingChangeCount || 0) > 0) pendingCount++;
      if (m.isEdited) editedCount++;
      territorySet.add(`${m.rw}-${m.rt}`);
    }

    const totalFromMap = totalMembersMap?.[familyKey];
    const totalInFamily =
      typeof totalFromMap === 'number' && totalFromMap >= members.length
        ? totalFromMap
        : members.length;

    groups.push({
      familyKey,
      kkMasked: hasKk ? head.kkMasked : '-',
      hasKk,
      headName: head.nama || '-',
      headIsExplicit: Boolean(explicitHead),
      members,
      matchedCount: members.length,
      totalInFamily,
      rw: head.rw || '00',
      rt: head.rt || '00',
      alamat:
        (head.alamat && head.alamat !== '-' ? head.alamat : '') ||
        members.find((m) => m.alamat && m.alamat !== '-')?.alamat ||
        '-',
      desilTw4: pickBestDesil(members, head),
      activeProgramsUnion: Array.from(programSet),
      beneficiaryCount,
      lansiaCount,
      disabilitasCount,
      anomalyCount,
      pendingCount,
      editedCount,
      isMixedTerritory: territorySet.size > 1,
    });
  }

  return sortFamilyGroups(groups);
}

export function sortFamilyGroups(groups: FamilyFolderGroup[]): FamilyFolderGroup[] {
  return [...groups].sort((a, b) => {
    if (a.hasKk !== b.hasKk) return a.hasKk ? -1 : 1;

    const rwA = parseInt(a.rw, 10);
    const rwB = parseInt(b.rw, 10);
    const rwValidA = !isNaN(rwA) && rwA > 0;
    const rwValidB = !isNaN(rwB) && rwB > 0;
    if (rwValidA && rwValidB && rwA !== rwB) return rwA - rwB;
    if (rwValidA !== rwValidB) return rwValidA ? -1 : 1;

    const rtA = parseInt(a.rt, 10);
    const rtB = parseInt(b.rt, 10);
    const rtValidA = !isNaN(rtA) && rtA > 0;
    const rtValidB = !isNaN(rtB) && rtB > 0;
    if (rtValidA && rtValidB && rtA !== rtB) return rtA - rtB;
    if (rtValidA !== rtValidB) return rtValidA ? -1 : 1;

    return a.headName.localeCompare(b.headName, 'id');
  });
}

export function formatRelationLabel(row: ResidentRow): string {
  const hub = (row.hubunganKeluarga ?? row.raw?.['HUBUNGAN KELUARGA'] ?? '').trim();
  if (!hub || hub === '-' || hub.toUpperCase() === '#N/A') return 'Anggota Keluarga';
  if (hub.toLowerCase() === 'istri/suami') {
    const jk = (row.jenisKelamin ?? row.raw?.['JENIS KELAMIN'] ?? '').trim().toLowerCase();
    if (jk.startsWith('l')) return 'Suami';
    if (jk.startsWith('p')) return 'Istri';
    return 'Istri / Suami';
  }
  return hub;
}
