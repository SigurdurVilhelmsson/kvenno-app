/**
 * The compounds Reynsluformúlur teaches with.
 *
 * **Content harvested from the frozen `namsbokasafn-leikir` game
 * `hlutfallsgreining`, with its three data defects fixed first.** The roadmap's
 * instruction was literally "fix three data defects before porting anything",
 * and `ORPHANED_GAMES_ASSESSMENT.md:338` named them. All three were re-verified
 * by arithmetic before anything was ported, because two of Phase 3's four
 * harvest rows turned out to have false premises. This time the assessment was
 * right on all three:
 *
 *  - **`l2-1`** was labelled hydrogen peroxide and carried **water's**
 *    percentages, 11,19 / 88,81, which reduce to H₂O. Its key `HO` was right and
 *    is load-bearing — the old Level 3 consumed it as H₂O₂'s empirical formula —
 *    so the percentages were the thing to fix, not the key. Here: 5,93 / 94,07,
 *    derived rather than typed.
 *  - **`l2-5`** carried N 35,00 / H 5,04 / O 59,96, which reduce to **N₂H₄O₃**
 *    (ammonium nitrate) against a stored key of `NH₂O₃`. The data was right and
 *    the key was wrong. Here the key is derived from the percentages.
 *  - **`l2-10`** carried Mg 28,83 / P 22,04 / O 49,13, which reduce to
 *    1,667 : 1 : 4,316 — **no whole-number formula at all**, so the stored
 *    `Mg₃(PO₄)₂` was unreachable. Real magnesium phosphate is 27,74 / 23,57 /
 *    48,69.
 *  - `l2-2` and `l2-8` were byte-identical, labelled easy and hard. One of them
 *    is here.
 *
 * **Nothing below stores a formula.** Every key is derived by
 * `deriveEmpirical` from the percentages at module load, so a question cannot
 * disagree with its own grader — the `l2-5` defect made structurally impossible
 * rather than merely fixed. The percentages themselves are derived too, from
 * the intended formula, so they cannot be mistyped either: that is what would
 * have caught `l2-1` and `l2-10`.
 */

import { deriveEmpirical, deriveMolecular, percentComposition } from '../engine/empirical';
import { ATOMIC_MASSES, type ElementSymbol } from './elements';

export interface Compound {
  id: string;
  /** Icelandic name. */
  name: string;
  /** The true formula, from which percentages are computed. */
  counts: { element: ElementSymbol; subscript: number }[];
  difficulty: 'ledd' | 'mid' | 'thung';
  /**
   * The formula as it is usually written, where that is not the atoms in a row: the same atoms,
   * which a test counts. Kanna prints it; part 2 names it once the empirical formula is found.
   */
  written?: string;
  /** Where a student meets it. Kanna says it, before anything about the method is known. */
  context: string;
  /** What to notice in the formula found, said in part 2 in place of `context`. */
  found?: string;
}

/**
 * The compounds, written as formulas rather than as percentages.
 *
 * This is the direction that cannot be wrong: a formula is a fact about a
 * compound, while a percentage is an arithmetic result. Deriving the second
 * from the first removes the whole class of defect the old game shipped.
 */
