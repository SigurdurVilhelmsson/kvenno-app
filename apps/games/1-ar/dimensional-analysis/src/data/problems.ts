/**
 * Level 2 Problems for Dimensional Analysis Game
 * Contains scaffolded problems for learning dimensional analysis with unit conversion
 */

/**
 * Represents a Level 2 problem - single or multi-step unit conversion with scaffolding
 */
export interface Level2Problem {
  /** Unique identifier for the problem */
  id: string;
  /** Difficulty level: scaffolded_high (most support), medium, or advanced (least support) */
  difficulty: 'scaffolded_high' | 'medium' | 'advanced';
  /** Context or question in Icelandic for the problem */
  context: string;
  /** Starting numerical value */
  startValue: number;
  /** Starting unit */
  startUnit: string;
  /** Target unit for conversion */
  targetUnit: string;
  /** Array of conversion factors in the correct sequence */
  correctPath: string[];
  /** Scaffolding level: 3 (most support), 2 (medium), or 1 (least support) */
  scaffoldingLevel: number;
  /** Hint text in Icelandic that guides strategy without revealing the answer */
  hint: string;
  /**
   * Wrong factors offered before the generic ones: for a squared or cubed
   * unit, the factor with the length's number un-squared (100 cm² per m²),
   * which is the mistake the problem exists to catch.
   */
  distractors?: string[];
}

/**
 * Level 2 Problems: Unit conversion exercises with varying difficulty levels
 * Problems progress from single-step conversions with high scaffolding to multi-step conversions with minimal support
 */
