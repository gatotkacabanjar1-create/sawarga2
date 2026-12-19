export function normalizeTerritoryNum(val: string | undefined): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return '';
  const n = parseInt(trimmed, 10);
  if (isNaN(n)) return trimmed;
  return String(n).padStart(2, '0');
}

export function detectTerritoryAnomaly(rwRaw: string | undefined, rtRaw: string | undefined): {
  isAnomaly: boolean;
  reason: string;
} {
  const rwStr = (rwRaw || '').trim();
  const rtStr = (rtRaw || '').trim();
  const rwNum = parseInt(rwStr, 10);
  const rtNum = parseInt(rtStr, 10);

  const reasons: string[] = [];
  if (!rwStr || isNaN(rwNum) || rwNum === 0) {
    reasons.push('RW 00 / kosong');
  } else if (rwNum < 1 || rwNum > 25) {
    reasons.push(`RW ${String(rwNum).padStart(2, '0')} di luar RW 01–25`);
  }

  if (!rtStr || isNaN(rtNum) || rtNum <= 0) {
    reasons.push('RT kosong / 00');
  }

  return {
    isAnomaly: reasons.length > 0,
    reason: reasons.join(', '),
  };
}

export function maskIdentifier(val: string | undefined): string {
  const s = (val || '').trim();
  if (!s || s === '-') return '-';
  if (s.length <= 8) return '••••' + s.slice(-2);
  return `${s.slice(0, 6)}••••••${s.slice(-4)}`;
}

const EMPTY_MARKERS = new Set([
  '',
  '-',
  '#N/A',
  'N/A',
  'TIDAK ADA',
  'TIDAK ADA ADUAN',
  'SUMBER DATA TIDAK ADA',
  'SEUMBER DATA TIDAK ADA',
  'TIDAK DIREKOMENDASIKAN',
  'GRADUASI MANDIRI',
  'SELESAI',
  'BELUM SALUR',
  'BELUM CAIR',
  'GAGAL SALUR',
]);

export function hasValue(val: string | undefined): boolean {
  const v = (val || '').trim().toUpperCase();
  return !EMPTY_MARKERS.has(v);
}

export function isPbiJkActive(raw: Record<string, string>): boolean {
  const v = (raw['PBI-JK'] || '').trim().toUpperCase();
  return v.includes('AKTIF') || v.includes('YA');
}

export function isPkhActive(raw: Record<string, string>): boolean {
  const julSep = (raw['PKH JUL-SEP 2026'] || '').trim().toUpperCase();
  const oktDes = (raw['PENERIMA : PKH, SEMBAKO OKT-DES 2026'] || '').trim().toUpperCase();
  const klg = (raw['KELUARGA : PKH, SEMBAKO OKT-DES 2026'] || '').trim().toUpperCase();
  return (
    julSep.includes('SALUR') ||
    julSep.includes('PENERIMA') ||
    julSep.includes('KELUARGA') ||
    oktDes.includes('PKH') ||
    klg.includes('PKH') ||
    klg === 'YA'
  );
}

export function isSembakoActive(raw: Record<string, string>): boolean {
  const julSep = (raw['SEMBAKO JUL-SEP 2026'] || '').trim().toUpperCase();
  const oktDes = (raw['PENERIMA : PKH, SEMBAKO OKT-DES 2026'] || '').trim().toUpperCase();
  const klg = (raw['KELUARGA : PKH, SEMBAKO OKT-DES 2026'] || '').trim().toUpperCase();
  return (
    julSep.includes('SALUR') ||
    julSep.includes('PENERIMA') ||
    julSep.includes('KELUARGA') ||
    oktDes.includes('SEMBAKO') ||
    oktDes.includes('BPNT') ||
    klg.includes('SEMBAKO') ||
    klg === 'YA'
  );
}

export function isRastraActive(raw: Record<string, string>): boolean {
  return hasValue(raw['PENGURUS RASTRA 26']) || hasValue(raw['KLG RASTRA 26']);
}

export function isApbd2024Active(raw: Record<string, string>): boolean {
  const v = (raw['APBD 2024'] || '').trim().toUpperCase();
  return v === 'YA' || v === 'SALUR';
}

export function isDbhcht2024Active(raw: Record<string, string>): boolean {
  const v = (raw['DBHCHT 2024'] || '').trim().toUpperCase();
  return v === 'YA' || v === 'SALUR';
}

export function isApbd2025Active(raw: Record<string, string>): boolean {
  const v = (raw['APBD 2025'] || '').trim().toUpperCase();
  return v === 'YA' || v === 'SALUR';
}

