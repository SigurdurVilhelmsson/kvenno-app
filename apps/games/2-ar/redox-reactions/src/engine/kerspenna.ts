/**
 * This game's cell calculations live in the shared `engine/cell.ts` since `3-ar/galvaniker`
 * needs the same ones; the names are re-exported here, so nothing else in the game changed.
 */
export {
  FARADAY,
  cellHalves,
  closeTo,
  deltaG,
  ecell,
  electronsOf,
  electronsTransferred,
  imbalance,
  isBalanced,
  oxidationOf,
  reductionOf,
  spontaneousCell,
  type Cell,
} from '@shared/engine/cell';
