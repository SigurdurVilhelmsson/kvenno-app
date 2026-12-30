import type { TieredHints } from '@shared/types';

export interface KineticsChallenge {
  id: number;
  title: string;
  question: string;
  type: 'multiple_choice' | 'slider' | 'ordering';
  options?: { id: string; text: string; correct: boolean; explanation: string }[];
  sliderConfig?: {
    variable: string;
    min: number;
    max: number;
    correctRange: [number, number];
    unit: string;
  };
  orderItems?: { id: string; text: string; correctOrder: number }[];
  hints: TieredHints;
  /**
   * The tier the level shows, where it is not `method`. The level has one hint a question,
   * and a hint may point the way but never state the answer (Siggi, 2026-12-23:
   * docs/REVIEW-QUEUE.md C3, C35). On three questions `method` is the right option in other
   * words, so they show the tier before it.
   */
  hintTier?: 'topic' | 'strategy';
  conceptExplanation: string;
}

/** The one hint the level shows for a question. */
export function shownHint(challenge: KineticsChallenge): string {
  return challenge.hints[challenge.hintTier ?? 'method'];
}

export const challenges: KineticsChallenge[] = [
  {
    id: 1,
    title: 'Hvað er hvarfhraði?',
    question:
      'Í hvarfinu A → B lækkar styrkur A úr 1,0 M í 0,5 M á 10 sekúndum. Hver er meðalhraðinn?',
    type: 'multiple_choice',
    options: [
      {
        id: 'a',
        text: '0,05 M/s',
        correct: true,
        explanation: 'hraði = −Δ[A]/Δt = (1,0 − 0,5)/10 = 0,05 M/s',
      },
      {
        id: 'b',
        text: '0,5 M/s',
        correct: false,
        explanation: 'Þetta er styrkbreytingin. Hraðinn er breytingin á hverri sekúndu.',
      },
      {
        id: 'c',
        text: '5,0 M/s',
        correct: false,
        explanation: 'Hér er styrkbreytingin margfölduð með tímanum.',
      },
      {
        id: 'd',
        text: '0,1 M/s',
        correct: false,
        explanation: 'Athugaðu útreikninginn aftur: styrkbreytingin er 0,5 M og tíminn 10 s.',
      },
    ],
    hints: {
      topic: 'Þetta snýst um hvarfhraða og styrkbreytingu',
      strategy: 'Reiknaðu breytingu á styrk og deildu með tíma',
      method: 'Meðalhraði = hve mikið styrkurinn breyttist, deilt með tímanum sem það tók.',
      solution: 'hraði = (1,0 − 0,5) M / 10 s = 0,5/10 = 0,05 M/s',
    },
    conceptExplanation:
      'Hvarfhraði er breyting á styrk á tímaeiningu, til dæmis í M/s. Það er sama eining og mól/(L·s).',
  },
  {
    id: 2,
    title: 'Áhrif styrks',
    question: 'Ef styrkur hvarfefnis tvöfaldast, hvað verður um hraðann í 1. stigs hvarfi?',
    type: 'multiple_choice',
    options: [
      {
        id: 'a',
        text: 'Hraðinn tvöfaldast',
        correct: true,
        explanation: 'Í 1. stigs hvarfi: hraði = k[A]. Ef [A] tvöfaldast, tvöfaldast hraðinn.',
      },
      {
        id: 'b',
        text: 'Hraðinn helst sá sami',
        correct: false,
        explanation: 'Þetta myndi gilda um 0. stigs hvörf.',
      },
      {
        id: 'c',
        text: 'Hraðinn fjórfaldast',
        correct: false,
        explanation: 'Þetta myndi gilda um 2. stigs hvörf.',
      },
      {
        id: 'd',
        text: 'Hraðinn helmingast',
        correct: false,
        explanation: 'Hærri styrkur gerir hvarfið hraðara, ekki hægara.',
      },
    ],
    hints: {
      topic: 'Þetta snýst um stig efnahvarfs',
      strategy: 'Hugsaðu um sambandið milli styrks og hraða í hraðalögmálinu',
      method: 'Í 1. stigs hvarfi er veldisvísirinn 1: hraði = k[A]',
      solution:
        'hraði = k[A]. Ef [A] tvöfaldast: nýr hraði = k(2[A]) = 2k[A] = 2 × upphaflegur hraði',
    },
    conceptExplanation:
      'Stig efnahvarfs segir hve mikil áhrif styrkurinn hefur. Þegar styrkur tvöfaldast margfaldast hraðinn með 2 í 1. stigs hvarfi og með 2² = 4 í 2. stigs hvarfi.',
  },
  {
    id: 3,
    title: 'Hitastig og hraði',
    question: 'Hvers vegna hraðar hærra hitastig efnahvörfum?',
    type: 'multiple_choice',
    options: [
      {
        id: 'a',
        text: 'Fleiri sameindir hafa nógu mikla orku til að komast yfir virkjunarorku',
        correct: true,
        explanation:
          'Við hærra hitastig hafa fleiri sameindir orku yfir virkjunarorkunni (E ≥ Ea).',
      },
      {
        id: 'b',
        text: 'Virkjunarorkan minnkar',
        correct: false,
        explanation: 'Ea breytist ekki með hitastigi (aðeins hvatar breyta Ea).',
      },
      {
        id: 'c',
        text: 'Hraðafastinn k minnkar',
        correct: false,
        explanation: 'k hækkar með hitastigi samkvæmt Arrheniusarjöfnunni.',
      },
      {
        id: 'd',
        text: 'Sameindir verða stærri',
        correct: false,
        explanation: 'Hitastig breytir hreyfiorku, ekki stærð sameinda.',
      },
    ],
    hints: {
      topic: 'Þetta snýst um hitastig og hvarfhraða',
      strategy: 'Hugsaðu um orkudreifingu Maxwell-Boltzmann',
      method: 'Berðu saman orkudreifinguna hér fyrir neðan við 300 K og 400 K.',
      solution: 'Hærra hitastig eykur hreyfiorku, þannig fleiri sameindir hafa E ≥ Ea',
    },
    conceptExplanation:
      'Hraðafastinn k hækkar hratt með hitastigi, því að fleiri sameindir hafa þá næga orku. Arrheniusarjafnan lýsir þessu: k = A·e^(−Ea/RT).',
  },
  {
    id: 4,
    title: 'Hvatar',
    question: 'Hvernig hraðar hvati efnahvörfum?',
    type: 'multiple_choice',
    options: [
      {
        id: 'a',
        text: 'Hvati lækkar virkjunarorkuna (Ea)',
        correct: true,
        explanation: 'Hvati býður upp á aðra leið að myndefnunum, með lægri Ea.',
      },
      {
        id: 'b',
        text: 'Hvati eykur hitastig hvarfsins',
        correct: false,
        explanation: 'Hvatar breyta ekki hitastigi.',
      },
      {
        id: 'c',
        text: 'Hvati eykur styrk hvarfefna',
        correct: false,
        explanation: 'Hvatar breyta ekki styrk.',
      },
      {
        id: 'd',
        text: 'Hvati hliðrar jafnvæginu til hægri',
        correct: false,
        explanation: 'Hvatar hraða bæði fram- og bakhvörfum jafnt.',
      },
    ],
    hints: {
      topic: 'Þetta snýst um hvata',
      strategy: 'Hvatar taka þátt í hvarfinu en myndast aftur í lok þess.',
      method: 'Hvati lækkar virkjunarorku (Ea) með því að opna aðra leið',
      solution: 'Hvati býður upp á aðra leið með lægri Ea, þannig hafa fleiri árekstrar nóga orku',
    },
    hintTier: 'strategy',
    conceptExplanation:
      'Hvati lækkar virkjunarorkuna (Ea) en breytir hvorki ΔH né jafnvægi. Hann flýtir aðeins fyrir því að jafnvægi náist.',
  },
  {
    id: 5,
    title: 'Yfirborðsflatarmál',
    question: 'Járn (Fe) brennur hraðar sem járnduft en sem kubbur. Hvers vegna?',
    type: 'multiple_choice',
    options: [
      {
        id: 'a',
        text: 'Meira yfirborð er í snertingu við O₂',
        correct: true,
        explanation: 'Fleiri járnatóm geta þá rekist á súrefni, svo hvarfið er hraðara.',
      },
      {
        id: 'b',
        text: 'Járnduft er heitara',
        correct: false,
        explanation: 'Hitastig er það sama.',
      },
      {
        id: 'c',
        text: 'Járnduft hefur aðra efnaformúlu',
        correct: false,
        explanation: 'Bæði eru Fe, sama efnið.',
      },
      {
        id: 'd',
        text: 'Duftið hefur meiri massa',
        correct: false,
        explanation: 'Massi getur verið sá sami.',
      },
    ],
    hints: {
      topic: 'Þetta snýst um yfirborðsflatarmál og hvörf',
      strategy: 'Hvörf gerast á yfirborði fastra efna.',
      method: 'Meira yfirborð = fleiri árekstrarmöguleikar með hvarfefni',
      solution:
        'Járnduft hefur miklu meira yfirborð en kubbur, þannig fleiri árekstrar við O₂ = hraðari hvörf',
    },
    hintTier: 'strategy',
    conceptExplanation:
      'Meira yfirborð gefur fleiri árekstra og þar með hraðara hvarf. Þess vegna getur fínt ryk, til dæmis hveiti, brunnið með sprengingu.',
  },
  {
    id: 6,
    title: 'Árekstrakenningin',
    question: 'Hvað þarf til að hvörf eigi sér stað samkvæmt árekstrakenningunni?',
    type: 'multiple_choice',
    options: [
      {
        id: 'a',
        text: 'Árekstur með nógu mikilli orku og réttri afstöðu',
        correct: true,
        explanation: 'Báðir þættir skipta máli: orka ≥ Ea og rétt afstaða.',
      },
      {
        id: 'b',
        text: 'Aðeins nógu mikil orka',
        correct: false,
        explanation: 'Afstaða skiptir líka máli: sameindirnar þurfa að snertast á réttum stað.',
      },
      {
        id: 'c',
        text: 'Aðeins rétt afstaða',
        correct: false,
        explanation: 'Það þarf líka næga orku til að rjúfa tengi.',
      },
      {
        id: 'd',
        text: 'Hvatar verða alltaf að vera til staðar',
        correct: false,
        explanation: 'Hvatar hraða hvörfum, en hvörf geta líka gerst án þeirra.',
      },
    ],
    hints: {
      topic: 'Þetta snýst um árekstrakenningu',
      // Until 2026-12-24 this tier named both things a collision needs, as `method` does.
      strategy:
        'Ekki leiða allir árekstrar til efnahvarfs. Hvað þarf árekstur að hafa til þess að hvarf verði?',
      method: 'Tveir þættir: orka ≥ Ea OG rétt afstaða',
      solution:
        'Árekstur verður að hafa nógu mikla orku til að rjúfa tengi OG sameindir þurfa að snerta á réttum stað',
    },
    hintTier: 'strategy',
    conceptExplanation:
      'Sameindir rekast mjög oft saman, en aðeins lítill hluti árekstranna hefur bæði næga orku og rétta afstöðu.',
  },
];