export const COMPOUNDS: Compound[] = [
  {
    id: 'vetnisperoxid',
    name: 'Vetnisperoxíð',
    counts: [
      { element: 'H', subscript: 2 },
      { element: 'O', subscript: 2 },
    ],
    difficulty: 'ledd',
    context: 'Vetnisperoxíð er notað til að sótthreinsa og bleikja.',
    found:
      'Sameindin sjálf er H₂O₂. Reynsluformúlan sýnir aðeins hlutfallið, eitt H á móti einu O.',
  },
  {
    id: 'natriumklorid',
    name: 'Natríumklóríð',
    counts: [
      { element: 'Na', subscript: 1 },
      { element: 'Cl', subscript: 1 },
    ],
    difficulty: 'ledd',
    context: 'Þetta er matarsalt.',
  },
  {
    id: 'formaldehyd',
    name: 'Formaldehýð',
    counts: [
      { element: 'C', subscript: 1 },
      { element: 'H', subscript: 2 },
      { element: 'O', subscript: 1 },
    ],
    difficulty: 'ledd',
    context: 'Sykurinn glúkósi, C₆H₁₂O₆, hefur nákvæmlega sömu prósentur.',
    found: 'Glúkósi, C₆H₁₂O₆, hefur sömu reynsluformúlu. Ólík efni geta haft sömu reynsluformúlu.',
  },
  {
    id: 'etanol',
    name: 'Etanól',
    counts: [
      { element: 'C', subscript: 2 },
      { element: 'H', subscript: 6 },
      { element: 'O', subscript: 1 },
    ],
    difficulty: 'mid',
    context: 'Etanól er alkóhólið í handspritti.',
    found:
      'Sameindaformúla etanóls er líka C₂H₆O. Hér eru reynsluformúlan og sameindaformúlan eins.',
  },
  {
    id: 'jarnoxid',
    name: 'Járn(III)oxíð',
    counts: [
      { element: 'Fe', subscript: 2 },
      { element: 'O', subscript: 3 },
    ],
    difficulty: 'mid',
    context: 'Ryð er að mestu járn(III)oxíð.',
  },
  {
    id: 'ammoniumnitrat',
    name: 'Ammóníumnítrat',
    counts: [
      { element: 'N', subscript: 2 },
      { element: 'H', subscript: 4 },
      { element: 'O', subscript: 3 },
    ],
    difficulty: 'mid',
    written: 'NH₄NO₃',
    context: 'Ammóníumnítrat er notað í áburð.',
    found: 'Efnið er úr jónunum NH₄⁺ og NO₃⁻, svo formúlan er oftast skrifuð NH₄NO₃.',
  },
  {
    id: 'kaliumdikromat',
    name: 'Kalíumdíkrómat',
    counts: [
      { element: 'K', subscript: 2 },
      { element: 'Cr', subscript: 2 },
      { element: 'O', subscript: 7 },
    ],
    difficulty: 'thung',
    context: 'Efnið er krabbameinsvaldandi og margir skólar nota það ekki lengur.',
  },
  {
    id: 'magnesiumfosfat',
    name: 'Magnesíumfosfat',
    counts: [
      { element: 'Mg', subscript: 3 },
      { element: 'P', subscript: 2 },
      { element: 'O', subscript: 8 },
    ],
    difficulty: 'thung',
    written: 'Mg₃(PO₄)₂',
    context: 'Magnesíumfosfat er salt úr jónunum Mg²⁺ og PO₄³⁻.',
    found: 'Efnið er úr jónunum Mg²⁺ og PO₄³⁻, svo formúlan er oftast skrifuð Mg₃(PO₄)₂.',
  },
  // The book's worked example (ch03/m68702), added 2026-11-15: the gas from fermenting
  // grain, 27,29 % C and 72,71 % O, which the percentages derived here reproduce.
  {
    id: 'koldioxid',
    name: 'Koldíoxíð',
    counts: [
      { element: 'C', subscript: 1 },
      { element: 'O', subscript: 2 },
    ],
    difficulty: 'ledd',
    context: 'Koldíoxíð er meðal annars gasið sem myndast þegar korn gerjast.',
  },
];

/**
 * The next run's compounds, one for each of the nine and alike in what it asks: a formula that
 * reduces, two that share one, a ratio to double. Kanna keeps the nine above.
 */
