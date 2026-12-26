import type { Molecule } from '../data/reactions';

/**
 * The sentences every screen that balances an equation shares: the three levels, Tegundir
 * efnahvarfa, Frá lýsingu til jöfnu, Kanna and Vetnistilraunin. The same thing was said three
 * ways until 2026-12-26, and the answer was printed as a list of numbers (`2, 1, 2`), which a
 * student had to fit to the substances themselves.
 */

/** What to do. The rule the grader holds an answer to stands in it. */
export const TASK = 'Stilltu efnajöfnuna með lægstu heilu tölunum.';

/** The atoms balance, but every coefficient can be divided by the same number. */
export const NOT_REDUCED =
  'Atómin standast á, en stuðlarnir eru ekki í lægstu heilu tölum. Þú getur deilt þeim öllum með sömu tölu.';

/** What the letters after a formula say. */
export const STATE_KEY = '(s) fast efni · (l) vökvi · (g) gas · (aq) leyst í vatni';

/** The reason under a right answer. An equation can be balanced as it stands. */
export const balancedReason = (coefficients: readonly number[]): string =>
  coefficients.every((c) => c === 1)
    ? 'Efnajafnan er stillt: hér nægir að allir stuðlar séu 1.'
    : 'Efnajafnan er stillt.';

/** An equation as a chemist writes it: `2H₂ + O₂ → 2H₂O`, a coefficient of 1 left out. */
export function writeEquation(reactants: readonly Molecule[], products: readonly Molecule[]) {
  const side = (molecules: readonly Molecule[]) =>
    molecules
      .map(({ formula, coefficient }) => `${coefficient === 1 ? '' : coefficient}${formula}`)
      .join(' + ');
  return `${side(reactants)} → ${side(products)}`;
}
