/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#09101D',
          900: '#0F172A',
          800: '#1E293B',
          700: '#334155',
          600: '#475569',
        },
        electric: {
          400: '#3B82F6',
          500: '#1D4ED8',
          600: '#1E40AF',
          DEFAULT: '#1D4ED8',
          glow: '#2563EB',
        },
        dark: {
          bg: '#0B1120',
          card: '#111827',
          surface: '#1E293B',
          border: 'rgba(255, 255, 255, 0.10)',
          subtle: '#334155',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'glow': '0 6px 18px -4px rgba(29, 78, 216, 0.28)',
        'glow-lg': '0 14px 32px -8px rgba(15, 23, 42, 0.28)',
        'premium': '0 16px 36px -12px rgba(15, 23, 42, 0.35)',
        'glass': '0 8px 24px -6px rgba(15, 23, 42, 0.22)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out forwards',
        'slide-up': 'slideUp 0.6s ease-out forwards',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}