export function isDbhcht2025Active(raw: Record<string, string>): boolean {
  const v = (raw['DBHCHT 2025'] || '').trim().toUpperCase();
  return v === 'YA' || v === 'SALUR';
}

export function isApbdAnyActive(raw: Record<string, string>): boolean {
  return isApbd2024Active(raw) || isApbd2025Active(raw);
}

export function isDbhchtAnyActive(raw: Record<string, string>): boolean {
  return isDbhcht2024Active(raw) || isDbhcht2025Active(raw);
}

export function isLansiaApbd26Active(raw: Record<string, string>): boolean {
  return hasValue(raw['LANSIA APBD 26']) || hasValue(raw['LANSIA APBD 26 salur']);
}

export function isLansiaDbhcht26Active(raw: Record<string, string>): boolean {
  return hasValue(raw['LANSIA DBHCHT 26']) || hasValue(raw['LANSIA DBHCHT 26 salur']);
}

export function isLansiaBansosActive(raw: Record<string, string>): boolean {
  return isLansiaApbd26Active(raw) || isLansiaDbhcht26Active(raw);
}

export function isDisDbhcht26Active(raw: Record<string, string>): boolean {
  return hasValue(raw['DIS DBHCHT 26']) || hasValue(raw['DIS DBHCHT 26 salur']);
}

export function isRekomBansos2027(raw: Record<string, string>): boolean {
  const r27 = (raw['CEK REKOMENDASI 2027'] || '').trim().toUpperCase();
  const rKlg = (raw['REKOMENDASI BANSOS KELUARGA/INDIVIDU'] || '').trim().toUpperCase();
  return r27.includes('REKOMENDASI 2027') || (hasValue(rKlg) && rKlg !== 'GRADUASI MANDIRI');
}

export function isRekomProgis2027(raw: Record<string, string>): boolean {
  const v = (raw['CEK FM REKOMENDASI PROGIS'] || '').trim().toUpperCase();
  return v.includes('REKOMENDASI') || v === 'TERVERIFIKASI' || v === 'PROSES USULAN';
}

export function getActivePrograms(raw: Record<string, string>): string[] {
  const list: string[] = [];
  if (isPbiJkActive(raw)) list.push('PBI-JK');
  if (isPkhActive(raw)) list.push('PKH');
  if (isSembakoActive(raw)) list.push('Sembako');
  if (isRastraActive(raw)) list.push('Rastra');
  if (isApbdAnyActive(raw)) list.push('APBD');
  if (isDbhchtAnyActive(raw)) list.push('DBHCHT');
  if (isLansiaBansosActive(raw)) list.push('Lansia');
  if (isDisDbhcht26Active(raw)) list.push('Disabilitas');
  return list;
}

export function matchesProgramFilter(raw: Record<string, string>, program: string): boolean {
  if (!program || program === 'ALL') return true;
  switch (program) {
    case 'PBI-JK':
      return isPbiJkActive(raw);
    case 'PKH':
      return isPkhActive(raw);
    case 'SEMBAKO':
      return isSembakoActive(raw);
    case 'RASTRA':
      return isRastraActive(raw);
    case 'APBD':
      return isApbdAnyActive(raw);
    case 'DBHCHT':
      return isDbhchtAnyActive(raw);
    case 'LANSIA_BANSOS':
      return isLansiaBansosActive(raw);
    case 'DIS_DBHCHT':
      return isDisDbhcht26Active(raw);
    case 'REKOM_BANSOS_2027':
      return isRekomBansos2027(raw);
    case 'REKOM_PROGIS_2027':
      return isRekomProgis2027(raw);
    case 'BELUM_TERIMA':
      return getActivePrograms(raw).length === 0;
    default: {
      // Dynamic column fallback if user uploaded a custom CSV
      return hasValue(raw[program]);
    }
  }
}

export function matchesYearFilter(raw: Record<string, string>, year: string): boolean {
  if (!year || year === 'ALL') return true;
  return getProgramsForYear(raw, year as '2024' | '2025' | '2026' | '2027').length > 0;
}

