/**
 * Virk kjarnhleðsla from quantum-mechanical (SCF) calculations, for the line the class's book
 * calls the more accurate one.
 *
 * E. Clementi and D. L. Raimondi, „Atomic Screening Constants from SCF Functions“, Journal of
 * Chemical Physics 38 (1963) 2686–2689. `valence` is the value for an electron in the subshell
 * filled last (2s, 2p, 3s, 3p), `first` for a 1s electron. Copied 2026-12-28 from the table in
 * Wikipedia's „Effective nuclear charge“, which gives the article as its source.
 */
export const CLEMENTI: Readonly<Record<number, { first: number; valence: number }>> = {
  3: { first: 2.691, valence: 1.279 },
  4: { first: 3.685, valence: 1.912 },
  5: { first: 4.68, valence: 2.421 },
  6: { first: 5.673, valence: 3.136 },
  7: { first: 6.665, valence: 3.834 },
  8: { first: 7.658, valence: 4.453 },
  9: { first: 8.65, valence: 5.1 },
  10: { first: 9.642, valence: 5.758 },
  11: { first: 10.626, valence: 2.507 },
  12: { first: 11.609, valence: 3.308 },
  13: { first: 12.591, valence: 4.066 },
  14: { first: 13.575, valence: 4.285 },
  15: { first: 14.558, valence: 4.886 },
  16: { first: 15.541, valence: 5.482 },
  17: { first: 16.524, valence: 6.116 },
  18: { first: 17.508, valence: 6.764 },
};
