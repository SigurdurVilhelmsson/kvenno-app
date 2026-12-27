/**
 * What a wrong number most likely is.
 *
 * A first wrong verdict says what is wrong and never gives the answer
 * (`docs/game-ux-standard.md`). Where the number typed is one a known mistake
 * makes, the verdict names that mistake; otherwise it says which number is too
 * high or too low. Nothing here grades: the level decides what is right and
 * asks this only about an answer it has already found wrong.
 *
 * Every sentence is built from values the student already has on screen (the
 * pH, the pKa, the ratio of an earlier step), never from the step's own answer.
 * `slips.test.ts` holds that for every puzzle.
 */

/** Within three per cent: a slip typed to two or three figures still reads as that slip. */
const near = (value: number, target: number): boolean =>
  Number.isFinite(value) &&
  Number.isFinite(target) &&
  target !== 0 &&
  Math.abs(value - target) / Math.abs(target) <= 0.03;

const both = (a: number, b: number, ta: number, tb: number) => near(a, ta) && near(b, tb);

// ---------------------------------------------------------------- the ratio

export type RatioSlip = 'ofugt' | 'mismunur' | 'e' | 'deilt';

/** The ratio step, in Stig 2 and Stig 3: [Basi]/[Sýra] = 10^(pH − pKa). */
export function ratioSlip(value: number, pH: number, pKa: number): RatioSlip | null {
  const diff = pH - pKa;
  if (near(value, Math.pow(10, -diff))) return 'ofugt';
  if (near(value, Math.abs(diff))) return 'mismunur';
  if (near(value, Math.exp(diff))) return 'e';
  if (near(value, pH / pKa)) return 'deilt';
  return null;
}

export const RATIO_SLIP_TEXT: Record<RatioSlip, string> = {
  ofugt: 'Þetta er hlutfallið [Sýra]/[Basi]. Veldisvísirinn er pH − pKa, ekki pKa − pH.',
  mismunur: 'Þetta er mismunurinn á pH og pKa. Hlutfallið er 10 í veldinu pH − pKa.',
  e: 'Grunntalan á að vera 10 (10ˣ á reiknivélinni), ekki e.',
  deilt: 'Þetta er pH deilt með pKa. Hlutfallið fæst úr mismuninum: 10 í veldinu pH − pKa.',
};

export const RATIO_METHOD =
  'Hlutfallið er 10 í veldinu pH − pKa. Reiknaðu fyrst mismuninn og notaðu svo 10ˣ.';

// ------------------------------------------------- two numbers, acid and base

/** Which of two numbers is off, and which way. */
export interface PairOff {
  acid: 'high' | 'low' | null;
  base: 'high' | 'low' | null;
}

export function pairOff(
  acid: number,
  base: number,
  rightAcid: number,
  rightBase: number,
  tolerance: number
): PairOff {
  const off = (value: number, right: number) =>
    Math.abs(value - right) / right <= tolerance ? null : value > right ? 'high' : 'low';
  return { acid: off(acid, rightAcid), base: off(base, rightBase) };
}

/** What a recipe's two numbers are worked from. */
export interface RecipeTruth {
  totalMoles: number;
  acidMoles: number;
  baseMoles: number;
}

// ------------------------------------------------------------ Stig 2: masses

export type MassSlip = 'mol' | 'reitir' | 'ofugt' | 'jafnt' | 'heild';

export function massSlip(
  acid: number,
  base: number,
  t: RecipeTruth & { acidMolarMass: number; baseMolarMass: number }
): MassSlip | null {
  const { acidMolarMass: ma, baseMolarMass: mb } = t;
  if (both(acid, base, t.acidMoles, t.baseMoles)) return 'mol';
  if (both(acid, base, t.baseMoles * mb, t.acidMoles * ma)) return 'reitir';
  if (both(acid, base, t.baseMoles * ma, t.acidMoles * mb)) return 'ofugt';
  if (both(acid, base, (t.totalMoles / 2) * ma, (t.totalMoles / 2) * mb)) return 'jafnt';
  if (both(acid, base, t.totalMoles * ma, t.totalMoles * mb)) return 'heild';
  return null;
}

