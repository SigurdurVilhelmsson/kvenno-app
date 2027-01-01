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
    id: 'L2-18',
    difficulty: 'scaffolded_high',
    context: 'Veira er 120 nm í þvermál. Hvert er þvermálið í µm?',
    startValue: 120,
    startUnit: 'nm',
    targetUnit: 'µm',
    correctPath: ['1 µm / 1000 nm'],
    scaffoldingLevel: 3,
    hint: 'Finndu stuðul sem breytir nm beint í µm. Í einum µm eru 1000 nm.',
    distractors: ['1 µm / 1000000 nm'],
  },
  {
    id: 'L2-19',
    difficulty: 'scaffolded_high',
    context: 'Rúmmál álbúts mældist 12,5 cm³. Hvert er rúmmálið í mL?',
    startValue: 12.5,
    startUnit: 'cm³',
    targetUnit: 'mL',
    correctPath: ['1 mL / 1 cm³'],
    scaffoldingLevel: 3,
    hint: 'Einn millilítri er jafn stór og einn rúmsentimetri. Hvor einingin þarf að styttast út?',
    distractors: ['1 mL / 1000 cm³'],
  },
  // Three everyday units (Siggi, 2027-01-01): a price, miles and pounds, as on the class sheet.
  {
    id: 'L2-22',
    difficulty: 'scaffolded_high',
    context: 'Ostur kostar 2400 kr á kílóið. Hvað kostar stykki sem er 0,65 kg?',
    startValue: 0.65,
    startUnit: 'kg',
    targetUnit: 'kr',
    correctPath: ['2400 kr / 1 kg'],
    scaffoldingLevel: 3,
    hint: 'Verð á kíló er líka umreiknistuðull. Hvernig þarf hann að snúa svo að kg styttist út?',
  },
  {
    id: 'L2-20',
    difficulty: 'medium',
    context: 'Breyttu rúmmáli lausnar úr cm³ í L.',
    startValue: 350,
    startUnit: 'cm³',
    targetUnit: 'L',
    correctPath: ['1 mL / 1 cm³', '1 L / 1000 mL'],
    scaffoldingLevel: 2,
    hint: 'Hér þarf tvö skref. Breyttu cm³ fyrst í mL og síðan mL í L.',
  },
  {
    id: 'L2-21',
    difficulty: 'medium',
    context: 'Í vatnssýni eru 750 µg af kalsíumjónum. Hver er massi þeirra í g?',
    startValue: 750,
    startUnit: 'µg',
    targetUnit: 'g',
    correctPath: ['1 mg / 1000 µg', '1 g / 1000 mg'],
    scaffoldingLevel: 2,
    hint: 'Hér þarf tvö skref. Breyttu µg fyrst í mg og síðan mg í g.',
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
    hint: 'Hér þarf tvö skref. Breyttu fyrst km í m og síðan klst í sekúndur.',
  },
  {
    id: 'L2-23',
    difficulty: 'medium',
    context: 'Maraþonhlaup er 26,2 mílur. Hve margir km eru það? (100 mílur = 160,9 km)',
    startValue: 26.2,
    startUnit: 'mílur',
    targetUnit: 'km',
    correctPath: ['160.9 km / 100 mílur'],
    scaffoldingLevel: 2,
    hint: 'Jafnan í sviganum gefur stuðulinn. Hvor einingin á að standa í nefnara?',
  },
  {
    id: 'L2-24',
    difficulty: 'medium',
    context: 'Ferðataska vegur 44 pund. Hver er massi hennar í kg? (1 pund = 453,6 g)',
    startValue: 44,
    startUnit: 'pund',
    targetUnit: 'kg',
    correctPath: ['453.6 g / 1 pund', '1 kg / 1000 g'],
    scaffoldingLevel: 2,
    hint: 'Hér þarf tvö skref. Breyttu pundum fyrst í g og síðan g í kg.',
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
    id: 'L2-15',
    difficulty: 'advanced',
    context: 'Breyttu eðlismassa úr g/mL í kg/L.',
    startValue: 1.5,
    startUnit: 'g/mL',
    targetUnit: 'kg/L',
    correctPath: ['1 kg / 1000 g', '1000 mL / 1 L'],
    scaffoldingLevel: 1,
    hint: 'Hugsaðu um hvaða einingar þurfa að styttast út í hverju skrefi. Breyta þarf bæði g og mL.',
  },
];
