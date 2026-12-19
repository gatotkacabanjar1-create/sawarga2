import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpDown,
  BarChart3,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Filter,
  FolderArchive,
  Layers,
  MousePointerClick,
  RotateCcw,
} from 'lucide-react';
import { fetchRekapBansos, fetchStatsSummary } from '../lib/api';
import { getThemeConfig, type ThemeId } from '../lib/theme';
import type {
  ChartTerritoryPoint,
  RekapBansosResponse,
  RekapFilterParams,
  ResidentFilterParams,
  StatsSummaryResponse,
  UserRole,
} from '../../shared/types';

interface RekapitulasiViewProps {
  role: UserRole;
  userRw: string;
  userRt: string;
  themeId: ThemeId;
  onNavigateToData: (filters: Partial<ResidentFilterParams>, label: string) => void;
  onSelectResident: (residentId: string) => void;
  onExportRekap: (
    scope: 'rt' | 'rw' | 'kelurahan',
    rw?: string,
    rt?: string,
    extraFilters?: RekapFilterParams
  ) => void;
  onExportFiltered: (overrideFilters?: RekapFilterParams) => void;
  onExportRwBundle: (options?: {
    rw?: string;
    rt?: string;
    bundleMode?: 'rekap' | 'data';
    extraFilters?: RekapFilterParams;
  }) => void;
  onExportIrisan: (year: '2024' | '2025' | '2026' | '2027' | 'ALL') => void;
  exporting?: boolean;
}

type ChartMode = 'TOTAL_VS_AKTIF' | 'PER_PROGRAM' | 'REKOM_VS_DESIL12';
type SortMode = 'CODE' | 'TOP_RECIPIENTS';

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string; payload: ChartTerritoryPoint }>;
}

const CustomChartTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  return (
    <div className="bg-app-surface border border-app-border rounded-lg p-3 shadow-lg text-xs min-w-[225px]">
      <div className="font-bold text-app-primary">{point.label}</div>
      {point.officialName && (
        <div className="text-app-muted text-[11px] mb-1.5">Ketua: {point.officialName}</div>
      )}
      <div className="pb-1.5 mb-1.5 border-b border-app-border-soft flex items-center justify-between">
        <span className="text-app-muted">Cakupan Bantuan</span>
        <span className="font-mono font-bold text-[#1B7A43] tabular-nums">
          {point.cakupanPersen}% ({point.penerimaAktif.toLocaleString('id-ID')} /{' '}
          {point.totalWarga.toLocaleString('id-ID')})
        </span>
      </div>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="text-app-text flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs inline-block"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-app-text tabular-nums">
              {Number(entry.value).toLocaleString('id-ID')}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-2 pt-1.5 border-t border-app-border-soft text-[11px] font-semibold text-app-primary">
        Klik batang grafik untuk membuka daftar warganya &rarr;
      </div>
    </div>
  );
};

interface ProgramChartItem {
  key: string;
  name: string;
  shortName: string;
  year: string;
  count: number;
}

interface ProgramTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; payload: ProgramChartItem }>;
}

const CustomProgramTooltip: React.FC<ProgramTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-app-surface border border-app-border rounded-lg p-3 shadow-lg text-xs min-w-[205px]">
      <div className="font-bold text-app-primary">{item.name}</div>
      <div className="text-app-muted text-[11px] mb-1.5">Tahun Program: {item.year}</div>
      <div className="flex items-center justify-between gap-4 pb-1.5 border-b border-app-border-soft">
        <span className="text-app-text">Jumlah Penerima</span>
        <span className="font-mono font-bold text-app-primary tabular-nums">
          {item.count.toLocaleString('id-ID')} warga
        </span>
      </div>
      <div className="mt-1.5 text-[11px] font-semibold text-app-primary">
        Klik batang untuk lihat daftar penerimanya &rarr;
      </div>
    </div>
  );
};

function mapProgramKeyToFilter(key: string): Partial<ResidentFilterParams> {
  switch (key) {
    case 'PBI-JK':
      return { program: 'PBI-JK' };
    case 'PKH_JS':
    case 'PKH_SEMBAKO_OD':
      return { program: 'PKH' };
    case 'SEMBAKO_JS':
      return { program: 'SEMBAKO' };
    case 'RASTRA_PENGURUS':
    case 'RASTRA_KLG':
      return { program: 'RASTRA' };
    case 'APBD_2024':
      return { program: 'APBD', year: '2024' };
    case 'APBD_2025':
      return { program: 'APBD', year: '2025' };
    case 'DBHCHT_2024':
      return { program: 'DBHCHT', year: '2024' };
    case 'DBHCHT_2025':
      return { program: 'DBHCHT', year: '2025' };
    case 'LANSIA_APBD_26':
    case 'LANSIA_DBHCHT_26':
      return { program: 'LANSIA_BANSOS' };
    case 'DIS_DBHCHT_26':
      return { program: 'DIS_DBHCHT' };
    case 'REKOM_2027':
      return { program: 'REKOM_BANSOS_2027' };
    default:
      return {};
  }
}

