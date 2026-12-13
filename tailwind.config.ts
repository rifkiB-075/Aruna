import type { Config } from 'tailwindcss';

// Token mengikuti docs/02-DESIGN-SYSTEM.md + civic_bento_clarity (Stitch)
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  // Mode gelap berbasis class `dark` pada <html> (diatur ThemeToggle + script init di layout)
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Primary (Institutional Teal)
        primary: {
          DEFAULT: 'var(--color-primary)',
          hover: 'var(--color-primary-hover)',
          fixed: 'var(--color-primary-fixed)',
          'fixed-dim': 'var(--color-primary-fixed-dim)',
          container: 'var(--color-primary-container)',
        },
        'on-primary': {
          DEFAULT: 'var(--color-on-primary)',
          fixed: 'var(--color-on-primary-fixed)',
          'fixed-variant': 'var(--color-on-primary-fixed-variant)',
        },
        // Secondary (Warm Terracotta - urgency only)
        secondary: {
          DEFAULT: 'var(--color-secondary)',
          fixed: 'var(--color-secondary-fixed)',
          'fixed-dim': 'var(--color-secondary-fixed-dim)',
        },
        'on-secondary': {
          DEFAULT: 'var(--color-on-secondary)',
          fixed: 'var(--color-on-secondary-fixed)',
        },
        'on-secondary-container': 'var(--color-on-secondary-container)',
        'on-secondary-fixed-variant': 'var(--color-on-secondary-fixed-variant)',
        // Tertiary
        tertiary: {
          DEFAULT: 'var(--color-tertiary)',
          fixed: 'var(--color-tertiary-fixed)',
          'fixed-dim': 'var(--color-tertiary-fixed-dim)',
          container: 'var(--color-tertiary-container)',
        },
        'on-tertiary': 'var(--color-on-tertiary)',
        'on-tertiary-fixed': 'var(--color-on-tertiary-fixed)',
        'on-tertiary-fixed-variant': 'var(--color-on-tertiary-fixed-variant)',
        'on-tertiary-container': 'var(--color-on-tertiary-container)',
        // Surface scale
        surface: 'var(--color-surface)',
        'surface-dim': 'var(--color-surface-dim)',
        'surface-bright': 'var(--color-surface-bright)',
        'surface-container-lowest': 'var(--color-surface-container-lowest)',
        'surface-container-low': 'var(--color-surface-container-low)',
        'surface-container': 'var(--color-surface-container)',
        'surface-container-high': 'var(--color-surface-container-high)',
        'surface-container-highest': 'var(--color-surface-container-highest)',
        'on-surface': 'var(--color-on-surface)',
        'on-surface-variant': 'var(--color-on-surface-variant)',
        // Background
        background: 'var(--color-background)',
        'on-background': 'var(--color-on-background)',
        // Outline
        outline: 'var(--color-outline)',
        'outline-variant': 'var(--color-outline-variant)',
        // Semantic
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        danger: 'var(--color-danger)',
        info: 'var(--color-info)',
        error: {
          DEFAULT: 'var(--color-error)',
          container: 'var(--color-error-container)',
        },
        'on-error': 'var(--color-on-error)',
        'on-error-container': 'var(--color-on-error-container)',
        // Neutral aliases
        'neutral-secondary': 'var(--color-neutral-secondary)',
        'neutral-border': 'var(--color-neutral-border)',
        'page-bg': 'var(--color-page-bg)',
        'surface-tint': 'var(--color-surface-tint)',
      },
      spacing: {
        'space-xs': 'var(--space-xs)',   // 4px
        'space-sm': 'var(--space-sm)',   // 8px
        'space-md': 'var(--space-md)',   // 16px
        'space-lg': 'var(--space-lg)',   // 24px
        'space-xl': 'var(--space-xl)',   // 32px
        'space-2xl': 'var(--space-2xl)', // 48px
        'space-3xl': 'var(--space-3xl)', // 64px
        gutter: 'var(--space-gutter)',        // 24px
        'gutter-mobile': 'var(--space-gutter-mobile)', // 16px
        margin: 'var(--space-margin)',        // 32px
        'margin-mobile': 'var(--space-margin-mobile)', // 16px
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        'plus-jakarta': ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'headline-display': ['36px', { lineHeight: '44px', letterSpacing: '-0.02em', fontWeight: '700' }],
        'headline-display-mobile': ['30px', { lineHeight: '38px', letterSpacing: '-0.015em', fontWeight: '700' }],
        h1: ['30px', { lineHeight: '38px', letterSpacing: '-0.01em', fontWeight: '700' }],
        'h1-mobile': ['26px', { lineHeight: '34px', letterSpacing: '-0.01em', fontWeight: '700' }],
        h2: ['24px', { lineHeight: '32px', letterSpacing: '-0.005em', fontWeight: '600' }],
        h3: ['20px', { lineHeight: '28px', fontWeight: '600' }],
        'body-lg': ['18px', { lineHeight: '30px', fontWeight: '400' }],
        'body-md': ['16px', { lineHeight: '26px', fontWeight: '400' }],
        'label-md': ['16px', { lineHeight: '24px', fontWeight: '600' }],
        'label-sm': ['14px', { lineHeight: '22px', fontWeight: '500' }],
      },
      borderRadius: {
        DEFAULT: '0.25rem',  // 4px - micro elements
        sm: '0.25rem',       // 4px
        md: '0.5rem',        // 8px - standard containers
        lg: '0.75rem',       // 12px
        xl: '1rem',          // 16px - bento cards
        '2xl': '1.5rem',     // 24px
        full: '9999px',
      },
      minHeight: {
        touch: '44px',
        button: '48px',
      },
      minWidth: {
        touch: '44px',
      },
      boxShadow: {
        card: '0 1px 3px rgba(17, 24, 39, 0.05)',
        'card-hover': '0 4px 6px -1px rgba(17, 24, 39, 0.07)',
        modal: '0 10px 15px -3px rgba(17, 24, 39, 0.08)',
      },
    },
  },
  plugins: [],
};

export default config;
