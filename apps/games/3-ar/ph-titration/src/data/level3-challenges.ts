// Level 3: Calculation challenges for pH titration

export interface Level3Challenge {
  id: number;
  type:
    | 'find-concentration'
    | 'find-volume'
    | 'polyprotic'
    | 'henderson-hasselbalch'
    | 'combined'
    | 'titration-curve';
  titleIs: string;
  descriptionIs: string;

  // Given data
  givenData: {
    analyteVolume?: number;
    analyteMolarity?: number;
    titrantMolarity?: number;
    equivalenceVolume?: number;
    pH?: number;
    pKa?: number;
    /** Kₐ, printed in scientific notation, for a problem that asks for pKₐ from it. */
    Ka?: number;
    /** Titrant poured so far, mL, for a problem at one point of a titration. */
    titrantAdded?: number;
    formula?: string;
  };

  // Answer
  correctAnswer: number;
  unit: string;
  tolerance: number; // Relative tolerance (e.g. 0.02 for ±2 %)
  /**
   * An absolute tolerance, which replaces `tolerance` where it is set. A pH is
   * a logarithm, so ±2 % of it is ±0,1 near pH 5 and means nothing chemically;
   * pH answers are graded at ±0,02, as `3-ar/syrufastinn` grades them.
   */
  absoluteTolerance?: number;
  /** Decimals the answer is printed to, so "Rétt svar" keeps its significant figures. */
  answerDecimals: number;

  // For polyprotic
  equivalencePointIndex?: number;

  /**
   * A point on a titration part 2 draws, at the sample's concentration given here: the answer
   * is that titration's `calculatePH` at this volume, rounded, and `level3-grading.test.ts`
   * holds it there, so a problem cannot disagree with the curve.
   */
  fromCurve?: { titrationId: number; molarity: number; volume: number };

  hintIs: string;
  /** The reason under a right answer. A power is written `10^(…)`, which `Powers` raises. */
  explanationIs: string;

  // Worked solution steps
  solutionStepsIs: string[];

  /**
   * Beyond the course (`Ítarefni`; Siggi's ruling, 2026-12-23: the two problems on
   * fjölvirkar sýrur). Such a problem comes after the level's result, marked, and is
   * never counted (`LEVEL3_EXTRAS`).
   */
  extra?: true;
}

