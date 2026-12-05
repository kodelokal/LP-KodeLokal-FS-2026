// KodeLokal brand theme for Astryx. Values come verbatim from the brand
// tokens that lived in src/app/globals.css (light, dark). Rebuild after edits:
//   npx astryx theme build src/themes/kodelokal/kodelokalTheme.ts
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';

const SANS = 'ui-sans-serif, system-ui, sans-serif';

export const kodelokalTheme = defineTheme({
  name: 'kodelokal',
  extends: neutralTheme,

  typography: {
    scale: {base: 14, ratio: 1.2},
    // next/font loads the files; the theme only points at its variables.
    body: {family: 'var(--font-plus-jakarta)', fallbacks: SANS},
    heading: {family: 'var(--font-plus-jakarta)', fallbacks: SANS, weight: 'bold'},
    code: {family: 'var(--font-jetbrains-mono)', fallbacks: 'ui-monospace, SFMono-Regular, monospace'},
  },

  tokens: {
    // Orange CTA (--brand-orange), set explicitly: the `color.accent` seed
    // shifts it to #AA3700/#FFB58A. White on #ea6c1f is 3.15:1 (fails 4.5:1),
    // so text on the accent is navy --text-primary (4.65:1) / dark canvas (7.35:1).
    '--color-accent': ['#ea6c1f', '#f5843d'],
    '--color-accent-muted': ['#ea6c1f33', '#f5843d3f'],
    '--color-on-accent': ['#102a43', '#08131f'],

    // Surfaces: --bg-canvas, --bg-surface, --bg-subtle, --bg-elevated
    '--color-background-body': ['#fafbfd', '#08131f'],
    '--color-background-surface': ['#ffffff', '#0f2033'],
    '--color-background-card': ['#ffffff', '#0f2033'],
    '--color-background-popover': ['#ffffff', '#12263b'],
    '--color-background-muted': ['#edf5fc', '#152b42'],

    // Text: --text-primary, --text-secondary
    '--color-text-primary': ['#102a43', '#eef5fb'],
    '--color-text-secondary': ['#486581', '#a8c2d8'],
    '--color-icon-primary': ['#102a43', '#eef5fb'],
    '--color-icon-secondary': ['#486581', '#a8c2d8'],

    // Links / accent text use brand blue (orange text fails 4.5:1 on white).
    // Light uses --brand-blue-dark (5.2:1), dark uses --brand-blue (7.9:1).
    '--color-text-accent': ['#1d6fa8', '#56b0ec'],
    '--color-icon-accent': ['#3592d4', '#56b0ec'],
    '--focus-outline-color': ['#3592d4', '#56b0ec'],

    // Borders: --border-subtle, --border-strong
    '--color-border': ['#dce8f3', 'rgba(148, 197, 235, 0.14)'],
    '--color-border-emphasized': ['#c2d7ea', 'rgba(148, 197, 235, 0.25)'],

    // Shape close to the old .btn-* (0.85rem), .input-field (0.75rem), cards (1rem+).
    '--radius-inner': '0.5rem',
    '--radius-element': '0.75rem',
    '--radius-container': '1rem',
    '--radius-page': '1.5rem',
  },

  components: {
    // Selected admin menu item keeps the old brand-blue highlight
    // (same pairs as the brand-blue button: 5.4:1 light, 7.9:1 dark).
    'side-nav-item': {
      selected: {
        backgroundColor: 'light-dark(#1d6fa8, #56b0ec)',
        color: 'light-dark(#ffffff, #08131f)',
        '--color-text-primary': 'light-dark(#ffffff, #08131f)',
        '--color-icon-primary': 'light-dark(#ffffff, #08131f)',
      },
    },
    // Old .btn-blue. Light uses --brand-blue-dark so white text keeps 5.4:1;
    // dark uses --brand-blue with dark text (7.9:1).
    button: {
      'variant:brand-blue': {
        backgroundColor: 'light-dark(#1d6fa8, #56b0ec)',
        color: 'light-dark(#ffffff, #08131f)',
      },
    },
  },
});
