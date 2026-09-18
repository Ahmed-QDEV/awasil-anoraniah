/** @type {import('tailwindcss').Config} */
export default {
  // Class-based dark mode: toggled by adding/removing `dark` on <html>
  // (see src/hooks/useTheme.js). Lets every dark: utility across the app
  // respond to the header toggle instantly.
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        // Cairo is a friendly, highly-legible Arabic/Latin font — loaded via Google Fonts in index.html
        cairo: ['Cairo', 'sans-serif'],
        // Noto Naskh Arabic — the app's global default font (see index.html
        // <body class="font-noto-naskh">). A classic Naskh book/Quranic
        // style, well suited to a Qaida Nooraniya app. Falls back to Cairo
        // (still Arabic-aware) and then generic serif/sans.
        'noto-naskh': ['"Noto Naskh Arabic"', 'Cairo', 'serif'],
      },
      colors: {
        // These resolve from CSS custom properties (defined in index.css)
        // instead of fixed hex values. Every existing bg-candy-*,
        // text-candy-*, from-candy-* class anywhere in the app therefore
        // automatically re-themes when .theme-pink / .theme-blue /
        // .theme-sapphire is applied on <html> — no per-component edits
        // needed. See src/hooks/useTheme.js for how that class gets set.
        candy: {
          pink: 'var(--candy-pink)',
          purple: 'var(--candy-purple)',
          blue: 'var(--candy-blue)',
          green: 'var(--candy-green)',
          yellow: 'var(--candy-yellow)',
          orange: 'var(--candy-orange)',
        },
      },
      keyframes: {
        pop: {
          '0%': { transform: 'scale(0.9)' },
          '50%': { transform: 'scale(1.06)' },
          '100%': { transform: 'scale(1)' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-2deg)' },
          '50%': { transform: 'rotate(2deg)' },
        },
        floaty: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        gradientMove: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
      animation: {
        pop: 'pop 0.25s ease-out',
        wiggle: 'wiggle 1s ease-in-out infinite',
        floaty: 'floaty 3s ease-in-out infinite',
        // Slow, gentle drift across a 200%-wide gradient canvas (see
        // categoryColors.js) — a colorful "breathing" background for the
        // Level-1 category cards, not fast/distracting.
        'gradient-move': 'gradientMove 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
