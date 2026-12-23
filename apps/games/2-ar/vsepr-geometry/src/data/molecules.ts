/**
 * Stig 2's ten molecules, the shapes each count of regions allows, and the words the level
 * builds its sentences from.
 */

export interface Molecule {
  id: number;
  formula: string;
  name: string;
  lewisStructure: string;
  centralAtom: string;
  bondingPairs: number;
  lonePairs: number;
  electronDomains: number;
  electronGeometry: string;
  molecularGeometry: string;
  correctGeometryId: string;
  bondAngle: string;
  isPolar: boolean;
  explanation: string;
}

export const molecules: Molecule[] = [
  {
    id: 1,
    formula: 'H₂O',
    name: 'Vatn',
    lewisStructure: '::\nH — O — H\n::',
    centralAtom: 'O',
    bondingPairs: 2,
    lonePairs: 2,
    electronDomains: 4,
    electronGeometry: 'Ferflötungur',
    molecularGeometry: 'Beygð',
    correctGeometryId: 'bent',
    bondAngle: '104,5°',
    isPolar: true,
    explanation:
      'Súrefni hefur 6 gildisrafeindir. 2 fara í tengi við H, 4 mynda 2 stök pör. 4 svæði rafeindaþéttleika = ferflötungs rafeindalögun, en 2 stök pör gera sameindarlögunina beygða.',
  },
  {
    id: 2,
    formula: 'NH₃',
    name: 'Ammóníak',
    lewisStructure: '::\nH — N — H\n|\nH',
    centralAtom: 'N',
    bondingPairs: 3,
    lonePairs: 1,
    electronDomains: 4,
    electronGeometry: 'Ferflötungur',
    molecularGeometry: 'Þríhyrningslaga pýramídi',
    correctGeometryId: 'trigonal-pyramidal',
    bondAngle: '107°',
    isPolar: true,
    explanation:
      'Nitur hefur 5 gildisrafeindir. 3 fara í tengi við H, 2 mynda stakt par. 4 svæði rafeindaþéttleika gefa ferflötungs rafeindalögun, en 1 stakt par gerir sameindina að þríhyrningslaga pýramída.',
  },
  {
    id: 3,
    formula: 'CH₄',
    name: 'Metan',
    lewisStructure: '    H\n    |\nH — C — H\n    |\n    H',
    centralAtom: 'C',
    bondingPairs: 4,
    lonePairs: 0,
    electronDomains: 4,
    electronGeometry: 'Ferflötungur',
    molecularGeometry: 'Ferflötungur',
    correctGeometryId: 'tetrahedral',
    bondAngle: '109,5°',
    isPolar: false,
    explanation:
      'Kolefni hefur 4 gildisrafeindir sem allar fara í tengi við H. 4 svæði rafeindaþéttleika, engin stök pör — fullkomin ferflötungs lögun.',
  },
  {
    id: 4,
    formula: 'CO₂',
    name: 'Koldíoxíð',
    lewisStructure: 'O = C = O',
    centralAtom: 'C',
    bondingPairs: 2,
    lonePairs: 0,
    electronDomains: 2,
    electronGeometry: 'Línuleg',
    molecularGeometry: 'Línuleg',
    correctGeometryId: 'linear',
    bondAngle: '180°',
    isPolar: false,
    explanation:
      'Hvert tvítengi telur sem eitt svæði rafeindaþéttleika. 2 svæði = línuleg lögun með 180° horn.',
  },
  {
    id: 5,
    formula: 'BF₃',
    name: 'Bórþríflúoríð',
    lewisStructure: '    F\n    |\n F — B — F',
    centralAtom: 'B',
    bondingPairs: 3,
    lonePairs: 0,
    electronDomains: 3,
    electronGeometry: 'Þríhyrningslaga flatt',
    molecularGeometry: 'Þríhyrningslaga flatt',
    correctGeometryId: 'trigonal-planar',
    bondAngle: '120°',
    isPolar: false,
    explanation:
      'Bór hefur aðeins 3 gildisrafeindir og myndar 3 tengi án stakra para. 3 svæði = þríhyrningslaga flöt lögun.',
  },
  {
    id: 6,
    formula: 'PCl₅',
    name: 'Fosfórpentaklóríð',
    lewisStructure: '    Cl\n    |\nCl-P-Cl\n   / \\\n Cl Cl',
    centralAtom: 'P',
    bondingPairs: 5,
    lonePairs: 0,
    electronDomains: 5,
    electronGeometry: 'Þríhyrndur tvípýramídi',
    molecularGeometry: 'Þríhyrndur tvípýramídi',
    correctGeometryId: 'trigonal-bipyramidal',
    bondAngle: '90° og 120°',
    isPolar: false,
    explanation:
      'P er á 3. lotu og nógu stórt til að rúma fleiri en fjögur rafeindapör. 5 svæði rafeindaþéttleika = þríhyrndur tvípýramídi með 3 á miðsléttunni (120°) og 2 á ásnum (90°).',
  },
  {
    id: 7,
    formula: 'SF₄',
    name: 'Brennisteinstetraflúoríð',
    lewisStructure: '::\nF — S — F\n/ \\\nF   F',
    centralAtom: 'S',
    bondingPairs: 4,
    lonePairs: 1,
    electronDomains: 5,
    electronGeometry: 'Þríhyrndur tvípýramídi',
    molecularGeometry: 'Vegasalt',
    correctGeometryId: 'seesaw',
    bondAngle: '90° og 120°',
    isPolar: true,
    explanation:
      'Brennisteinn hefur 6 gildisrafeindir. 4 í tengi, 2 mynda stakt par. 5 svæði rafeindaþéttleika = þríhyrndur tvípýramídi, en staka parið gerir sameindina að vegasalti.',
  },
  {
    id: 8,
    formula: 'SF₆',
    name: 'Brennisteinshexaflúoríð',
    lewisStructure: '    F\n    |\nF-S-F\n   /|\\\n F F F',
    centralAtom: 'S',
    bondingPairs: 6,
    lonePairs: 0,
    electronDomains: 6,
    electronGeometry: 'Áttflötungur',
    molecularGeometry: 'Áttflötungur',
    correctGeometryId: 'octahedral',
    bondAngle: '90°',
    isPolar: false,
    explanation:
      'S er á 3. lotu og nógu stórt til að rúma fleiri en fjögur rafeindapör. 6 svæði rafeindaþéttleika í samhverfri áttflötungsröðun með öll horn 90°.',
  },
  {
    id: 9,
    formula: 'XeF₄',
    name: 'Xenontetraflúoríð',
    lewisStructure: '::  F  ::\n    |   \nF - Xe - F\n    |   \n    F',
    centralAtom: 'Xe',
    bondingPairs: 4,
    lonePairs: 2,
    electronDomains: 6,
    electronGeometry: 'Áttflötungur',
    molecularGeometry: 'Ferningslaga flatt',
    correctGeometryId: 'square-planar',
    bondAngle: '90°',
    isPolar: false,
    explanation:
      'Xenon hefur 8 gildisrafeindir. 4 í tengi, 4 mynda 2 stök pör. 6 svæði rafeindaþéttleika = áttflötungs rafeindalögun, en 2 stök pör (í andstæðum stöðum) gefa ferningslaga flata lögun.',
  },
  {
    id: 10,
    formula: 'ClF₃',
    name: 'Klórþríflúoríð',
    lewisStructure: '    F\n    |\n::Cl::\n   / \\\n  F   F',
    centralAtom: 'Cl',
    bondingPairs: 3,
    lonePairs: 2,
    electronDomains: 5,
    electronGeometry: 'Þríhyrndur tvípýramídi',
    molecularGeometry: 'T-laga',
    correctGeometryId: 't-shaped',
    bondAngle: '90°',
    isPolar: true,
    explanation:
      'Klór hefur 7 gildisrafeindir. 3 í tengi, 4 mynda 2 stök pör. 5 svæði rafeindaþéttleika = þríhyrndur tvípýramídi, en 2 stök pör á miðsléttunni gefa T-laga.',
  },
];