export function getProgramsForYear(
  raw: Record<string, string>,
  year: '2024' | '2025' | '2026' | '2027' | 'ALL'
): string[] {
  if (year === '2024') {
    const progs: string[] = [];
    if (isApbd2024Active(raw)) progs.push('APBD 2024');
    if (isDbhcht2024Active(raw)) progs.push('DBHCHT 2024');
    return progs;
  }
  if (year === '2025') {
    const progs: string[] = [];
    if (isApbd2025Active(raw)) progs.push('APBD 2025');
    if (isDbhcht2025Active(raw)) progs.push('DBHCHT 2025');
    if ((raw['PKH JUL-SEP 2026'] || '').includes('2025')) progs.push('PKH Okt–Des 2025');
    if ((raw['SEMBAKO JUL-SEP 2026'] || '').includes('2025')) progs.push('Sembako Okt–Des 2025');
    return progs;
  }
  if (year === '2026') {
    const progs: string[] = [];
    if (isPbiJkActive(raw)) progs.push('PBI-JK');
    if (isPkhActive(raw)) progs.push('PKH');
    if (isSembakoActive(raw)) progs.push('Sembako');
    if (isRastraActive(raw)) progs.push('Rastra');
    if (isLansiaBansosActive(raw)) progs.push('Lansia 2026');
    if (isDisDbhcht26Active(raw)) progs.push('Disabilitas 2026');
    return progs;
  }
  if (year === '2027') {
    const progs: string[] = [];
    if (isRekomBansos2027(raw)) progs.push('Rekom Bansos 2027');
    if (isRekomProgis2027(raw)) progs.push('Rekom Progis 2027');
    return progs;
  }
  // ALL: Lintas Tahun (2024–2027) shows active years per resident so year-over-year overlap is never double-counted
  const years: string[] = [];
  if (getProgramsForYear(raw, '2024').length > 0) years.push('Tahun 2024');
  if (getProgramsForYear(raw, '2025').length > 0) years.push('Tahun 2025');
  if (getProgramsForYear(raw, '2026').length > 0) years.push('Tahun 2026');
  if (getProgramsForYear(raw, '2027').length > 0) years.push('Rekom 2027');
  return years;
}

export function getDesilNumber(raw: Record<string, string>): number | null {
  const val = (raw['DESIL TW 4'] || raw['DESIL TW 3.1'] || raw['DESIL TW II'] || '').trim().toUpperCase();
  const m = val.match(/(\d+)/);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  return isNaN(n) ? null : n;
}

export function isBelumAdaDesil(raw: Record<string, string>): boolean {
  const val = (raw['DESIL TW 4'] || '').trim().toUpperCase();
  return !val || val === '-' || val === '#N/A' || val.includes('BELUM ADA DESIL');
}

export function isLansia(raw: Record<string, string>): boolean {
  const kat = (raw['KATEGORI USIA'] || '').toUpperCase();
  if (kat.includes('LANSIA')) return true;
  const usia = parseInt((raw['USIA'] || '').trim(), 10);
  return !isNaN(usia) && usia >= 60;
}

export function isDewasa(raw: Record<string, string>): boolean {
  const kat = (raw['KATEGORI USIA'] || '').toUpperCase();
  if (kat.includes('DEWASA')) return true;
  const usia = parseInt((raw['USIA'] || '').trim(), 10);
  return !isNaN(usia) && usia >= 18 && usia < 60;
}

export function isAnakBalita(raw: Record<string, string>): boolean {
  const kat = (raw['KATEGORI USIA'] || '').toUpperCase();
  if (kat.includes('ANAK') || kat.includes('BALITA')) return true;
  const usia = parseInt((raw['USIA'] || '').trim(), 10);
  return !isNaN(usia) && usia < 18;
}

export function isDisabilitas(raw: Record<string, string>): boolean {
  const d = (raw['DISABILITAS'] || '').trim().toUpperCase();
  return d !== '' && d !== '-' && d !== '#N/A' && d !== 'TIDAK';
}

export function isDtsenNonAktif(raw: Record<string, string>): boolean {
  const s = (raw['STATUS DTSEN'] || '').trim().toUpperCase();
  return s.includes('NON AKTIF') || s.includes('MENINGGAL') || s.includes('TIDAK DITEMUKAN');
}

export function isRentanKesehatan(raw: Record<string, string>): boolean {
  return isLansia(raw) || isDisabilitas(raw) || isDtsenNonAktif(raw) || hasValue(raw['CEK ADUAN LAYANAN KE DINSOS']);
}

