import type { ForceId } from '../utils/slips';

/** One of the three forces, as Stig 1's opening page teaches it and the tables name it. */
export interface Force {
  id: ForceId;
  name: string;
  /** The name where a table has little room. */
  short: string;
  /** What makes the force, in the order a student can follow it in the picture. */
  text: string;
  /** Under the picture: what is drawn. */
  caption: string;
  /** Substances the ten questions do not ask about, so that no example gives an answer away. */
  examples: string;
  /** Weakest to strongest, in kJ/mól: the energy that separates one mole of the molecules. */
  range: readonly [number, number];
  /** Which molecules stand at each end of the range, where that is the point of it. */
  ends?: readonly [string, string];
}

export const FORCES: readonly Force[] = [
  {
    id: 'london',
    name: 'London-dreifikraftar',
    short: 'London',
    text: 'Rafeindirnar eru á stöðugri hreyfingu. Eitt augnablik geta þær verið fleiri öðrum megin í sameindinni. Þá er hún tímabundið tvískaut: annar endinn er neikvæður og hinn jákvæður. Hún ýtir við rafeindum næstu sameindar og endarnir dragast saman. Þetta gerist í öllum sameindum.',
    caption: 'Tvær Cl₂-sameindir. Bláa skýið er rafeindirnar, þéttara þar sem þær eru fleiri.',
    examples: 'Aðeins London-kraftar: Cl₂, N₂ og própan (C₃H₈).',
    range: [0.05, 40],
    ends: ['litlar sameindir', 'stórar sameindir'],
  },
  {
    id: 'dipole',
    name: 'Tvískauts-tvískauts kraftar',
    short: 'Tvískauts-tvískauts',
    text: 'Skautuð sameind er alltaf tvískaut: annar endinn er með jákvæða hlutahleðslu og hinn með neikvæða. Jákvæði endinn á einni sameind dregst að neikvæða endanum á þeirri næstu.',
    caption: 'Tvær HBr-sameindir. Br er rafneikvæðara en H.',
    examples: 'Skautaðar sameindir: HBr, H₂S og SO₂.',
    range: [5, 25],
  },
  {
    id: 'hydrogen',
    name: 'Vetnistengi',
    short: 'Vetnistengi',
    text: 'Vetnisatóm sem er bundið við N, O eða F fær sterka jákvæða hlutahleðslu. Það dregst að stöku rafeindapari á N, O eða F í næstu sameind. Vetnistengi eru sérstaklega sterk gerð af tvískauts-tvískauts kröftum.',
    caption: 'Tvær vatnssameindir. Vetnistengið er á milli þeirra, ekki inni í þeim.',
    examples: 'H bundið við N, O eða F: vatn, etanól (C₂H₅OH) og DNA.',
    range: [10, 40],
  },
];

/** The end of the scale the three ranges are drawn on. */
export const RANGE_MAX = 40;
