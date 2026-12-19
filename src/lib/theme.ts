export type ThemeId =
  | 'sky'
  | 'emerald'
  | 'warm'
  | 'contrast'
  | 'soft-blue'
  | 'soft-sage'
  | 'soft-cream'
  | 'soft-lavender';

export type ThemeTone = 'tegas' | 'soft';

export interface PortalTheme {
  id: ThemeId;
  name: string;
  tone: ThemeTone;
  swatchHex: string;
  canvasHex: string;
  primaryHex: string;
  accentHex: string;
  chartTotalHex: string;
  chartActiveHex: string;
}

export const PORTAL_THEMES: PortalTheme[] = [
  // === 4 Tema Tegas (Kontras Tinggi) ===
  {
    id: 'sky',
    name: 'Biru Tegas',
    tone: 'tegas',
    swatchHex: '#0B3F7A',
    canvasHex: '#D6E7FA',
    primaryHex: '#0B3F7A',
    accentHex: '#9E5400',
    chartTotalHex: '#4E8CD4',
    chartActiveHex: '#0B3F7A',
  },
  {
    id: 'emerald',
    name: 'Hijau Tegas',
    tone: 'tegas',
    swatchHex: '#0B4F2B',
    canvasHex: '#D2ECDD',
    primaryHex: '#0B4F2B',
    accentHex: '#965000',
    chartTotalHex: '#4FA375',
    chartActiveHex: '#0B4F2B',
  },
  {
    id: 'warm',
    name: 'Madu Tegas',
    tone: 'tegas',
    swatchHex: '#6E330B',
    canvasHex: '#EFE0C7',
    primaryHex: '#6E330B',
    accentHex: '#0C4770',
    chartTotalHex: '#B8844F',
    chartActiveHex: '#6E330B',
  },
  {
    id: 'contrast',
    name: 'Putih 50+',
    tone: 'tegas',
    swatchHex: '#062242',
    canvasHex: '#E4E9EF',
    primaryHex: '#062242',
    accentHex: '#8F4D00',
    chartTotalHex: '#4E6580',
    chartActiveHex: '#062242',
  },

  // === 4 Tema Soft (Lembut & Adem) ===
  {
    id: 'soft-blue',
    name: 'Biru Soft',
    tone: 'soft',
    swatchHex: '#2B6296',
    canvasHex: '#EEF5FC',
    primaryHex: '#2B6296',
    accentHex: '#B37218',
    chartTotalHex: '#96BFE3',
    chartActiveHex: '#2B6296',
  },
  {
    id: 'soft-sage',
    name: 'Sage Soft',
    tone: 'soft',
    swatchHex: '#2F7350',
    canvasHex: '#EEF6F1',
    primaryHex: '#2F7350',
    accentHex: '#AD701E',
    chartTotalHex: '#96C9AD',
    chartActiveHex: '#2F7350',
  },
  {
    id: 'soft-cream',
    name: 'Pasir Soft',
    tone: 'soft',
    swatchHex: '#82562D',
    canvasHex: '#F8F3EA',
    primaryHex: '#82562D',
    accentHex: '#2D6287',
    chartTotalHex: '#D1BA97',
    chartActiveHex: '#82562D',
  },
  {
    id: 'soft-lavender',
    name: 'Ungu Soft',
    tone: 'soft',
    swatchHex: '#524285',
    canvasHex: '#F3EFFA',
    primaryHex: '#524285',
    accentHex: '#AD6D1A',
    chartTotalHex: '#B3A4D6',
    chartActiveHex: '#524285',
  },
];

const THEME_STORAGE_KEY = 'sawarga_theme_id';

export function getSavedThemeId(): ThemeId {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'teal') return 'soft-blue';
    if (saved === 'indigo') return 'soft-lavender';
    if (saved && PORTAL_THEMES.some((t) => t.id === saved)) {
      return saved as ThemeId;
    }
  } catch {
    // ignore storage errors
  }
  return 'sky';
}

export function getThemeConfig(id: ThemeId): PortalTheme {
  return PORTAL_THEMES.find((t) => t.id === id) || PORTAL_THEMES[0];
}

export function applyPortalTheme(id: ThemeId): PortalTheme {
  const theme = getThemeConfig(id);
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme.id);
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme.id);
  } catch {
    // ignore storage errors
  }
  return theme;
}

export type FontScaleId = 'normal' | 'besar' | 'sangat-besar';

export interface FontScaleOption {
  id: FontScaleId;
  label: string;
  shortLabel: string;
  description: string;
}

export const FONT_SCALES: FontScaleOption[] = [
  {
    id: 'normal',
    label: 'Normal',
    shortLabel: 'A',
    description: 'Ukuran standar',
  },
  {
    id: 'besar',
    label: 'Besar',
    shortLabel: 'A+',
    description: 'Huruf besar (nyaman 50+)',
  },
  {
    id: 'sangat-besar',
    label: 'Besar+',
    shortLabel: 'A++',
    description: 'Huruf ekstra besar',
  },
];

const FONT_SCALE_STORAGE_KEY = 'sawarga_font_scale_v1';

export function getSavedFontScale(): FontScaleId | null {
  try {
    const saved = localStorage.getItem(FONT_SCALE_STORAGE_KEY) as FontScaleId | null;
    if (saved && FONT_SCALES.some((s) => s.id === saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function applyFontScale(id: FontScaleId, persist = true): FontScaleId {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-font-scale', id);
  }
  if (persist) {
    try {
      localStorage.setItem(FONT_SCALE_STORAGE_KEY, id);
    } catch {
      // ignore storage errors
    }
  }
  return id;
}

export type DisplayModeId = 'ramah' | 'standar' | 'ringkas';

export interface DisplayModeOption {
  id: DisplayModeId;
  label: string;
  description: string;
}

export const DISPLAY_MODES: DisplayModeOption[] = [
  {
    id: 'ramah',
    label: 'Ramah',
    description: 'Tampilan kartu besar & sederhana (cocok untuk usia 50+ dan HP)',
  },
  {
    id: 'standar',
    label: 'Standar',
    description: 'Tampilan seimbang antara kartu di HP dan tabel di komputer',
  },
  {
    id: 'ringkas',
    label: 'Padat',
    description: 'Tabel rapat untuk memuat lebih banyak data di layar komputer',
  },
];

const DISPLAY_MODE_STORAGE_KEY = 'sawarga_display_mode_v1';

export function getSavedDisplayMode(): DisplayModeId | null {
  try {
    const saved = localStorage.getItem(DISPLAY_MODE_STORAGE_KEY) as DisplayModeId | null;
    if (saved && DISPLAY_MODES.some((m) => m.id === saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function applyDisplayMode(id: DisplayModeId, persist = true): DisplayModeId {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-display-mode', id);
  }
  if (persist) {
    try {
      localStorage.setItem(DISPLAY_MODE_STORAGE_KEY, id);
    } catch {
      // ignore storage errors
    }
  }
  return id;
}
