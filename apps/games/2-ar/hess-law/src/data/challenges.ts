import type { TieredHints } from '@shared/types';

export interface Equation {
  id: string;
  reactants: string;
  products: string;
  deltaH: number;
  isReversed: boolean;
  multiplier: number;
  /** What the step is, printed on its card: a Born-Haber step names itself (kafli 7.5). */
  step?: string;
}

export interface Challenge {
  id: number;
  title: string;
  description: string;
  concept: string;
  equation: Equation;
  question: string;
  /**
   * `explanation` is the reason under the verdict on that option. The verdict panel prints
   * `Rétt!` or `Rangt` itself, so a reason does not repeat it, and a wrong option's reason
   * says what is wrong with it without naming the right one: it is shown after a first wrong
   * try, with a second try still to come (`docs/game-ux-standard.md`).
   */
  options: { text: string; correct: boolean; explanation: string }[];
  hints: TieredHints;
  /**
   * The question asks for the ΔH of the very equation the level draws, so the diagram
   * and the equation card show `ΔH = ? kJ` until the answer is checked. Challenges 5 and
   * 6 used to print it above their own question (`A → D, ΔH = -50 kJ`: "what is ΔH for
   * A → D?"). The others draw a given equation the student may reverse or scale.
   */
  asksForShownDeltaH?: boolean;
  /**
   * An example in the `StatePathComparison` panel below the card whose steps print this
   * challenge's answer. The panel leaves it out until the challenge is answered
   * (docs/plans/2026-09-23-mobile-pass-decisions.md, item 77).
   */
  answeredByPathExample?: string;
  /**
   * The item hands the student the two rules as a tool on its equation: `Snúa við` and
   * `Margfalda með`, and the ΔH follows. `'live'` has it until the item is checked.
   * `'afterVerdict'` opens it with the last verdict, to try the rule on: on those items one
   * press prints the answer's number, so before the try the tool was the answer
   * (Siggi, 2026-12-24). `tool.test.tsx` holds the two apart.
   */
  tool?: 'live' | 'afterVerdict';
}

