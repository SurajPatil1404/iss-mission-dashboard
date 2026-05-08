/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      colors: {
        space: {
          950: '#020408',
          900: '#050c14',
          800: '#091424',
          700: '#0d1f38',
          600: '#132b4e',
        },
      },
      animation: {
        'spin-slow': 'spin 20s linear infinite',
        'ping-slow': 'ping 2s ease-in-out infinite',
        'glow-pulse': 'glow-pulse 2s ease-in-out infinite',
      },
      keyframes: {
        'glow-pulse': {
          '0%, 100%': { boxShadow: '0 0 5px var(--accent)' },
          '50%': { boxShadow: '0 0 20px var(--accent), 0 0 40px rgba(34,211,238,0.2)' },
        },
      },
    },
  },
  plugins: [],
  // Safelist dynamic color classes used in components
  safelist: [
    { pattern: /^(bg|text|border)-(cyan|violet|amber|emerald|pink|blue|orange|red|teal|indigo|green|slate)-(400|500)\/(10|15|20|25|30|40)$/ },
    { pattern: /^(bg|text|border)-(cyan|violet|amber|emerald|pink|blue|orange|red)-(400|500)$/ },
    'text-primary-var', 'text-secondary-var', 'text-muted-var', 'text-accent',
    'border-subtle', 'bg-card-var', 'glass-card', 'glass-card-hover',
    'stat-value', 'section-label', 'dash-input',
    'toast-success', 'toast-error', 'toast-info', 'toast-item',
  ],
}