export const level2Problems: Level2Problem[] = [
  {
    id: 'L2-1',
    difficulty: 'scaffolded_high',
    context: 'Lyfjaskammtur er 500 mg. Hver er massi hans í g?',
    startValue: 500,
    startUnit: 'mg',
    targetUnit: 'g',
    correctPath: ['1 g / 1000 mg'],
    scaffoldingLevel: 3,
    hint: 'Finndu stuðul sem breytir mg beint í g. Mundu að mg þarf að styttast út.',
  },
  {
    id: 'L2-2',
    difficulty: 'scaffolded_high',
    context: 'Breyttu rúmmáli úr mL í L.',
    startValue: 2500,
    startUnit: 'mL',
    targetUnit: 'L',
    correctPath: ['1 L / 1000 mL'],
    scaffoldingLevel: 3,
    hint: 'Finndu stuðul sem breytir mL beint í L. Settu mL í nefnarann svo það styttist út.',
  },
  {
    id: 'L2-3',
    difficulty: 'scaffolded_high',
    context: 'Breyttu massa úr g í kg.',
    startValue: 3500,
    startUnit: 'g',
    targetUnit: 'kg',
    correctPath: ['1 kg / 1000 g'],
    scaffoldingLevel: 3,
    hint: 'Finndu stuðul sem breytir g beint í kg. Hversu mörg g eru í einu kg?',
  },
  {
    id: 'L2-4',
    difficulty: 'scaffolded_high',
    context: 'Breyttu lengd úr cm í m.',
    startValue: 250,
    startUnit: 'cm',
    targetUnit: 'm',
    correctPath: ['1 m / 100 cm'],
    scaffoldingLevel: 3,
    hint: 'Finndu stuðul sem breytir cm beint í m. Hversu mörg cm eru í einum metra?',
  },
  {
    id: 'L2-5',
    difficulty: 'scaffolded_high',
    context: 'Breyttu massa úr kg í g.',
    startValue: 2.5,
    startUnit: 'kg',
    targetUnit: 'g',
    correctPath: ['1000 g / 1 kg'],
    scaffoldingLevel: 3,
    hint: 'Finndu stuðul sem breytir kg beint í g. Passaðu að kg sé í nefnaranum.',
  },
  {
    id: 'L2-6',
    difficulty: 'medium',
    context: 'Breyttu lengd úr km í cm.',
    startValue: 0.5,
    startUnit: 'km',
    targetUnit: 'cm',
    correctPath: ['1000 m / 1 km', '100 cm / 1 m'],
    scaffoldingLevel: 2,
    hint: 'Þetta þarf 2 skref. Byrjaðu á að breyta km í metra og síðan metra í cm.',
  },
  {
    id: 'L2-7',
    difficulty: 'medium',
    context: 'Breyttu massa úr mg í kg.',
    startValue: 5000,
    startUnit: 'mg',
    targetUnit: 'kg',
    correctPath: ['1 g / 1000 mg', '1 kg / 1000 g'],
    scaffoldingLevel: 2,
    hint: 'Þetta þarf 2 skref. Byrjaðu á að breyta mg í grömm og síðan grömmum í kg.',
  },
  {
    id: 'L2-8',
    difficulty: 'medium',
    context: 'Breyttu hraða úr km/klst í m/s.',
    startValue: 90,
    startUnit: 'km/klst',
    targetUnit: 'm/s',
    correctPath: ['1000 m / 1 km', '1 klst / 3600 s'],
    scaffoldingLevel: 2,
    hint: 'Þetta þarf 2 skref. Breyttu fyrst km í m og síðan klst í sekúndur.',
  },
  {
    id: 'L2-9',
    difficulty: 'medium',
    context: 'Breyttu tíma úr klst í s.',
    startValue: 2,
    startUnit: 'klst',
    targetUnit: 's',
    correctPath: ['3600 s / 1 klst'],
    scaffoldingLevel: 2,
    hint: 'Finndu stuðul sem breytir klst beint í sekúndur. Hversu margar sekúndur eru í einni klukkustund?',
  },
  {
    id: 'L2-10',
    difficulty: 'medium',
    context: 'Breyttu lengd úr mm í km.',
    startValue: 5000000,
    startUnit: 'mm',
    targetUnit: 'km',
    correctPath: ['1 m / 1000 mm', '1 km / 1000 m'],
    scaffoldingLevel: 2,
    hint: 'Þetta þarf 2 skref. Byrjaðu á að breyta mm í metra og síðan metra í km.',
  },
  // Squared and cubed units (year-1 plan item 14, the book's ch01/m68683):
  // a length factor is squared or cubed with its unit, so 1 m = 100 cm gives
  // 1 m² = 10 000 cm² and 1 m³ = 1 000 000 cm³.
  {
    id: 'L2-16',
    difficulty: 'medium',
    context: 'Borðplata í rannsóknarstofu er 1,8 m². Hvert er flatarmál hennar í cm²?',
    startValue: 1.8,
    startUnit: 'm²',
    targetUnit: 'cm²',
    correctPath: ['10000 cm² / 1 m²'],
    scaffoldingLevel: 2,
    hint: '1 m = 100 cm og fermetri er metri sinnum metri. Hve margir cm² eru þá í 1 m²?',
    distractors: ['100 cm² / 1 m²', '1 m² / 10000 cm²'],
  },
  {
    id: 'L2-17',
    difficulty: 'medium',
    context: 'Fiskabúr rúmar 0,060 m³ af vatni. Hvert er rúmmálið í cm³?',
    startValue: 0.06,
    startUnit: 'm³',
    targetUnit: 'cm³',
    correctPath: ['1000000 cm³ / 1 m³'],
    scaffoldingLevel: 2,
    hint: '1 m = 100 cm og rúmmetri er metri í þriðja veldi. Hve margir cm³ eru þá í 1 m³?',
    distractors: ['100 cm³ / 1 m³', '1000 cm³ / 1 m³'],
  },
  {
    id: 'L2-11',
    difficulty: 'advanced',
    context: 'Breyttu hraða úr m/s í km/klst.',
    startValue: 25,
    startUnit: 'm/s',
    targetUnit: 'km/klst',
    correctPath: ['1 km / 1000 m', '3600 s / 1 klst'],
    scaffoldingLevel: 1,
    hint: 'Hugsaðu um hvaða einingar þurfa að styttast út í hverju skrefi. Bæði m og s þurfa umbreytingu.',
  },
  {
    id: 'L2-12',
    difficulty: 'advanced',
    context: 'Breyttu lengd úr cm í km.',
    startValue: 150000,
    startUnit: 'cm',
    targetUnit: 'km',
    correctPath: ['1 m / 100 cm', '1 km / 1000 m'],
    scaffoldingLevel: 1,
    hint: 'Hugsaðu um hvaða einingar þurfa að styttast út í hverju skrefi. Farðu í gegnum millieininguna metra.',
  },
  {
    id: 'L2-13',
    difficulty: 'advanced',
    context: 'Breyttu massa úr kg í mg.',
    startValue: 0.0035,
    startUnit: 'kg',
    targetUnit: 'mg',
    correctPath: ['1000 g / 1 kg', '1000 mg / 1 g'],
    scaffoldingLevel: 1,
    hint: 'Hugsaðu um hvaða einingar þurfa að styttast út í hverju skrefi. Farðu í gegnum millieininguna grömm.',
  },
  {
    id: 'L2-14',
    difficulty: 'advanced',
    context: 'Breyttu tíma úr s í klst, með mínútur sem millieiningu.',
    startValue: 7200,
    startUnit: 's',
    targetUnit: 'klst',
    correctPath: ['1 mín / 60 s', '1 klst / 60 mín'],
    scaffoldingLevel: 1,
    hint: 'Hugsaðu um hvaða einingar þurfa að styttast út í hverju skrefi. Fyrst s í mínútur, síðan mínútur í klukkustundir.',
  },
  {
    id: 'L2-15',
    difficulty: 'advanced',
    context: 'Breyttu eðlismassa úr g/mL í kg/L.',
    startValue: 1.5,
    startUnit: 'g/mL',
    targetUnit: 'kg/L',
    correctPath: ['1 kg / 1000 g', '1000 mL / 1 L'],
    scaffoldingLevel: 1,
    hint: 'Hugsaðu um hvaða einingar þurfa að styttast út í hverju skrefi. Bæði g og mL þurfa umbreytingu.',
  },
];