export const CHALLENGES: Challenge[] = [
  {
    id: 1,
    title: 'Hvað er ΔH?',
    description: 'Vermi (ΔH) segir okkur hvort hvörf gefi frá sér orku eða taki til sín orku.',
    concept:
      'Neikvætt ΔH = útvermið (gefur frá sér varma). Jákvætt ΔH = innvermið (tekur til sín varma).',
    equation: {
      id: 'eq1',
      reactants: 'CH₄(g) + 2O₂(g)',
      products: 'CO₂(g) + 2H₂O(l)',
      deltaH: -891,
      isReversed: false,
      multiplier: 1,
    },
    question: 'Brennsla metans gefur ΔH = -891 kJ/mól. Er þetta hvarf útvermið eða innvermið?',
    options: [
      {
        text: 'Útvermið (gefur frá sér varma)',
        correct: true,
        explanation: 'Neikvætt ΔH þýðir að kerfið gefur frá sér orku til umhverfisins.',
      },
      {
        text: 'Innvermið (tekur til sín varma)',
        correct: false,
        explanation: 'Neikvætt ΔH þýðir að orka fer ÚT úr kerfinu, ekki inn.',
      },
    ],
    hints: {
      topic: 'Þetta snýst um formerki ΔH og hvað það þýðir.',
      strategy: 'Hugsaðu um hvort orka fer inn í kerfið eða út úr því.',
      method: 'Neikvætt ΔH = orka fer út (útvermið). Jákvætt ΔH = orka fer inn (innvermið).',
      solution: 'ΔH = -891 kJ er neikvætt, svo orka fer ÚT úr kerfinu. Þetta er útvermið hvarf.',
    },
  },
  {
    id: 2,
    title: 'Snúa við hvörfum',
    tool: 'afterVerdict',
    description: 'Þegar þú snýrð við efnahvörfum (hvarfefni ↔ myndefni), þá snýst formerkið á ΔH.',
    concept: 'Ef A → B hefur ΔH = -100 kJ, þá hefur B → A ΔH = +100 kJ',
    equation: {
      id: 'eq2',
      reactants: 'H₂(g) + ½O₂(g)',
      products: 'H₂O(l)',
      deltaH: -286,
      isReversed: false,
      multiplier: 1,
    },
    question:
      'Myndun vatns: H₂(g) + ½O₂(g) → H₂O(l) hefur ΔH = -286 kJ. Hvað er ΔH fyrir sundrun vatns?',
    options: [
      {
        text: '+286 kJ',
        correct: true,
        explanation: 'Þegar þú snýrð við hvörfum, snýrðu einnig formerkinu. -286 → +286',
      },
      {
        text: '-286 kJ',
        correct: false,
        explanation: 'Þetta er ΔH fyrir myndun vatns. Sundrun er öfugt hvarf.',
      },
      {
        text: '-572 kJ',
        correct: false,
        explanation: 'Hér er margfaldað með 2, en hvarfinu er aðeins snúið við.',
      },
      {
        text: '+572 kJ',
        correct: false,
        explanation: 'Þú ert bæði að margfalda og snúa við, en við erum bara að snúa.',
      },
    ],
    hints: {
      topic: 'Þetta snýst um að snúa við efnahvörfum og áhrif á ΔH.',
      strategy: 'Þegar hvörf ganga öfugt, þá gengur orkan einnig öfugt.',
      method: 'Snúðu formerkinu á ΔH. Ef ΔH = -X, þá er öfugt hvarf ΔH = +X.',
      solution: 'Myndun vatns: ΔH = -286 kJ. Sundrun er öfug, svo ΔH = +286 kJ.',
    },
  },
  {
    id: 3,
    title: 'Margfalda jöfnur',
    tool: 'afterVerdict',
    description: 'Þegar þú margfaldar alla stuðla í jöfnu, þá margfaldar þú einnig ΔH.',
    concept: 'Ef jafna hefur ΔH = -100 kJ, þá hefur 2× jafnan ΔH = -200 kJ',
    equation: {
      id: 'eq3',
      reactants: 'C(s) + O₂(g)',
      products: 'CO₂(g)',
      deltaH: -394,
      isReversed: false,
      multiplier: 1,
    },
    question:
      'Brennsla kolefnis: C(s) + O₂(g) → CO₂(g) hefur ΔH = -394 kJ. Hvað er ΔH ef við brennum 3 mól af kolefni?',
    options: [
      {
        text: '-1182 kJ',
        correct: true,
        explanation: '3 × (-394) = -1182 kJ. Þrefalt efnismagn gefur þrefalda orku.',
      },
      {
        text: '-394 kJ',
        correct: false,
        explanation: 'Þetta er ΔH fyrir 1 mól af kolefni, en hér brenna 3 mól.',
      },
      {
        text: '-131 kJ',
        correct: false,
        explanation: 'Hér er deilt með 3. Meira efni gefur meiri orku, ekki minni.',
      },
      {
        text: '+1182 kJ',
        correct: false,
        explanation: 'Formerkið breytist ekki við margföldun.',
      },
    ],
    hints: {
      topic: 'Þetta snýst um að margfalda efnahvörf og áhrif á ΔH.',
      strategy: 'Meira efnismagn = meiri orka. Margfaldaðu ΔH með sama stuðli.',
      method: 'Ef jafna hefur ΔH = X, þá hefur n× jafnan ΔH = n×X. Formerkið helst.',
      solution: '3 mól af C: ΔH = 3 × (-394) = -1182 kJ. Formerkið er enn neikvætt.',
    },
  },
  {
    id: 4,
    title: 'Sameina bæði',
    tool: 'live',
    description: 'Þú getur snúið við OG margfaldað jöfnu. Gættu þess að gera hvort tveggja!',
    concept:
      'Að snúa við breytir formerkinu og að margfalda breytir stærðinni. Röðin skiptir ekki máli.',
    equation: {
      id: 'eq4',
      reactants: 'N₂(g) + 3H₂(g)',
      products: '2NH₃(g)',
      deltaH: -92,
      isReversed: false,
      multiplier: 1,
    },
    question:
      'Myndun ammóníaks: N₂ + 3H₂ → 2NH₃ hefur ΔH = -92 kJ. Hvað er ΔH ef 4 mól af NH₃ sundrast?',
    options: [
      {
        text: '+184 kJ',
        correct: true,
        explanation: 'Snúa við: +92 kJ. Margfalda með 2 (4 mól NH₃ = 2× jafnan): +184 kJ',
      },
      {
        text: '-184 kJ',
        correct: false,
        explanation: 'Þú margfaldaðir rétt, en gleymdir að snúa formerkinu (sundrun vs myndun).',
      },
      {
        text: '+92 kJ',
        correct: false,
        explanation: 'Þú snerir við, en gleymdir að margfalda með 2.',
      },
      {
        text: '-92 kJ',
        correct: false,
        explanation: 'Þetta er ΔH fyrir myndun 2 móla af NH₃, ekki sundrun 4 móla.',
      },
    ],
    hints: {
      topic: 'Þetta snýst um að sameina snúa við og margfalda.',
      strategy: 'Hugsaðu um báðar aðgerðirnar: sundrun (snúa) og magn (margfalda).',
      method: 'Sundrun er öfug við myndun, svo snúðu formerki. 4 mól NH₃ = 2× jafnan.',
      solution: 'Snúa við: +92 kJ. Margfalda með 2: +184 kJ.',
    },
  },
  {
    id: 5,
    title: 'Lögmál Hess í verki',
    description: 'Við getum fundið ΔH fyrir hvörf með því að leggja saman ΔH úr öðrum hvörfum.',
    concept: 'Ef A → B og B → C, þá A → C = ΔH₁ + ΔH₂',
    equation: {
      id: 'eq5',
      reactants: 'C(s) + ½O₂(g)',
      products: 'CO(g)',
      // -394 + 283, from the two equations the question gives: the correct option.
      deltaH: -111,
      isReversed: false,
      multiplier: 1,
    },
    asksForShownDeltaH: true,
    // The panel's CO₂ example labels its first step C + ½O₂ → CO with this ΔH.
    answeredByPathExample: 'carbon-dioxide',
    question:
      'Gefið: (1) C + O₂ → CO₂, ΔH = -394 kJ og (2) CO + ½O₂ → CO₂, ΔH = -283 kJ. Hvað er ΔH fyrir C + ½O₂ → CO?',
    options: [
      {
        text: '-111 kJ',
        correct: true,
        explanation: 'Nota jöfnu (1) og snúa við jöfnu (2): -394 + 283 = -111 kJ',
      },
      {
        text: '-677 kJ',
        correct: false,
        explanation:
          'Þú lagðir ΔH jafnanna saman óbreytt. Í jöfnu (2) er CO hvarfefni, en í hvarfinu sem spurt er um er það myndefni.',
      },
      {
        text: '+111 kJ',
        correct: false,
        explanation: 'Rétt tölugildi, en rangt formerki.',
      },
      {
        text: '-394 kJ',
        correct: false,
        explanation: 'Þetta er aðeins ΔH fyrir jöfnu (1), en þú þarft að sameina báðar.',
      },
    ],
    hints: {
      topic: 'Þetta snýst um að nota Hess lögmál til að finna ΔH.',
      strategy: 'Þú þarft að stilla jöfnur þannig að CO sé myndefni og annað styttist út.',
      method: 'Nota jöfnu (1) eins og hún er. Snúa við jöfnu (2) svo CO verði myndefni.',
      solution: 'Jafna (1): -394 kJ. Öfug jafna (2): +283 kJ. Heildar: -394 + 283 = -111 kJ.',
    },
  },
  {
    id: 6,
    title: 'Orkubraut',
    description:
      'Hugsaðu um ΔH sem hæðarmismun. Leiðin skiptir ekki máli, aðeins upphafs- og lokastaða.',
    concept: 'Sama og að ganga upp fjall: sama hæð hvort sem þú ferð beina leið eða hringinn.',
    equation: {
      id: 'eq6',
      reactants: 'A',
      products: 'D',
      deltaH: -50,
      isReversed: false,
      multiplier: 1,
    },
    asksForShownDeltaH: true,
    question:
      'A → B (ΔH = -30 kJ), B → C (ΔH = +10 kJ), C → D (ΔH = -30 kJ). Hvað er ΔH fyrir A → D?',
    options: [
      {
        text: '-50 kJ',
        correct: true,
        explanation: '-30 + 10 + (-30) = -50 kJ. Leggðu saman öll ΔH.',
      },
      {
        text: '-70 kJ',
        correct: false,
        explanation: 'Gættu að formerkjum: B → C er +10, ekki -10.',
      },
      {
        text: '-30 kJ',
        correct: false,
        explanation: 'Þú þarft að leggja saman öll þrjú ΔH.',
      },
      { text: '+50 kJ', correct: false, explanation: 'Formerkið er rangt.' },
    ],
    hints: {
      topic: 'Þetta snýst um orkubraut og summu ΔH.',
      strategy: 'Leggðu saman öll ΔH á leiðinni. Gættu að formerkjum.',
      method: 'A→B: -30. B→C: +10. C→D: -30. Leggðu saman: -30 + 10 + (-30).',
      solution: '-30 + 10 + (-30) = -30 + 10 - 30 = -50 kJ.',
    },
  },
];