/** `ratio` is the ratio as the step before printed it. */
export const massSlipText = (slip: MassSlip, ratio: string): string =>
  ({
    mol: 'Þetta eru mólin. Margfaldaðu hvort þeirra með mólmassa efnisins til að fá grömm.',
    reitir:
      'Massarnir hafa víxlast á milli reita: massi sýrunnar fer í fyrri reitinn og massi basans í þann seinni.',
    ofugt: `Hlutfallið snýr öfugt hjá þér. [Basi]/[Sýra] = ${ratio} þýðir að mól basa eru ${ratio} sinnum mól sýru.`,
    jafnt:
      'Þú skiptir mólunum jafnt á milli sýru og basa. Skiptu þeim eftir hlutfallinu [Basi]/[Sýra].',
    heild:
      'Þú notaðir öll mólin fyrir hvort efni. Skiptu heildarmólunum fyrst á milli sýru og basa eftir hlutfallinu.',
  })[slip];

export function massOffText(off: PairOff): string {
  const parts: string[] = [];
  if (off.acid) parts.push(`Massi sýrunnar er ${off.acid === 'high' ? 'of mikill' : 'of lítill'}.`);
  if (off.base) parts.push(`Massi basans er ${off.base === 'high' ? 'of mikill' : 'of lítill'}.`);
  return parts.join(' ');
}

// -------------------------------------------------------------- Stig 3: moles

export type MolesSlip = 'ml' | 'ofugt' | 'jafnt' | 'heild';

export function molesSlip(acid: number, base: number, t: RecipeTruth): MolesSlip | null {
  if (both(acid, base, t.acidMoles * 1000, t.baseMoles * 1000)) return 'ml';
  if (both(acid, base, t.baseMoles, t.acidMoles)) return 'ofugt';
  if (both(acid, base, t.totalMoles / 2, t.totalMoles / 2)) return 'jafnt';
  if (both(acid, base, t.totalMoles, t.totalMoles)) return 'heild';
  return null;
}

/** `ratio` as the step before printed it; the volumes as the problem gives them. */
export const molesSlipText = (
  slip: MolesSlip,
  n: { ratio: string; volumeMl: string; volumeL: string }
): string =>
  ({
    ml: `Rúmmálið á að vera í lítrum í n = C × V: ${n.volumeMl} mL = ${n.volumeL} L.`,
    ofugt: `Mólin hafa víxlast. [Basi]/[Sýra] = ${n.ratio} þýðir að mól basa eru ${n.ratio} sinnum mól sýru.`,
    jafnt:
      'Þú skiptir mólunum jafnt á milli sýru og basa. Skiptu þeim eftir hlutfallinu [Basi]/[Sýra].',
    heild:
      'Þetta eru heildarmólin í báðum reitum. Skiptu þeim á milli sýru og basa eftir hlutfallinu.',
  })[slip];

export function molesOffText(off: PairOff): string {
  const parts: string[] = [];
  if (off.acid) parts.push(`Mól sýru eru ${off.acid === 'high' ? 'of mörg' : 'of fá'}.`);
  if (off.base) parts.push(`Mól basa eru ${off.base === 'high' ? 'of mörg' : 'of fá'}.`);
  return parts.join(' ');
}

// ------------------------------------------------------------ Stig 3: volumes

export type VolumeSlip = 'litrar' | 'reitir' | 'margfaldad';

export function volumeSlip(
  acid: number,
  base: number,
  t: RecipeTruth & { stockAcidConc: number; stockBaseConc: number }
): VolumeSlip | null {
  const acidMl = (t.acidMoles / t.stockAcidConc) * 1000;
  const baseMl = (t.baseMoles / t.stockBaseConc) * 1000;
  if (both(acid, base, acidMl / 1000, baseMl / 1000)) return 'litrar';
  if (both(acid, base, baseMl, acidMl)) return 'reitir';
  if (
    both(acid, base, t.acidMoles * t.stockAcidConc * 1000, t.baseMoles * t.stockBaseConc * 1000)
  ) {
    return 'margfaldad';
  }
  return null;
}

export const VOLUME_SLIP_TEXT: Record<VolumeSlip, string> = {
  litrar: 'Þetta eru rúmmálin í lítrum. Svarið á að vera í mL: margfaldaðu með 1000.',
  reitir:
    'Rúmmálin hafa víxlast á milli reita: rúmmál sýrunnar fer í fyrri reitinn og rúmmál basans í þann seinni.',
  margfaldad:
    'V = n ÷ C: deildu mólunum með styrk birgðalausnarinnar í stað þess að margfalda með honum.',
};

export function volumeOffText(off: PairOff): string {
  const parts: string[] = [];
  if (off.acid) parts.push(`Rúmmál sýrunnar er ${off.acid === 'high' ? 'of mikið' : 'of lítið'}.`);
  if (off.base) parts.push(`Rúmmál basans er ${off.base === 'high' ? 'of mikið' : 'of lítið'}.`);
  return parts.join(' ');
}
