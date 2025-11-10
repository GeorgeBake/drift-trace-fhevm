/**
 * Design Tokens - Deterministic from project seed
 * Seed: ba77b25360bd4af0a3d7f987c9d5479ce2bbda331423245f29f14b81419e7d5d
 * Generated from: SHA256("DriftTrace" + "Sepolia" + "202411" + "FHECommuteTracker.sol")
 */

export const designTokens = {
  colors: {
    light: {
      primary: '#22b3c3', // HSL(186°, 70%, 45%) - Cyan-blue, represents trust & privacy
      secondary: '#2fd22d', // HSL(119°, 65%, 50%) - Green, represents sustainability
      accent: '#36e2dd', // HSL(178°, 75%, 55%) - Cyan-green, represents energy & highlights
      background: '#FFFFFF',
      backgroundSecondary: '#F3F4F6',
      foreground: '#111827',
      foregroundSecondary: '#6B7280',
      border: '#E5E7EB',
      muted: '#F9FAFB',
      mutedForeground: '#6B7280',
      card: '#FFFFFF',
      cardForeground: '#111827',
      popover: '#FFFFFF',
      popoverForeground: '#111827',
      destructive: '#EF4444',
      destructiveForeground: '#FFFFFF',
      ring: '#22b3c3',
      chart: {
        1: '#22b3c3',
        2: '#2fd22d',
        3: '#36e2dd',
        4: '#F59E0B',
        5: '#8B5CF6',
      },
    },
    dark: {
      primary: '#22b3c3',
      secondary: '#2fd22d',
      accent: '#36e2dd',
      background: '#111827',
      backgroundSecondary: '#1F2937',
      foreground: '#F9FAFB',
      foregroundSecondary: '#9CA3AF',
      border: '#374151',
      muted: '#1F2937',
      mutedForeground: '#9CA3AF',
      card: '#1F2937',
      cardForeground: '#F9FAFB',
      popover: '#1F2937',
      popoverForeground: '#F9FAFB',
      destructive: '#EF4444',
      destructiveForeground: '#FFFFFF',
      ring: '#22b3c3',
      chart: {
        1: '#22b3c3',
        2: '#2fd22d',
        3: '#36e2dd',
        4: '#F59E0B',
        5: '#8B5CF6',
      },
    },
  },
  typography: {
    fontFamily: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
      mono: ['JetBrains Mono', 'monospace'],
    },
    fontSize: {
      xs: ['0.75rem', { lineHeight: '1rem' }],
      sm: ['0.875rem', { lineHeight: '1.25rem' }],
      base: ['1rem', { lineHeight: '1.5rem' }],
      lg: ['1.125rem', { lineHeight: '1.75rem' }],
      xl: ['1.25rem', { lineHeight: '1.75rem' }],
      '2xl': ['1.5rem', { lineHeight: '2rem' }],
      '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
      '4xl': ['2.25rem', { lineHeight: '2.5rem' }],
      '5xl': ['3rem', { lineHeight: '1' }],
    },
    fontWeight: {
      normal: '400',
      medium: '500',
      semibold: '600',
      bold: '700',
    },
  },
  spacing: {
    compact: {
      xs: '0.25rem',
      sm: '0.5rem',
      md: '0.75rem',
      lg: '1rem',
      xl: '1.5rem',
      '2xl': '2rem',
    },
    comfortable: {
      xs: '0.5rem',
      sm: '0.75rem',
      md: '1rem',
      lg: '1.5rem',
      xl: '2rem',
      '2xl': '3rem',
    },
  },
  borderRadius: {
    sm: '6px',
    md: '8px',
    lg: '12px',
    full: '9999px',
  },
  shadows: {
    sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  },
  breakpoints: {
    mobile: '640px',
    tablet: '1024px',
    desktop: '1024px',
  },
  animation: {
    duration: {
      fast: '200ms',
      normal: '300ms',
      slow: '500ms',
      verySlow: '800ms',
    },
    easing: {
      default: 'cubic-bezier(0.4, 0, 0.2, 1)',
      in: 'cubic-bezier(0.4, 0, 1, 1)',
      out: 'cubic-bezier(0, 0, 0.2, 1)',
      inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    },
  },
} as const;

// Helper to convert hex to HSL for CSS variables
function hexToHsl(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

// Generate CSS variables
export function generateCssVariables(theme: 'light' | 'dark' = 'light'): Record<string, string> {
  const colors = designTokens.colors[theme];
  
  return {
    '--background': hexToHsl(colors.background),
    '--foreground': hexToHsl(colors.foreground),
    '--card': hexToHsl(colors.card),
    '--card-foreground': hexToHsl(colors.cardForeground),
    '--popover': hexToHsl(colors.popover),
    '--popover-foreground': hexToHsl(colors.popoverForeground),
    '--primary': hexToHsl(colors.primary),
    '--primary-foreground': hexToHsl('#FFFFFF'),
    '--secondary': hexToHsl(colors.secondary),
    '--secondary-foreground': hexToHsl('#FFFFFF'),
    '--muted': hexToHsl(colors.muted),
    '--muted-foreground': hexToHsl(colors.mutedForeground),
    '--accent': hexToHsl(colors.accent),
    '--accent-foreground': hexToHsl('#FFFFFF'),
    '--destructive': hexToHsl(colors.destructive),
    '--destructive-foreground': hexToHsl(colors.destructiveForeground),
    '--border': hexToHsl(colors.border),
    '--input': hexToHsl(colors.border),
    '--ring': hexToHsl(colors.ring),
    '--radius': '8px',
    '--chart-1': hexToHsl(colors.chart[1]),
    '--chart-2': hexToHsl(colors.chart[2]),
    '--chart-3': hexToHsl(colors.chart[3]),
    '--chart-4': hexToHsl(colors.chart[4]),
    '--chart-5': hexToHsl(colors.chart[5]),
  };
}