export interface ShapeOption {
  id: string;
  name: string;
  /** How many of the regions are lone pairs when the molecule has this shape. */
  lonePairs: number;
}

/**
 * The shapes a count of regions of electron density allows: the options of the shape step.
 * The first of each list has no lone pair, so it is also the electron geometry.
 */
export const GEOMETRIES_BY_DOMAINS: Record<number, ShapeOption[]> = {
  2: [{ id: 'linear', name: 'Línuleg', lonePairs: 0 }],
  3: [
    { id: 'trigonal-planar', name: 'Þríhyrningslaga flatt', lonePairs: 0 },
    { id: 'bent', name: 'Beygð', lonePairs: 1 },
  ],
  4: [
    { id: 'tetrahedral', name: 'Ferflötungur', lonePairs: 0 },
    { id: 'trigonal-pyramidal', name: 'Þríhyrningslaga pýramídi', lonePairs: 1 },
    { id: 'bent', name: 'Beygð', lonePairs: 2 },
  ],
  5: [
    { id: 'trigonal-bipyramidal', name: 'Þríhyrndur tvípýramídi', lonePairs: 0 },
    { id: 'seesaw', name: 'Vegasalt', lonePairs: 1 },
    { id: 't-shaped', name: 'T-laga', lonePairs: 2 },
    { id: 'linear', name: 'Línuleg', lonePairs: 3 },
  ],
  6: [
    { id: 'octahedral', name: 'Áttflötungur', lonePairs: 0 },
    { id: 'square-planar', name: 'Ferningslaga flatt', lonePairs: 2 },
  ],
};

