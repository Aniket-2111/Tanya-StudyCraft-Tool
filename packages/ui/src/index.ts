export const DESIGN_TOKENS = {
  colors: {
    brand: {
      50: '#FAFAFA',
      100: '#F5F5F5',
      500: '#525252',
      600: '#171717',
      700: '#0A0A0A',
      900: '#000000',
    },
    accent: {
      teal: '#171717',
      emerald: '#262626',
      amber: '#404040',
      rose: '#171717',
      sky: '#525252',
    },
    light: {
      bg: '#FFFFFF',
      surface: '#FFFFFF',
      surfaceMuted: '#F5F5F5',
      border: '#E5E5E5',
      text: '#0A0A0A',
      textMuted: '#404040',
      textSubtle: '#737373',
    },
    dark: {
      bg: '#0A0A0A',
      surface: '#111111',
      surfaceMuted: '#1A1A1A',
      border: '#262626',
      text: '#FAFAFA',
      textMuted: '#D4D4D4',
      textSubtle: '#A3A3A3',
    },
  },
  radii: {
    sm: 6,
    md: 8,
    lg: 10,
    xl: 12,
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
