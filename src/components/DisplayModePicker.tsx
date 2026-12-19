import React from 'react';
import { LayoutGrid } from 'lucide-react';
import { DISPLAY_MODES, type DisplayModeId } from '../lib/theme';

interface DisplayModePickerProps {
  displayMode: DisplayModeId;
  onChange: (next: DisplayModeId) => void;
}

export const DisplayModePicker: React.FC<DisplayModePickerProps> = ({
  displayMode,
  onChange,
}) => {
  return (
    <div
      className="inline-flex items-center gap-0.5 bg-app-surface border border-app-border rounded-lg p-0.5"
      role="group"
      aria-label="Pilih tampilan layar"
    >
      <span className="inline-flex items-center gap-1 pl-1.5 pr-1 text-[11px] font-semibold text-app-muted whitespace-nowrap">
        <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">Tampilan:</span>
      </span>
      {DISPLAY_MODES.map((opt) => {
        const active = opt.id === displayMode;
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
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};
