import type { Fat, FattyAcid } from '../engine/fat';

/**
 * The fatty acids of the game. Melting points are those of OpenStax Organic Chemistry, table 27.1,
 * written to a whole degree; the trans form of oleic acid (elaidic acid) is not in the table and
 * its number is the commonly given one.
 */
const acid = (
  id: string,
  name: string,
  carbons: number,
  double: readonly number[],
  melts?: number
): FattyAcid => ({ id, name, carbons, double, melts });

export const LAURIC = acid('larin', 'lárínsýra', 12, [], 43);
export const MYRISTIC = acid('myristin', 'myristínsýra', 14, [], 54);
export const PALMITIC = acid('palmitin', 'palmitínsýra', 16, [], 63);
export const STEARIC = acid('sterin', 'sterínsýra', 18, [], 69);
export const ARACHIDIC = acid('arakidin', 'arakídínsýra', 20, [], 77);
export const PALMITOLEIC = acid('palmitol', 'palmitólsýra', 16, [9], 0);
export const OLEIC = acid('oliu', 'olíusýra', 18, [9], 13);
export const LINOLEIC = acid('linol', 'línólsýra', 18, [9, 12], -12);
export const ALPHA_LINOLENIC = acid('alfa', 'alfa-línólensýra', 18, [9, 12, 15], -11);
export const GAMMA_LINOLENIC = acid('gamma', 'gamma-línólensýra', 18, [6, 9, 12]);
export const ARACHIDONIC: FattyAcid = {
  ...acid('arakidon', 'arakídonsýra', 20, [5, 8, 11, 14], -50),
  syn: [16],
};
/** Oleic acid with its double bond turned round. */
export const TRANS_OLEIC: FattyAcid = {
  ...acid('trans', 'trans-olíusýra', 18, [9], 45),
  trans: true,
};

export const TRIOLEIN: Fat = [OLEIC, OLEIC, OLEIC];
export const TRILAURIN: Fat = [LAURIC, LAURIC, LAURIC];
export const TRIPALMITIN: Fat = [PALMITIC, PALMITIC, PALMITIC];

/** A number of degrees as the page writes it, with a real minus. */
export const degrees = (celsius: number): string =>
  `${celsius < 0 ? '−' : ''}${Math.abs(celsius)} °C`;