const SECOND_COMPOUNDS: Compound[] = [
  {
    id: 'asetylen',
    name: 'Asetýlen',
    counts: [
      { element: 'C', subscript: 2 },
      { element: 'H', subscript: 2 },
    ],
    difficulty: 'ledd',
    context: 'Asetýlen er notað við logsuðu.',
    found:
      'Sameindin sjálf er C₂H₂. Reynsluformúlan sýnir aðeins hlutfallið, eitt C á móti einu H.',
  },
  {
    id: 'kaliumklorid',
    name: 'Kalíumklóríð',
    counts: [
      { element: 'K', subscript: 1 },
      { element: 'Cl', subscript: 1 },
    ],
    difficulty: 'ledd',
    context: 'Kalíumklóríð er notað í áburð.',
  },
  {
    id: 'eten',
    name: 'Eten',
    counts: [
      { element: 'C', subscript: 2 },
      { element: 'H', subscript: 4 },
    ],
    difficulty: 'ledd',
    context: 'Eten er notað til að búa til plast.',
    found:
      'Sameindin sjálf er C₂H₄. Própen, C₃H₆, hefur sömu reynsluformúlu. Ólík efni geta haft sömu reynsluformúlu.',
  },
  {
    id: 'aseton',
    name: 'Asetón',
    counts: [
      { element: 'C', subscript: 3 },
      { element: 'H', subscript: 6 },
      { element: 'O', subscript: 1 },
    ],
    difficulty: 'mid',
    context: 'Asetón er notað til að ná af naglalakki.',
    found:
      'Sameindaformúla asetóns er líka C₃H₆O. Hér eru reynsluformúlan og sameindaformúlan eins.',
  },
  {
    id: 'krom3oxid',
    name: 'Króm(III)oxíð',
    counts: [
      { element: 'Cr', subscript: 2 },
      { element: 'O', subscript: 3 },
    ],
    difficulty: 'mid',
    context: 'Króm(III)oxíð er notað sem grænt litarefni.',
  },
  {
    id: 'alsulfat',
    name: 'Álsúlfat',
    counts: [
      { element: 'Al', subscript: 2 },
      { element: 'S', subscript: 3 },
      { element: 'O', subscript: 12 },
    ],
    difficulty: 'mid',
    written: 'Al₂(SO₄)₃',
    context: 'Álsúlfat er notað til að hreinsa vatn.',
    found: 'Efnið er úr jónunum Al³⁺ og SO₄²⁻, svo formúlan er oftast skrifuð Al₂(SO₄)₃.',
  },
  {
    id: 'natriumthiosulfat',
    name: 'Natríumþíósúlfat',
    counts: [
      { element: 'Na', subscript: 2 },
      { element: 'S', subscript: 2 },
      { element: 'O', subscript: 3 },
    ],
    difficulty: 'thung',
    context: 'Natríumþíósúlfat er notað við framköllun ljósmynda.',
  },
  {
    id: 'kalsiumfosfat',
    name: 'Kalsíumfosfat',
    counts: [
      { element: 'Ca', subscript: 3 },
      { element: 'P', subscript: 2 },
      { element: 'O', subscript: 8 },
    ],
    difficulty: 'thung',
    written: 'Ca₃(PO₄)₂',
    context: 'Kalsíumfosfat er salt úr jónunum Ca²⁺ og PO₄³⁻.',
    found: 'Efnið er úr jónunum Ca²⁺ og PO₄³⁻, svo formúlan er oftast skrifuð Ca₃(PO₄)₂.',
  },
  {
    id: 'brennisteinsdioxid',
    name: 'Brennisteinsdíoxíð',
    counts: [
      { element: 'S', subscript: 1 },
      { element: 'O', subscript: 2 },
    ],
    difficulty: 'ledd',
    context: 'Brennisteinsdíoxíð kemur upp í eldgosum.',
  },
];

export interface EmpiricalProblem {
  id: string;
  name: string;
  context: string;
  difficulty: Compound['difficulty'];
  /**
   * `percent`: the values are mass percentages, derived from the formula. `grams`: they are
   * measured masses in a sample, as the book gives them, so there is no 100 g to assume.
   */
  basis: 'percent' | 'grams';
  /** Derived from the formula — never typed — except for a `grams` problem, the book's data. */
  percentages: { element: ElementSymbol; percent: number }[];
  /** Derived from the percentages — never typed. */
  answer: string;
  multiplier: number;
}

