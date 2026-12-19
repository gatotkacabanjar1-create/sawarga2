import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, BellRing, KeyRound, LogOut, X } from 'lucide-react';
import {
  clearToken,
  downloadBlobUrl,
  fetchChangeRequests,
  fetchMe,
  fetchResidents,
  getSavedToken,
  saveToken,
} from './lib/api';
import {
  applyDisplayMode,
  applyFontScale,
  applyPortalTheme,
  getSavedDisplayMode,
  getSavedFontScale,
  getSavedThemeId,
  type DisplayModeId,
  type FontScaleId,
  type ThemeId,
} from './lib/theme';
import { LoginView } from './components/LoginView';
import { PaktaIntegritasModal } from './components/PaktaIntegritasModal';
import { ThemePicker } from './components/ThemePicker';
import { FontScalePicker } from './components/FontScalePicker';
import { DisplayModePicker } from './components/DisplayModePicker';
import { RtRwHomeView } from './components/RtRwHomeView';
import { KpiStrip } from './components/KpiStrip';
import { FilterToolbar } from './components/FilterToolbar';
import { ResidentTable } from './components/ResidentTable';
import { ResidentDetailModal } from './components/ResidentDetailModal';
import { CsvManagerModal } from './components/CsvManagerModal';
import { RekapitulasiView } from './components/RekapitulasiView';
import { CurhatSariView } from './components/CurhatSariView';
import { AuditLogView } from './components/AuditLogView';
import { AccountsManagerView } from './components/AccountsManagerView';
import { ChangePinModal } from './components/ChangePinModal';
import { PresentationView } from './components/PresentationView';
import { GuideView } from './components/GuideView';
import { SawargaTitle } from './components/SawargaTitle';
import { SawargaLogo } from './components/SawargaLogo';
import { TechBannerBg } from './components/TechBannerBg';
import type {
  AuthSession,
  RekapFilterParams,
  ResidentFilterParams,
  ResidentGroupBy,
  ResidentRow,
  ResidentsResponse,
  TerritoryAccount,
} from '../shared/types';

type ActiveTab =
  | 'BERANDA'
  | 'DATA_PENDUDUK'
  | 'REKAPITULASI'
  | 'CURHAT'
  | 'AUDIT'
  | 'ACCOUNTS'
  | 'PRESENTASI'
  | 'PEDOMAN';

const DEFAULT_KPI = {
  totalWarga: 0,
  totalKk: 0,
  totalLansia: 0,
  penerimaBantuan: 0,
  cakupanBantuanPersen: 0,
  desil12Count: 0,
  belumAdaDesilCount: 0,
  anomaliCount: 0,
  editedCount: 0,
};

const VIEW_MODE_STORAGE_KEY = 'sawarga_resident_view_mode';

function getSavedViewMode(): ResidentGroupBy {
  try {
    const raw = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    if (raw === 'individual' || raw === 'family') return raw;
  } catch {
    // ignore storage errors
  }
  return 'family';
}

function getDefaultPageSize(mode: ResidentGroupBy): number {
  return mode === 'family' ? 20 : 50;
}

const BASE_FILTERS: ResidentFilterParams = {
  q: '',
  year: 'ALL',
  program: 'ALL',
  condition: 'ALL',
  rw: 'ALL',
  rt: 'ALL',
  anomalyOnly: false,
  groupBy: 'family',
  page: 1,
  pageSize: 20,
};