export function matchesConditionFilter(raw: Record<string, string>, condition: string): boolean {
  if (!condition || condition === 'ALL') return true;
  const desilNum = getDesilNumber(raw);
  switch (condition) {
    case 'DESIL_1_2':
      return desilNum !== null && desilNum >= 1 && desilNum <= 2;
    case 'DESIL_3_4':
      return desilNum !== null && desilNum >= 3 && desilNum <= 4;
    case 'DESIL_5_10':
      return desilNum !== null && desilNum >= 5 && desilNum <= 10;
    case 'BELUM_DESIL':
      return isBelumAdaDesil(raw);
    case 'LANSIA':
      return isLansia(raw);
    case 'DEWASA':
      return isDewasa(raw);
    case 'ANAK_BALITA':
      return isAnakBalita(raw);
    case 'DISABILITAS':
      return isDisabilitas(raw);
    case 'DTSEN_NONAKTIF':
      return isDtsenNonAktif(raw);
    case 'RENTAN_KESEHATAN':
      return isRentanKesehatan(raw);
    default:
      return true;
  }
}

export const IDENTITAS_COLUMNS = new Set([
  'NAMA',
  'NIK',
  'KK',
  'ALAMAT',
  'RW',
  'RT',
  'KECAMATAN',
  'DESA_KELURAHAN',
  'JENIS KELAMIN',
  'TANGGAL LAHIR',
  'TEMPAT LAHIR',
  'STATUS PERKAWINAN',
  'HUBUNGAN KELUARGA',
  'NO HUBUNGAN KELUARGA',
  'KEBERADAAN ANGGOTA KELUARGA',
  'CEK NIK',
  'USIA',
  'KATEGORI USIA',
]);

export const DESIL_KONDISI_COLUMNS = new Set([
  'DESIL TW II',
  'DESIL TW 3.1',
  'DESIL TW 4',
  'STATUS DTSEN',
  'DISABILITAS',
  'KETERANGAN DISABILITAS',
  'CEK ADUAN LAYANAN KE DINSOS',
]);

export function getColumnSection(header: string): 'identitas' | 'desil' | 'bantuan' {
  const h = header.trim();
  if (IDENTITAS_COLUMNS.has(h)) return 'identitas';
  if (DESIL_KONDISI_COLUMNS.has(h)) return 'desil';
  return 'bantuan';
}

export const FOURTEEN_PROGRAMS: Array<{ key: string; name: string; year: string; check: (r: Record<string, string>) => boolean }> = [
  { key: 'PBI-JK', name: 'PBI-JK (JKN)', year: '2026', check: isPbiJkActive },
  { key: 'PKH_JS', name: 'PKH Jul–Sep 2026', year: '2026', check: (r) => hasValue(r['PKH JUL-SEP 2026']) },
  { key: 'SEMBAKO_JS', name: 'Sembako Jul–Sep 2026', year: '2026', check: (r) => hasValue(r['SEMBAKO JUL-SEP 2026']) },
  { key: 'PKH_SEMBAKO_OD', name: 'PKH / BPNT Okt–Des 2026', year: '2026', check: (r) => hasValue(r['PENERIMA : PKH, SEMBAKO OKT-DES 2026']) || hasValue(r['KELUARGA : PKH, SEMBAKO OKT-DES 2026']) },
  { key: 'RASTRA_PENGURUS', name: 'Pengurus Rastra 2026', year: '2026', check: (r) => hasValue(r['PENGURUS RASTRA 26']) },
  { key: 'RASTRA_KLG', name: 'Keluarga Rastra 2026', year: '2026', check: (r) => hasValue(r['KLG RASTRA 26']) },
  { key: 'APBD_2024', name: 'Bantuan APBD 2024', year: '2024', check: isApbd2024Active },
  { key: 'DBHCHT_2024', name: 'Bantuan DBHCHT 2024', year: '2024', check: isDbhcht2024Active },
  { key: 'APBD_2025', name: 'Bantuan APBD 2025', year: '2025', check: isApbd2025Active },
  { key: 'DBHCHT_2025', name: 'Bantuan DBHCHT 2025', year: '2025', check: isDbhcht2025Active },
  { key: 'LANSIA_APBD_26', name: 'Lansia APBD 2026', year: '2026', check: isLansiaApbd26Active },
  { key: 'LANSIA_DBHCHT_26', name: 'Lansia DBHCHT 2026', year: '2026', check: isLansiaDbhcht26Active },
  { key: 'DIS_DBHCHT_26', name: 'Disabilitas DBHCHT 2026', year: '2026', check: isDisDbhcht26Active },
  { key: 'REKOM_2027', name: 'Rekomendasi Bansos 2027', year: '2027', check: (r) => isRekomBansos2027(r) || isRekomProgis2027(r) },
];