export const RekapitulasiView: React.FC<RekapitulasiViewProps> = ({
  role,
  userRw,
  userRt,
  themeId,
  onNavigateToData,
  onSelectResident,
  onExportRekap,
  onExportFiltered,
  onExportRwBundle,
  onExportIrisan,
  exporting,
}) => {
  const activeTheme = useMemo(() => getThemeConfig(themeId), [themeId]);

  const [data, setData] = useState<StatsSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [chartMode, setChartMode] = useState<ChartMode>('TOTAL_VS_AKTIF');
  const [sortMode, setSortMode] = useState<SortMode>('CODE');
  const [includeAnomalies, setIncludeAnomalies] = useState(false);
  const [showIrisanPanel, setShowIrisanPanel] = useState(false);
  const [selectedIrisanYear, setSelectedIrisanYear] = useState<'2026' | '2025' | '2024' | '2027' | 'ALL'>('2026');

  // Live Rekap Penerima Bansos & Menu Download Admin State
  const initialRekapScope: 'rt' | 'rw' | 'kelurahan' =
    role === 'ADMIN' ? 'kelurahan' : role === 'RW' ? 'rw' : 'rt';
  const [rekapScope, setRekapScope] = useState<'rt' | 'rw' | 'kelurahan'>(initialRekapScope);
  const [rekapRw, setRekapRw] = useState<string>(role === 'ADMIN' ? '01' : userRw);
  const [rekapRt, setRekapRt] = useState<string>(role === 'RT' ? userRt : '01');
  const [rekapData, setRekapData] = useState<RekapBansosResponse | null>(null);
  const [rekapLoading, setRekapLoading] = useState(true);

  const [dlYear, setDlYear] = useState<string>('ALL');
  const [dlProgram, setDlProgram] = useState<string>('ALL');
  const [dlCondition, setDlCondition] = useState<string>('ALL');
  const [dlAnomalyOnly, setDlAnomalyOnly] = useState<boolean>(false);
  const [dlQuery, setDlQuery] = useState<string>('');
  const [bundleRw, setBundleRw] = useState<string>(role === 'ADMIN' ? 'ALL' : userRw);
  const [bundleMode, setBundleMode] = useState<'rekap' | 'data'>('rekap');

  const activeRekapFilters = useMemo<RekapFilterParams>(
    () => ({
      year: dlYear,
      program: dlProgram,
      condition: dlCondition,
      anomalyOnly: dlAnomalyOnly,
      q: dlQuery,
      rw: rekapScope === 'kelurahan' ? 'ALL' : rekapRw,
      rt: rekapScope === 'rt' ? rekapRt : 'ALL',
    }),
    [dlYear, dlProgram, dlCondition, dlAnomalyOnly, dlQuery, rekapScope, rekapRw, rekapRt]
  );

  useEffect(() => {
    setLoading(true);
    setError('');
    fetchStatsSummary()
      .then((res) => setData(res))
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat rekapitulasi.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setRekapLoading(true);
    const timer = setTimeout(() => {
      fetchRekapBansos(rekapScope, rekapRw, rekapRt, activeRekapFilters)
        .then((res) => {
          setRekapData(res);
        })
        .catch(() => {
          // ignore silent
        })
        .finally(() => setRekapLoading(false));
    }, 150);
    return () => clearTimeout(timer);
  }, [rekapScope, rekapRw, rekapRt, activeRekapFilters]);

  const hasAnomaliesInChart = useMemo(
    () => Boolean(data?.chartData.some((d) => d.isAnomaly && d.totalWarga > 0)),
    [data]
  );

  const visibleChartData = useMemo(() => {
    if (!data) return [];
    const filtered = includeAnomalies
      ? data.chartData
      : data.chartData.filter((d) => !d.isAnomaly);

    const copy = [...filtered];
    if (sortMode === 'TOP_RECIPIENTS') {
      copy.sort((a, b) => b.penerimaAktif - a.penerimaAktif);
    }
    return copy;
  }, [data, includeAnomalies, sortMode]);

  const programChartData = useMemo<ProgramChartItem[]>(() => {
    if (!data) return [];
    return data.programCoverage.map((p) => ({
      key: p.key,
      name: p.name,
      shortName: p.name
        .replace('Bantuan ', '')
        .replace('Rekomendasi ', 'Rekom ')
        .replace(' (JKN)', ''),
      year: p.year,
      count: p.count,
    }));
  }, [data]);

  function resolveTerritoryFilters(point: ChartTerritoryPoint): Partial<ResidentFilterParams> {
    if (role === 'ADMIN') {
      const rw = point.code.replace(/^RW\s+/i, '').trim();
      if (!rw) return { anomalyOnly: true };
      return point.isAnomaly ? { rw, anomalyOnly: true } : { rw };
    }
    if (role === 'RW') {
      const rt = point.code.replace(/^RT\s+/i, '').trim();
      return {
        rw: userRw,
        ...(rt ? { rt } : { anomalyOnly: true }),
      };
    }
    // RT scope segments
    if (point.code === 'ALL_RT') {
      return { rw: userRw, rt: userRt };
    }
    return { rw: userRw, rt: userRt, condition: point.code };
  }

  function handleChartBarClick(
    barEventData: unknown,
    extraPatch: Partial<ResidentFilterParams>,
    seriesName: string
  ) {
    const point =
      (barEventData as { payload?: ChartTerritoryPoint })?.payload ||
      (barEventData as ChartTerritoryPoint);
    if (!point || !point.code) return;
    const baseTerritory = resolveTerritoryFilters(point);
    const merged: Partial<ResidentFilterParams> = {
      ...baseTerritory,
      ...extraPatch,
    };
    onNavigateToData(merged, `${point.label} — ${seriesName}`);
  }

  function handleProgramChartBarClick(barEventData: unknown) {
    const item =
      (barEventData as { payload?: ProgramChartItem })?.payload ||
      (barEventData as ProgramChartItem);
    if (!item || !item.key) return;
    const patch = mapProgramKeyToFilter(item.key);
    onNavigateToData(patch, `Program ${item.name}`);
  }

  function handleSummaryRowJump(rowKode: string, rowName: string) {
    const rwMatch = rowKode.match(/RW\s*(\d{2})/i);
    const rtMatch = rowKode.match(/RT\s*(\d{2})/i);
    const patch: Partial<ResidentFilterParams> = {
      year: dlYear,
      program: dlProgram,
      condition: dlCondition,
      anomalyOnly: dlAnomalyOnly,
      q: dlQuery,
    };
    if (rwMatch) {
      patch.rw = rwMatch[1];
    } else if (role !== 'ADMIN') {
      patch.rw = userRw;
    } else if (rekapScope !== 'kelurahan') {
      patch.rw = rekapRw;
    }
    if (rtMatch) {
      patch.rt = rtMatch[1];
    } else if (role === 'RT') {
      patch.rt = userRt;
    }
    onNavigateToData(patch, `Rekap ${rowName}`);
  }

  function handleUsiaClick(name: string) {
    const upper = name.toUpperCase();
    const condition = upper.includes('LANSIA')
      ? 'LANSIA'
      : upper.includes('DEWASA')
      ? 'DEWASA'
      : upper.includes('ANAK') || upper.includes('BALITA')
      ? 'ANAK_BALITA'
      : 'ALL';
    onNavigateToData({ condition }, `Kategori Usia: ${name}`);
  }

  function handleDesilClick(name: string) {
    const m = name.match(/(\d+)/);
    let condition = 'BELUM_DESIL';
    if (m) {
      const n = parseInt(m[1], 10);
      if (n <= 2) condition = 'DESIL_1_2';
      else if (n <= 4) condition = 'DESIL_3_4';
      else condition = 'DESIL_5_10';
    }
    onNavigateToData({ condition }, `Desil TW 4: ${name}`);
  }

  if (loading) {
    return (
      <div className="bg-app-surface border border-app-border rounded-xl p-12 text-center text-sm text-app-muted">
        Menghitung rekapitulasi statistik wilayah...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-6 text-sm text-[#991B1B]">
        {error || 'Data rekapitulasi tidak tersedia.'}
      </div>
    );
  }

  const fmt = (n: number) => n.toLocaleString('id-ID');

  return (
    <div className="space-y-6">
      {/* Header & Menu Download Rekap Bansos + Tombol Irisan Bansos */}
      <div className="bg-app-surface border border-app-border rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-app-primary">
            Rekapitulasi Kependudukan &amp; Penerima Bansos
          </h2>
          <p className="text-xs text-app-muted mt-0.5">{data.scopeLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowIrisanPanel((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showIrisanPanel
                ? 'bg-app-primary text-white border-app-primary'
                : 'bg-app-canvas text-app-primary hover:bg-app-hover border-app-border'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {showIrisanPanel ? 'Tutup Irisan Bansos' : 'Tampilkan Irisan Bansos'}
          </button>

          <span className="text-xs font-semibold text-app-muted ml-1">Menu Download:</span>
          <button
            type="button"
            onClick={() =>
              onExportRekap(
                'rt',
                rekapData?.selectedRw || rekapRw,
                rekapData?.selectedRt || rekapRt
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1B7A43] bg-[#ECF9F1] hover:bg-[#DFF3E7] border border-[#BCE3CA] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {role === 'RT'
              ? `Download Rekap Bansos RT ${userRt}`
              : `Download Rekap Bansos RT ${rekapData?.selectedRt || rekapRt}`}
          </button>

          {(role === 'RW' || role === 'ADMIN') && (
            <button
              type="button"
              onClick={() => onExportRekap('rw', rekapData?.selectedRw || rekapRw)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {role === 'RW'
                ? `Download Rekap Bansos RW ${userRw}`
                : `Download Rekap Bansos RW ${rekapData?.selectedRw || rekapRw}`}
            </button>
          )}

          {role === 'ADMIN' && (
            <button
              type="button"
              onClick={() => onExportRekap('kelurahan')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#8C5B14] bg-[#FBF6EA] hover:bg-[#F5ECD7] border border-[#E8D2A3] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download Rekap Satu Kelurahan
            </button>
          )}
        </div>
      </div>

      {/* 4 Summary Cards (Interactive Links to Resident Data) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigateToData({}, 'Seluruh Warga Wilayah')}
          className="text-left bg-app-surface hover:bg-app-alt border border-app-border rounded-xl p-4 transition-colors cursor-pointer"
        >
          <div className="text-xs font-medium text-app-muted flex items-center justify-between">
            <span>Total Warga Wilayah</span>
            <ExternalLink className="w-3.5 h-3.5 text-app-muted" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-app-primary mt-1">
            {fmt(data.kpi.totalWarga)}
          </div>
          <div className="text-xs text-app-muted mt-1 font-mono tabular-nums">
            {fmt(data.kpi.totalKk)} Kepala Keluarga
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onNavigateToData({ program: 'ALL' }, 'Penerima Bantuan Aktif (Semua Program)')
          }
          className="text-left bg-app-surface hover:bg-app-alt border border-app-border rounded-xl p-4 transition-colors cursor-pointer"
        >
          <div className="text-xs font-medium text-app-muted flex items-center justify-between">
            <span>Penerima Bantuan Aktif</span>
            <ExternalLink className="w-3.5 h-3.5 text-app-muted" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#1B7A43] mt-1">
            {fmt(data.kpi.penerimaBantuan)}
          </div>
          <div className="text-xs text-[#1B7A43] mt-1 font-mono tabular-nums">
            Cakupan {data.kpi.cakupanBantuanPersen}% dari total warga
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateToData({ anomalyOnly: true }, 'Anomali Kode Wilayah')}
          className="text-left bg-app-surface hover:bg-app-alt border border-app-border rounded-xl p-4 transition-colors cursor-pointer"
        >
          <div className="text-xs font-medium text-app-muted flex items-center justify-between">
            <span>Anomali Kode Wilayah</span>
            <ExternalLink className="w-3.5 h-3.5 text-app-muted" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#A93232] mt-1">
            {fmt(data.kpi.anomaliCount)}
          </div>
          <div className="text-xs text-app-muted mt-1">
            RW 00 / RT kosong / di luar RW 01–25
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateToData({ program: 'PBI-JK' }, 'Penerima PBI-JK Aktif')}
          className="text-left bg-app-surface hover:bg-app-alt border border-app-border rounded-xl p-4 transition-colors cursor-pointer"
        >
          <div className="text-xs font-medium text-app-muted flex items-center justify-between">
            <span>PBI-JK Aktif</span>
            <ExternalLink className="w-3.5 h-3.5 text-app-muted" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-app-primary mt-1">
            {fmt(data.pbiJkAktif)}
          </div>
          <div className="text-xs text-app-muted mt-1">
            Klik untuk lihat daftar peserta JKN PBI
          </div>
        </button>
      </div>

      {/* Analisis Irisan Program Per Tahun (Hanya Ditampilkan Saat Diminta Dengan Tekan Tombol) */}
      {showIrisanPanel && (() => {
        const activeReport =
          data.yearlyIntersections.find((r) => r.year === selectedIrisanYear) ||
          data.yearlyIntersections[0];
        if (!activeReport) return null;

        return (
          <div className="bg-app-surface border border-app-border rounded-xl p-5 space-y-4 shadow-2xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-app-border-soft">
              <div>
                <h3 className="text-base font-bold text-app-primary flex items-center gap-2">
                  <Layers className="w-4 h-4" />
                  Analisis Irisan Program Per Tahun (Tanpa Hitung Ganda)
                </h3>
                <p className="text-xs text-app-muted mt-0.5">
                  Setiap warga dikelompokkan ke dalam tepat satu kombinasi program per tahun sehingga penjumlahan seluruh baris menghasilkan jumlah penerima unik yang bersih tanpa hitung ganda.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-app-alt border border-app-border rounded-lg overflow-x-auto">
                  {data.yearlyIntersections.map((rep) => (
                    <button
                      key={rep.year}
                      type="button"
                      onClick={() => setSelectedIrisanYear(rep.year)}
                      className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedIrisanYear === rep.year
                          ? 'bg-app-primary text-white'
                          : 'text-app-muted hover:text-app-primary'
                      }`}
                    >
                      {rep.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onExportIrisan(activeReport.year)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Irisan {activeReport.label}
                </button>
              </div>
            </div>

            {/* Yearly Quick Deduplicated Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {data.yearlyIntersections.map((rep) => (
                <button
                  key={rep.year}
                  type="button"
                  onClick={() => setSelectedIrisanYear(rep.year)}
                  className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    selectedIrisanYear === rep.year
                      ? 'bg-app-alt border-app-primary'
                      : 'bg-app-surface border-app-border-soft hover:border-app-border'
                  }`}
                >
                  <div className="text-[11px] font-semibold text-app-muted">{rep.label}</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-app-primary mt-0.5">
                    {fmt(rep.penerimaUnik)}{' '}
                    <span className="text-[11px] font-normal text-app-muted">warga unik</span>
                  </div>
                  <div className="text-[11px] text-[#1B7A43] font-mono tabular-nums mt-0.5">
                    {fmt(rep.penerimaGanda)} warga irisan (&gt;1)
                  </div>
                </button>
              ))}
            </div>

            {/* 4 Key Comparison Metrics for Selected Year */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 bg-[#ECF9F1] border border-[#BCE3CA] rounded-lg">
                <div className="text-xs font-semibold text-[#1B7A43]">
                  Penerima Unik (Tanpa Hitung Ganda)
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-[#1B7A43] mt-1">
                  {fmt(activeReport.penerimaUnik)} warga
                </div>
                <div className="text-[11px] text-[#286843] font-mono tabular-nums mt-0.5">
                  Dari {fmt(activeReport.kkUnik)} KK unik
                </div>
              </div>

              <div className="p-3.5 bg-app-input border border-app-border rounded-lg">
                <div className="text-xs font-semibold text-app-muted">
                  Total Kepesertaan Program (Kotor)
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-app-primary mt-1">
                  {fmt(activeReport.totalKepesertaanKotor)} kepesertaan
                </div>
                <div className="text-[11px] text-app-muted mt-0.5">
                  Jika tiap program dijumlahkan terpisah
                </div>
              </div>

              <div className="p-3.5 bg-[#FBF6EA] border border-[#E8D2A3] rounded-lg">
                <div className="text-xs font-semibold text-[#8C5B14]">
                  Penerima Irisan (&ge; 2 Program)
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-[#7A4300] mt-1">
                  {fmt(activeReport.penerimaGanda)} warga
                </div>
                <div className="text-[11px] text-[#8C5B14] font-mono tabular-nums mt-0.5">
                  {fmt(activeReport.penerimaTunggal)} warga terima 1 program saja
                </div>
              </div>

              <div className="p-3.5 bg-[#FDF2F2] border border-[#F2C6C6] rounded-lg">
                <div className="text-xs font-semibold text-[#A93232]">
                  Potensi Hitung Ganda Dihindari
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-[#A93232] mt-1">
                  {fmt(activeReport.selisihDuplikasi)} entri ganda
                </div>
                <div className="text-[11px] text-[#9B3B3B] mt-0.5">
                  Selisih kepesertaan kotor vs warga unik
                </div>
              </div>
            </div>

            {/* Disjoint Intersection Combination Table */}
            <div className="overflow-x-auto border border-app-border rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-app-alt border-b border-app-border text-[11px] font-semibold text-app-muted uppercase">
                    <th className="py-2.5 px-3 w-12">No</th>
                    <th className="py-2.5 px-3">Kombinasi Irisan Program ({activeReport.label})</th>
                    <th className="py-2.5 px-3 text-right">Jml Program</th>
                    <th className="py-2.5 px-3 text-right">Warga Unik (Tanpa Ganda)</th>
                    <th className="py-2.5 px-3 text-right">KK Unik</th>
                    <th className="py-2.5 px-3 text-right">Porsi dari Penerima Unik</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-app-border-soft">
                  {activeReport.buckets.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-app-muted">
                        Belum ada penerima bantuan yang tercatat untuk {activeReport.label} di wilayah ini.
                      </td>
                    </tr>
                  ) : (
                    <>
                      {activeReport.buckets.map((bucket, idx) => (
                        <tr key={bucket.kombinasi} className="hover:bg-app-hover/50">
                          <td className="py-2 px-3 font-mono tabular-nums text-app-muted">
                            {idx + 1}
                          </td>
                          <td className="py-2 px-3 font-semibold text-app-text">
                            {bucket.kombinasi}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-app-muted">
                            {bucket.jumlahProgram}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-app-primary">
                            {fmt(bucket.jumlahWarga)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-app-muted">
                            {fmt(bucket.jumlahKk)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-[#1B7A43]">
                            {bucket.persenDariUnik}%
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-app-canvas font-bold text-app-primary border-t-2 border-app-border">
                        <td className="py-2.5 px-3" colSpan={3}>
                          TOTAL PENERIMA UNIK ({activeReport.label.toUpperCase()} — TANPA HITUNG GANDA)
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {fmt(activeReport.penerimaUnik)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {fmt(activeReport.kkUnik)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#1B7A43]">
                          100%
                        </td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* Interactive Recharts Section 1: Grafik Perbandingan Penerima Bantuan Antar Wilayah */}
      <div className="bg-app-surface border border-app-border rounded-xl p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-app-border-soft">
          <div>
            <h3 className="text-base font-bold text-app-text flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-app-primary" />
              Grafik Penerima Bansos — {data.chartModeLabel}
            </h3>
            <p className="text-xs text-app-muted mt-0.5 flex items-center gap-1.5">
              <MousePointerClick className="w-3.5 h-3.5 text-app-primary shrink-0" />
              Klik batang grafik mana saja untuk langsung membuka daftar warga terkait pada menu Data Penduduk.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Switcher */}
            <div className="flex items-center gap-1 p-1 bg-app-alt border border-app-border rounded-lg">
              {(
                [
                  { id: 'TOTAL_VS_AKTIF', label: 'Total vs Aktif' },
                  { id: 'PER_PROGRAM', label: 'Rincian Program' },
                  { id: 'REKOM_VS_DESIL12', label: 'Rekom 2027 vs Desil 1–2' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setChartMode(m.id)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chartMode === m.id
                      ? 'bg-app-primary text-white'
                      : 'text-app-muted hover:text-app-primary'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setSortMode((prev) => (prev === 'CODE' ? 'TOP_RECIPIENTS' : 'CODE'))
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              {sortMode === 'CODE' ? 'Urut: Kode Wilayah' : 'Urut: Penerima Terbanyak'}
            </button>

            {hasAnomaliesInChart && (
              <button
                type="button"
                onClick={() => setIncludeAnomalies((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  includeAnomalies
                    ? 'bg-[#FDF2F2] text-[#A93232] border-[#F2C6C6]'
                    : 'bg-app-alt text-app-muted border-app-border'
                }`}
              >
                {includeAnomalies ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    Sembunyikan Anomali
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    Sertakan Anomali
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Recharts Container */}
        <div className="w-full h-[360px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={visibleChartData} margin={{ top: 10, right: 16, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D6E2EE" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#4A6583' }}
                axisLine={{ stroke: '#C7DBF0' }}
                tickLine={false}
                interval={0}
                angle={visibleChartData.length > 10 ? -35 : 0}
                textAnchor={visibleChartData.length > 10 ? 'end' : 'middle'}
                height={visibleChartData.length > 10 ? 55 : 32}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#4A6583' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />

              {chartMode === 'TOTAL_VS_AKTIF' && (
                <>
                  <Bar
                    dataKey="totalWarga"
                    name="Total Warga"
                    fill={activeTheme.chartTotalHex}
                    radius={[4, 4, 0, 0]}
                    cursor="pointer"
                    onClick={(barData) => handleChartBarClick(barData, {}, 'Seluruh Warga')}
                  />
                  <Bar
                    dataKey="penerimaAktif"
                    name="Penerima Bantuan Aktif"
                    fill={activeTheme.chartActiveHex}
                    radius={[4, 4, 0, 0]}
                    cursor="pointer"
                    onClick={(barData) =>
                      handleChartBarClick(barData, { program: 'ALL' }, 'Penerima Bantuan Aktif')
                    }
                  />
                </>
              )}

              {chartMode === 'PER_PROGRAM' && (
                <>
                  <Bar
                    dataKey="pbiJk"
                    name="PBI-JK"
                    fill={activeTheme.chartActiveHex}
                    radius={[3, 3, 0, 0]}
                    cursor="pointer"
                    onClick={(barData) => handleChartBarClick(barData, { program: 'PBI-JK' }, 'PBI-JK')}
                  />
                  <Bar
                    dataKey="sembako"
                    name="Sembako"
                    fill="#228B52"
                    radius={[3, 3, 0, 0]}
                    cursor="pointer"
                    onClick={(barData) => handleChartBarClick(barData, { program: 'SEMBAKO' }, 'Sembako')}
                  />
                  <Bar
                    dataKey="pkh"
                    name="PKH"
                    fill="#C88A1E"
                    radius={[3, 3, 0, 0]}
                    cursor="pointer"
                    onClick={(barData) => handleChartBarClick(barData, { program: 'PKH' }, 'PKH')}
                  />
                  <Bar
                    dataKey="rastra"
                    name="Rastra"
                    fill="#3B82C4"
                    radius={[3, 3, 0, 0]}
                    cursor="pointer"
                    onClick={(barData) => handleChartBarClick(barData, { program: 'RASTRA' }, 'Rastra')}
                  />
                  <Bar
                    dataKey="apbdDbhcht"
                    name="APBD / DBHCHT"
                    fill="#BA4A4A"
                    radius={[3, 3, 0, 0]}
                    cursor="pointer"
                    onClick={(barData) =>
                      handleChartBarClick(barData, { program: 'APBD' }, 'APBD / DBHCHT')
                    }
                  />
                </>
              )}

              {chartMode === 'REKOM_VS_DESIL12' && (
                <>
                  <Bar
                    dataKey="desil12"
                    name="Desil 1–2"
                    fill="#C88A1E"
                    radius={[4, 4, 0, 0]}
                    cursor="pointer"
                    onClick={(barData) =>
                      handleChartBarClick(barData, { condition: 'DESIL_1_2' }, 'Desil 1–2')
                    }
                  />
                  <Bar
                    dataKey="rekomendasi2027"
                    name="Rekomendasi 2027"
                    fill="#228B52"
                    radius={[4, 4, 0, 0]}
                    cursor="pointer"
                    onClick={(barData) =>
                      handleChartBarClick(
                        barData,
                        { program: 'REKOM_BANSOS_2027' },
                        'Rekomendasi 2027'
                      )
                    }
                  />
                </>
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Comparison Table Under Chart (Each Row Linked to Data Penduduk) */}
        <div className="pt-4 border-t border-app-border-soft overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-app-alt border-b border-app-border text-[11px] font-semibold text-app-muted uppercase">
                <th className="py-2.5 px-3">Wilayah / Segmen</th>
                <th className="py-2.5 px-3 text-right">Total Warga</th>
                <th className="py-2.5 px-3 text-right">Penerima Aktif</th>
                <th className="py-2.5 px-3 text-right">Cakupan</th>
                <th className="py-2.5 px-3 text-right">PBI-JK</th>
                <th className="py-2.5 px-3 text-right">Sembako</th>
                <th className="py-2.5 px-3 text-right">PKH</th>
                <th className="py-2.5 px-3 text-right">Rastra</th>
                <th className="py-2.5 px-3 text-right">APBD/DBHCHT</th>
                <th className="py-2.5 px-3 text-right">Desil 1–2</th>
                <th className="py-2.5 px-3 text-right">Rekom 2027</th>
                <th className="py-2.5 px-3 text-right">Tautan Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-app-border-soft font-mono tabular-nums">
              {visibleChartData.map((row) => (
                <tr
                  key={row.code}
                  onClick={() =>
                    onNavigateToData(resolveTerritoryFilters(row), `${row.label}`)
                  }
                  className={`cursor-pointer transition-colors ${
                    row.isAnomaly ? 'bg-[#FDF2F2]/60 hover:bg-[#F9E3E3]/60' : 'hover:bg-app-hover/60'
                  }`}
                >
                  <td className="py-2.5 px-3 font-sans font-semibold text-app-text">
                    {row.label}
                    {row.officialName && (
                      <span className="block text-[11px] font-normal text-app-muted">
                        {row.officialName}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right">{fmt(row.totalWarga)}</td>
                  <td className="py-2.5 px-3 text-right font-semibold text-app-primary">
                    {fmt(row.penerimaAktif)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#1B7A43]">{row.cakupanPersen}%</td>
                  <td className="py-2.5 px-3 text-right">{fmt(row.pbiJk)}</td>
                  <td className="py-2.5 px-3 text-right">{fmt(row.sembako)}</td>
                  <td className="py-2.5 px-3 text-right">{fmt(row.pkh)}</td>
                  <td className="py-2.5 px-3 text-right">{fmt(row.rastra)}</td>
                  <td className="py-2.5 px-3 text-right">{fmt(row.apbdDbhcht)}</td>
                  <td className="py-2.5 px-3 text-right text-[#7A4300]">{fmt(row.desil12)}</td>
                  <td className="py-2.5 px-3 text-right text-[#1B7A43]">{fmt(row.rekomendasi2027)}</td>
                  <td className="py-2.5 px-3 text-right font-sans">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-app-primary hover:underline">
                      Lihat Data
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Recharts Section 2: Grafik Cakupan 14 Program Bansos */}
      <div className="bg-app-surface border border-app-border rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-app-border-soft">
          <div>
            <h3 className="text-base font-bold text-app-text flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-app-primary" />
              Grafik Cakupan 14 Program Bansos (Klik Batang Untuk Lihat Daftar Penerima)
            </h3>
            <p className="text-xs text-app-muted mt-0.5">
              Menampilkan jumlah warga penerima pada masing-masing program bantuan sosial dan rekomendasi tahun 2024–2027.
            </p>
          </div>
        </div>

        <div className="w-full h-[340px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={programChartData}
              margin={{ top: 10, right: 16, left: 0, bottom: 68 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#D6E2EE" vertical={false} />
              <XAxis
                dataKey="shortName"
                tick={{ fontSize: 10, fill: '#4A6583' }}
                axisLine={{ stroke: '#C7DBF0' }}
                tickLine={false}
                interval={0}
                angle={-30}
                textAnchor="end"
                height={70}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#4A6583' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomProgramTooltip />} />
              <Bar
                dataKey="count"
                name="Jumlah Penerima"
                fill={activeTheme.chartActiveHex}
                radius={[4, 4, 0, 0]}
                cursor="pointer"
                onClick={handleProgramChartBarClick}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Live Rekap Penerima Bansos Section (Displayed Directly on Screen + Download Button) */}
      <div className="bg-app-surface border border-app-border rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-app-border-soft">
          <div>
            <h3 className="text-base font-bold text-app-primary flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4" />
              Rekap Penerima Bansos
            </h3>
            <p className="text-xs text-app-muted mt-0.5">
              Tampilan tabel rekapan penerima bantuan sosial yang siap dilihat langsung, ditautkan ke data warganya, maupun di-download sesuai wilayah Anda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Scope Switcher */}
            <div className="flex items-center gap-1 p-1 bg-app-alt border border-app-border rounded-lg">
              {role === 'ADMIN' && (
                <button
                  type="button"
                  onClick={() => setRekapScope('kelurahan')}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    rekapScope === 'kelurahan'
                      ? 'bg-app-primary text-white'
                      : 'text-app-muted hover:text-app-primary'
                  }`}
                >
                  Satu Kelurahan
                </button>
              )}
              {(role === 'ADMIN' || role === 'RW') && (
                <button
                  type="button"
                  onClick={() => setRekapScope('rw')}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    rekapScope === 'rw'
                      ? 'bg-app-primary text-white'
                      : 'text-app-muted hover:text-app-primary'
                  }`}
                >
                  Rekap Per RW
                </button>
              )}
              <button
                type="button"
                onClick={() => setRekapScope('rt')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  rekapScope === 'rt'
                    ? 'bg-app-primary text-white'
                    : 'text-app-muted hover:text-app-primary'
                }`}
              >
                Rekap Per RT
              </button>
            </div>

            {/* RW / RT Selectors for Preview */}
            {role === 'ADMIN' && (rekapScope === 'rw' || rekapScope === 'rt') && rekapData && (
              <select
                value={rekapRw}
                onChange={(e) => {
                  setRekapRw(e.target.value);
                  setRekapRt('01');
                }}
                className="px-2.5 py-1.5 text-xs bg-app-input border border-app-border rounded-lg text-app-text"
              >
                {rekapData.availableRws.map((rw) => (
                  <option key={rw} value={rw}>
                    RW {rw}
                  </option>
                ))}
              </select>
            )}

            {(role === 'ADMIN' || role === 'RW') && rekapScope === 'rt' && rekapData && (
              <select
                value={rekapData.availableRts.includes(rekapRt) ? rekapRt : rekapData.selectedRt}
                onChange={(e) => setRekapRt(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-app-input border border-app-border rounded-lg text-app-text"
              >
                {rekapData.availableRts.map((rt) => (
                  <option key={rt} value={rt}>
                    RT {rt}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              disabled={exporting}
              onClick={() =>
                onExportRekap(
                  rekapScope,
                  rekapRw,
                  rekapData?.availableRts.includes(rekapRt) ? rekapRt : rekapData?.selectedRt || rekapRt,
                  activeRekapFilters
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1B7A43] hover:bg-[#156336] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {rekapScope === 'kelurahan'
                ? 'Download Rekap Satu Kelurahan'
                : rekapScope === 'rw'
                ? `Download Rekap RW ${rekapData?.selectedRw || rekapRw}`
                : `Download Rekap RT ${rekapData?.selectedRt || rekapRt}`}
            </button>
          </div>
        </div>

        {/* Filter Rekap & Menu Download Khusus Admin / RW */}
        <div className="p-3.5 bg-app-alt border border-app-border rounded-lg space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-app-primary">
              <Filter className="w-3.5 h-3.5" />
              <span>
                {role === 'ADMIN'
                  ? 'Menu Filter & Download Admin (Rekap Terfilter & Paket Per RW / File Masing-Masing RT)'
                  : 'Filter Rekap & Download Wilayah'}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs">
              {typeof rekapData?.filteredTotalRows === 'number' && (
                <span className="font-mono tabular-nums text-app-primary font-semibold">
                  {fmt(rekapData.filteredTotalRows)} warga sesuai filter
                </span>
              )}
              {(dlYear !== 'ALL' ||
                dlProgram !== 'ALL' ||
                dlCondition !== 'ALL' ||
                dlAnomalyOnly ||
                dlQuery.trim() !== '') && (
                <button
                  type="button"
                  onClick={() => {
                    setDlYear('ALL');
                    setDlProgram('ALL');
                    setDlCondition('ALL');
                    setDlAnomalyOnly(false);
                    setDlQuery('');
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-app-primary bg-app-surface hover:bg-app-hover border border-app-border rounded cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Filter
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-app-muted mb-1">
                Kata Kunci (Nama/NIK/Alamat)
              </label>
              <input
                type="text"
                value={dlQuery}
                onChange={(e) => setDlQuery(e.target.value)}
                placeholder="Cari warga atau alamat..."
                className="w-full px-2.5 py-1.5 text-xs bg-app-surface border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-app-muted mb-1">
                Tahun Program
              </label>
              <select
                value={dlYear}
                onChange={(e) => setDlYear(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-app-surface border border-app-border rounded-lg text-app-text"
              >
                <option value="ALL">Semua Tahun</option>
                <option value="2024">2024 (APBD / DBHCHT)</option>
                <option value="2025">2025 (APBD / DBHCHT / Tw IV)</option>
                <option value="2026">2026 (PKH / Sembako / Rastra / PBI)</option>
                <option value="2027">2027 (Rekomendasi & Progis)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-app-muted mb-1">
                Program Bantuan
              </label>
              <select
                value={dlProgram}
                onChange={(e) => setDlProgram(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-app-surface border border-app-border rounded-lg text-app-text"
              >
                <option value="ALL">Semua Program</option>
                <option value="PKH">PKH</option>
                <option value="SEMBAKO">Sembako / BPNT</option>
                <option value="RASTRA">Rastra</option>
                <option value="PBI-JK">PBI-JK (JKN)</option>
                <option value="APBD">APBD (2024–2025)</option>
                <option value="DBHCHT">DBHCHT (2024–2025)</option>
                <option value="LANSIA_BANSOS">Lansia APBD / DBHCHT</option>
                <option value="DIS_DBHCHT">Disabilitas DBHCHT</option>
                <option value="REKOM_BANSOS_2027">Rekomendasi Bansos 2027</option>
                <option value="REKOM_PROGIS_2027">Rekomendasi Progis 2027</option>
                <option value="BELUM_TERIMA">Belum Terima Bantuan</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-app-muted mb-1">
                Kondisi &amp; Kategori Warga
              </label>
              <select
                value={dlCondition}
                onChange={(e) => setDlCondition(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-app-surface border border-app-border rounded-lg text-app-text"
              >
                <option value="ALL">Semua Kondisi</option>
                <option value="DESIL_1_2">Desil 1–2</option>
                <option value="DESIL_3_4">Desil 3–4</option>
                <option value="DESIL_5_10">Desil 5–10</option>
                <option value="BELUM_DESIL">Belum Ada Desil / #N/A / -</option>
                <option value="LANSIA">Lansia (60+)</option>
                <option value="DEWASA">Dewasa (18–59)</option>
                <option value="ANAK_BALITA">Anak / Balita (0–17)</option>
                <option value="DISABILITAS">Penyandang Disabilitas</option>
                <option value="DTSEN_NONAKTIF">Status DTSEN Non-Aktif</option>
                <option value="RENTAN_KESEHATAN">Rentan Kesehatan</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setDlAnomalyOnly((v) => !v)}
                className={`w-full py-1.5 px-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  dlAnomalyOnly
                    ? 'bg-[#FDF2F2] text-[#A93232] border-[#EFC3C3]'
                    : 'bg-app-surface text-app-muted border-app-border hover:text-app-primary'
                }`}
              >
                {dlAnomalyOnly ? 'Hanya Anomali Wilayah (Aktif)' : 'Filter Anomali Wilayah'}
              </button>
            </div>
          </div>

          {/* Per-RW ZIP Bundle (File Masing-Masing RT) + Filtered Data CSV Export */}
          {(role === 'ADMIN' || role === 'RW') && (
            <div className="pt-2.5 border-t border-app-border-soft flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-app-primary whitespace-nowrap">
                  Download Paket Per RW (File CSV Masing-Masing RT):
                </span>

                {role === 'ADMIN' && rekapData && (
                  <select
                    value={bundleRw}
                    onChange={(e) => setBundleRw(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-app-surface border border-app-border rounded-lg text-app-text"
                  >
                    <option value="ALL">Semua RW (Folder RW &rarr; File Per RT)</option>
                    {rekapData.availableRws.map((rw) => (
                      <option key={rw} value={rw}>
                        RW {rw} (File Masing-Masing RT)
                      </option>
                    ))}
                  </select>
                )}

                <select
                  value={bundleMode}
                  onChange={(e) => setBundleMode(e.target.value === 'data' ? 'data' : 'rekap')}
                  className="px-2.5 py-1.5 text-xs bg-app-surface border border-app-border rounded-lg text-app-text"
                >
                  <option value="rekap">Isi File RT: Rekap Penerima Bansos</option>
                  <option value="data">Isi File RT: Data Penduduk Lengkap (45 Kolom)</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() =>
                    onExportFiltered({
                      ...activeRekapFilters,
                      rw: rekapScope === 'kelurahan' ? 'ALL' : rekapRw,
                      rt: rekapScope === 'rt' ? rekapRt : 'ALL',
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-app-primary bg-app-surface hover:bg-app-hover border border-app-border disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download CSV Terfilter ({rekapScope === 'kelurahan' ? 'Semua RW' : rekapScope === 'rw' ? `RW ${rekapRw}` : `RT ${rekapRt}`})
                </button>

                <button
                  type="button"
                  disabled={exporting}
                  onClick={() =>
                    onExportRwBundle({
                      rw: role === 'ADMIN' ? bundleRw : userRw,
                      rt: 'ALL',
                      bundleMode,
                      extraFilters: activeRekapFilters,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-app-primary hover:bg-app-primary-hover disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FolderArchive className="w-3.5 h-3.5" />
                  {role === 'ADMIN'
                    ? bundleRw === 'ALL'
                      ? 'Download Semua RW (ZIP File Per RT)'
                      : `Download Paket RW ${bundleRw} (File Per RT .ZIP)`
                    : `Download Paket RW ${userRw} (File Per RT .ZIP)`}
                </button>
              </div>
            </div>
          )}
        </div>

        {rekapLoading || !rekapData ? (
          <div className="py-8 text-center text-xs text-app-muted">
            Memuat tabel Rekap Penerima Bansos...
          </div>
        ) : (
          <div className="space-y-4">
            {/* Summary Table */}
            <div className="overflow-x-auto border border-app-border rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-app-alt border-b border-app-border text-[11px] font-semibold text-app-muted uppercase">
                    <th className="py-2.5 px-3 whitespace-nowrap">Wilayah</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Ketua Wilayah</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Warga</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">KK</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Penerima Aktif</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Cakupan</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">PBI-JK</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">PKH</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Sembako</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Rastra</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">APBD</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">DBHCHT</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Lansia</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Disab.</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Desil 1–2</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Rekom 2027</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-app-border-soft font-mono tabular-nums">
                  {rekapData.summaryRows.map((row) => (
                    <tr
                      key={row.kode}
                      onClick={
                        row.isTotal
                          ? undefined
                          : () => handleSummaryRowJump(row.kode, row.namaWilayah)
                      }
                      className={
                        row.isTotal
                          ? 'bg-app-canvas font-bold text-app-primary'
                          : 'hover:bg-app-hover/60 cursor-pointer'
                      }
                    >
                      <td className="py-2.5 px-3 font-sans font-semibold whitespace-nowrap">
                        {row.namaWilayah}
                      </td>
                      <td className="py-2.5 px-3 font-sans text-app-muted whitespace-nowrap">
                        {row.ketua}
                      </td>
                      <td className="py-2.5 px-3 text-right">{fmt(row.totalWarga)}</td>
                      <td className="py-2.5 px-3 text-right">{fmt(row.totalKk)}</td>
                      <td className="py-2.5 px-3 text-right text-app-primary">
                        {fmt(row.penerimaAktif)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#1B7A43]">{row.cakupanPersen}%</td>
                      <td className="py-2.5 px-3 text-right">{fmt(row.pbiJk)}</td>
                      <td className="py-2.5 px-3 text-right">{fmt(row.pkh)}</td>
                      <td className="py-2.5 px-3 text-right">{fmt(row.sembako)}</td>
                      <td className="py-2.5 px-3 text-right">{fmt(row.rastra)}</td>
                      <td className="py-2.5 px-3 text-right">{fmt(row.apbd)}</td>
                      <td className="py-2.5 px-3 text-right">{fmt(row.dbhcht)}</td>
                      <td className="py-2.5 px-3 text-right">{fmt(row.lansiaBansos)}</td>
                      <td className="py-2.5 px-3 text-right">{fmt(row.disabilitasBansos)}</td>
                      <td className="py-2.5 px-3 text-right text-[#7A4300]">{fmt(row.desil12)}</td>
                      <td className="py-2.5 px-3 text-right text-[#1B7A43]">
                        {fmt(row.rekomendasi2027)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-sans">
                        {!row.isTotal && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-app-primary">
                            Lihat
                            <ExternalLink className="w-3 h-3" />
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Detail List for RT Scope (Clickable to Open Resident Detail Modal) */}
            {rekapData.scope === 'rt' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-app-muted">
                  <span className="font-semibold text-app-text">
                    Daftar Penerima Bansos &amp; Rekomendasi di RT {rekapData.selectedRt} / RW {rekapData.selectedRw} (klik baris untuk buka detail warga)
                  </span>
                  <span className="font-mono tabular-nums">
                    Menampilkan {rekapData.recipientRows.length} dari {fmt(rekapData.totalRecipients)} penerima (unduh file untuk daftar lengkap)
                  </span>
                </div>
                <div className="overflow-x-auto border border-app-border rounded-lg max-h-[340px]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-app-alt border-b border-app-border text-[11px] font-semibold text-app-muted uppercase">
                      <tr>
                        <th className="py-2 px-3">Nama Warga</th>
                        <th className="py-2 px-3">NIK / KK (Tersamar)</th>
                        <th className="py-2 px-3">Desil TW 4</th>
                        <th className="py-2 px-3">Program Bansos Aktif</th>
                        <th className="py-2 px-3">Rekomendasi 2027</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-app-border-soft">
                      {rekapData.recipientRows.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-app-muted">
                            Belum ada penerima bantuan tercatat di RT ini.
                          </td>
                        </tr>
                      ) : (
                        rekapData.recipientRows.map((rec) => (
                          <tr
                            key={rec.id}
                            onClick={() => onSelectResident(rec.id)}
                            className="hover:bg-app-hover/60 cursor-pointer"
                          >
                            <td className="py-2 px-3 font-semibold text-app-text">
                              {rec.nama}
                              <div className="text-[11px] font-normal text-app-muted">
                                {rec.kategoriUsia} · {rec.alamat}
                              </div>
                            </td>
                            <td className="py-2 px-3 font-mono tabular-nums text-[11px] text-app-text">
                              <div>NIK: {rec.nikMasked}</div>
                              <div className="text-app-muted">KK: {rec.kkMasked}</div>
                            </td>
                            <td className="py-2 px-3 font-medium">{rec.desilTw4}</td>
                            <td className="py-2 px-3 text-app-primary font-medium">
                              {rec.programAktif.length > 0 ? rec.programAktif.join(' · ') : '-'}
                            </td>
                            <td className="py-2 px-3 text-[#1B7A43] font-medium">
                              {rec.rekomendasi2027}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Distributions Grid: Kategori Usia, Desil TW 4, and 14 Program Bansos (All Interactive Links!) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Kategori Usia */}
        <div className="bg-app-surface border border-app-border rounded-xl p-5">
          <h3 className="text-sm font-bold text-app-text pb-3 border-b border-app-border-soft flex items-center justify-between">
            <span>Distribusi Kategori Usia</span>
            <span className="text-[11px] font-normal text-app-muted">Klik untuk filter</span>
          </h3>
          <div className="mt-3 space-y-2">
            {data.kategoriUsiaDist.map((item) => {
              const pct = data.kpi.totalWarga > 0 ? Math.round((item.count / data.kpi.totalWarga) * 1000) / 10 : 0;
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => handleUsiaClick(item.name)}
                  className="w-full text-left space-y-1 p-1.5 -mx-1.5 rounded-lg hover:bg-app-alt transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-app-text font-medium">{item.name}</span>
                    <span className="font-mono tabular-nums font-semibold text-app-primary">
                      {fmt(item.count)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-app-canvas rounded-full overflow-hidden">
                    <div
                      className="h-full bg-app-primary rounded-full"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Desil TW 4 */}
        <div className="bg-app-surface border border-app-border rounded-xl p-5">
          <h3 className="text-sm font-bold text-app-text pb-3 border-b border-app-border-soft flex items-center justify-between">
            <span>Distribusi Desil TW 4</span>
            <span className="text-[11px] font-normal text-app-muted">Klik untuk filter</span>
          </h3>
          <div className="mt-3 space-y-1">
            {data.desilTw4Dist.map((item) => {
              const pct = data.kpi.totalWarga > 0 ? Math.round((item.count / data.kpi.totalWarga) * 1000) / 10 : 0;
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => handleDesilClick(item.name)}
                  className="w-full flex items-center justify-between text-xs py-1.5 px-2 -mx-2 rounded-lg hover:bg-app-alt border-b border-app-border-soft last:border-0 transition-colors cursor-pointer"
                >
                  <span className="text-app-text font-medium">{item.name}</span>
                  <span className="font-mono tabular-nums font-semibold text-app-primary">
                    {fmt(item.count)} <span className="text-app-muted font-normal">({pct}%)</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 14 Program Bansos */}
        <div className="bg-app-surface border border-app-border rounded-xl p-5">
          <h3 className="text-sm font-bold text-app-text pb-3 border-b border-app-border-soft flex items-center justify-between">
            <span>Cakupan 14 Program Bansos</span>
            <span className="text-[11px] font-normal text-app-muted">Klik untuk filter</span>
          </h3>
          <div className="mt-3 space-y-1">
            {data.programCoverage.map((prog) => (
              <button
                key={prog.key}
                type="button"
                onClick={() =>
                  onNavigateToData(mapProgramKeyToFilter(prog.key), `Program ${prog.name}`)
                }
                className="w-full flex items-center justify-between text-xs py-1.5 px-2 -mx-2 rounded-lg hover:bg-app-alt border-b border-app-border-soft last:border-0 transition-colors cursor-pointer"
              >
                <span className="text-app-text font-medium text-left">
                  {prog.name}{' '}
                  <span className="text-app-muted font-mono">({prog.year})</span>
                </span>
                <span className="font-mono tabular-nums font-semibold text-app-primary inline-flex items-center gap-1">
                  {fmt(prog.count)}
                  <ExternalLink className="w-3 h-3 text-app-muted" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
