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
    title: 'Formerkið á ΔH',
    description:
      'Vermibreytingin, ΔH, segir hvort hvarf gefur frá sér orku eða tekur til sín orku.',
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
    question: 'Þegar metan brennur er ΔH = −891 kJ. Er þetta hvarf útvermið eða innvermið?',
    options: [
      {
        text: 'Útvermið (gefur frá sér varma)',
        correct: true,
        explanation: 'Neikvætt ΔH þýðir að efnin gefa frá sér orku til umhverfisins.',
      },
      {
        text: 'Innvermið (tekur til sín varma)',
        correct: false,
        explanation: 'Neikvætt ΔH þýðir að orka fer út úr kerfinu, ekki inn.',
      },
    ],
    hints: {
      topic: 'Þetta snýst um formerki ΔH og hvað það þýðir.',
      strategy: 'Hugsaðu um hvort orka fer inn í kerfið eða út úr því.',
      method: 'Neikvætt ΔH = orka fer út (útvermið). Jákvætt ΔH = orka fer inn (innvermið).',
      solution: 'ΔH = −891 kJ er neikvætt, svo að orka fer út úr kerfinu. Þetta er útvermið hvarf.',
    },
  },
  {
    id: 2,
    title: 'Jöfnu snúið við',
    tool: 'afterVerdict',
    description:
      'Þegar efnajöfnu er snúið við (hvarfefni ↔ myndefni) snýst formerkið á ΔH líka við.',
    concept: 'Ef A → B hefur ΔH = −100 kJ, þá hefur B → A ΔH = +100 kJ.',
    equation: {
      id: 'eq2',
      reactants: 'H₂(g) + ½O₂(g)',
      products: 'H₂O(l)',
      deltaH: -286,
      isReversed: false,
      multiplier: 1,
    },
    question:
      'Myndun vatns: H₂(g) + ½O₂(g) → H₂O(l) hefur ΔH = −286 kJ. Hvert er ΔH fyrir niðurbrot vatns?',
    options: [
      {
        text: '+286 kJ',
        correct: true,
        explanation: 'Þegar hvarfi er snúið við snýst formerkið líka við: −286 verður +286.',
      },
      {
        text: '−286 kJ',
        correct: false,
        explanation: 'Þetta er ΔH fyrir myndun vatns. Niðurbrot er öfugt hvarf.',
      },
      {
        text: '−572 kJ',
        correct: false,
        explanation: 'Hér er margfaldað með 2, en hvarfinu er aðeins snúið við.',
      },
      {
        text: '+572 kJ',
        correct: false,
        explanation: 'Hér er bæði margfaldað með 2 og snúið við, en hvarfinu er aðeins snúið við.',
      },
    ],
    hints: {
      topic: 'Þetta snýst um hvað verður um ΔH þegar efnahvarfi er snúið við.',
      strategy: 'Þegar hvarf gengur í öfuga átt fer orkan líka í öfuga átt.',
      method: 'Snúðu formerkinu á ΔH við. Ef ΔH = −X er ΔH = +X fyrir öfuga hvarfið.',
      solution: 'Myndun vatns: ΔH = −286 kJ. Niðurbrotið er öfugt hvarf, svo að ΔH = +286 kJ.',
    },
  },
  {
    id: 3,
    title: 'Jafna margfölduð',
    tool: 'afterVerdict',
    description: 'Þegar þú margfaldar alla stuðla í jöfnu, þá margfaldar þú einnig ΔH.',
    concept: 'Ef jafna hefur ΔH = −100 kJ, þá hefur tvöföld jafnan ΔH = −200 kJ.',
    equation: {
      id: 'eq3',
      reactants: 'C(s) + O₂(g)',
      products: 'CO₂(g)',
      deltaH: -394,
      isReversed: false,
      multiplier: 1,
    },
    question:
      'Bruni kolefnis: C(s) + O₂(g) → CO₂(g) hefur ΔH = −394 kJ. Hvert er ΔH ef við brennum 3 mól af kolefni?',
    options: [
      {
        text: '−1182 kJ',
        correct: true,
        explanation: '3 × (−394) = −1182 kJ. Þrefalt efnismagn gefur þrefalda orku.',
      },
      {
        text: '−394 kJ',
        correct: false,
        explanation: 'Þetta er ΔH fyrir 1 mól af kolefni, en hér brenna 3 mól.',
      },
      {
        text: '−131 kJ',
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
      topic: 'Þetta snýst um hvað verður um ΔH þegar efnajafna er margfölduð.',
      strategy: 'Meira efnismagn gefur meiri orku. Margfaldaðu ΔH með sama stuðli.',
      method: 'Ef jafna hefur ΔH = X, þá hefur n-föld jafnan ΔH = n × X. Formerkið helst.',
      solution: '3 mól af C: ΔH = 3 × (−394) = −1182 kJ. Formerkið er enn neikvætt.',
    },
  },
  {
    id: 4,
    title: 'Hvort tveggja í einu',
    tool: 'live',
    description: 'Það má bæði snúa jöfnu við og margfalda hana.',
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
      'Myndun ammóníaks: N₂ + 3H₂ → 2NH₃ hefur ΔH = −92 kJ. Hvert er ΔH ef 4 mól af NH₃ brotna niður?',
    options: [
      {
        text: '+184 kJ',
        correct: true,
        explanation: 'Snúa við: +92 kJ. Margfalda með 2 (4 mól NH₃ = 2× jafnan): +184 kJ',
      },
      {
        text: '−184 kJ',
        correct: false,
        explanation:
          'Þú margfaldaðir rétt, en gleymdir að snúa formerkinu við (niðurbrot, ekki myndun).',
      },
      {
        text: '+92 kJ',
        correct: false,
        explanation: 'Þú snerir við, en gleymdir að margfalda með 2.',
      },
      {
        text: '−92 kJ',
        correct: false,
        explanation: 'Þetta er ΔH fyrir myndun 2 móla af NH₃, ekki niðurbrot 4 móla.',
      },
    ],
    hints: {
      topic: 'Hér þarf bæði að snúa jöfnunni við og margfalda hana.',
      strategy: 'Hugsaðu um báðar aðgerðirnar: niðurbrot (snúa við) og magn (margfalda).',
      method:
        'Niðurbrot er öfugt við myndun, svo snúðu formerkinu við. 4 mól af NH₃ eru tvöföld jafnan.',
      solution: 'Snúa við: +92 kJ. Margfalda með 2: +184 kJ.',
    },
  },
  {
    id: 5,
    title: 'Lögmál Hess í verki',
    description: 'Við getum fundið ΔH fyrir hvörf með því að leggja saman ΔH úr öðrum hvörfum.',
    concept: 'Ef A → B hefur ΔH₁ og B → C hefur ΔH₂, þá hefur A → C ΔH = ΔH₁ + ΔH₂.',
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
      'Gefið: (1) C + O₂ → CO₂, ΔH = −394 kJ og (2) CO + ½O₂ → CO₂, ΔH = −283 kJ. Hvert er ΔH fyrir C + ½O₂ → CO?',
    options: [
      {
        text: '−111 kJ',
        correct: true,
        explanation: 'Nota jöfnu (1) og snúa við jöfnu (2): −394 + 283 = −111 kJ',
      },
      {
        text: '−677 kJ',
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
        text: '−394 kJ',
        correct: false,
        explanation: 'Þetta er aðeins ΔH fyrir jöfnu (1), en þú þarft að sameina báðar.',
      },
    ],
    hints: {
      topic: 'Þetta snýst um að nota lögmál Hess til að finna ΔH.',
      strategy: 'Raðaðu jöfnunum þannig að CO verði myndefni og annað styttist út.',
      method: 'Nota jöfnu (1) eins og hún er. Snúa við jöfnu (2) svo CO verði myndefni.',
      solution: 'Jafna (1): −394 kJ. Jafna (2) öfug: +283 kJ. Samtals: −394 + 283 = −111 kJ.',
    },
  },
  {
    id: 6,
    title: 'Þrjú skref',
    description:
      'Hugsaðu um ΔH sem hæðarmismun. Leiðin skiptir ekki máli, aðeins upphafs- og lokastaða.',
    concept:
      'Þetta er eins og að ganga á fjall: hækkunin er sú sama hvort sem þú ferð beint upp eða lengri leið.',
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
      'A → B (ΔH = −30 kJ), B → C (ΔH = +10 kJ), C → D (ΔH = −30 kJ). Hvað er ΔH fyrir A → D?',
    options: [
      {
        text: '−50 kJ',
        correct: true,
        explanation: '−30 + 10 + (−30) = −50 kJ. Leggðu saman öll ΔH.',
      },
      {
        text: '−70 kJ',
        correct: false,
        explanation: 'Gættu að formerkjum: B → C er +10, ekki −10.',
      },
      {
        text: '−30 kJ',
        correct: false,
        explanation: 'Þú þarft að leggja saman öll þrjú ΔH.',
      },
      { text: '+50 kJ', correct: false, explanation: 'Formerkið er rangt.' },
    ],
    hints: {
      topic: 'Þetta snýst um summu ΔH yfir öll skrefin.',
      strategy: 'Leggðu saman öll ΔH á leiðinni. Gættu að formerkjum.',
      method: 'A→B: −30. B→C: +10. C→D: −30. Leggðu saman: −30 + 10 + (−30).',
      solution: '−30 + 10 + (−30) = −30 + 10 − 30 = −50 kJ.',
    },
  },
];
