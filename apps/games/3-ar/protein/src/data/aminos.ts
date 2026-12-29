import { neutralAt, type Amino, type ClassId } from '../engine/amino';

/**
 * The amino acids of the game. The pKa values and molar masses are those of OpenStax Organic
 * Chemistry, table 26.1, and the pI is worked out from them. The classes are the four that the
 * course's book sorts them in. The weak acids SH and OH in the side chains of cysteine and tyrosine
 * are left out: they keep their proton at every pH the game asks about.
 */
const amino = (
  name: string,
  short: string,
  kind: ClassId,
  mass: number,
  acid: number,
  amine: number,
  side?: number
): Amino => ({
  id: short.toLowerCase(),
  name,
  short,
  class: kind,
  mass,
  pk: { acid, amine, ...(side === undefined ? {} : { side }) },
});

export const GLY = amino('glýsín', 'Gly', 'oskautud', 75, 2.34, 9.6);
export const ALA = amino('alanín', 'Ala', 'oskautud', 89, 2.34, 9.69);
export const VAL = amino('valín', 'Val', 'oskautud', 117, 2.32, 9.62);
export const ILE = amino('ísóleusín', 'Ile', 'oskautud', 131, 2.36, 9.6);
export const PHE = amino('fenýlalanín', 'Phe', 'oskautud', 165, 1.83, 9.13);
export const SER = amino('serín', 'Ser', 'skautud', 105, 2.21, 9.15);
export const THR = amino('þreónín', 'Thr', 'skautud', 119, 2.09, 9.1);
export const TYR = amino('týrósín', 'Tyr', 'skautud', 181, 2.2, 9.11);
export const CYS = amino('systein', 'Cys', 'skautud', 121, 1.96, 10.28);
export const ASN = amino('asparagín', 'Asn', 'skautud', 132, 2.02, 8.8);
export const GLN = amino('glútamín', 'Gln', 'skautud', 146, 2.17, 9.13);
export const ASP = amino('aspartínsýra', 'Asp', 'sur', 133, 1.88, 9.6, 3.65);
export const GLU = amino('glútamínsýra', 'Glu', 'sur', 147, 2.19, 9.67, 4.25);
export const LYS = amino('lýsín', 'Lys', 'basisk', 146, 2.18, 8.95, 10.53);
export const ARG = amino('arginín', 'Arg', 'basisk', 174, 2.17, 9.04, 12.48);
export const HIS = amino('histidín', 'His', 'basisk', 155, 1.82, 9.17, 6.0);

export const AMINOS: readonly Amino[] = [
  GLY,
  ALA,
  VAL,
  ILE,
  PHE,
  SER,
  THR,
  TYR,
  CYS,
  ASN,
  GLN,
  ASP,
  GLU,
  LYS,
  ARG,
  HIS,
];

/** The pI to one decimal, as the game writes it. */
export const pIOf = (each: Amino): number => Math.round(neutralAt(each) * 10) / 10;

/** Written with its capital letter, where it opens a sentence or stands alone. */
export const capital = (text: string): string => text[0].toUpperCase() + text.slice(1);

/** `Ala–Ser–Phe`, from the amine end. */
export const written = (peptide: readonly Amino[]): string =>
  peptide.map(({ short }) => short).join('–');

export interface ClassWords {
  name: string;
  /** What the drawing shows it by. */
  words: string;
}
export const CLASS_IDS: readonly ClassId[] = ['oskautud', 'skautud', 'sur', 'basisk'];
export const CLASSES: Record<ClassId, ClassWords> = {
  oskautud: { name: 'Óskautuð', words: 'Aðeins C og H. Vatn laðast ekki að henni.' },
  skautud: {
    name: 'Skautuð, óhlaðin',
    words: 'Með OH, SH eða CONH₂. Flestar þeirra mynda vetnistengi við vatn.',
  },
  sur: {
    name: 'Súr (−)',
    words: 'COOH-hópurinn í hliðarkeðjunni hefur misst H⁺ við pH 7 og er COO⁻.',
  },
  basisk: {
    name: 'Basísk (+)',
    words: 'Amínhópurinn í hliðarkeðjunni hefur tekið við H⁺ við pH 7.',
  },
};
