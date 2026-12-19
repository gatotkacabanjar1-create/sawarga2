import React from 'react';
import type { ResidentSummaryKpi } from '../../shared/types';

interface KpiStripProps {
  kpi: ResidentSummaryKpi;
  loading?: boolean;
  isSimpleMode?: boolean;
}

export const KpiStrip: React.FC<KpiStripProps> = ({ kpi, loading, isSimpleMode }) => {
  const fmt = (n: number) => n.toLocaleString('id-ID');

  if (isSimpleMode) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
        <div className="bg-app-surface border border-app-border rounded-xl px-3 py-2.5 sm:px-3.5 sm:py-3">
          <div className="text-[11px] sm:text-xs font-semibold text-app-muted truncate">
            Jumlah Warga
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
            <span className="text-lg sm:text-xl font-bold font-mono tabular-nums text-app-primary leading-tight">
              {loading ? '—' : fmt(kpi.totalWarga)}
            </span>
            <span className="text-[11px] text-app-muted tabular-nums">
              {loading ? '' : `(${fmt(kpi.totalKk)} KK)`}
            </span>
          </div>
        </div>

        <div className="bg-app-surface border border-app-border rounded-xl px-3 py-2.5 sm:px-3.5 sm:py-3">
          <div className="text-[11px] sm:text-xs font-semibold text-app-muted truncate">
            Terima Bantuan
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
            <span className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[#1B7A43] leading-tight">
              {loading ? '—' : fmt(kpi.penerimaBantuan)}
            </span>
            <span className="text-[11px] font-semibold text-[#1B7A43] tabular-nums">
              {loading ? '' : `${kpi.cakupanBantuanPersen}%`}
            </span>
          </div>
        </div>

        <div className="bg-app-surface border border-app-border rounded-xl px-3 py-2.5 sm:px-3.5 sm:py-3">
          <div className="text-[11px] sm:text-xs font-semibold text-app-muted truncate">
            Lansia (60+)
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="text-lg sm:text-xl font-bold font-mono tabular-nums text-app-text leading-tight">
              {loading ? '—' : fmt(kpi.totalLansia)}
            </span>
            <span className="text-[11px] text-app-muted">orang</span>
          </div>
        </div>

        <div className="bg-app-surface border border-app-border rounded-xl px-3 py-2.5 sm:px-3.5 sm:py-3">
          <div className="text-[11px] sm:text-xs font-semibold text-app-muted truncate">
            Perlu Dicek
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[#9A6315] leading-tight">
              {loading ? '—' : fmt(kpi.anomaliCount)}
            </span>
            <span className="text-[11px] text-app-muted">RT/RW 00</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-2.5">
      <div className="bg-app-surface border border-app-border rounded-xl px-3 py-2.5">
        <div className="text-[11px] font-medium text-app-muted truncate">Total Warga &amp; KK</div>
        <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
          <span className="text-lg sm:text-xl font-bold font-mono tabular-nums text-app-primary leading-tight">
            {loading ? '—' : fmt(kpi.totalWarga)}
          </span>
          <span className="text-[11px] text-app-muted font-mono tabular-nums">
            / {loading ? '—' : fmt(kpi.totalKk)} KK
          </span>
        </div>
      </div>

      <div className="bg-app-surface border border-app-border rounded-xl px-3 py-2.5">
        <div className="text-[11px] font-medium text-app-muted truncate">Lansia (60+)</div>
        <div className="mt-0.5 flex items-baseline gap-1.5">
          <span className="text-lg sm:text-xl font-bold font-mono tabular-nums text-app-text leading-tight">
            {loading ? '—' : fmt(kpi.totalLansia)}
          </span>
          <span className="text-[11px] text-app-muted font-mono tabular-nums">
            {kpi.totalWarga > 0 ? `(${((kpi.totalLansia / kpi.totalWarga) * 100).toFixed(1)}%)` : ''}
          </span>
        </div>
      </div>

      <div className="bg-app-surface border border-app-border rounded-xl px-3 py-2.5">
        <div className="text-[11px] font-medium text-app-muted truncate">Penerima Bantuan</div>
        <div className="mt-0.5 flex items-baseline gap-1.5">
          <span className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[#1B7A43] leading-tight">
            {loading ? '—' : fmt(kpi.penerimaBantuan)}
          </span>
          <span className="text-[11px] font-semibold font-mono tabular-nums text-[#1B7A43]">
            {loading ? '' : `${kpi.cakupanBantuanPersen}%`}
          </span>
        </div>
      </div>

      <div className="bg-app-surface border border-app-border rounded-xl px-3 py-2.5">
        <div className="text-[11px] font-medium text-app-muted truncate">Desil 1–2 / Blm</div>
        <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
          <span className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[#9A6315] leading-tight">
            {loading ? '—' : fmt(kpi.desil12Count)}
          </span>
          <span className="text-[11px] text-app-muted font-mono tabular-nums">
            / {loading ? '—' : fmt(kpi.belumAdaDesilCount)} blm
          </span>
        </div>
      </div>

      <div className="col-span-2 sm:col-span-1 bg-app-surface border border-app-border rounded-xl px-3 py-2.5">
        <div className="text-[11px] font-medium text-app-muted truncate">Diperbaiki &amp; Anomali</div>
        <div className="mt-0.5 flex items-baseline gap-1.5">
          <span className="text-lg sm:text-xl font-bold font-mono tabular-nums text-app-primary leading-tight">
            {loading ? '—' : fmt(kpi.editedCount)}
          </span>
          <span className="text-[11px] font-mono tabular-nums text-[#A93232]">
            · {loading ? '—' : fmt(kpi.anomaliCount)} anomali
          </span>
        </div>
      </div>
    </div>
  );
};
