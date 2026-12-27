/**
 * The particles of Nærmynd, on the opening card and in the beakers after it, in the colours every
 * game gives them (docs/game-ux-standard.md): a weak acid blue, its anion green, H⁺ red, and
 * Na⁺ and Cl⁻ pale, as `ParticleBeaker` draws them.
 */
export const GLYPH = {
  'Na⁺': { color: '#d6d3d1', text: '#292524' },
  'Cl⁻': { color: '#d9f99d', text: '#365314' },
  'H⁺': { color: '#dc2626', text: '#fff' },
  'CH₃COO⁻': { color: '#86efac', text: '#14532d' },
  'CH₃COOH': { color: '#93c5fd', text: '#1e3a8a' },
  'C₆H₁₂O₆': { color: '#fde68a', text: '#713f12' },
} as const;
export type Glyph = keyof typeof GLYPH;
