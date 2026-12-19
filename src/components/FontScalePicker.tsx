import React from 'react';
import { Type } from 'lucide-react';
import { FONT_SCALES, type FontScaleId } from '../lib/theme';

interface FontScalePickerProps {
  fontScale: FontScaleId;
  onChange: (next: FontScaleId) => void;
}

export const FontScalePicker: React.FC<FontScalePickerProps> = ({ fontScale, onChange }) => {
  return (
    <div
      className="inline-flex items-center gap-0.5 bg-app-surface border border-app-border rounded-lg p-0.5"
      role="group"
      aria-label="Pilih ukuran huruf"
    >
      <span className="inline-flex items-center gap-1 pl-1.5 pr-1 text-[11px] font-semibold text-app-muted whitespace-nowrap">
        <Type className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">Huruf:</span>
      </span>
      {FONT_SCALES.map((opt) => {
        const active = opt.id === fontScale;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            title={opt.description}
            aria-pressed={active}
            className={`px-2 py-1 text-[11px] sm:text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[28px] sm:min-h-[30px] ${
              active
                ? 'bg-app-primary text-white'
                : 'text-app-primary hover:bg-app-hover'
            }`}
          >
            <span className="sm:hidden">{opt.shortLabel}</span>
            <span className="hidden sm:inline">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};