const fromFormula = (c: Compound): EmpiricalProblem => {
  const pct = percentComposition(c.counts);
  const asRecord = Object.fromEntries(
    pct.map((p) => [p.element, Number(p.percent.toFixed(2))])
  ) as Partial<Record<ElementSymbol, number>>;
  const derived = deriveEmpirical(asRecord);
  return {
    id: c.id,
    name: c.name,
    context: c.found ?? c.context,
    difficulty: c.difficulty,
    basis: 'percent' as const,
    percentages: pct.map((p) => ({ element: p.element, percent: Number(p.percent.toFixed(2)) })),
    answer: derived.formula,
    multiplier: derived.multiplier,
  };
};

/**
 * A problem given as measured masses rather than percentages. The book's second example
 * (ch03/m68702): a sample holding 5,31 g Cl and 8,40 g O. These are the book's data, not
 * derived from a formula, so a test holds the derived answer to the book's Cl₂O₇.
 */
interface GramSource {
  id: string;
  name: string;
  masses: { element: ElementSymbol; grams: number }[];
  difficulty: Compound['difficulty'];
  context: string;
}

const GRAM_SOURCE: GramSource = {
  id: 'diklorheptaoxid',
  name: 'Díklórheptaoxíð',
  masses: [
    { element: 'Cl', grams: 5.31 },
    { element: 'O', grams: 8.4 },
  ],
  difficulty: 'thung',
  context: 'Hér voru massarnir mældir í grömmum, svo ekki þurfti að hugsa sér 100 g sýni.',
};

/** The next run's, made up so that the masses give a whole-number formula once doubled. */
const SECOND_GRAM_SOURCE: GramSource = {
  id: 'diniturpentaoxid',
  name: 'Díniturpentaoxíð',
  masses: [
    { element: 'N', grams: 4.2 },
    { element: 'O', grams: 12 },
  ],
  difficulty: 'thung',
  context: GRAM_SOURCE.context,
};

const fromGrams = (g: GramSource): EmpiricalProblem => {
  const derived = deriveEmpirical(
    Object.fromEntries(g.masses.map((m) => [m.element, m.grams])) as Partial<
      Record<ElementSymbol, number>
    >,
    { grams: true }
  );
  return {
    id: g.id,
    name: g.name,
    context: g.context,
    difficulty: g.difficulty,
    basis: 'grams',
    percentages: g.masses.map((m) => ({ element: m.element, percent: m.grams })),
    answer: derived.formula,
    multiplier: derived.multiplier,
  };
};

export const PROBLEMS: EmpiricalProblem[] = [...COMPOUNDS.map(fromFormula), fromGrams(GRAM_SOURCE)];

/** One set for each run, and round again. */
export const PROBLEM_ROUNDS: EmpiricalProblem[][] = [
  PROBLEMS,
  [...SECOND_COMPOUNDS.map(fromFormula), fromGrams(SECOND_GRAM_SOURCE)],
];

/** Problems whose ratios need multiplying up — the 1,5 trap, which is the lesson. */
export const NEEDS_MULTIPLIER = PROBLEMS.filter((p) => p.multiplier > 1);

export interface MolecularProblem {
  id: string;
  name: string;
  /** The reduced formula the student starts from. */
  empirical: { element: ElementSymbol; subscript: number }[];
  /** Measured molar mass, g/mol — derived from the true formula. */
  molarMass: number;
  answer: string;
  n: number;
  empiricalMass: number;
  context: string;
}

/** Greatest common divisor over the subscripts — what reduces a formula. */
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/**
 * The second half: empirical formula plus a measured molar mass gives the
 * molecular formula.
 *
 * Written as the **molecular** formula, the one fact about the compound. The
 * empirical formula is derived by reducing the subscripts, the molar mass by
 * summing them, and `n` by dividing the two — so all three agree by
 * construction. `glukosi` is the pair that makes the point: it has the same
 * empirical formula as formaldehyde, so the empirical formula alone cannot tell
 * you which compound you are holding.
 */
interface MolecularSource {
  id: string;
  name: string;
  counts: { element: ElementSymbol; subscript: number }[];
  context: string;
}

