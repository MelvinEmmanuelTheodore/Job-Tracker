/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        surface: {
          950: '#090d14',
          900: '#0f1623',
          850: '#141d2e',
          800: '#1a2538',
          700: '#243249',
        },
        accent: {
          pm: '#38bdf8',      // Track A: Sky blue
          eng: '#a78bfa',     // Track B: Violet
          cad: '#f59e0b',     // Track C: Amber
        },
      },
    },
  },
  plugins: [],
};

