import React, { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { PORTAL_THEMES, type PortalTheme, type ThemeId } from '../lib/theme';

interface ThemePickerProps {
  themeId: ThemeId;
  onChange: (nextId: ThemeId) => void;
}

const SwatchTile: React.FC<{
  theme: PortalTheme;
  selected: boolean;
  onSelect: () => void;
}> = ({ theme, selected, onSelect }) => (
  <button
    type="button"
    onClick={onSelect}
    title={theme.name}
    aria-label={theme.name}
    aria-pressed={selected}
    className={`relative w-full h-11 rounded-lg border-2 p-1 flex flex-col justify-between overflow-hidden transition-transform cursor-pointer hover:scale-[1.04] focus:outline-none focus:ring-2 focus:ring-app-primary ${
      selected
        ? 'border-app-primary ring-2 ring-app-primary/35 shadow-xs'
        : 'border-black/15 hover:border-app-primary/70'
    }`}
    style={{ backgroundColor: theme.canvasHex }}
  >
    <div
      className="h-2 w-full rounded-[3px]"
      style={{ backgroundColor: theme.primaryHex }}
    />
    <div className="flex items-end gap-1">
      <div className="flex-1 h-4 rounded-[3px] bg-white border border-black/15" />
      <div
        className="w-3 h-4 rounded-[3px] shrink-0"
        style={{ backgroundColor: theme.accentHex }}
      />
    </div>
    {selected && (
      <span
        className="absolute top-0.5 right-0.5 inline-flex items-center justify-center w-4 h-4 rounded-full text-white shadow-xs"
        style={{ backgroundColor: theme.primaryHex }}
      >
        <Check className="w-2.5 h-2.5 stroke-[3]" />
      </span>
    )}
  </button>
);

export const ThemePicker: React.FC<ThemePickerProps> = ({ themeId, onChange }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const active = PORTAL_THEMES.find((t) => t.id === themeId) || PORTAL_THEMES[0];
  const tegasThemes = PORTAL_THEMES.filter((t) => t.tone === 'tegas');
  const softThemes = PORTAL_THEMES.filter((t) => t.tone === 'soft');

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Pilih warna"
        title={`Warna: ${active.name}`}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-bold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
      >
        <span
          className="w-3.5 h-3.5 rounded-full border-2 border-white shadow-xs shrink-0"
          style={{ backgroundColor: active.swatchHex }}
        />
        <Palette className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">Warna</span>
      </button>

      {open && (
        <div
          className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-auto sm:mt-2 w-[252px] bg-app-surface border-2 border-app-border rounded-xl shadow-xl p-3 z-50 space-y-2.5"
          role="dialog"
          aria-label="Contoh warna"
        >
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-app-muted px-0.5">
              Tegas
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {tegasThemes.map((t) => (
                <SwatchTile
                  key={t.id}
                  theme={t}
                  selected={t.id === themeId}
                  onSelect={() => {
                    onChange(t.id);
                    setOpen(false);
                  }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-app-border-soft">
            <div className="text-[11px] font-bold uppercase tracking-wider text-app-muted px-0.5">
              Soft
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {softThemes.map((t) => (
                <SwatchTile
                  key={t.id}
                  theme={t}
                  selected={t.id === themeId}
                  onSelect={() => {
                    onChange(t.id);
                    setOpen(false);
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