export const LEVEL3_CHALLENGES: Level3Challenge[] = [
  // === FIND CONCENTRATION PROBLEMS ===
  {
    id: 1,
    type: 'find-concentration',
    titleIs: 'Finndu styrk sýrunnar',
    descriptionIs:
      'Títrun á 25,0 mL af HCl með 0,100 M NaOH náði jafngildispunkti við 32,5 mL. Hver er styrkur HCl?',
    givenData: {
      analyteVolume: 25.0,
      equivalenceVolume: 32.5,
      titrantMolarity: 0.1,
      formula: 'HCl + NaOH → NaCl + H₂O',
    },
    correctAnswer: 0.13,
    answerDecimals: 3,
    unit: 'M',
    tolerance: 0.02,
    hintIs:
      'Hvarfið gengur 1:1, svo n(HCl) = n(NaOH) í jafngildispunktinum. Mólfjöldi = styrkur × rúmmál.',
    explanationIs: 'Í jafngildispunktinum er n(HCl) = n(NaOH), svo C₁V₁ = C₂V₂.',
    solutionStepsIs: [
      'n(NaOH) = C · V = 0,100 mól/L × 0,0325 L = 0,00325 mól',
      'n(HCl) = n(NaOH) = 0,00325 mól (hvarfið gengur 1:1)',
      'C(HCl) = n ÷ V = 0,00325 mól ÷ 0,0250 L = 0,130 M',
    ],
  },
  {
    id: 2,
    type: 'find-concentration',
    titleIs: 'Styrkur veikrar sýru',
    descriptionIs:
      'Títrun á 50,0 mL af ediksýru (CH₃COOH) með 0,150 M NaOH náði jafngildispunkti við 28,0 mL. Hver er styrkur ediksýrunnar?',
    givenData: {
      analyteVolume: 50.0,
      equivalenceVolume: 28.0,
      titrantMolarity: 0.15,
      formula: 'CH₃COOH + NaOH → CH₃COONa + H₂O',
    },
    correctAnswer: 0.084,
    answerDecimals: 4,
    unit: 'M',
    tolerance: 0.02,
    hintIs:
      'Aðferðin er sú sama og fyrir sterka sýru: í jafngildispunktinum skiptir aðeins mólfjöldinn máli.',
    explanationIs:
      'Mólfjöldi sýru og basa er jafn í jafngildispunktinum, hvort sem sýran er sterk eða veik.',
    solutionStepsIs: [
      'n(NaOH) = 0,150 mól/L × 0,0280 L = 0,00420 mól',
      'n(CH₃COOH) = n(NaOH) = 0,00420 mól (hvarfið gengur 1:1)',
      'C(CH₃COOH) = 0,00420 mól ÷ 0,0500 L = 0,0840 M',
    ],
  },

  // === FIND VOLUME PROBLEM ===
  {
    id: 3,
    type: 'find-volume',
    titleIs: 'Finndu jafngildisrúmmál',
    descriptionIs:
      'Hversu mikið af 0,200 M NaOH þarf til að títra 35,0 mL af 0,120 M HNO₃ til jafngildispunkts?',
    givenData: {
      analyteVolume: 35.0,
      analyteMolarity: 0.12,
      titrantMolarity: 0.2,
      formula: 'HNO₃ + NaOH → NaNO₃ + H₂O',
    },
    correctAnswer: 21.0,
    answerDecimals: 1,
    unit: 'mL',
    tolerance: 0.02,
    hintIs: 'Hvarfið gengur 1:1, svo C₁V₁ = C₂V₂. Einangraðu V₂.',
    explanationIs: 'Hvarfið gengur 1:1, svo C₁V₁ = C₂V₂, þar sem 1 er sýran og 2 er basinn.',
    solutionStepsIs: [
      'n(HNO₃) = 0,120 M × 35,0 mL = 4,20 mmól',
      'n(NaOH) = n(HNO₃) = 4,20 mmól (hvarfið gengur 1:1)',
      'V(NaOH) = n ÷ C = 4,20 mmól ÷ 0,200 M = 21,0 mL',
    ],
  },

  // === POLYPROTIC PROBLEMS ===
  {
    id: 4,
    type: 'polyprotic',
    extra: true,
    titleIs: 'Tvívirk sýra: H₂SO₃',
    descriptionIs:
      'Títrun á 20,0 mL af 0,100 M H₂SO₃ með 0,100 M NaOH. Hversu mikið NaOH þarf til að ná öðrum jafngildispunktinum (H₂SO₃ er þá orðið að SO₃²⁻)?',
    givenData: {
      analyteVolume: 20.0,
      analyteMolarity: 0.1,
      titrantMolarity: 0.1,
      formula: 'H₂SO₃ + 2NaOH → Na₂SO₃ + 2H₂O',
    },
    correctAnswer: 40.0,
    answerDecimals: 1,
    unit: 'mL',
    tolerance: 0.02,
    equivalencePointIndex: 2,
    hintIs:
      'Tvívirk sýra gefur 2 mól H⁺ fyrir hvert mól sýru. Í öðrum jafngildispunktinum hafa bæði H⁺ hvarfast.',
    explanationIs: 'H₂SO₃ er tvívirk sýra, svo n(NaOH) = 2 × n(H₂SO₃) í öðrum jafngildispunktinum.',
    solutionStepsIs: [
      'n(H₂SO₃) = 0,100 M × 20,0 mL = 2,00 mmól',
      'Við 2. jafngildispunkt: n(NaOH) = 2 × n(H₂SO₃) = 4,00 mmól',
      'V(NaOH) = 4,00 mmól ÷ 0,100 M = 40,0 mL',
    ],
  },
  {
    id: 5,
    type: 'polyprotic',
    extra: true,
    titleIs: 'Þrívirk sýra: H₃PO₄',
    descriptionIs:
      'Títrun á 25,0 mL af 0,0800 M H₃PO₄ með 0,100 M NaOH. Hversu mikið NaOH þarf til að ná fyrsta jafngildispunktinum (H₃PO₄ er þá orðið að H₂PO₄⁻)?',
    givenData: {
      analyteVolume: 25.0,
      analyteMolarity: 0.08,
      titrantMolarity: 0.1,
      formula: 'H₃PO₄ + NaOH → NaH₂PO₄ + H₂O (1. jafngildispunktur)',
    },
    correctAnswer: 20.0,
    answerDecimals: 1,
    unit: 'mL',
    tolerance: 0.02,
    equivalencePointIndex: 1,
    hintIs: 'Í fyrsta jafngildispunktinum hefur aðeins eitt H⁺ hvarfast. Hlutfallið er 1:1.',
    explanationIs:
      'Í fyrsta jafngildispunktinum er n(NaOH) = n(H₃PO₄), því eitt H⁺ af þremur hefur hvarfast.',
    solutionStepsIs: [
      'n(H₃PO₄) = 0,0800 M × 25,0 mL = 2,00 mmól',
      'Við 1. jafngildispunkt: n(NaOH) = n(H₃PO₄) = 2,00 mmól',
      'V(NaOH) = 2,00 mmól ÷ 0,100 M = 20,0 mL',
    ],
  },

  // === HENDERSON-HASSELBALCH PROBLEM ===
  {
    id: 6,
    type: 'henderson-hasselbalch',
    titleIs: 'Henderson-Hasselbalch: finndu hlutfallið',
    descriptionIs:
      'Þú þarft stuðpúða með pH = 9,50 úr ammóníaki (NH₃) og ammóníumklóríði (NH₄Cl). pKₐ(NH₄⁺) = 9,26. Hvert þarf hlutfallið [NH₃]/[NH₄⁺] að vera?',
    givenData: {
      pH: 9.5,
      pKa: 9.26,
      formula: 'pH = pKₐ + log([NH₃]/[NH₄⁺])',
    },
    correctAnswer: 1.74,
    answerDecimals: 2,
    unit: '',
    tolerance: 0.02,
    hintIs:
      'Endurraðaðu Henderson-Hasselbalch-jöfnunni: log(hlutfall) = pH − pKₐ, svo hlutfall = 10^(pH − pKₐ).',
    explanationIs: 'Hlutfallið er 10^(pH − pKₐ). Það er stærra en 1, því pH er hærra en pKₐ.',
    solutionStepsIs: [
      'pH = pKₐ + log([NH₃]/[NH₄⁺])',
      '9,50 = 9,26 + log(hlutfall)',
      'log(hlutfall) = 9,50 − 9,26 = 0,24',
      'hlutfall = 10^(0,24) = 1,74',
    ],
  },

  // === COMBINED PROBLEM ===
  {
    id: 7,
    type: 'combined',
    titleIs: 'Samansett verkefni: pH við hálfjafngildispunkt',
    descriptionIs:
      'Títrun á 30,0 mL af 0,100 M flússýru (HF, Kₐ = 6,8 × 10⁻⁴) með 0,100 M NaOH. Hvert er pH þegar 15,0 mL af NaOH hefur verið bætt við?',
    givenData: {
      analyteVolume: 30.0,
      analyteMolarity: 0.1,
      titrantMolarity: 0.1,
      Ka: 6.8e-4,
      formula: 'HF + NaOH → NaF + H₂O',
    },
    correctAnswer: 3.17,
    answerDecimals: 2,
    unit: '',
    tolerance: 0.02,
    absoluteTolerance: 0.02,
    hintIs:
      'Finndu fyrst jafngildisrúmmálið. Hve stór hluti sýrunnar hefur hvarfast eftir 15,0 mL? Hvað segir það um [HF] og [F⁻]?',
    explanationIs:
      'Jafngildisrúmmálið er 30,0 mL, svo eftir 15,0 mL hefur helmingur sýrunnar hvarfast. Þá er [HF] = [F⁻] og pH = pKₐ = −log(6,8 × 10⁻⁴) = 3,17.',
    solutionStepsIs: [
      'n(HF) = 0,100 M × 30,0 mL = 3,00 mmól, svo jafngildisrúmmálið er 3,00 mmól ÷ 0,100 M = 30,0 mL',
      '15,0 mL er helmingur þess: hálfjafngildispunktur, 1,50 mmól HF og 1,50 mmól F⁻',
      'pH = pKₐ + log([F⁻]/[HF]) = pKₐ + log(1) = pKₐ',
      'pKₐ = −log(6,8 × 10⁻⁴) = 3,17, svo pH = 3,17',
    ],
  },

  // === ONE TITRATION, FOUR POINTS ON ITS CURVE (2026-11-14) ===
  // Maurasýra since 2026-12-27. It was ediksýra, whose pH at these places Nærmynd, Teiknaðu
  // ferilinn and part 1 print, so a student could read the answers there.
  {
    id: 8,
    type: 'titration-curve',
    titleIs: 'Staður 1 af 4 á ferli maurasýru: upphafs-pH',
    descriptionIs:
      'Títrun á 20,0 mL af 0,100 M maurasýru (HCOOH, Kₐ = 1,8 × 10⁻⁴) með 0,100 M KOH. Hvert er pH áður en nokkru KOH er bætt við?',
    givenData: {
      analyteVolume: 20.0,
      analyteMolarity: 0.1,
      titrantMolarity: 0.1,
      Ka: 1.8e-4,
      formula: 'HCOOH + KOH → HCOOK + H₂O',
    },
    fromCurve: { titrationId: 7, molarity: 0.1, volume: 0 },
    correctAnswer: 2.37,
    answerDecimals: 2,
    unit: '',
    tolerance: 0.02,
    absoluteTolerance: 0.02,
    hintIs:
      'Aðeins veika sýran er í flöskunni. Notaðu Kₐ = [H⁺]² ÷ C, þar sem C er styrkur sýrunnar, og athugaðu að [H⁺] sé lítið miðað við C.',
    explanationIs:
      'Í upphafi er aðeins veik sýra í flöskunni, svo [H⁺] ≈ √(Kₐ · C). Um 4,2 % af henni klofna, sem er undir 5 %, svo nálgunin stenst.',
    solutionStepsIs: [
      '[H⁺] ≈ √(Kₐ · C) = √(1,8 × 10⁻⁴ × 0,100) = 4,24 × 10⁻³ M',
      '4,24 × 10⁻³ ÷ 0,100 = 4,2 %, undir 5 %: nálgunin stenst',
      'pH = −log(4,24 × 10⁻³) = 2,37',
    ],
  },
  {
    id: 9,
    type: 'titration-curve',
    titleIs: 'Staður 2 af 4 á ferli maurasýru: pH á stuðpúðasvæðinu',
    descriptionIs:
      'Títrun á 20,0 mL af 0,100 M maurasýru (HCOOH, Kₐ = 1,8 × 10⁻⁴) með 0,100 M KOH. Hvert er pH eftir að 15,0 mL af KOH hefur verið bætt við?',
    givenData: {
      analyteVolume: 20.0,
      analyteMolarity: 0.1,
      titrantMolarity: 0.1,
      Ka: 1.8e-4,
      titrantAdded: 15.0,
      formula: 'HCOOH + KOH → HCOOK + H₂O',
    },
    fromCurve: { titrationId: 7, molarity: 0.1, volume: 15 },
    correctAnswer: 4.22,
    answerDecimals: 2,
    unit: '',
    tolerance: 0.02,
    absoluteTolerance: 0.02,
    hintIs:
      'Reiknaðu mólfjölda: hvað er eftir af sýrunni og hve mikið hefur myndast af samoka basanum, HCOO⁻? Lausnin er nú stuðpúði.',
    explanationIs:
      'OH⁻ hvarfast að fullu við maurasýruna, svo eftir eru 0,50 mmól HCOOH og 1,50 mmól HCOO⁻. Rúmmálið styttist út úr hlutfallinu, svo Henderson-Hasselbalch gefur pH beint.',
    solutionStepsIs: [
      'n(HCOOH) í upphafi = 0,100 M × 20,0 mL = 2,00 mmól',
      'n(OH⁻) = 0,100 M × 15,0 mL = 1,50 mmól',
      'Eftir hvarfið: 0,50 mmól HCOOH og 1,50 mmól HCOO⁻',
      'pKₐ = −log(1,8 × 10⁻⁴) = 3,74',
      'pH = 3,74 + log(1,50 ÷ 0,50) = 3,74 + 0,48 = 4,22',
    ],
  },
  {
    id: 10,
    type: 'titration-curve',
    titleIs: 'Staður 3 af 4 á ferli maurasýru: pH í jafngildispunktinum',
    descriptionIs:
      'Títrun á 20,0 mL af 0,100 M maurasýru (HCOOH, Kₐ = 1,8 × 10⁻⁴) með 0,100 M KOH. Hvert er pH í jafngildispunktinum?',
    givenData: {
      analyteVolume: 20.0,
      analyteMolarity: 0.1,
      titrantMolarity: 0.1,
      Ka: 1.8e-4,
      formula: 'HCOOH + KOH → HCOOK + H₂O',
    },
    fromCurve: { titrationId: 7, molarity: 0.1, volume: 20 },
    correctAnswer: 8.22,
    answerDecimals: 2,
    unit: '',
    tolerance: 0.02,
    absoluteTolerance: 0.02,
    hintIs:
      'Finndu fyrst jafngildisrúmmálið. Þar er öll sýran orðin að formíatjónum, HCOO⁻, sem eru veikur basi: Kb = Kw ÷ Kₐ.',
    explanationIs:
      'Í jafngildispunktinum er öll maurasýran orðin að HCOO⁻, sem tekur við róteind frá vatni og myndar OH⁻. Því er pH yfir 7.',
    solutionStepsIs: [
      'n(HCOOH) = 0,100 M × 20,0 mL = 2,00 mmól, svo jafngildisrúmmálið er 2,00 mmól ÷ 0,100 M = 20,0 mL',
      '[HCOO⁻] = 2,00 mmól ÷ 40,0 mL = 0,0500 M',
      'Kb = Kw ÷ Kₐ = 1,00 × 10⁻¹⁴ ÷ (1,8 × 10⁻⁴) = 5,56 × 10⁻¹¹',
      '[OH⁻] ≈ √(Kb · C) = √(5,56 × 10⁻¹¹ × 0,0500) = 1,67 × 10⁻⁶ M',
      'pOH = −log(1,67 × 10⁻⁶) = 5,78, svo pH = 14,00 − 5,78 = 8,22',
    ],
  },
  {
    id: 11,
    type: 'titration-curve',
    titleIs: 'Staður 4 af 4 á ferli maurasýru: pH eftir jafngildispunkt',
    descriptionIs:
      'Títrun á 20,0 mL af 0,100 M maurasýru (HCOOH, Kₐ = 1,8 × 10⁻⁴) með 0,100 M KOH. Hvert er pH eftir að 25,0 mL af KOH hefur verið bætt við?',
    givenData: {
      analyteVolume: 20.0,
      analyteMolarity: 0.1,
      titrantMolarity: 0.1,
      Ka: 1.8e-4,
      titrantAdded: 25.0,
      formula: 'HCOOH + KOH → HCOOK + H₂O',
    },
    fromCurve: { titrationId: 7, molarity: 0.1, volume: 25 },
    correctAnswer: 12.05,
    answerDecimals: 2,
    unit: '',
    tolerance: 0.02,
    absoluteTolerance: 0.02,
    hintIs:
      'Hve mikið OH⁻ er umfram það sem sýran notaði? Formíatjónin, HCOO⁻, bætir svo litlu við að hún skiptir ekki máli.',
    explanationIs:
      'Eftir jafngildispunkt ræðst pH af OH⁻ sem er umfram. Formíatjónin myndar aðeins um 10⁻⁶ M OH⁻, sem ekki munar um við hliðina á 10⁻² M.',
    solutionStepsIs: [
      'n(OH⁻) = 0,100 M × 25,0 mL = 2,50 mmól og n(HCOOH) = 0,100 M × 20,0 mL = 2,00 mmól',
      'Umfram: 2,50 − 2,00 = 0,50 mmól OH⁻ og rúmmálið er 20,0 + 25,0 = 45,0 mL',
      '[OH⁻] = 0,50 mmól ÷ 45,0 mL = 1,11 × 10⁻² M',
      'pOH = −log(1,11 × 10⁻²) = 1,95, svo pH = 14,00 − 1,95 = 12,05',
    ],
  },
];

/** The problems part 3 counts, in the order it poses them: `N af 9 rétt`. */
export const LEVEL3_TAUGHT: Level3Challenge[] = LEVEL3_CHALLENGES.filter((c) => !c.extra);

/** The Ítarefni problems, opened from the level's result and never counted. */
export const LEVEL3_EXTRAS: Level3Challenge[] = LEVEL3_CHALLENGES.filter((c) => c.extra);

/**
 * Whether an answer is right: within `absoluteTolerance` where a problem sets
 * one (the pH answers), else within `tolerance` of the answer, relatively.
 */
export function isAnswerCorrect(challenge: Level3Challenge, answer: number): boolean {
  if (!Number.isFinite(answer)) return false;
  const error = Math.abs(answer - challenge.correctAnswer);
  // The 1e-9 keeps an answer exactly on the bound, such as 4,88 for 4,86, inside it.
  if (challenge.absoluteTolerance !== undefined) return error <= challenge.absoluteTolerance + 1e-9;
  return error / Math.abs(challenge.correctAnswer) <= challenge.tolerance;
}
