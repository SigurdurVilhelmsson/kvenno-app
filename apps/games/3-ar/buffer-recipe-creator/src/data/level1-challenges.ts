// Part 1: six targets reached by adding and removing molecules. No calculation
// and no check: the page says how the pH lies against the target.

export interface Level1Challenge {
  id: number;
  system: string;
  acidFormula: string;
  baseFormula: string;
  acidName: string;
  baseName: string;
  pKa: number;
  targetPH: number;
  targetRatioMin: number; // [Base]/[Acid] minimum
  targetRatioMax: number; // [Base]/[Acid] maximum
  context: string;
  /** What reaching the target shows, printed where "Áfram" stands. */
  explanation: string;
}

export const LEVEL1_CHALLENGES: Level1Challenge[] = [
  {
    id: 1,
    system: 'CH₃COOH / CH₃COO⁻',
    acidFormula: 'CH₃COOH',
    baseFormula: 'CH₃COO⁻',
    acidName: 'Ediksýra',
    baseName: 'Asetatjón',
    pKa: 4.74,
    targetPH: 4.74,
    targetRatioMin: 0.9,
    targetRatioMax: 1.1,
    context: 'Búðu til stuðpúða með pH 4,74 úr ediksýru og asetatjónum.',
    explanation:
      'Þegar jafnmikið er af sýrunni og basanum er pH jafnt pKa. Þá ræður stuðpúðinn jafn vel við sýru og basa.',
  },
  {
    id: 2,
    system: 'CH₃COOH / CH₃COO⁻',
    acidFormula: 'CH₃COOH',
    baseFormula: 'CH₃COO⁻',
    acidName: 'Ediksýra',
    baseName: 'Asetatjón',
    pKa: 4.74,
    targetPH: 5.0,
    targetRatioMin: 1.6,
    targetRatioMax: 2.0,
    context: 'Nú þarf aðeins basískari stuðpúða, með pH 5,00.',
    explanation:
      'Meira er af basanum en sýrunni, svo hlutfallið [Basi]/[Sýra] er stærra en 1. Þá er pH hærra en pKa.',
  },
  {
    id: 3,
    system: 'CH₃COOH / CH₃COO⁻',
    acidFormula: 'CH₃COOH',
    baseFormula: 'CH₃COO⁻',
    acidName: 'Ediksýra',
    baseName: 'Asetatjón',
    pKa: 4.74,
    targetPH: 4.5,
    targetRatioMin: 0.5,
    targetRatioMax: 0.65,
    context: 'Nú þarf súrari stuðpúða, með pH 4,50.',
    explanation:
      'Meira er af sýrunni en basanum, svo hlutfallið [Basi]/[Sýra] er minna en 1. Þá er pH lægra en pKa.',
  },
  {
    id: 4,
    system: 'H₂PO₄⁻ / HPO₄²⁻',
    acidFormula: 'H₂PO₄⁻',
    baseFormula: 'HPO₄²⁻',
    acidName: 'Díhýdrógenfosfat',
    baseName: 'Hýdrógenfosfat',
    pKa: 7.2,
    targetPH: 7.2,
    targetRatioMin: 0.9,
    targetRatioMax: 1.1,
    context: 'Búðu til fosfatstuðpúða með pH 7,20.',
    explanation:
      'Sama regla og áður: þegar jafnmikið er af sýrunni og basanum er pH jafnt pKa, hér 7,20.',
  },
  {
    id: 5,
    system: 'H₂PO₄⁻ / HPO₄²⁻',
    acidFormula: 'H₂PO₄⁻',
    baseFormula: 'HPO₄²⁻',
    acidName: 'Díhýdrógenfosfat',
    baseName: 'Hýdrógenfosfat',
    pKa: 7.2,
    targetPH: 7.4,
    targetRatioMin: 1.4,
    targetRatioMax: 1.7,
    context: 'Búðu til fosfatstuðpúða með sama pH og blóð, 7,40.',
    explanation:
      'pH blóðs er aðeins hærra en pKa fosfats. Þess vegna er meira af HPO₄²⁻ en H₂PO₄⁻ í blóði.',
  },
  {
    id: 6,
    system: 'NH₄⁺ / NH₃',
    acidFormula: 'NH₄⁺',
    baseFormula: 'NH₃',
    acidName: 'Ammóníumjón',
    baseName: 'Ammóníak',
    pKa: 9.26,
    targetPH: 9.26,
    targetRatioMin: 0.9,
    targetRatioMax: 1.1,
    context: 'Búðu til basískan stuðpúða með pH 9,26 úr ammóníumjónum og ammóníaki.',
    explanation:
      'Reglan er sú sama í öllum stuðpúðum, en pKa er misjafnt. Þess vegna velur þú sýru með pKa nálægt því pH sem þú þarft.',
  },
];
