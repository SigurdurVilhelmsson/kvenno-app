/**
 * Stig 2's nine molecules, each drawn on the board: the structure the drawing is held to,
 * three hints opened one at a time, and what is said once it is right.
 */

export interface CorrectStructure {
  centralAtom: string;
  surroundingAtoms: {
    symbol: string;
    bondType: 'single' | 'double' | 'triple';
    lonePairs: number;
    formalCharge?: number;
  }[];
  centralLonePairs: number;
  centralFormalCharge?: number;
  centralUnpairedElectron?: boolean;
  octetException?: 'none' | 'electron-deficient' | 'expanded-octet' | 'odd-electron';
  centralElectrons?: number;
}

export interface Level2Challenge {
  id: number;
  title: string;
  molecule: string;
  totalElectrons: number;
  correctStructure: CorrectStructure;
  hints: string[];
  finalExplanation: string;
}

export const challenges: Level2Challenge[] = [
  {
    id: 1,
    title: 'Vatn (H₂O)',
    molecule: 'H₂O',
    totalElectrons: 8,
    correctStructure: {
      centralAtom: 'O',
      surroundingAtoms: [
        { symbol: 'H', bondType: 'single', lonePairs: 0 },
        { symbol: 'H', bondType: 'single', lonePairs: 0 },
      ],
      centralLonePairs: 2,
    },
    hints: [
      'H getur aðeins myndað 1 tengi, þannig að O verður að vera miðatómið.',
      'Súrefni myndar 2 eintengi við vetni.',
      'O hefur 2 stök rafeindapör (8 − 4 í tengjum = 4 óbundnar = 2 pör).',
    ],
    finalExplanation:
      'H₂O: O í miðju með 2 H tengd og 2 stök rafeindapör. Þetta gefur 4 rafeindapör í kringum O.',
  },
  {
    id: 2,
    title: 'Ammóníak (NH₃)',
    molecule: 'NH₃',
    totalElectrons: 8,
    correctStructure: {
      centralAtom: 'N',
      surroundingAtoms: [
        { symbol: 'H', bondType: 'single', lonePairs: 0 },
        { symbol: 'H', bondType: 'single', lonePairs: 0 },
        { symbol: 'H', bondType: 'single', lonePairs: 0 },
      ],
      centralLonePairs: 1,
    },
    hints: [
      'N hefur 5 gildisrafeindir og getur myndað 3 tengi.',
      'Þrjú N-H eintengi nota 6 rafeindir.',
      'N hefur 1 stakt par (8 − 6 = 2 óbundnar = 1 par).',
    ],
    finalExplanation:
      'NH₃: N í miðju með 3 H tengd og 1 stakt rafeindapar. Þetta gerir N ferflötungslaga en sameindina pýramídalaga.',
  },
  {
    id: 3,
    title: 'Koldíoxíð (CO₂)',
    molecule: 'CO₂',
    totalElectrons: 16,
    correctStructure: {
      centralAtom: 'C',
      surroundingAtoms: [
        { symbol: 'O', bondType: 'double', lonePairs: 2 },
        { symbol: 'O', bondType: 'double', lonePairs: 2 },
      ],
      centralLonePairs: 0,
    },
    hints: [
      'C þarf 4 tengi og hvert O þarf 2 tengi til að fá áttund.',
      'Prófaðu tvítengi milli C og hvors O.',
      'Hvert O hefur 2 stök rafeindapör. C hefur engin.',
    ],
    finalExplanation:
      'CO₂: O=C=O með tveimur tvítengjum. Hvert O hefur 2 stök pör. Þetta er línuleg sameind.',
  },
  {
    id: 4,
    title: 'Metan (CH₄)',
    molecule: 'CH₄',
    totalElectrons: 8,
    correctStructure: {
      centralAtom: 'C',
      surroundingAtoms: [
        { symbol: 'H', bondType: 'single', lonePairs: 0 },
        { symbol: 'H', bondType: 'single', lonePairs: 0 },
        { symbol: 'H', bondType: 'single', lonePairs: 0 },
        { symbol: 'H', bondType: 'single', lonePairs: 0 },
      ],
      centralLonePairs: 0,
    },
    hints: [
      'C myndar 4 tengi og H myndar 1.',
      'Fjögur C-H eintengi nota allar 8 rafeindirnar.',
      'Engin stök pör á neinu atómi.',
    ],
    finalExplanation:
      'CH₄: C í miðju með 4 H tengd. Engin stök rafeindapör. Þetta er ferflötungslaga sameind.',
  },
  {
    id: 5,
    title: 'Nituroxíð (NO)',
    molecule: 'NO',
    totalElectrons: 11,
    correctStructure: {
      centralAtom: 'N',
      surroundingAtoms: [{ symbol: 'O', bondType: 'double', lonePairs: 2 }],
      centralLonePairs: 1,
      centralUnpairedElectron: true,
    },
    hints: [
      'Sameindir með oddatölu rafeinda eru stakeindir.',
      'N=O tvítengi. O hefur 2 stök pör.',
      'N hefur 1 stakt par + 1 óparaða rafeind (alls 11 rafeindir).',
    ],
    finalExplanation:
      'NO: Tvítengi N=O með óparaðri rafeind á N. Þetta er stakeind og hún er mjög hvarfgjörn.',
  },
  {
    id: 6,
    title: 'Vetnisklóríð (HCl)',
    molecule: 'HCl',
    totalElectrons: 8,
    correctStructure: {
      centralAtom: 'Cl',
      surroundingAtoms: [{ symbol: 'H', bondType: 'single', lonePairs: 0 }],
      centralLonePairs: 3,
    },
    hints: [
      'Cl þarf aðeins 1 rafeind til að ná áttureglunni.',
      'Eitt H-Cl eintengi.',
      'Cl hefur 3 stök pör (7 gildisrafeindir − 1 í tengi = 6 = 3 pör).',
    ],
    finalExplanation:
      'HCl: Eintengi milli H og Cl. Cl hefur 3 stök rafeindapör. Bæði H og Cl hafa fullt ysta hvolf.',
  },
  // === OCTET RULE EXCEPTIONS ===
  {
    id: 7,
    title: 'Bórþríflúoríð (BF₃)',
    molecule: 'BF₃',
    totalElectrons: 24,
    correctStructure: {
      centralAtom: 'B',
      surroundingAtoms: [
        { symbol: 'F', bondType: 'single', lonePairs: 3 },
        { symbol: 'F', bondType: 'single', lonePairs: 3 },
        { symbol: 'F', bondType: 'single', lonePairs: 3 },
      ],
      centralLonePairs: 0,
      octetException: 'electron-deficient',
      centralElectrons: 6,
    },
    hints: [
      'B er í flokki 13 og myndar venjulega 3 tengi.',
      'Þrjú B-F eintengi. Hvert F hefur 3 stök pör.',
      'B hefur aðeins 6 rafeindir — undantekning frá áttureglunni!',
    ],
    finalExplanation:
      'BF₃ er dæmi um rafeindaskort: bór hefur aðeins 6 rafeindir í kringum sig, ekki 8. Þess vegna er BF₃ mjög hvarfgjarnt og tekur auðveldlega við stöku rafeindapari, til dæmis frá NH₃.',
  },
  {
    id: 8,
    title: 'Fosfórpentaklóríð (PCl₅)',
    molecule: 'PCl₅',
    totalElectrons: 40,
    correctStructure: {
      centralAtom: 'P',
      surroundingAtoms: [
        { symbol: 'Cl', bondType: 'single', lonePairs: 3 },
        { symbol: 'Cl', bondType: 'single', lonePairs: 3 },
        { symbol: 'Cl', bondType: 'single', lonePairs: 3 },
        { symbol: 'Cl', bondType: 'single', lonePairs: 3 },
        { symbol: 'Cl', bondType: 'single', lonePairs: 3 },
      ],
      centralLonePairs: 0,
      octetException: 'expanded-octet',
      centralElectrons: 10,
    },
    hints: [
      'P er á 3. lotu og getur haft fleiri en 8 rafeindir.',
      'Fimm P-Cl eintengi. Hvert Cl hefur 3 stök pör.',
      'P hefur 10 rafeindir — fleiri en átta.',
    ],
    finalExplanation:
      'PCl₅ er ofgild sameind: fosfór hefur 10 rafeindir í kringum sig. P er á 3. lotu og nógu stórt til að rúma fleiri en fjögur rafeindapör.',
  },
  {
    id: 9,
    title: 'Brennisteinshexaflúoríð (SF₆)',
    molecule: 'SF₆',
    totalElectrons: 48,
    correctStructure: {
      centralAtom: 'S',
      surroundingAtoms: [
        { symbol: 'F', bondType: 'single', lonePairs: 3 },
        { symbol: 'F', bondType: 'single', lonePairs: 3 },
        { symbol: 'F', bondType: 'single', lonePairs: 3 },
        { symbol: 'F', bondType: 'single', lonePairs: 3 },
        { symbol: 'F', bondType: 'single', lonePairs: 3 },
        { symbol: 'F', bondType: 'single', lonePairs: 3 },
      ],
      centralLonePairs: 0,
      octetException: 'expanded-octet',
      centralElectrons: 12,
    },
    hints: [
      'S er á 3. lotu og getur haft meira en 8 rafeindir.',
      'Sex S-F eintengi. Hvert F hefur 3 stök pör.',
      'S hefur 12 rafeindir, fjórum fleiri en áttureglan segir til um.',
    ],
    finalExplanation:
      'SF₆ er ofgild sameind: S hefur 12 rafeindir í kringum sig (6 tengi). S er á 3. lotu og nógu stórt til að rúma fleiri en fjögur rafeindapör.',
  },
];