const MOLECULAR_SOURCES: MolecularSource[] = [
  {
    id: 'vetnisperoxid-sameind',
    name: 'Vetnisperoxíð',
    counts: [
      { element: 'H', subscript: 2 },
      { element: 'O', subscript: 2 },
    ],
    context: 'Þetta er vetnisperoxíð.',
  },
  {
    id: 'glukosi',
    name: 'Glúkósi',
    counts: [
      { element: 'C', subscript: 6 },
      { element: 'H', subscript: 12 },
      { element: 'O', subscript: 6 },
    ],
    context:
      'Þetta er glúkósi. Formaldehýð hefur sömu reynsluformúlu, CH₂O, og það er mólmassinn sem greinir efnin að.',
  },
  {
    id: 'bensen',
    name: 'Bensen',
    counts: [
      { element: 'C', subscript: 6 },
      { element: 'H', subscript: 6 },
    ],
    context:
      'Þetta er bensen. Asetýlen, C₂H₂, hefur sömu reynsluformúlu, og það er mólmassinn sem greinir efnin að.',
  },
  // The book's worked example (ch03/m68702), added 2026-11-15.
  {
    id: 'nikotin',
    name: 'Nikótín',
    counts: [
      { element: 'C', subscript: 10 },
      { element: 'H', subscript: 14 },
      { element: 'N', subscript: 2 },
    ],
    context: 'Þetta er nikótín, efnið í tóbaki.',
  },
];

/** The next run's four. Acetic acid and glucose share CH₂O, butene and ethene CH₂. */
const SECOND_MOLECULAR_SOURCES: MolecularSource[] = [
  {
    id: 'diniturtetraoxid',
    name: 'Díniturtetraoxíð',
    counts: [
      { element: 'N', subscript: 2 },
      { element: 'O', subscript: 4 },
    ],
    context: 'Þetta er díniturtetraoxíð.',
  },
  {
    id: 'ediksyra',
    name: 'Ediksýra',
    counts: [
      { element: 'C', subscript: 2 },
      { element: 'H', subscript: 4 },
      { element: 'O', subscript: 2 },
    ],
    context:
      'Þetta er ediksýra. Glúkósi, C₆H₁₂O₆, hefur sömu reynsluformúlu, og það er mólmassinn sem greinir efnin að.',
  },
  {
    id: 'buten',
    name: 'Búten',
    counts: [
      { element: 'C', subscript: 4 },
      { element: 'H', subscript: 8 },
    ],
    context:
      'Þetta er búten. Eten, C₂H₄, hefur sömu reynsluformúlu, og það er mólmassinn sem greinir efnin að.',
  },
  {
    id: 'koffin',
    name: 'Koffín',
    counts: [
      { element: 'C', subscript: 8 },
      { element: 'H', subscript: 10 },
      { element: 'N', subscript: 4 },
      { element: 'O', subscript: 2 },
    ],
    context: 'Þetta er koffín, efnið í kaffi.',
  },
];

const molecularProblem = (s: MolecularSource): MolecularProblem => {
  const divisor = s.counts.map((c) => c.subscript).reduce((a, b) => gcd(a, b));
  const empirical = s.counts.map((c) => ({ element: c.element, subscript: c.subscript / divisor }));
  const molarMass = Number(
    s.counts.reduce((sum, c) => sum + ATOMIC_MASSES[c.element] * c.subscript, 0).toFixed(2)
  );
  const solved = deriveMolecular(empirical, molarMass);
  return {
    id: s.id,
    name: s.name,
    context: s.context,
    empirical,
    molarMass,
    answer: solved.formula,
    n: solved.n,
    empiricalMass: solved.empiricalMass,
  };
};

export const MOLECULAR_PROBLEMS: MolecularProblem[] = MOLECULAR_SOURCES.map(molecularProblem);

/** One set for each run, and round again. */
export const MOLECULAR_ROUNDS: MolecularProblem[][] = [
  MOLECULAR_PROBLEMS,
  SECOND_MOLECULAR_SOURCES.map(molecularProblem),
];
