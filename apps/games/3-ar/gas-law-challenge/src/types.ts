/**
 * Types for Gas Law Challenge Game
 * Based on Ideal Gas Law: PV = nRT
 */

export type Variable = 'P' | 'V' | 'T' | 'n';

export type DifficultyLevel = 'Auðvelt' | 'Miðlungs' | 'Erfitt';

/**
 * Gas laws available in the game
 * - ideal: PV = nRT (all four variables)
 * - boyles: P₁V₁ = P₂V₂ (constant T, n)
 * - charles: V₁/T₁ = V₂/T₂ (constant P, n)
 * - gay-lussac: P₁/T₁ = P₂/T₂ (constant V, n)
 * - combined: P₁V₁/T₁ = P₂V₂/T₂ (constant n)
 * - avogadro: V₁/n₁ = V₂/n₂ (constant P, T)
 */
export type GasLaw = 'ideal' | 'boyles' | 'charles' | 'gay-lussac' | 'combined' | 'avogadro';

export interface GasLawInfo {
  id: GasLaw;
  nameIs: string;
  formula: string;
  description: string;
  constants: string;
  /** Molecular-level reason why the law works (Icelandic). Shown in feedback to connect formula to principle. */
  principleIs: string;
}

export const GAS_LAW_INFO: Record<GasLaw, GasLawInfo> = {
  ideal: {
    id: 'ideal',
    nameIs: 'Kjörgaslögmálið',
    formula: 'PV = nRT',
    description: 'Tengir þrýsting, rúmmál, mól og hitastig',
    constants: 'R = 0,08206 L·atm/(mól·K)',
    principleIs:
      'Gasagnir hreyfast stöðugt og rekast á veggi ílátsins. Þrýstingurinn (P) ræðst af því hve oft og hve fast þær rekast á hvern fermetra veggjarins. PV = nRT tengir hann við plássið sem agnirnar hafa (V), fjölda agna (n) og hitastigið (T), sem er mælikvarði á meðalhreyfiorku agnanna. R er fastinn sem gerir einingarnar samstæðar.',
  },
  boyles: {
    id: 'boyles',
    nameIs: 'Lögmál Boyles',
    formula: 'P₁V₁ = P₂V₂',
    description: 'Þrýstingur og rúmmál eru í öfugu hlutfalli',
    constants: 'T og n eru föst',
    principleIs:
      'Ef þú minnkar rúmmálið (V↓) án þess að breyta hitastigi eða fjölda agna, þá þéttast agnirnar og hver fermetri veggjarins verður fyrir fleiri árekstrum á sekúndu → hærri þrýstingur. P og V eru því í öfugu hlutfalli: þegar annað tvöfaldast, helmingast hitt.',
  },
  charles: {
    id: 'charles',
    nameIs: 'Lögmál Charles',
    formula: 'V₁/T₁ = V₂/T₂',
    description: 'Rúmmál og hitastig eru í beinu hlutfalli',
    constants: 'P og n eru föst',
    principleIs:
      'Hærra hitastig þýðir meiri meðalhreyfiorku: agnirnar hreyfast hraðar og rekast oftar og fastar á veggina. Til að þrýstingurinn haldist óbreyttur þarf rúmmálið að aukast, svo árekstrarnir dreifist á stærri veggi. V og T eru því í beinu hlutfalli, í kelvinum.',
  },
  'gay-lussac': {
    id: 'gay-lussac',
    nameIs: 'Lögmál Gay-Lussac',
    formula: 'P₁/T₁ = P₂/T₂',
    description: 'Þrýstingur og hitastig eru í beinu hlutfalli',
    constants: 'V og n eru föst',
    principleIs:
      'Í lokuðu íláti (V fast) hreyfast agnirnar hraðar við hærra hitastig, svo þær rekast bæði oftar og fastar á veggina. Hærra T → hærri P. Þess vegna geta lokaðir kútar sprungið þegar þeir ofhitna.',
  },
  combined: {
    id: 'combined',
    nameIs: 'Sameinaða gaslögmálið',
    formula: 'P₁V₁/T₁ = P₂V₂/T₂',
    description: 'Sameinar Boyles, Charles og Gay-Lussac',
    constants: 'n er fast',
    principleIs:
      'Þegar fjöldi agna er fastur (n₁ = n₂) þá má sameina Boyles, Charles og Gay-Lussac í eina formúlu. Stuðullinn PV/T er fastur fyrir sama gas svo lengi sem ekkert tapast eða bætist við.',
  },
  avogadro: {
    id: 'avogadro',
    nameIs: 'Lögmál Avogadros',
    formula: 'V₁/n₁ = V₂/n₂',
    description: 'Rúmmál og mólfjöldi eru í beinu hlutfalli',
    constants: 'P og T eru föst',
    principleIs:
      'Við sama þrýsting og hitastig þurfa fleiri agnir (n↑) meira pláss, svo hver fermetri veggjarins verði áfram fyrir jafnmörgum árekstrum. Þess vegna hefur 1 mól af hvaða gasi sem er sama rúmmál við sömu aðstæður (22,4 L við STP).',
  },
};

