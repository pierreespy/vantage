/**
 * Vantage design tokens — FT/Bloomberg palette, ported 1:1 from the
 * "Vantage App iOS" design (paper/ivory ground, ink text, pétrole accent).
 */

export const colors = {
  /** Warm ivory paper — the app background. */
  paper: '#F9EFE3',
  /** Near-black editorial ink. */
  ink: '#22201D',
  /** Pétrole — the brand accent ("CHRONICLE", kickers, deal amounts). */
  accent: '#0B4F6C',
  accentDark: '#08394e',
  /** Claret — rubric labels (Brèves · Europe, Anatomie…). */
  claret: '#8A2B2B',

  /** Canvas behind the phone frame (design page background). */
  canvas: '#d9ccb8',
  /** Physical phone frame. */
  frame: '#0d0d0f',

  /** Text greys, from darkest to lightest. */
  ink90: '#2a2620',
  ink80: '#3a352e',
  ink70: '#4a443c',
  ink60: '#6b6257',
  ink50: '#8a8378',
  ink40: '#a49b8c',

  /** Ticker / legend semantics. */
  levGreen: '#2E8B57', // levée (fundraise) — legend
  mnaAmber: '#B8862A', // M&A — legend + Linker anatomy
  tickerLev: '#5FB98C', // levée delta on ink chip
  tickerMna: '#E5B85C', // M&A delta on ink chip
  tickerReg: '#8EC3DA', // réglementaire (CE, FDA, remboursement) on ink chip
  tickerTech: '#E59A9A', // avancée tech / clinique on ink chip
  tickerNew: '#F2D79A', // naissance (création, spin-off) on ink chip
  weatherAmber: '#C9982B',

  white: '#ffffff',
} as const;

/** Hairline / border helpers built on the ink hue (34,32,29). */
export const border = {
  faint: 'rgba(34,32,29,0.10)',
  light: 'rgba(34,32,29,0.12)',
  soft: 'rgba(34,32,29,0.14)',
  medium: 'rgba(34,32,29,0.16)',
  strong: 'rgba(34,32,29,0.18)',
  firm: 'rgba(34,32,29,0.22)',
  bold: 'rgba(34,32,29,0.25)',
  divider: 'rgba(34,32,29,0.3)',
  starIdle: 'rgba(34,32,29,0.28)',
  /** Pétrole (accent) borders, for accented surfaces on paper. */
  accentFaint: 'rgba(11,79,108,0.12)',
  accent: 'rgba(11,79,108,0.16)',
  accentStrong: 'rgba(11,79,108,0.22)',
} as const;

/** Filets éditoriaux (direction « quotidien classique ») : on sépare par des filets,
 *  jamais par des boîtes. `hair` entre articles, `ink` pour les intertitres, `heavy`
 *  pour le double filet sous le titre du journal. */
export const rule = {
  hair: 'rgba(34,32,29,0.16)',
  dotted: 'rgba(34,32,29,0.35)',
  ink: colors.ink,
  heavy: 3,
  thin: 1,
  hairWidth: 1,
} as const;

/** Grille de 4/8 pt. Les écarts suivent la relation : serré dans un article, large entre
 *  deux parties du journal. */
export const space = {
  xxs: 2,
  xs: 4,
  s: 8,
  m: 12,
  l: 16,
  xl: 20,
  xxl: 24,
  section: 40,
  page: 20,
} as const;

/** Échelle typographique (taille / interlignage). Peu de tailles, mais très contrastées. */
export const type = {
  masthead: { fontSize: 40, lineHeight: 40 },
  lead: { fontSize: 30, lineHeight: 33 },
  headline: { fontSize: 21, lineHeight: 25 },
  title: { fontSize: 17, lineHeight: 21.5 },
  deck: { fontSize: 17, lineHeight: 26 },
  body: { fontSize: 15, lineHeight: 22.5 },
  small: { fontSize: 13.5, lineHeight: 19.5 },
  label: { fontSize: 11, letterSpacing: 1.4 },
  meta: { fontSize: 11, letterSpacing: 0.8 },
  figure: { fontSize: 52, lineHeight: 52 },
} as const;

/** Frosted panel tints (tab bar, native headers). */
export const glass = {
  panel: 'rgba(249,239,227,0.9)',
  header: 'rgba(249,239,227,0.92)',
  scrim: 'rgba(24,22,20,0.42)',
  cardFill: 'rgba(255,255,255,0.4)',
  /** Faint pétrole (accent #0B4F6C) washes — for accented surfaces on paper. */
  accentTint: 'rgba(11,79,108,0.06)',
  accentFill: 'rgba(11,79,108,0.08)',
  accentFillFaint: 'rgba(11,79,108,0.04)',
} as const;

/** Largeurs max (iPad) : au-delà, le contenu se centre sur fond papier. Toutes dépassent
 *  la largeur d'un iPhone (≤ 440 pt), donc sans effet sur iPhone. */
export const layout = {
  /** Colonne des écrans (onglets, Glossaire) et barre d'onglets : remplit l'iPad 13" en portrait (1032 pt), plafonnée en paysage. */
  maxContentWidth: 1100,
  /** Cartes et feuilles modales (consentement, notifs, Favoris). */
  maxSheetWidth: 560,
  /** Colonne de lecture (iPad) : un texte de presse ne dépasse pas ~70 signes. */
  readingWidth: 680,
};
