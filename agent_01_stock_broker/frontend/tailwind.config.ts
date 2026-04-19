import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
          950: '#1e1b4b',
        },
        // Rich slate-ish ink for dark surfaces
        ink: {
          50:  '#f7f8fb',
          100: '#eceff5',
          200: '#d6dbe5',
          300: '#a7afc0',
          400: '#6d7690',
          500: '#4b5472',
          600: '#303a58',
          700: '#232a44',
          800: '#181d33',
          900: '#0f1326',
          950: '#0b1020',
        },
        emerald: {
          450: '#10b981',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica',
          'Arial',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Consolas',
          'monospace',
        ],
      },
      boxShadow: {
        'soft': '0 1px 2px 0 rgba(15,19,38,0.04), 0 8px 24px -8px rgba(15,19,38,0.08)',
        'raise': '0 10px 30px -12px rgba(79,70,229,0.35)',
        'glow-brand': '0 0 0 1px rgba(99,102,241,0.35), 0 8px 30px -4px rgba(99,102,241,0.35)',
      },
      backgroundImage: {
        'hero-gradient':
          'radial-gradient(1200px 400px at 0% 0%, rgba(99,102,241,0.35), transparent 60%), radial-gradient(900px 400px at 100% 0%, rgba(16,185,129,0.20), transparent 55%), linear-gradient(135deg, #0b1020 0%, #181d33 60%, #1e1b4b 100%)',
        'card-sheen':
          'linear-gradient(135deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.0) 50%)',
        'brand-gradient': 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #06b6d4 100%)',
        'success-gradient': 'linear-gradient(135deg, #10b981 0%, #14b8a6 100%)',
        'danger-gradient': 'linear-gradient(135deg, #f43f5e 0%, #f97316 100%)',
      },
      screens: {
        xs: '375px',
      },
      keyframes: {
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'float-in': {
          '0%': { opacity: '0', transform: 'scale(0.98)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
      },
      animation: {
        'fade-in-up': 'fade-in-up 0.35s ease-out both',
        'float-in': 'float-in 0.35s ease-out both',
        'shimmer': 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [],
}

export default config