export type GameMode = 'practice' | 'challenge';

export interface GasValue {
  value: number;
  unit: string;
  /**
   * The value as the givens panel prints it, when the number cannot carry the figures
   * the question states (`2,0` L). A JS number drops trailing zeros (decisions item 10).
   */
  label?: string;
  /**
   * A temperature the question states in °C (Siggi, 2026-12-24). `value` is still the
   * kelvin the law needs, by the game's own K = °C + 273; the givens panel, the simulator
   * and the scenario print this number, and the worked solution opens with the conversion.
   */
  celsius?: number;
}

/** The values a question states for one state of its gas. */
export type GasState = Partial<Record<Variable, GasValue>>;

export interface GasLawQuestion {
  id: number;
  scenario_is: string;
  emoji: string;
  difficulty: DifficultyLevel;
  gasLaw: GasLaw; // Which gas law applies to this question
  /** The state the question gives: the only one of an ideal-gas question, else the first. */
  given: GasState;
  /**
   * What a two-state question states about its second state, as its scenario words it.
   * The givens panel prints the first state only; this is what the answer is derived
   * from and what a slip is recognised by (`utils/derive.ts`).
   */
  second?: GasState;
  find: Variable; // Which variable to solve for
  /** The answer as printed: the derived value rounded to the figures of its data. */
  answer: number;
  tolerance: number; // ±tolerance for correct answer
  hints: string[]; // Progressive hints
  solution: {
    formula: string;
    substitution: string;
    calculation: string;
    steps: string[];
  };
}

/** One Keppnishamur run, as its header and feedback screen show it. Never saved. */
export interface GameStats {
  score: number;
  questionsAnswered: number;
  correctAnswers: number;
  streak: number;
  bestStreak: number;
  hintsUsed: number;
}

/** Right answers out of the questions in one practice round. */
export interface RoundResult {
  correct: number;
  total: number;
}

/**
 * What the game remembers between visits, under `gas-law-challenge-progress`.
 *
 * Points and streaks belong to Keppnishamur only (mobile-pass decision 1 (b)): a practice
 * round reports `N af M rétt`, and only Keppnishamur keeps a best score. Progress saved
 * before that change held one `score`, `streak` and `bestStreak` that both modes added to,
 * so none of it can be read as either a count or a Keppnishamur best; it is left unread, and
 * a level shows no result until a round of it is played again.
 */
export interface GasLawProgress {
  /** Kanna, the search for the laws, has been gone through. Nothing in it is counted. */
  kanna?: boolean;
  /** The best finished practice round of each level. */
  practice?: Partial<Record<1 | 2 | 3, RoundResult>>;
  /** The best finished round of Gasblöndur og efnahvörf. */
  blondur?: RoundResult;
  /** Magnesíumtilraunin, the bench of Tilraun 1: the best run. */
  magnesiumbekkur?: RoundResult;
  /** Blöðrutilraunin, the bench of Tilraun 3: the best run. */
  blodrubekkur?: RoundResult;
  /** The best Keppnishamur run on each level, in points. */
  challengeBest?: Partial<Record<1 | 2 | 3, number>>;
  /** The longest run of right answers in any Keppnishamur run. */
  challengeBestStreak?: number;
}

// Gas constant
export const R = 0.08206; // L·atm/(mol·K)
