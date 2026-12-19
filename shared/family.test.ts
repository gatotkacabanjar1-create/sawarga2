import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFamilyGroups,
  formatRelationLabel,
  getRelationshipRank,
  normalizeKkValue,
  sortFamilyGroups,
  sortFamilyMembers,
} from './family.ts';
import type { ResidentRow } from './types.ts';

function makeResident(overrides: Partial<ResidentRow> & { id: string; nama: string }): ResidentRow {
  return {
    rowIndex: 1,
    raw: {},
    nikMasked: '320718••••••0001',
    kkMasked: '320718••••••0010',
    familyKey: 'kk-test-1',
    hasKk: true,
    hubunganKeluarga: '',
    noHubunganKeluarga: '',
    usia: '30',
    jenisKelamin: 'Laki-laki',
    alamat: 'JL. MAWAR NO. 1',
    rw: '01',
    rt: '02',
    rwRaw: '1',
    rtRaw: '2',
    isAnomaly: false,
    anomalyReason: '',
    isEdited: false,
    desilTw4: 'DESIL 2',
    kategoriUsia: 'DEWASA (18-59)',
    statusDtsen: 'AKTIF DTSEN (PADAN)',
    disabilitas: '-',
    activePrograms: [],
    hasAnyProgram: false,
    ...overrides,
  };
}

test('normalizeKkValue treats blanks, dashes, N/A, and zeros as empty', () => {
  assert.equal(normalizeKkValue(' 3207 181511220003 '), '3207181511220003');
  assert.equal(normalizeKkValue(''), '');
  assert.equal(normalizeKkValue('-'), '');
  assert.equal(normalizeKkValue('#N/A'), '');
  assert.equal(normalizeKkValue('0000000000000000'), '');
  assert.equal(normalizeKkValue(undefined), '');
});

test('getRelationshipRank orders family roles accurately', () => {
  assert.ok(getRelationshipRank('Kepala Keluarga') < getRelationshipRank('Istri/suami'));
  assert.ok(getRelationshipRank('Istri/suami') < getRelationshipRank('Anak'));
  assert.ok(getRelationshipRank('Anak') < getRelationshipRank('Cucu'));
  assert.ok(getRelationshipRank('Cucu') < getRelationshipRank('Orangtua/mertua'));
  assert.ok(getRelationshipRank('Orangtua/mertua') < getRelationshipRank('Lainnya'));
  assert.ok(getRelationshipRank('Lainnya') < getRelationshipRank(''));
  assert.equal(getRelationshipRank('', '1'), 1);
});

test('sortFamilyMembers orders head first, spouse second, children oldest to youngest', () => {
  const members = [
    makeResident({ id: 'r4', nama: 'BIMA', hubunganKeluarga: 'Anak', usia: '5' }),
    makeResident({ id: 'r2', nama: 'SITI', hubunganKeluarga: 'Istri/suami', usia: '34', jenisKelamin: 'Perempuan' }),
    makeResident({ id: 'r3', nama: 'ANI', hubunganKeluarga: 'Anak', usia: '12', jenisKelamin: 'Perempuan' }),
    makeResident({ id: 'r1', nama: 'BUDI', hubunganKeluarga: 'Kepala Keluarga', usia: '38' }),
  ];

  const sorted = sortFamilyMembers(members);
  assert.deepEqual(
    sorted.map((m) => m.nama),
    ['BUDI', 'SITI', 'ANI', 'BIMA']
  );
});

