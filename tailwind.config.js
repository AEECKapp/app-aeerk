/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {

        // ══════════════════════════════════════════════════════════════════
        //  CHARTE GRAPHIQUE OFFICIELLE — AEECK
        //  Couleurs extraites du logo (fond jaune-or, bleu royal, vert
        //  baobab, marron tronc, fonds sombres pour le mode nuit).
        // ══════════════════════════════════════════════════════════════════
        aeeck: {
          yellow:   '#F4E24A',   // Jaune or du fond du logo
          blue:     '#2A52BE',   // Bleu royal (texte et livre)
          green:    '#38A344',   // Vert nature du baobab
          brown:    '#6E4720',   // Marron du tronc
          darkBg:   '#121214',   // Fond sombre général (mode nuit)
          darkCard: '#1A1A1E',   // Fond des cartes en mode nuit
        },

        // ══════════════════════════════════════════════════════════════════
        //  EMERALD → Vert AEECK (#38A344)
        //  Remplace la palette Tailwind standard : tous les composants
        //  utilisant bg-emerald-*, text-emerald-*, border-emerald-*
        //  basculent automatiquement vers la couleur officielle AEECK.
        //  Gamme calculée autour de H=126° S=49% avec #38A344 en 500.
        // ══════════════════════════════════════════════════════════════════
        emerald: {
          50:  '#edfaf0',
          100: '#d4f2d9',
          200: '#aae5b3',
          300: '#74d080',
          400: '#4aba59',
          500: '#38a344',   // ← couleur officielle AEECK
          600: '#2c8637',
          700: '#22692b',
          800: '#1a5021',
          900: '#123817',
          950: '#0b2410',
        },

        // ══════════════════════════════════════════════════════════════════
        //  GOLD — Palette ambre (inchangée, utilisée pour les accents
        //  chauds : alertes, élections, badges cotisation)
        // ══════════════════════════════════════════════════════════════════
        gold: {
          50:  '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
        },

        // ══════════════════════════════════════════════════════════════════
        //  BLUE → Bleu AEECK (#2A52BE)
        //  Gamme calculée autour de H=224° S=64% avec #2A52BE en 500.
        //  Utilisée pour les badges info, liens, caravane, états neutres.
        // ══════════════════════════════════════════════════════════════════
        blue: {
          50:  '#eef2fd',
          100: '#d5dff9',
          200: '#adbff4',
          300: '#7595ea',
          400: '#4a6ede',
          500: '#2A52BE',   // ← bleu royal AEECK
          600: '#2244a0',
          700: '#1a3580',
          800: '#12285f',
          900: '#0c1c42',
          950: '#070f25',
        },

        // ══════════════════════════════════════════════════════════════════
        //  GRAY — Override des fonds sombres avec la charte AEECK
        //  gray-800  → #1A1A1E  (darkCard  : fond des cartes en nuit)
        //  gray-900  → #16161A  (intermédiaire)
        //  gray-950  → #121214  (darkBg    : fond de page en nuit)
        //  Tous les dark:bg-gray-8xx / 950 du codebase s'adaptent
        //  automatiquement sans modifier aucun composant.
        // ══════════════════════════════════════════════════════════════════
        gray: {
          800: '#1A1A1E',   // darkCard AEECK
          900: '#16161A',   // intermédiaire
          950: '#121214',   // darkBg AEECK
        },

      },

      // ── Typographie ──────────────────────────────────────────────────────
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },

      // ── Animations ───────────────────────────────────────────────────────
      animation: {
        'fade-in':  'fadeIn 0.3s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: 0 },                            to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: 'translateY(16px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
      },

      // ── Ombres personnalisées ─────────────────────────────────────────────
      boxShadow: {
        'aeeck':      '0 4px 24px 0 rgba(56, 163, 68, 0.15)',   // halo vert AEECK
        'aeeck-blue': '0 4px 24px 0 rgba(42,  82, 190, 0.18)',  // halo bleu
        'aeeck-gold': '0 4px 24px 0 rgba(244,226, 74, 0.20)',   // halo jaune
      },
    },
  },
  plugins: [],
};
