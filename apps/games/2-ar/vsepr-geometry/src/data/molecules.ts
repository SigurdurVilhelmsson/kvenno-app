/**
 * Part 2's ten molecules, the shapes each count of regions allows, and the words the level
 * builds its sentences from.
 */

export interface Molecule {
  id: number;
  formula: string;
  name: string;
  centralAtom: string;
  bondingPairs: number;
  lonePairs: number;
  electronDomains: number;
  electronGeometry: string;
  molecularGeometry: string;
  correctGeometryId: string;
  bondAngle: string;
  isPolar: boolean;
  /** Why the angle is what it is: told once the angle step is settled. */
  whyAngle: string;
  /** An example of the written explanation, to compare one's own with. */
  explanation: string;
}

export const molecules: Molecule[] = [
  {
    id: 1,
    formula: 'H₂O',
    name: 'Vatn',
    centralAtom: 'O',
    bondingPairs: 2,
    lonePairs: 2,
    electronDomains: 4,
    electronGeometry: 'Ferflötungur',
    molecularGeometry: 'Bogin',
    correctGeometryId: 'bent',
    bondAngle: '104,5°',
    isPolar: true,
    whyAngle: 'Fjögur svæði gefa 109,5°, en ótengdu pörin tvö þrýsta tengjunum saman.',
    explanation:
      'Súrefni hefur 6 gildisrafeindir. Tvær fara í tengin við H og hinar fjórar mynda tvö ótengd pör. Svæðin eru fjögur og raðast í ferflötung, en aðeins tvö þeirra eru tengi. Þess vegna er sameindin bogin.',
  },
  {
    id: 2,
    formula: 'NH₃',
    name: 'Ammóníak',
    centralAtom: 'N',
    bondingPairs: 3,
    lonePairs: 1,
    electronDomains: 4,
    electronGeometry: 'Ferflötungur',
    molecularGeometry: 'Þríhyrningslaga pýramídi',
    correctGeometryId: 'trigonal-pyramidal',
    bondAngle: '107°',
    isPolar: true,
    whyAngle: 'Fjögur svæði gefa 109,5°, en ótengda parið þrýstir tengjunum saman.',
    explanation:
      'Nitur hefur 5 gildisrafeindir. Þrjár fara í tengin við H og tvær mynda eitt ótengt par. Svæðin eru fjögur og raðast í ferflötung, en ótengda parið telst ekki með í sameindabyggingunni. Eftir stendur þríhyrningslaga pýramídi.',
  },
  {
    id: 3,
    formula: 'CH₄',
    name: 'Metan',
    centralAtom: 'C',
    bondingPairs: 4,
    lonePairs: 0,
    electronDomains: 4,
    electronGeometry: 'Ferflötungur',
    molecularGeometry: 'Ferflötungur',
    correctGeometryId: 'tetrahedral',
    bondAngle: '109,5°',
    isPolar: false,
    whyAngle: 'Lengra komast fjögur svæði ekki hvert frá öðru.',
    explanation:
      'Kolefni hefur 4 gildisrafeindir og þær fara allar í tengin við H. Svæðin eru fjögur og raðast í ferflötung. Ekkert þeirra er ótengt par, svo að sameindabyggingin er líka ferflötungur.',
  },
  {
    id: 4,
    formula: 'CO₂',
    name: 'Koldíoxíð',
    centralAtom: 'C',
    bondingPairs: 2,
    lonePairs: 0,
    electronDomains: 2,
    electronGeometry: 'Línuleg',
    molecularGeometry: 'Línuleg',
    correctGeometryId: 'linear',
    bondAngle: '180°',
    isPolar: false,
    whyAngle: 'Svæðin tvö fara hvort sínum megin við kolefnið.',
    explanation:
      'Kolefni hefur 4 gildisrafeindir og þær fara allar í tvítengin tvö við O. Hvort tvítengi er eitt svæði. Svæðin tvö fara hvort sínum megin við kolefnið og sameindin er línuleg.',
  },
  {
    id: 5,
    formula: 'BF₃',
    name: 'Bórtríflúoríð',
    centralAtom: 'B',
    bondingPairs: 3,
    lonePairs: 0,
    electronDomains: 3,
    electronGeometry: 'Þríhyrningslaga flatt',
    molecularGeometry: 'Þríhyrningslaga flatt',
    correctGeometryId: 'trigonal-planar',
    bondAngle: '120°',
    isPolar: false,
    whyAngle: 'Svæðin þrjú skipta hringnum jafnt á milli sín: 360° ÷ 3 = 120°.',
    explanation:
      'Bór hefur aðeins 3 gildisrafeindir. Þær fara allar í tengin við F og engin ótengd pör verða eftir. Svæðin þrjú dreifast jafnt í einu plani, svo að lögunin er þríhyrningslaga flöt.',
  },
  {
    id: 6,
    formula: 'PCl₅',
    name: 'Fosfórpentaklóríð',
    centralAtom: 'P',
    bondingPairs: 5,
    lonePairs: 0,
    electronDomains: 5,
    electronGeometry: 'Þríhyrndur tvípýramídi',
    molecularGeometry: 'Þríhyrndur tvípýramídi',
    correctGeometryId: 'trigonal-bipyramidal',
    bondAngle: '90° og 120°',
    isPolar: false,
    whyAngle:
      '120° eru á milli svæðanna þriggja sem eru í einu plani og 90° frá þeim að svæðunum fyrir ofan og neðan.',
    explanation:
      'Fosfór hefur 5 gildisrafeindir og þær fara allar í tengin við Cl. Atóm í 3. lotu geta haft fleiri en fjögur rafeindapör umhverfis sig. Svæðin fimm raðast í þríhyrndan tvípýramída: þrjú í einu plani og tvö fyrir ofan og neðan það.',
  },
  {
    id: 7,
    formula: 'SF₄',
    name: 'Brennisteinstetraflúoríð',
    centralAtom: 'S',
    bondingPairs: 4,
    lonePairs: 1,
    electronDomains: 5,
    electronGeometry: 'Þríhyrndur tvípýramídi',
    molecularGeometry: 'Vegasalt',
    correctGeometryId: 'seesaw',
    bondAngle: '90° og 120°',
    isPolar: true,
    whyAngle:
      'Hornin eru þau sömu og í þríhyrndum tvípýramída. Ótengda parið þrýstir tengjunum aðeins saman, svo að mæld horn eru ögn minni.',
    explanation:
      'Brennisteinn hefur 6 gildisrafeindir. Fjórar fara í tengin við F og tvær mynda eitt ótengt par. Svæðin eru fimm og raðast í þríhyrndan tvípýramída. Ótengda parið er eitt af þeim þremur sem eru í einu plani og atómin mynda vegasalt.',
  },
  {
    id: 8,
    formula: 'SF₆',
    name: 'Brennisteinshexaflúoríð',
    centralAtom: 'S',
    bondingPairs: 6,
    lonePairs: 0,
    electronDomains: 6,
    electronGeometry: 'Áttflötungur',
    molecularGeometry: 'Áttflötungur',
    correctGeometryId: 'octahedral',
    bondAngle: '90°',
    isPolar: false,
    whyAngle: 'Hvert svæði er hornrétt á granna sína fjóra.',
    explanation:
      'Brennisteinn hefur 6 gildisrafeindir og þær fara allar í tengin við F. Atóm í 3. lotu geta haft fleiri en fjögur rafeindapör umhverfis sig. Svæðin sex raðast í áttflötung og ekkert þeirra er ótengt par.',
  },
  {
    id: 9,
    formula: 'XeF₄',
    name: 'Xenontetraflúoríð',
    centralAtom: 'Xe',
    bondingPairs: 4,
    lonePairs: 2,
    electronDomains: 6,
    electronGeometry: 'Áttflötungur',
    molecularGeometry: 'Ferningslaga flatt',
    correctGeometryId: 'square-planar',
    bondAngle: '90°',
    isPolar: false,
    whyAngle:
      'Ótengdu pörin eru fyrir ofan og neðan plan sameindarinnar og þrýsta jafnt á tengin úr báðum áttum. Hornin haldast því 90°.',
    explanation:
      'Xenon hefur 8 gildisrafeindir. Fjórar fara í tengin við F og fjórar mynda tvö ótengd pör. Svæðin eru sex og raðast í áttflötung. Ótengdu pörin eru hvort á móti öðru og flúoratómin fjögur lenda í einu plani. Lögunin er ferningslaga flöt.',
  },
  {
    id: 10,
    formula: 'ClF₃',
    name: 'Klórtríflúoríð',
    centralAtom: 'Cl',
    bondingPairs: 3,
    lonePairs: 2,
    electronDomains: 5,
    electronGeometry: 'Þríhyrndur tvípýramídi',
    molecularGeometry: 'T-laga',
    correctGeometryId: 't-shaped',
    bondAngle: '90°',
    isPolar: true,
    whyAngle:
      'Tengið í miðjunni er hornrétt á hin tvö. Ótengdu pörin þrýsta tengjunum aðeins saman, svo að mælt horn er ögn minna.',
    explanation:
      'Klór hefur 7 gildisrafeindir. Þrjár fara í tengin við F og fjórar mynda tvö ótengd pör. Svæðin eru fimm og raðast í þríhyrndan tvípýramída. Þrjú þeirra eru í einu plani og ótengdu pörin eru tvö af þeim, svo að atómin mynda bókstafinn T.',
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
    { id: 'bent', name: 'Bogin', lonePairs: 1 },
  ],
  4: [
    { id: 'tetrahedral', name: 'Ferflötungur', lonePairs: 0 },
    { id: 'trigonal-pyramidal', name: 'Þríhyrningslaga pýramídi', lonePairs: 1 },
    { id: 'bent', name: 'Bogin', lonePairs: 2 },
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
  return n === 1 ? '1 ótengt par' : `${n} ótengd pör`;
}
/** How many of a molecule's regions are lone pairs, as the end of a sentence. */
export function lonePairShare(regions: number, lonePairs: number): string {
  if (lonePairs === 0) return 'ekkert svæðanna er ótengt par';
  return `${lonePairs} af ${regions} svæðum ${lonePairs === 1 ? 'er ótengt par' : 'eru ótengd pör'}`;
}
/** A shape name inside a sentence: lower-case, except the T of T-laga. */
export function inSentence(name: string): string {
  return name.startsWith('T-') ? name : name.charAt(0).toLowerCase() + name.slice(1);
}
/** The same after `lögunin er`: feminine, where the name of a flat shape is neuter. */
export function asShape(name: string): string {
  return inSentence(name).replace(/flatt$/, 'flöt');
}

/** One line of the table of shapes: how the regions divide, the shape and its angles. */
export interface ShapeRow {
  bonding: number;
  lonePairs: number;
  shape: string;
  angle: string;
}

export const SHAPE_TABLE: readonly ShapeRow[] = [
  { bonding: 2, lonePairs: 0, shape: 'Línuleg', angle: '180°' },
  { bonding: 3, lonePairs: 0, shape: 'Þríhyrningslaga flatt', angle: '120°' },
  { bonding: 2, lonePairs: 1, shape: 'Bogin', angle: 'undir 120°' },
  { bonding: 4, lonePairs: 0, shape: 'Ferflötungur', angle: '109,5°' },
  { bonding: 3, lonePairs: 1, shape: 'Þríhyrningslaga pýramídi', angle: '107°' },
  { bonding: 2, lonePairs: 2, shape: 'Bogin', angle: '104,5°' },
  { bonding: 5, lonePairs: 0, shape: 'Þríhyrndur tvípýramídi', angle: '90° og 120°' },
  { bonding: 4, lonePairs: 1, shape: 'Vegasalt', angle: '90° og 120°' },
  { bonding: 3, lonePairs: 2, shape: 'T-laga', angle: '90°' },
  { bonding: 6, lonePairs: 0, shape: 'Áttflötungur', angle: '90°' },
  { bonding: 4, lonePairs: 2, shape: 'Ferningslaga flatt', angle: '90°' },
];

/** A typed count as a whole number, or NaN for anything else (blank, `2.5`, `2,5`). */
export function wholeCount(text: string): number {
  const value = Number(text.trim());
  return text.trim() !== '' && Number.isInteger(value) ? value : NaN;
}
