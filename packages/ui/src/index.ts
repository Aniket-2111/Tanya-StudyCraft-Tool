export const DESIGN_TOKENS = {
  colors: {
    brand: {
      50: '#EEF2FF',
      100: '#E0E7FF',
      500: '#6366F1',
      600: '#4F46E5',
      700: '#4338CA',
      900: '#312E81',
    },
    accent: {
      teal: '#0D9488',
      emerald: '#10B981',
      amber: '#F59E0B',
      rose: '#F43F5E',
      sky: '#0EA5E9',
    },
    light: {
      bg: '#F8FAFC',
      surface: '#FFFFFF',
      surfaceMuted: '#F1F5F9',
      border: '#E2E8F0',
      text: '#0F172A',
      textMuted: '#475569',
      textSubtle: '#64748B',
    },
    dark: {
      bg: '#0B1120',
      surface: '#111827',
      surfaceMuted: '#1E293B',
      border: '#334155',
      text: '#F8FAFC',
      textMuted: '#CBD5E1',
      textSubtle: '#94A3B8',
    },
  },
  radii: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    full: 9999,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
} as const;

export function getThemePalette(mode: 'light' | 'dark') {
  return mode === 'dark' ? DESIGN_TOKENS.colors.dark : DESIGN_TOKENS.colors.light;
}
