/**
 * The numbers a worked answer prints, each following from the printed one above
 * it. A student who works a line on a calculator from what the page shows must
 * get what the page prints next, so the chain is rounded as it is written: the
 * ratio to three decimals, the moles to four figures in the smaller of the two,
 * and the base as what is left of the total. Grading reads `solveBuffer` and
 * `solveStockRecipe`, never this. `printed-answers.test.ts` holds that the level
 * accepts every printed answer.
 */

const round = (n: number, decimals: number) => Number(n.toFixed(decimals));

export interface PrintedMoles {
  /** [Basi]/[Sýra], to three decimals. */
  ratio: number;
  acid: number;
  base: number;
  /** How many decimals the moles are printed with. */
  decimals: number;
}

/** The split of `totalMoles` by the ratio, as the page prints it. */
export function printedMoles(exactRatio: number, totalMoles: number): PrintedMoles {
  const ratio = round(exactRatio, 3);
  const acid = totalMoles / (1 + ratio);
  const smaller = Math.min(acid, totalMoles - acid);
  const decimals = 3 - Math.floor(Math.log10(smaller));
  const printedAcid = round(acid, decimals);
  return { ratio, acid: printedAcid, base: round(totalMoles - printedAcid, decimals), decimals };
}

/** Grams from printed moles, to two decimals as a balance shows them. */
export const printedMass = (moles: number, molarMass: number) => round(moles * molarMass, 2);

/** Millilitres of a stock solution from printed moles, to a tenth. */
export const printedVolume = (moles: number, stock: number) => round((moles / stock) * 1000, 1);