test('buildFamilyGroups aggregates members, programs, territory flags, and totalInFamily map', () => {
  const rows = [
    makeResident({
      id: 'a1',
      nama: 'SITI',
      familyKey: 'kk-a',
      kkMasked: '320718••••••0001',
      hubunganKeluarga: 'Istri/suami',
      usia: '50',
      rw: '05',
      rt: '02',
      activePrograms: ['PBI-JK', 'Sembako'],
      hasAnyProgram: true,
    }),
    makeResident({
      id: 'a2',
      nama: 'AHMAD',
      familyKey: 'kk-a',
      kkMasked: '320718••••••0001',
      hubunganKeluarga: 'Kepala Keluarga',
      usia: '55',
      rw: '05',
      rt: '02',
      activePrograms: ['PBI-JK', 'PKH'],
      hasAnyProgram: true,
      pendingChangeCount: 1,
    }),
    makeResident({
      id: 'b1',
      nama: 'NENEK ROHAYATI',
      familyKey: 'kk-b',
      kkMasked: '320718••••••0002',
      hubunganKeluarga: '',
      usia: '68',
      kategoriUsia: 'LANSIA (60+)',
      rw: '05',
      rt: '03',
      isAnomaly: false,
      activePrograms: ['Lansia'],
      hasAnyProgram: true,
    }),
    makeResident({
      id: 'c1',
      nama: 'DEDI',
      familyKey: 'kk-c',
      kkMasked: '320718••••••0003',
      hubunganKeluarga: 'Kepala Keluarga',
      usia: '40',
      rw: '05',
      rt: '02',
    }),
    makeResident({
      id: 'c2',
      nama: 'RINA',
      familyKey: 'kk-c',
      kkMasked: '320718••••••0003',
      hubunganKeluarga: 'Istri/suami',
      usia: '36',
      rw: '05',
      rt: '04', // Different RT within same KK -> mixed territory
    }),
  ];

  const groups = buildFamilyGroups(rows, { 'kk-b': 4 });
  assert.equal(groups.length, 3);

  const gA = groups.find((g) => g.familyKey === 'kk-a')!;
  assert.equal(gA.headName, 'AHMAD');
  assert.equal(gA.headIsExplicit, true);
  assert.deepEqual(gA.activeProgramsUnion.sort(), ['PBI-JK', 'PKH', 'Sembako']);
  assert.equal(gA.beneficiaryCount, 2);
  assert.equal(gA.pendingCount, 1);
  assert.equal(gA.isMixedTerritory, false);

  const gB = groups.find((g) => g.familyKey === 'kk-b')!;
  assert.equal(gB.headIsExplicit, false);
  assert.equal(gB.matchedCount, 1);
  assert.equal(gB.totalInFamily, 4);
  assert.equal(gB.lansiaCount, 1);

  const gC = groups.find((g) => g.familyKey === 'kk-c')!;
  assert.equal(gC.isMixedTerritory, true);
});

test('sortFamilyGroups orders by RW, RT, head name, and puts missing KK last', () => {
  const rows = [
    makeResident({ id: 'x1', nama: 'ZAINAL', familyKey: 'missing-x1', hasKk: false, kkMasked: '-', rw: '01', rt: '01' }),
    makeResident({ id: 'r1', nama: 'DADANG', familyKey: 'kk-2', rw: '02', rt: '01' }),
    makeResident({ id: 'r2', nama: 'CECEP', familyKey: 'kk-1b', rw: '01', rt: '02' }),
    makeResident({ id: 'r3', nama: 'ASEP', familyKey: 'kk-1a', rw: '01', rt: '02' }),
    makeResident({ id: 'r4', nama: 'BUDI', familyKey: 'kk-0', rw: '01', rt: '01' }),
  ];

  const sorted = sortFamilyGroups(buildFamilyGroups(rows));
  assert.deepEqual(
    sorted.map((g) => g.headName),
    ['BUDI', 'ASEP', 'CECEP', 'DADANG', 'ZAINAL']
  );
});

test('formatRelationLabel converts Istri/suami using gender cleanly', () => {
  assert.equal(
    formatRelationLabel(makeResident({ id: '1', nama: 'A', hubunganKeluarga: 'Istri/suami', jenisKelamin: 'Perempuan' })),
    'Istri'
  );
  assert.equal(
    formatRelationLabel(makeResident({ id: '2', nama: 'B', hubunganKeluarga: 'Istri/suami', jenisKelamin: 'Laki-laki' })),
    'Suami'
  );
  assert.equal(
    formatRelationLabel(makeResident({ id: '3', nama: 'C', hubunganKeluarga: '' })),
    'Anggota Keluarga'
  );
});
