/** The particles of Nærmynd, on the opening card and in the beakers after it. */
export const GLYPH = {
  'Na⁺': { color: '#7c3aed', text: '#fff' },
  'Cl⁻': { color: '#16a34a', text: '#fff' },
  'H⁺': { color: '#dc2626', text: '#fff' },
  'CH₃COO⁻': { color: '#fdba74', text: '#7c2d12' },
  'CH₃COOH': { color: '#fb923c', text: '#431407' },
  'C₆H₁₂O₆': { color: '#fde68a', text: '#713f12' },
} as const;
export type Glyph = keyof typeof GLYPH;
