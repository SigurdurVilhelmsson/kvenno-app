/**
 * Part 2's nine molecules and three ions, each drawn on the board: the structure the drawing is held to,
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
  /** An ion's charge: its drawing stands in brackets, and its electrons are counted with it. */
  ionCharge?: number;
  totalElectrons: number;
  correctStructure: CorrectStructure;
  hints: string[];
  finalExplanation: string;
}

export const challenges: Level2Challenge[] = [
  {
    id: 1,
    title: 'Vatn',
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
      'H myndar aðeins 1 tengi, svo O verður að vera miðatómið.',
      'O tengist hvoru H-atómi með eintengi.',
      'O hefur 2 ótengd pör: þegar tengin eru teiknuð eru 8 − 4 = 4 rafeindir eftir.',
    ],
    finalExplanation:
      'O er í miðju með tveimur eintengjum og 2 ótengdum pörum. Í kringum O eru þá 4 rafeindapör, eða 8 rafeindir.',
  },
  {
    id: 2,
    title: 'Ammóníak',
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
      'N hefur 5 gildisrafeindir. Það þarf 3 í viðbót til að ná áttuhvolfi og myndar því 3 tengi.',
      'Þrjú N–H-eintengi nota 6 rafeindir.',
      'N hefur 1 ótengt par: þegar tengin eru teiknuð eru 8 − 6 = 2 rafeindir eftir.',
    ],
    finalExplanation:
      'N er í miðju með þremur eintengjum og 1 ótengdu pari. Í kringum N eru þá 4 rafeindapör, eða 8 rafeindir.',
  },
  {
    id: 3,
    title: 'Koldíoxíð',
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
      'C þarf 4 tengi og hvort O þarf 2 tengi til að fá áttuhvolf.',
      'Prófaðu tvítengi milli C og hvors O-atóms.',
      'Hvort O hefur 2 ótengd pör. C hefur engin.',
    ],
    finalExplanation:
      'C er tengt hvoru O-atómi með tvítengi, O=C=O, og hvort O hefur 2 ótengd pör. Hvert atóm hefur þá 8 rafeindir í kringum sig.',
  },
  {
    id: 4,
    title: 'Metan',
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
      'Fjögur C–H-eintengi nota allar 8 rafeindirnar.',
      'Ekkert atóm í sameindinni hefur ótengd pör.',
    ],
    finalExplanation:
      'C er í miðju með fjórum eintengjum. Þau nota allar 8 rafeindirnar, svo engin ótengd pör eru í sameindinni.',
  },
  {
    id: 5,
    title: 'Nituroxíð',
    molecule: 'NO',
    totalElectrons: 11,
    correctStructure: {
      centralAtom: 'N',
      surroundingAtoms: [{ symbol: 'O', bondType: 'double', lonePairs: 2 }],
      centralLonePairs: 1,
      centralUnpairedElectron: true,
    },
    hints: [
      'Rafeindirnar eru 11. Þegar fjöldinn er oddatala er ein rafeind ópöruð.',
      'Milli N og O er tvítengi og O hefur 2 ótengd pör.',
      'N hefur 1 ótengt par og 1 óparaða rafeind.',
    ],
    finalExplanation:
      'Milli N og O er tvítengi og ein ópöruð rafeind er á N. Sameind með óparaða rafeind kallast stakeind og er yfirleitt mjög hvarfgjörn.',
  },
  {
    id: 6,
    title: 'Vetnisklóríð',
    molecule: 'HCl',
    totalElectrons: 8,
    correctStructure: {
      centralAtom: 'Cl',
      surroundingAtoms: [{ symbol: 'H', bondType: 'single', lonePairs: 0 }],
      centralLonePairs: 3,
    },
    hints: [
      'Cl þarf aðeins 1 rafeind í viðbót til að ná áttuhvolfi.',
      'Milli H og Cl er eitt eintengi.',
      'Cl hefur 3 ótengd pör: þegar tengið er teiknað eru 8 − 2 = 6 rafeindir eftir.',
    ],
    finalExplanation:
      'Milli H og Cl er eintengi og Cl hefur 3 ótengd pör. Cl hefur þá 8 rafeindir í kringum sig og H hefur 2, svo ysta hvolf beggja er fullt.',
  },
  // === IONS ===
  {
    id: 10,
    title: 'Ammóníumjón',
    molecule: 'NH₄⁺',
    ionCharge: 1,
    totalElectrons: 8,
    correctStructure: {
      centralAtom: 'N',
      surroundingAtoms: [
        { symbol: 'H', bondType: 'single', lonePairs: 0 },
        { symbol: 'H', bondType: 'single', lonePairs: 0 },
        { symbol: 'H', bondType: 'single', lonePairs: 0 },
        { symbol: 'H', bondType: 'single', lonePairs: 0 },
      ],
      centralLonePairs: 0,
    },
    hints: [
      'Gildisrafeindirnar eru 5 + 4 × 1 = 9. Jónin hefur hleðsluna +, svo ein er farin og 8 eru eftir.',
      'N tengist hverju H-atómi með eintengi.',
      'Fjögur N–H-eintengi nota allar 8 rafeindirnar, svo ekkert atóm hefur ótengt par.',
    ],
    finalExplanation:
      'N er í miðju með fjórum eintengjum og engu ótengdu pari. Jónin er teiknuð innan hornklofa og hleðslan, +, stendur fyrir utan.',
  },
  {
    id: 11,
    title: 'Nítratjón',
    molecule: 'NO₃⁻',
    ionCharge: -1,
    totalElectrons: 24,
    correctStructure: {
      centralAtom: 'N',
      surroundingAtoms: [
        { symbol: 'O', bondType: 'double', lonePairs: 2 },
        { symbol: 'O', bondType: 'single', lonePairs: 3 },
        { symbol: 'O', bondType: 'single', lonePairs: 3 },
      ],
      centralLonePairs: 0,
    },
    hints: [
      'Gildisrafeindirnar eru 5 + 3 × 6 = 23. Jónin hefur hleðsluna −, svo ein bætist við og þær verða 24.',
      'Ef öll tengin eru eintengi vantar N tvær rafeindir upp á áttuhvolf.',
      'Eitt tengið er tvítengi og það O-atóm hefur 2 ótengd pör. Hin tvö hafa 3 hvort.',
    ],
    finalExplanation:
      'N er tengt einu O-atómi með tvítengi og hinum tveimur með eintengi. Sama er við hvaða O-atóm tvítengið stendur. N hefur þá 8 rafeindir í kringum sig, eins og hvert O.',
  },
  {
    id: 12,
    title: 'Karbónatjón',
    molecule: 'CO₃²⁻',
    ionCharge: -2,
    totalElectrons: 24,
    correctStructure: {
      centralAtom: 'C',
      surroundingAtoms: [
        { symbol: 'O', bondType: 'double', lonePairs: 2 },
        { symbol: 'O', bondType: 'single', lonePairs: 3 },
        { symbol: 'O', bondType: 'single', lonePairs: 3 },
      ],
      centralLonePairs: 0,
    },
    hints: [
      'Gildisrafeindirnar eru 4 + 3 × 6 = 22. Jónin hefur hleðsluna 2−, svo tvær bætast við og þær verða 24.',
      'C þarf 4 tengi alls, en O-atómin eru aðeins þrjú.',
      'Eitt tengið er tvítengi og það O-atóm hefur 2 ótengd pör. Hin tvö hafa 3 hvort.',
    ],
    finalExplanation:
      'C er tengt einu O-atómi með tvítengi og hinum tveimur með eintengi, alveg eins og N í NO₃⁻. Jónirnar tvær hafa jafnmargar gildisrafeindir, 24.',
  },
  // === OCTET RULE EXCEPTIONS ===
  {
    id: 7,
    title: 'Bórtríflúoríð',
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
      'B er í flokki 13, hefur 3 gildisrafeindir og myndar 3 tengi.',
      'Þrjú B–F-eintengi. Hvert F hefur 3 ótengd pör.',
      'B hefur aðeins 6 rafeindir í kringum sig. Það er undantekning frá áttureglunni.',
    ],
    finalExplanation:
      'BF₃ er dæmi um rafeindaskort: bór hefur aðeins 6 rafeindir í kringum sig, ekki 8. Þess vegna er BF₃ mjög hvarfgjarnt og tekur auðveldlega við ótengdu rafeindapari, til dæmis frá NH₃.',
  },
  {
    id: 8,
    title: 'Fosfórpentaklóríð',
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
      'P er í 3. lotu og getur haft fleiri en 8 rafeindir í kringum sig.',
      'Fimm P–Cl-eintengi. Hvert Cl hefur 3 ótengd pör.',
      'P hefur 10 rafeindir í kringum sig, tveimur fleiri en áttureglan segir til um.',
    ],
    finalExplanation:
      'P hefur 10 rafeindir í kringum sig. Þegar miðatóm hefur fleiri en 8 er sameindin kölluð ofgild. P er í 3. lotu og nógu stórt til að rúma fleiri en fjögur rafeindapör.',
  },
  {
    id: 9,
    title: 'Brennisteinshexaflúoríð',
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
      'S er í 3. lotu og getur haft fleiri en 8 rafeindir í kringum sig.',
      'Sex S–F-eintengi. Hvert F hefur 3 ótengd pör.',
      'S hefur 12 rafeindir í kringum sig, fjórum fleiri en áttureglan segir til um.',
    ],
    finalExplanation:
      'SF₆ er líka ofgild sameind: S hefur 12 rafeindir í kringum sig, í sex tengjum. S er í 3. lotu og nógu stórt til að rúma fleiri en fjögur rafeindapör.',
  },
];
