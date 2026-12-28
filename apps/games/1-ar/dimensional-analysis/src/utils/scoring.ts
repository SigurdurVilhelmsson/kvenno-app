/**
 * What is left of the game's scoring: the significant-figure counter under its
 * old name. The composite score of part 3 (answer, method, explanation length,
 * efficiency) went when the level moved onto `docs/game-ux-standard.md`
 * (2026-12-22): an item is right or it is not, and the level ends `N af M rétt`.
 */

/**
 * Count significant figures in a number string.
 *
 * **One counter, not two.** This used to be a second implementation that knew
 * only the full stop, so the Icelandic decimal comma counted as a digit —
 * `0,125` was four figures — and Level 3 marked a correct three-figure answer
 * down for its precision while Markverðir stafir taught the rule correctly. It is now the
 * engine Markverðir stafir teaches from, under its old name; `utils/sigfigs.ts` is where
 * the rules live. It throws on input that is not a written number.
 */
export { countSigFigs as countSignificantFigures } from './sigfigs';