export const ELECTRON_GEOMETRY_NAME: Record<number, string> = {
  2: 'Línuleg',
  3: 'Þríhyrningslaga flatt',
  4: 'Ferflötungur',
  5: 'Þríhyrndur tvípýramídi',
  6: 'Áttflötungur',
};

// Valence electrons of each central atom in the pool, by its group. The count
// hint used to derive this as bonding pairs + 2 × lone pairs, which holds only
// for single bonds: it told the student carbon in CO₂ has 2 valence electrons.
export const VALENCE_ELECTRONS: Record<string, number> = {
  B: 3,
  C: 4,
  N: 5,
  P: 5,
  O: 6,
  S: 6,
  Cl: 7,
  Xe: 8,
};

// The noun and its adjective agree with the count: 1 takes the singular.
/**
 * The count step grades domains, not pairs: a double bond is one domain and two pairs, so
 * CO₂ is 2. Its label used to ask for bonding pairs, which made a student who counted
 * CO₂'s four of them wrong (decisions item 67). The book's word is `tengisvæði`.
 * Neuter, the same form in the singular and plural.
 */
export function bondingDomainsPhrase(n: number): string {
  return `${n} tengisvæði`;
}
export function lonePairsPhrase(n: number): string {
  return n === 1 ? '1 stakt par' : `${n} stök pör`;
}
/** After `með`, which takes the dative. */
export function lonePairsDative(n: number): string {
  return n === 1 ? '1 stöku pari' : `${n} stökum pörum`;
}
/** A shape name inside a sentence: lower-case, except the T of T-laga. */
export function inSentence(name: string): string {
  return name.startsWith('T-') ? name : name.charAt(0).toLowerCase() + name.slice(1);
}

// Geometry IDs that have repulsion animations available
export const ANIMATED_GEOMETRIES = new Set([
  'linear',
  'trigonal-planar',
  'tetrahedral',
  'trigonal-pyramidal',
  'bent',
  'octahedral',
]);

/** A typed count as a whole number, or NaN for anything else (blank, `2.5`, `2,5`). */
export function wholeCount(text: string): number {
  const value = Number(text.trim());
  return text.trim() !== '' && Number.isInteger(value) ? value : NaN;
}

/** The explanation step accepts any answer of at least this many characters. */
export const MIN_EXPLANATION_LENGTH = 10;

export function explanationLongEnough(text: string): boolean {
  return text.trim().length >= MIN_EXPLANATION_LENGTH;
}