export default function App() {
  const [account, setAccount] = useState<Omit<TerritoryAccount, 'pin'> | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [themeId, setThemeId] = useState<ThemeId>(() => getSavedThemeId());
  const [fontScale, setFontScale] = useState<FontScaleId>(() => getSavedFontScale() || 'besar');
  const [displayMode, setDisplayMode] = useState<DisplayModeId>(() => getSavedDisplayMode() || 'standar');

  const [activeTab, setActiveTab] = useState<ActiveTab>('DATA_PENDUDUK');
  const [viewMode, setViewMode] = useState<ResidentGroupBy>(() => getSavedViewMode());
  const [filters, setFilters] = useState<ResidentFilterParams>(() => {
    const initialMode = getSavedViewMode();
    return {
      ...BASE_FILTERS,
      groupBy: initialMode,
      pageSize: getDefaultPageSize(initialMode),
    };
  });
  const [chartFilterBanner, setChartFilterBanner] = useState<string>('');

  const [residentData, setResidentData] = useState<ResidentsResponse>({
    rows: [],
    total: 0,
    page: 1,
    pageSize: 20,
    totalPages: 1,
    groupBy: 'family',
    totalFamilies: 0,
    familyTotalCounts: {},
    headers: [],
    isOfficialDb: true,
    isEmptyDb: false,
    kpi: DEFAULT_KPI,
    availableRws: [],
    availableRts: [],
  });
  const [loadingTable, setLoadingTable] = useState(false);
  const [tableError, setTableError] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [exporting, setExporting] = useState(false);

  const [selectedResidentId, setSelectedResidentId] = useState<string | null>(null);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [changePinModalOpen, setChangePinModalOpen] = useState(false);
  const [prelinkedCurhatResident, setPrelinkedCurhatResident] = useState<ResidentRow | null>(null);
  const [pendingApprovalCount, setPendingApprovalCount] = useState(0);

  // Sync theme attribute on mount and change
  useEffect(() => {
    applyPortalTheme(themeId);
  }, [themeId]);

  useEffect(() => {
    applyFontScale(fontScale, false);
  }, [fontScale]);

  useEffect(() => {
    applyDisplayMode(displayMode, false);
  }, [displayMode]);

  function handleChangeTheme(nextId: ThemeId) {
    setThemeId(nextId);
    applyPortalTheme(nextId);
  }

  function handleChangeFontScale(nextId: FontScaleId) {
    setFontScale(nextId);
    applyFontScale(nextId, true);
  }

  function handleChangeDisplayMode(nextId: DisplayModeId) {
    setDisplayMode(nextId);
    applyDisplayMode(nextId, true);
  }

  // Restore session on mount
  useEffect(() => {
    const token = getSavedToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    fetchMe()
      .then((res) => {
        setAccount(res.account);
        const savedScale = getSavedFontScale();
        if (!savedScale) {
          const autoScale: FontScaleId = res.account.role === 'ADMIN' ? 'normal' : 'besar';
          setFontScale(autoScale);
          applyFontScale(autoScale, false);
        }
        const savedMode = getSavedDisplayMode();
        if (!savedMode) {
          const autoMode: DisplayModeId = res.account.role === 'ADMIN' ? 'standar' : 'ramah';
          setDisplayMode(autoMode);
          applyDisplayMode(autoMode, false);
        }
        if (res.account.role !== 'ADMIN') {
          setActiveTab('BERANDA');
        }
      })
      .catch(() => {
        clearToken();
        setAccount(null);
      })
      .finally(() => setAuthChecking(false));
  }, []);

  const loadPendingCount = useCallback(async () => {
    if (!account) return;
    try {
      const res = await fetchChangeRequests();
      setPendingApprovalCount(res.pendingCount);
    } catch {
      // ignore non-fatal count check
    }
  }, [account]);

  const loadResidents = useCallback(async () => {
    if (!account) return;
    setLoadingTable(true);
    setTableError('');
    try {
      const res = await fetchResidents(filters);
      setResidentData(res);
    } catch (err) {
      setTableError(err instanceof Error ? err.message : 'Gagal memuat Data Penduduk.');
    } finally {
      setLoadingTable(false);
    }
  }, [account, filters]);

  useEffect(() => {
    if (!account) return;
    loadPendingCount();
    const onFocus = () => loadPendingCount();
    window.addEventListener('focus', onFocus);
    const interval = setInterval(() => loadPendingCount(), 25000);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(interval);
    };
  }, [account, activeTab, loadPendingCount]);

  useEffect(() => {
    if (account && (activeTab === 'DATA_PENDUDUK' || activeTab === 'BERANDA')) {
      loadResidents();
    }
  }, [account, activeTab, loadResidents]);

  useEffect(() => {
    if (account && account.role !== 'ADMIN' && (activeTab === 'PRESENTASI' || activeTab === 'ACCOUNTS')) {
      setActiveTab('BERANDA');
    }
    if (account && account.role === 'ADMIN' && activeTab === 'BERANDA') {
      setActiveTab('DATA_PENDUDUK');
    }
  }, [account, activeTab]);

  function handleLoginSuccess(session: AuthSession) {
    saveToken(session.token);
    setAccount(session.account);
    setFilters(BASE_FILTERS);
    setChartFilterBanner('');
    const savedScale = getSavedFontScale();
    if (!savedScale) {
      const autoScale: FontScaleId = session.account.role === 'ADMIN' ? 'normal' : 'besar';
      setFontScale(autoScale);
      applyFontScale(autoScale, false);
    }
    const savedMode = getSavedDisplayMode();
    if (!savedMode) {
      const autoMode: DisplayModeId = session.account.role === 'ADMIN' ? 'standar' : 'ramah';
      setDisplayMode(autoMode);
      applyDisplayMode(autoMode, false);
    }
    setActiveTab(session.account.role === 'ADMIN' ? 'DATA_PENDUDUK' : 'BERANDA');
  }

  function handleLogout() {
    clearToken();
    setAccount(null);
    setSelectedResidentId(null);
    setCsvModalOpen(false);
    setChangePinModalOpen(false);
    setPrelinkedCurhatResident(null);
    setChartFilterBanner('');
  }

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 5500);
  }

  function handleChangeViewMode(nextMode: ResidentGroupBy) {
    setViewMode(nextMode);
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, nextMode);
    } catch {
      // ignore storage errors
    }
    setFilters((prev) => ({
      ...prev,
      groupBy: nextMode,
      page: 1,
      pageSize: getDefaultPageSize(nextMode),
    }));
  }

  function getResetFilters(): ResidentFilterParams {
    return {
      ...BASE_FILTERS,
      groupBy: viewMode,
      pageSize: getDefaultPageSize(viewMode),
    };
  }

  function handleNavigateToData(patch: Partial<ResidentFilterParams>, label: string) {
    setFilters({
      ...BASE_FILTERS,
      ...patch,
      groupBy: viewMode,
      page: 1,
      pageSize: getDefaultPageSize(viewMode),
    });
    setChartFilterBanner(label);
    setActiveTab('DATA_PENDUDUK');
  }

  async function handleExportFiltered(overrideFilters?: RekapFilterParams) {
    setExporting(true);
    try {
      const active = overrideFilters || filters;
      const search = new URLSearchParams();
      if (active.q) search.set('q', active.q);
      if (active.year) search.set('year', active.year);
      if (active.program) search.set('program', active.program);
      if (active.condition) search.set('condition', active.condition);
      if (active.rw) search.set('rw', active.rw);
      if (active.rt) search.set('rt', active.rt);
      if (active.anomalyOnly) search.set('anomalyOnly', 'true');
      await downloadBlobUrl(`/api/export/filtered?${search.toString()}`, 'sawarga_data_terfilter.csv');
      showToast('File CSV data terfilter berhasil diunduh.');
    } catch (err) {
      setTableError(err instanceof Error ? err.message : 'Gagal mengekspor CSV.');
    } finally {
      setExporting(false);
    }
  }

  async function handleExportRekap(
    scope: 'rt' | 'rw' | 'kelurahan',
    customRw?: string,
    customRt?: string,
    extraFilters?: RekapFilterParams
  ) {
    setExporting(true);
    try {
      const active = extraFilters || filters;
      const search = new URLSearchParams({ scope });
      const rwParam = customRw || active.rw;
      const rtParam = customRt || active.rt;
      if (rwParam && rwParam !== 'ALL') search.set('rw', rwParam);
      if (rtParam && rtParam !== 'ALL') search.set('rt', rtParam);
      if (active.q) search.set('q', active.q);
      if (active.year && active.year !== 'ALL') search.set('year', active.year);
      if (active.program && active.program !== 'ALL') search.set('program', active.program);
      if (active.condition && active.condition !== 'ALL') search.set('condition', active.condition);
      if (active.anomalyOnly) search.set('anomalyOnly', 'true');
      await downloadBlobUrl(`/api/export/rekap-bansos?${search.toString()}`, `rekap_bansos_${scope}.csv`);
      showToast(`Download rekap penerima bansos (${scope.toUpperCase()}) berhasil.`);
    } catch (err) {
      setTableError(err instanceof Error ? err.message : 'Gagal men-download rekap bansos.');
    } finally {
      setExporting(false);
    }
  }

  async function handleExportRwBundle(options?: {
    rw?: string;
    rt?: string;
    bundleMode?: 'rekap' | 'data';
    extraFilters?: RekapFilterParams;
  }) {
    setExporting(true);
    try {
      const active = options?.extraFilters || filters;
      const search = new URLSearchParams();
      const rwParam = options?.rw ?? active.rw ?? 'ALL';
      const rtParam = options?.rt ?? active.rt ?? 'ALL';
      const bundleMode = options?.bundleMode || 'rekap';
      search.set('rw', rwParam);
      if (rtParam && rtParam !== 'ALL') search.set('rt', rtParam);
      search.set('bundleMode', bundleMode);
      if (active.q) search.set('q', active.q);
      if (active.year && active.year !== 'ALL') search.set('year', active.year);
      if (active.program && active.program !== 'ALL') search.set('program', active.program);
      if (active.condition && active.condition !== 'ALL') search.set('condition', active.condition);
      if (active.anomalyOnly) search.set('anomalyOnly', 'true');
      const rwLabel = rwParam === 'ALL' ? 'semua_rw' : `rw${rwParam}`;
      await downloadBlobUrl(
        `/api/export/rw-bundle?${search.toString()}`,
        `paket_${bundleMode}_${rwLabel}_per_rt.zip`
      );
      showToast(
        `Download paket ${rwParam === 'ALL' ? 'Semua RW' : `RW ${rwParam}`} (file masing-masing RT) berhasil.`
      );
    } catch (err) {
      setTableError(err instanceof Error ? err.message : 'Gagal mengunduh paket per RW.');
    } finally {
      setExporting(false);
    }
  }

  async function handleExportIrisan(year: '2024' | '2025' | '2026' | '2027' | 'ALL') {
    setExporting(true);
    try {
      const search = new URLSearchParams({ year });
      await downloadBlobUrl(`/api/export/irisan-program?${search.toString()}`, `irisan_program_${year}.csv`);
      showToast(`Download irisan program (${year}) tanpa hitung ganda berhasil.`);
    } catch (err) {
      setTableError(err instanceof Error ? err.message : 'Gagal men-download irisan program.');
    } finally {
      setExporting(false);
    }
  }

  if (authChecking) {
    return (
      <div className="min-h-screen bg-app-canvas flex items-center justify-center text-sm text-app-muted">
        Memeriksa sesi wilayah SAWARGA SEJAHTERA...
      </div>
    );
  }

  if (!account) {
    return (
      <LoginView
        themeId={themeId}
        onChangeTheme={handleChangeTheme}
        fontScale={fontScale}
        onChangeFontScale={handleChangeFontScale}
        onSuccess={handleLoginSuccess}
      />
    );
  }

  if (!account.paktaAcceptedAt) {
    return (
      <PaktaIntegritasModal
        account={account}
        onAccepted={(updatedAccount, message) => {
          setAccount(updatedAccount);
          showToast(message);
        }}
        onLogout={handleLogout}
      />
    );
  }

  const isRtRw = account.role !== 'ADMIN';

  const navItems: Array<{ id: ActiveTab; label: string }> = isRtRw
    ? [
        { id: 'BERANDA', label: 'Beranda' },
        { id: 'DATA_PENDUDUK', label: 'Data Warga' },
        { id: 'REKAPITULASI', label: 'Grafik & Laporan' },
        { id: 'CURHAT', label: 'Tanya SARI' },
        {
          id: 'AUDIT',
          label:
            pendingApprovalCount > 0
              ? `Status Usulan (${pendingApprovalCount})`
              : 'Status Usulan',
        },
        { id: 'PEDOMAN', label: 'Cara Pakai' },
      ]
    : [
        { id: 'DATA_PENDUDUK', label: 'Data Penduduk' },
        { id: 'REKAPITULASI', label: 'Rekapitulasi' },
        { id: 'CURHAT', label: 'Curhat & Pengaduan' },
        {
          id: 'AUDIT',
          label:
            pendingApprovalCount > 0
              ? `Ajuan Perubahan (${pendingApprovalCount})`
              : 'Ajuan Perubahan',
        },
        { id: 'ACCOUNTS', label: 'Akun RT/RW' },
        { id: 'PRESENTASI', label: 'Presentasi' },
        { id: 'PEDOMAN', label: 'Pedoman' },
      ];

  return (
    <div className="min-h-screen bg-app-canvas flex flex-col">
      {/* Top 4-Color Acronym Accent Bar (Biru · Merah · Hijau · Emas) */}
      <div className="print:hidden flex h-2 w-full" aria-hidden="true">
        <div className="flex-1 bg-[#0F47A8]" />
        <div className="flex-1 bg-[#C61D3A]" />
        <div className="flex-1 bg-[#0B7A3A]" />
        <div className="flex-1 bg-[#B56500]" />
      </div>

      {/* 3-Zone Top Bar Contract with High-Tech Civic Banner */}
      <header className="print:hidden relative text-white border-b-2 border-[#FFD84D]/45 sticky top-0 z-30 shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-r from-[#041226] via-[#0B3568] to-[#0B4A48]"
        >
          <TechBannerBg compact />
        </div>
        <div className="relative z-10 max-w-[1440px] mx-auto px-3 sm:px-5 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Zone 1: Single-line Brand Title */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab(isRtRw ? 'BERANDA' : 'DATA_PENDUDUK');
            }}
            className="inline-flex items-center gap-2 text-sm sm:text-lg tracking-tight whitespace-nowrap shrink-0 drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]"
          >
            <SawargaLogo size={44} medallion className="-my-1" />
            <SawargaTitle variant="compact" inverted />
          </a>

          {/* Zone 2: Single-line Navigation Links */}
          <nav className="hidden xl:flex items-center gap-5 text-sm font-medium">
            {navItems.map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveTab(nav.id)}
                className={`py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  activeTab === nav.id
                    ? 'text-[#FFD84D] font-bold border-[#FFD84D]'
                    : 'text-white/85 hover:text-white border-transparent'
                }`}
              >
                {nav.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Theme Picker, Change PIN & Logout Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ThemePicker themeId={themeId} onChange={handleChangeTheme} />
            <button
              type="button"
              onClick={() => setChangePinModalOpen(true)}
              aria-label={isRtRw ? 'Ganti PIN' : 'Ubah PIN'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:py-2 text-xs font-semibold text-white bg-white/12 hover:bg-white/22 border border-white/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] sm:min-h-[38px]"
            >
              <KeyRound className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">{isRtRw ? 'Ganti PIN' : 'Ubah PIN'}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Keluar"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-semibold text-white bg-white/12 hover:bg-[#DC2626]/75 border border-white/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] sm:min-h-[38px]"
            >
              <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Nav Row */}
        <div className="relative z-10 xl:hidden border-t border-white/15 bg-black/20 px-3 py-1.5 flex items-center gap-3.5 overflow-x-auto text-xs sm:text-sm font-medium">
          {navItems.map((nav) => (
            <button
              key={nav.id}
              type="button"
              onClick={() => setActiveTab(nav.id)}
              className={`py-1 px-0.5 whitespace-nowrap shrink-0 cursor-pointer min-h-[32px] ${
                activeTab === nav.id
                  ? 'text-[#FFD84D] font-bold underline underline-offset-4'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              {nav.label}
            </button>
          ))}
        </div>
      </header>

      {/* Workspace Territory Ribbon */}
      <div className="print:hidden bg-app-alt border-b border-app-border">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-1.5 sm:py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-app-muted">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-app-primary">Mekarsari</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold text-app-primary">{account.kodeWilayah}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="font-medium text-app-text hidden sm:inline">{account.nama}</span>
            <span aria-hidden="true">·</span>
            <span>
              {account.role === 'ADMIN'
                ? 'RW 01–25'
                : account.role === 'RW'
                ? `RW ${account.rw}`
                : `RT ${account.rt}/${account.rw}`}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <DisplayModePicker displayMode={displayMode} onChange={handleChangeDisplayMode} />
            <FontScalePicker fontScale={fontScale} onChange={handleChangeFontScale} />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-5 py-3 sm:py-4 space-y-3">
        {toastMsg && (
          <div className="px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#175D34] bg-[#ECF9F1] border border-[#BCE3CA] rounded-xl">
            {toastMsg}
          </div>
        )}

        {tableError && (
          <div className="px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#A93232] bg-[#FDF2F2] border border-[#F2C6C6] rounded-xl">
            {tableError}
          </div>
        )}

        {/* Clear Back to Home Button for RT/RW when on any secondary screen */}
        {isRtRw && activeTab !== 'BERANDA' && (
          <div className="print:hidden">
            <button
              type="button"
              onClick={() => setActiveTab('BERANDA')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-bold text-app-primary bg-app-surface hover:bg-app-hover border border-app-border rounded-lg transition-colors cursor-pointer min-h-[36px]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Beranda
            </button>
          </div>
        )}

        {/* Admin Live Pending Approval Banner on Data Penduduk */}
        {account.role === 'ADMIN' && pendingApprovalCount > 0 && activeTab !== 'AUDIT' && (
          <div className="p-3.5 bg-[#FFF3D6] border-2 border-[#C27803] rounded-xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs font-medium text-[#5C3400]">
              <BellRing className="w-4 h-4 shrink-0 text-[#8A4A00]" />
              <span>
                Terdapat{' '}
                <strong className="font-mono tabular-nums text-[#3D2200]">
                  {pendingApprovalCount} usulan perubahan data warga
                </strong>{' '}
                dari Ketua RT/RW yang menunggu persetujuan Admin Kelurahan.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('AUDIT')}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-app-primary hover:bg-app-primary-hover rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Lihat Daftar &amp; Tombol Aksi &rarr;
            </button>
          </div>
        )}

        {activeTab === 'BERANDA' && isRtRw && (
          <RtRwHomeView
            account={account}
            kpi={residentData.kpi}
            loadingKpi={loadingTable && residentData.rows.length === 0}
            pendingApprovalCount={pendingApprovalCount}
            onOpenData={(quickMode) => {
              const resetBase = getResetFilters();
              if (quickMode === 'BELUM_TERIMA') {
                setFilters({ ...resetBase, program: 'BELUM_TERIMA' });
                setChartFilterBanner('Warga yang Belum Menerima Bantuan');
              } else if (quickMode === 'LANSIA') {
                setFilters({ ...resetBase, condition: 'LANSIA' });
                setChartFilterBanner('Warga Usia Lansia (60 Tahun ke Atas)');
              } else if (quickMode === 'ANOMALI') {
                setFilters({ ...resetBase, anomalyOnly: true });
                setChartFilterBanner('Data Warga yang Perlu Diperbaiki (RT/RW Kosong atau 00)');
              } else {
                setFilters(resetBase);
                setChartFilterBanner('');
              }
              setActiveTab('DATA_PENDUDUK');
            }}
            onOpenRekap={() => setActiveTab('REKAPITULASI')}
            onOpenStatusUsulan={() => setActiveTab('AUDIT')}
            onOpenCurhat={() => setActiveTab('CURHAT')}
            onOpenGuide={() => setActiveTab('PEDOMAN')}
            onOpenChangePin={() => setChangePinModalOpen(true)}
            onLogout={handleLogout}
          />
        )}

        {activeTab === 'DATA_PENDUDUK' && (
          <>
            {chartFilterBanner && (
              <div className="p-3 bg-app-surface border border-app-border rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="text-app-text">
                  Menampilkan data warga hasil tautan grafik/rekap:{' '}
                  <span className="font-bold text-app-primary">{chartFilterBanner}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setChartFilterBanner('');
                    setFilters(getResetFilters());
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-md cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Tampilkan Semua
                </button>
              </div>
            )}

            <KpiStrip
              kpi={residentData.kpi}
              loading={loadingTable && residentData.rows.length === 0}
              isSimpleMode={isRtRw || displayMode === 'ramah'}
            />

            <FilterToolbar
              role={account.role}
              userRw={account.rw}
              userRt={account.rt}
              filters={filters}
              onChange={(next) => {
                setChartFilterBanner('');
                setFilters(next);
              }}
              onReset={() => {
                setChartFilterBanner('');
                setFilters(getResetFilters());
              }}
              availableRws={residentData.availableRws}
              availableRts={residentData.availableRts}
              onExportFiltered={() => handleExportFiltered()}
              onExportRekap={(scope) => handleExportRekap(scope)}
              onExportRwBundle={() => handleExportRwBundle()}
              onOpenCsvModal={account.role === 'ADMIN' ? () => setCsvModalOpen(true) : undefined}
              exporting={exporting}
            />

            <ResidentTable
              rows={residentData.rows}
              total={residentData.total}
              page={residentData.page}
              pageSize={residentData.pageSize}
              totalPages={residentData.totalPages}
              totalFamilies={residentData.totalFamilies}
              familyTotalCounts={residentData.familyTotalCounts}
              viewMode={viewMode}
              onViewModeChange={handleChangeViewMode}
              isFiltered={Boolean(
                (filters.q && filters.q.trim()) ||
                  (filters.year && filters.year !== 'ALL') ||
                  (filters.program && filters.program !== 'ALL') ||
                  (filters.condition && filters.condition !== 'ALL') ||
                  (filters.rw && filters.rw !== 'ALL') ||
                  (filters.rt && filters.rt !== 'ALL') ||
                  filters.anomalyOnly
              )}
              loading={loadingTable}
              isEmptyDb={residentData.isEmptyDb}
              isOfficialDb={residentData.isOfficialDb}
              userRole={account.role}
              displayMode={displayMode}
              onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
              onSelectRow={(row) => setSelectedResidentId(row.id)}
            />
          </>
        )}

        {activeTab === 'REKAPITULASI' && (
          <RekapitulasiView
            role={account.role}
            userRw={account.rw}
            userRt={account.rt}
            themeId={themeId}
            onNavigateToData={handleNavigateToData}
            onSelectResident={(id) => setSelectedResidentId(id)}
            onExportRekap={handleExportRekap}
            onExportFiltered={handleExportFiltered}
            onExportRwBundle={handleExportRwBundle}
            onExportIrisan={handleExportIrisan}
            exporting={exporting}
          />
        )}

        {activeTab === 'CURHAT' && (
          <CurhatSariView
            account={account}
            prelinkedResident={prelinkedCurhatResident}
            onClearPrelinked={() => setPrelinkedCurhatResident(null)}
          />
        )}

        {activeTab === 'AUDIT' && (
          <AuditLogView
            userRole={account.role}
            onSelectResident={(id) => setSelectedResidentId(id)}
            onChanged={(msg) => {
              loadResidents();
              loadPendingCount();
              if (msg) showToast(msg);
            }}
          />
        )}

        {activeTab === 'ACCOUNTS' && account.role === 'ADMIN' && (
          <AccountsManagerView onToast={showToast} />
        )}

        {activeTab === 'PRESENTASI' && account.role === 'ADMIN' && (
          <PresentationView onToast={showToast} />
        )}

        {activeTab === 'PEDOMAN' && (
          <GuideView
            userRole={account.role}
            kodeWilayah={account.kodeWilayah}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}
      </main>

      <footer className="print:hidden border-t-2 border-app-border bg-app-surface py-4 px-6 text-center text-xs font-medium text-app-text">
        <SawargaTitle /> · <span className="font-bold text-[#0F47A8]">S</span>arana{' '}
        <span className="font-bold text-[#C61D3A]">A</span>kses{' '}
        <span className="font-bold text-[#0B7A3A]">Warga</span> Menuju{' '}
        <span className="font-bold text-[#B56500]">Sejahtera</span> · Pemerintah Kelurahan Mekarsari
      </footer>

      {/* Resident Detail & Edit Modal */}
      {selectedResidentId && (
        <ResidentDetailModal
          residentId={selectedResidentId}
          userRole={account.role}
          onClose={() => setSelectedResidentId(null)}
          onSaved={(msg) => {
            loadResidents();
            loadPendingCount();
            showToast(msg);
          }}
          onOpenCurhatWithResident={(res) => {
            setSelectedResidentId(null);
            setPrelinkedCurhatResident(res);
            setActiveTab('CURHAT');
          }}
        />
      )}

      {/* Admin-Only CSV Manager Modal */}
      {csvModalOpen && account.role === 'ADMIN' && (
        <CsvManagerModal
          onClose={() => setCsvModalOpen(false)}
          onUpdated={(msg) => {
            loadResidents();
            loadPendingCount();
            showToast(msg);
          }}
        />
      )}

      {/* Self-Service Change PIN Modal (All Roles: Admin, Ketua RW, Ketua RT) */}
      {changePinModalOpen && (
        <ChangePinModal
          kodeWilayah={account.kodeWilayah}
          nama={account.nama}
          jabatan={account.jabatan}
          onClose={() => setChangePinModalOpen(false)}
          onSuccess={(msg) => showToast(msg)}
        />
      )}
    </div>
  );
}
