/**
 * Flokkun efnahvarfa (classifying reactions), book ch04/m68710 — the module
 * this game is built on. Siggi's Phase 4 ruling (2026-11-15): recognition
 * only, in year 1. No oxidation numbers are worked and no pH is computed; the
 * student says which kind of reaction an equation is, from what can be seen
 * in it. Redox and acid–base in depth stay in years 2 and 3.
 *
 * Terms: `útfellingarhvarf` and `brunaefnahvarf` are `ordabok.md`'s (the book
 * writes `brunahvörf`; the glossary entry is Siggi's 2026-08-27 ruling),
 * `redox-hvarf` is `ordabok.md`'s, and `sýru-basa hvarf` is the book's term,
 * which the glossary does not list.
 */

export type ReactionType = 'utfelling' | 'syrubasa' | 'redox' | 'bruni';

export const TYPE_LABEL: Record<ReactionType, string> = {
  utfelling: 'Útfellingarhvarf',
  syrubasa: 'Sýru-basa hvarf',
  redox: 'Redox-hvarf',
  bruni: 'Brunaefnahvarf',
};

export const TYPE_ORDER: ReactionType[] = ['utfelling', 'syrubasa', 'redox', 'bruni'];

/** What gives each type away, shown with every verdict. */
export const TYPE_SIGN: Record<ReactionType, string> = {
  utfelling: 'Tvær lausnir (aq) mynda fast efni (s), botnfall.',
  syrubasa:
    'Sýra, t.d. HCl, gefur vetnisjón (H⁺) og basi, t.d. NaOH, tekur við henni. Oft myndast salt og vatn.',
  redox:
    'Rafeindir flytjast milli atóma. Það sést oft á því að frumefni, t.d. Zn eða Cl₂, stendur eitt og sér öðrum megin örvarinnar.',
  bruni: 'Efni hvarfast við O₂ og gefur frá sér varma og ljós. Efni úr C og H gefa CO₂ og H₂O.',
};

/** A combustion shows the sign of a redox reaction too, so the page says which of the two to pick. */
export const COMBUSTION_TOO = 'Brunaefnahvarf er líka redox-hvarf, en þá velur þú brunaefnahvarf.';

export interface ReactionItem {
  id: string;
  equation: string;
  context?: string;
  type: ReactionType;
  /** Why this one, where the equation could mislead. */
  note?: string;
}

export const REACTION_ITEMS: ReactionItem[] = [
  {
    id: 'agcl',
    equation: 'AgNO₃(aq) + NaCl(aq) → AgCl(s) + NaNO₃(aq)',
    type: 'utfelling',
  },
  {
    id: 'hcl-naoh',
    equation: 'HCl(aq) + NaOH(aq) → NaCl(aq) + H₂O(l)',
    type: 'syrubasa',
  },
  {
    id: 'nacl',
    equation: '2Na(s) + Cl₂(g) → 2NaCl(s)',
    type: 'redox',
    note: 'Natríumatóm gefur klóratómi rafeind og úr verða Na⁺ og Cl⁻. Fast efni myndast, en ekki úr tveimur lausnum.',
  },
  {
    id: 'metan',
    equation: 'CH₄(g) + 2O₂(g) → CO₂(g) + 2H₂O(g)',
    context: 'Jarðgas brennur á gaseldavél.',
    type: 'bruni',
    note: 'Brunaefnahvarf er líka redox-hvarf, en brunaefnahvarf lýsir því betur.',
  },
  {
    id: 'mgoh2',
    equation: 'Mg(OH)₂(s) + 2HCl(aq) → MgCl₂(aq) + 2H₂O(l)',
    context: 'Magnesíummjólk hlutleysir magasýru.',
    type: 'syrubasa',
    note: 'Hér hverfur fast efni í stað þess að myndast: hýdroxíðið er basi sem tekur við H⁺ úr sýrunni.',
  },
  {
    id: 'zn-hcl',
    equation: 'Zn(s) + 2HCl(aq) → ZnCl₂(aq) + H₂(g)',
    type: 'redox',
    note: 'Sýra kemur við sögu, en sinkið gefur rafeindir: Zn verður að Zn²⁺ og H⁺ úr sýrunni að H₂.',
  },
  {
    id: 'pbi2',
    equation: 'Pb(NO₃)₂(aq) + 2KI(aq) → PbI₂(s) + 2KNO₃(aq)',
    type: 'utfelling',
  },
  {
    id: 'cu-ag',
    equation: 'Cu(s) + 2AgNO₃(aq) → Cu(NO₃)₂(aq) + 2Ag(s)',
    type: 'redox',
    note: 'Fast efni myndast, en úr málmi og lausn: koparinn gefur silfurjónunum rafeindir, svo Cu verður að Cu²⁺ og Ag⁺ að Ag.',
  },
  {
    id: 'propan',
    equation: 'C₃H₈(g) + 5O₂(g) → 3CO₂(g) + 4H₂O(g)',
    context: 'Própan brennur á gasgrilli.',
    type: 'bruni',
  },
];
