/**
 * The words an organic name is put together from, one table for every game that writes one.
 *
 * They are the ones the school's textbook writes the names with (efnafræði 2e, ch. 20, m68846:
 * etan, própan, bútan, pentan, hexan, heptan, oktan, nónan, dekan). `iupac.ts` names a molecule
 * from them, and Lífræn nafnagift's `utils/naming.ts` a chain a student builds.
 */

/** Chain-length stems as the textbook's names spell them. */
export const CHAIN_STEMS: Record<number, string> = {
  1: 'met',
  2: 'et',
  3: 'próp',
  4: 'bút',
  5: 'pent',
  6: 'hex',
  7: 'hept',
  8: 'okt',
  9: 'nón',
  10: 'dek',
};

/** Multiplier prefixes for more than one branch of a kind (`2,3-dímetýl…`). */
export const BRANCH_MULTIPLIERS: Record<number, string> = {
  1: '',
  2: 'dí',
  3: 'trí',
  4: 'tetra',
  5: 'penta',
  6: 'hexa',
  7: 'hepta',
  8: 'okta',
};

/** A name that opens a sentence takes a capital, as elsewhere in the game. */
export const capitalised = (name: string): string => `${name[0].toUpperCase()}${name.slice(1)}`;
