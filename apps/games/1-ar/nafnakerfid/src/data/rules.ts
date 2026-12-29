/**
 * Part 1's teaching and questions: the four naming rules with their worked
 * examples, eight elements to sort into metals and non-metals, and ten
 * questions on the rules.
 */

/** The four naming rules; a question belongs to one. */
export type RuleId = 'ionic-simple' | 'ionic-variable' | 'ionic-polyatomic' | 'molecular';

/** The mistake each rule is most often answered with, shown once the answer is out. */
export const MISCONCEPTIONS: Record<RuleId, string> = {
  'ionic-simple':
    'Jónaefnum og sameindaefnum er oft ruglað saman. Jónaefni er úr málmi og málmleysingja og í nafni þess eru ekki grísk forskeyti.',
  'ionic-variable':
    'Rómverska talan sýnir hleðslu málmsins, ekki fjölda atóma. (II) þýðir að hleðslan er +2, ekki að atómin séu tvö.',
  'ionic-polyatomic':
    'Fjölatóma jónir hafa föst nöfn sem þarf að læra. Súlfat er SO₄²⁻ en súlfít er SO₃²⁻.',
  molecular:
    'Í nafni sameindaefnis segja grísk forskeyti (mónó-, dí-, trí- ...) hve mörg atómin eru, en fyrra frumefnið fær aldrei forskeytið mónó-.',
};

export interface NamingRule {
  id: string;
  title: string;
  description: string;
  rules: string[];
  examples: { formula: string; name: string; explanation: string }[];
  color: string;
}

export const namingRules: NamingRule[] = [
  {
    id: 'ionic-simple',
    title: 'Einföld jónaefni',
    description: 'Málmur sem hefur alltaf sömu hleðslu, og málmleysingi',
    rules: [
      'Nafn málmsins kemur fyrst og er óbreytt',
      'Nafn málmleysingjans kemur á eftir og fær endinguna -íð: klór verður klóríð, súrefni verður oxíð og brennisteinn verður súlfíð',
      'Málmar í flokki 1 hafa alltaf hleðsluna +1, málmar í flokki 2 alltaf +2 og ál alltaf +3',
      'Fjöldi jónanna kemur ekki fram í nafninu',
    ],
    // None of them is asked about in the questions that follow.
    examples: [
      {
        formula: 'NaCl',
        name: 'Natríumklóríð',
        explanation: 'Natríum heldur nafninu, klór verður klóríð',
      },
      {
        formula: 'K₂S',
        name: 'Kalíumsúlfíð',
        explanation: 'Kalíum heldur nafninu, brennisteinn verður súlfíð',
      },
      {
        formula: 'CaF₂',
        name: 'Kalsíumflúoríð',
        explanation: 'Flúoríðjónirnar eru tvær, en nafnið segir það ekki',
      },
      {
        formula: 'Al₂O₃',
        name: 'Áloxíð',
        explanation: 'Ál heldur nafninu, súrefni verður oxíð',
      },
    ],
    color: 'blue',
  },
  {
    id: 'ionic-variable',
    title: 'Málmar með breytilega hleðslu',
    description: 'Járn, kopar, tin, blý og fleiri',
    rules: [
      'Þessir málmar geta haft fleiri en eina hleðslu og rómversk tala segir hver hún er',
      'Talan kemur í sviga beint á eftir nafni málmsins: Fe²⁺ er járn(II), Fe³⁺ er járn(III) og Cu⁺ er kopar(I)',
      'Hleðslan finnst með hjálp neikvæðu jónanna, því hleðslur allra jónanna leggjast saman í núll',
    ],
    examples: [
      {
        formula: 'FeCl₂',
        name: 'Járn(II)klóríð',
        explanation: 'Tvær Cl⁻ hafa samtals hleðsluna −2, svo járnið er Fe²⁺',
      },
      {
        formula: 'FeCl₃',
        name: 'Járn(III)klóríð',
        explanation: 'Þrjár Cl⁻ hafa samtals hleðsluna −3, svo járnið er Fe³⁺',
      },
      {
        formula: 'CuCl₂',
        name: 'Kopar(II)klóríð',
        explanation: 'Tvær Cl⁻ hafa samtals hleðsluna −2, svo koparinn er Cu²⁺',
      },
      {
        formula: 'Cu₂O',
        name: 'Kopar(I)oxíð',
        explanation: 'Ein O²⁻ er á móti tveimur koparjónum, svo hvor þeirra er Cu⁺',
      },
    ],
    color: 'purple',
  },
  {
    id: 'ionic-polyatomic',
    title: 'Fjölatóma jónir',
    description: 'Jónir úr fleiri en einu atómi',
    rules: [
      'Í fjölatóma jón eru nokkur atóm sem hafa eina hleðslu saman',
      'Jónin hefur fast nafn sem þarf að læra og það breytist ekki í nafni efnisins',
      'Algengastar eru súlfat (SO₄²⁻), nítrat (NO₃⁻), karbónat (CO₃²⁻) og hýdroxíð (OH⁻)',
    ],
    examples: [
      {
        formula: 'K₂SO₄',
        name: 'Kalíumsúlfat',
        explanation: 'Kalíum og fjölatóma jónin súlfat (SO₄²⁻)',
      },
      {
        formula: 'KNO₃',
        name: 'Kalíumnítrat',
        explanation: 'Kalíum og fjölatóma jónin nítrat (NO₃⁻)',
      },
      {
        formula: 'CaCO₃',
        name: 'Kalsíumkarbónat',
        explanation: 'Kalsíum og fjölatóma jónin karbónat (CO₃²⁻)',
      },
      {
        formula: 'NaOH',
        name: 'Natríumhýdroxíð',
        explanation: 'Natríum og fjölatóma jónin hýdroxíð (OH⁻)',
      },
    ],
    color: 'teal',
  },
  {
    id: 'molecular',
    title: 'Sameindaefni (málmleysingjar)',
    description: 'Efni úr tveimur málmleysingjum',
    rules: [
      'Grísk forskeyti segja hve mörg atómin eru af hvoru frumefni',
      'Forskeytin eru mónó (1), dí (2), trí (3), tetra (4), penta (5), hexa (6), hepta (7), okta (8), nóna (9) og deka (10)',
      'Fyrra frumefnið fær ekki forskeytið mónó-, en það seinna fær alltaf forskeyti',
      'Seinna frumefnið fær endinguna -íð',
      'Í nöfnunum verður kolefni að kol- og brennisteinn að brennisteins-',
    ],
    examples: [
      {
        formula: 'CO',
        name: 'Kolmónoxíð',
        explanation: 'Eitt C og eitt O: kol + mónó + oxíð, þar sem mónó og oxíð verða mónoxíð',
      },
      {
        formula: 'SO₃',
        name: 'Brennisteinstríoxíð',
        explanation: 'Eitt S og þrjú O: brennisteins + trí + oxíð',
      },
      {
        formula: 'BCl₃',
        name: 'Bórtríklóríð',
        explanation: 'Eitt B og þrjú Cl: bór + trí + klóríð',
      },
      {
        formula: 'N₂O₃',
        name: 'Díniturtríoxíð',
        explanation: 'Tvö N og þrjú O: dí + nitur + trí + oxíð',
      },
    ],
    color: 'orange',
  },
];

export interface QuizQuestion {
  id: number;
  question: string;
  formula?: string;
  /** The right option first; a run shuffles them. */
  options: string[];
  correctIndex: number;
  /**
   * What is wrong with each wrong option, by the option's own text. Shown
   * after a wrong first try, so none of them gives the answer away
   * (`first-try.test.ts` holds that).
   */
  reasons: Record<string, string>;
  /** Shown once the answer is out: why it is right. */
  solution: string;
  ruleId: RuleId;
  /** The mistake this question is answered with, where the rule's own is about something else. */
  misconception?: string;
}

// Metal or non-metal: the first eight items of the run.
export interface WarmupQuestion {
  symbol: string;
  name: string;
  isMetal: boolean;
  hint: string;
}

export const warmupQuestions: WarmupQuestion[] = [
  {
    symbol: 'Na',
    name: 'Natríum',
    isMetal: true,
    hint: 'Í flokki 1 eru öll frumefnin málmar nema vetni.',
  },
  {
    symbol: 'Cl',
    name: 'Klór',
    isMetal: false,
    hint: 'Halógenarnir í flokki 17 eru málmleysingjar.',
  },
  {
    symbol: 'Mg',
    name: 'Magnesíum',
    isMetal: true,
    hint: 'Í flokki 2 eru öll frumefnin málmar.',
  },
  {
    symbol: 'O',
    name: 'Súrefni',
    isMetal: false,
    hint: 'Í flokki 16 eru súrefni og brennisteinn málmleysingjar.',
  },
  {
    symbol: 'Fe',
    name: 'Járn',
    isMetal: true,
    hint: 'Frumefnin í miðju lotukerfisins, hliðarmálmarnir, eru öll málmar.',
  },
  {
    symbol: 'S',
    name: 'Brennisteinn',
    isMetal: false,
    hint: 'Í flokki 16 eru súrefni og brennisteinn málmleysingjar.',
  },
  { symbol: 'Ca', name: 'Kalsíum', isMetal: true, hint: 'Í flokki 2 eru öll frumefnin málmar.' },
  {
    symbol: 'N',
    name: 'Nitur',
    isMetal: false,
    hint: 'Í flokki 15 eru nitur og fosfór málmleysingjar.',
  },
];

export const quizQuestions: QuizQuestion[] = [
  {
    id: 1,
    question: 'Klóratóm myndar jónina Cl⁻. Hvaða ending er á nafni hennar?',
    options: ['-íð (klóríð)', '-at (klórat)', '-ít (klórít)', '-an (klóran)'],
    correctIndex: 0,
    reasons: {
      '-at (klórat)':
        'Klórat er fjölatóma jón, klór með súrefni (ClO₃⁻). Hér er spurt um klór einan.',
      '-ít (klórít)':
        'Klórít er fjölatóma jón, klór með súrefni (ClO₂⁻). Hér er spurt um klór einan.',
      '-an (klóran)': 'Endingin -an er ekki á jónum. Hún er á lífrænum efnum eins og metani.',
    },
    solution: 'Klór verður klóríð. Neikvæðar jónir úr einu atómi fá endinguna -íð.',
    ruleId: 'ionic-simple',
    misconception:
      'Endingarnar -at og -ít eru á fjölatóma jónum sem í er súrefni, eins og nítrati (NO₃⁻) og nítríti (NO₂⁻). Neikvæð jón úr einu atómi fær alltaf -íð.',
  },
  {
    id: 2,
    question: 'Hvað heitir MgO?',
    formula: 'MgO',
    options: ['Magnesíumoxíð', 'Magnesíumoxat', 'Dímagnesíumoxíð', 'Magnesíum(II)oxíð'],
    correctIndex: 0,
    reasons: {
      Magnesíumoxat:
        'Endingin -at er á fjölatóma jónum með súrefni. Hér er neikvæða jónin eitt atóm.',
      Dímagnesíumoxíð:
        'Grísk forskeyti eru notuð í sameindaefnum. Þetta er málmur og málmleysingi.',
      'Magnesíum(II)oxíð':
        'Rómversk tala er aðeins höfð með málmum sem geta haft fleiri en eina hleðslu. Magnesíum hefur alltaf sömu hleðslu.',
    },
    solution:
      'Magnesíum heldur nafninu og súrefni verður oxíð. Hvorki þarf forskeyti né rómverska tölu.',
    ruleId: 'ionic-simple',
  },
  {
    id: 3,
    question: 'Af hverju heitir FeCl₂ „járn(II)klóríð“ en ekki bara „járnklóríð“?',
    formula: 'FeCl₂',
    options: [
      'Járn getur haft fleiri en eina hleðslu',
      'Það eru tvö klóratóm',
      'Járn er í flokki 2',
      'Klór hefur hleðsluna −2',
    ],
    correctIndex: 0,
    reasons: {
      'Það eru tvö klóratóm':
        'Fjöldi atóma kemur ekki fram í nafni jónaefnis: CaCl₂ heitir kalsíumklóríð þótt klóratómin séu tvö.',
      'Járn er í flokki 2': 'Járn er hliðarmálmur í flokki 8 og flokksnúmer er ekki í nöfnum efna.',
      'Klór hefur hleðsluna −2':
        'Klóríðjónin hefur alltaf hleðsluna −1. Talan í sviganum á við járnið.',
    },
    solution: 'Járn getur verið Fe²⁺ eða Fe³⁺. Talan (II) segir að hér sé það Fe²⁺.',
    ruleId: 'ionic-variable',
  },
  {
    id: 4,
    question: 'Hvað heitir CuO?',
    formula: 'CuO',
    options: ['Kopar(II)oxíð', 'Kopar(I)oxíð', 'Koparoxíð', 'Díkoparoxíð'],
    correctIndex: 0,
    reasons: {
      'Kopar(I)oxíð':
        'Hleðslurnar þurfa að jafnast út. Oxíðjónin er O²⁻ og hér er aðeins ein koparjón á móti henni.',
      Koparoxíð: 'Kopar getur haft fleiri en eina hleðslu, svo nafnið þarf að segja hver hún er.',
      Díkoparoxíð:
        'Grísk forskeyti eru notuð í sameindaefnum. Kopar er málmur, svo þetta er jónaefni.',
    },
    solution:
      'Oxíðjónin er O²⁻ og hleðslurnar leggjast saman í núll, svo koparinn er Cu²⁺. Þess vegna er talan (II).',
    ruleId: 'ionic-variable',
  },
  {
    id: 5,
    question: 'Hver er formúlan fyrir natríumsúlfat?',
    options: ['Na₂SO₄', 'NaSO₄', 'Na₂SO₃', 'NaS'],
    correctIndex: 0,
    reasons: {
      'NaSO₄': 'Hleðslurnar jafnast ekki út: súlfatjónin er SO₄²⁻ en natríumjónin Na⁺.',
      'Na₂SO₃': 'SO₃²⁻ er súlfít. Súlfat hefur annan fjölda súrefnisatóma.',
      NaS: 'Hér er ekkert súrefni. Súlfat er fjölatóma jón úr brennisteini og súrefni.',
    },
    solution:
      'Súlfat er SO₄²⁻ og natríum er Na⁺. Tvær Na⁺ þarf á móti hverri SO₄²⁻, svo formúlan er Na₂SO₄.',
    ruleId: 'ionic-polyatomic',
  },
  {
    id: 6,
    question: 'Hvað þýðir „dí-“ í nafni sameindaefnis?',
    options: ['Tvö atóm', 'Eitt atóm', 'Þrjú atóm', 'Fjögur atóm'],
    correctIndex: 0,
    reasons: {
      'Eitt atóm': 'Forskeytið fyrir eitt er mónó-.',
      'Þrjú atóm': 'Forskeytið fyrir þrjú er trí-.',
      'Fjögur atóm': 'Forskeytið fyrir fjögur er tetra-.',
    },
    solution: 'Dí- þýðir tvö. Dæmi: í koldíoxíði eru tvö súrefnisatóm.',
    ruleId: 'molecular',
  },
  {
    id: 7,
    question: 'Hvað heitir N₂O₅?',
    formula: 'N₂O₅',
    options: ['Díniturpentaoxíð', 'Niturpentaoxíð', 'Dínituroxíð', 'Niturdíoxíð'],
    correctIndex: 0,
    reasons: {
      Niturpentaoxíð: 'Nituratómin eru tvö og það þarf að koma fram í nafninu.',
      Dínituroxíð: 'Súrefnisatómin eru fimm og það þarf að koma fram í nafninu.',
      Niturdíoxíð:
        'Þetta nafn segir að nituratómið sé eitt og súrefnisatómin tvö. Teldu atómin í formúlunni.',
    },
    solution: 'N₂ er dínitur og O₅ er pentaoxíð. Saman verður það díniturpentaoxíð.',
    ruleId: 'molecular',
  },
  {
    id: 8,
    question: 'Af hverju heitir CO₂ „koldíoxíð“ en ekki „mónókoldíoxíð“?',
    formula: 'CO₂',
    options: [
      'Fyrra frumefnið fær ekki „mónó-“',
      'Kolefni er undantekning',
      'Kolefnisatómið er aðeins eitt',
      'Dí þýðir líka eitt',
    ],
    correctIndex: 0,
    reasons: {
      'Kolefni er undantekning':
        'Þetta á ekki bara við um kolefni: SF₆ heitir brennisteinshexaflúoríð, ekki mónóbrennisteinshexaflúoríð.',
      'Kolefnisatómið er aðeins eitt':
        'Kolefnisatómið er vissulega eitt, en það eitt skýrir þetta ekki: í kolmónoxíði (CO) fær súrefnið mónó- þótt það sé líka eitt.',
      'Dí þýðir líka eitt': 'Dí- þýðir alltaf tvö. Í CO₂ á það við súrefnið.',
    },
    solution:
      'Fyrra frumefnið fær ekki mónó-, en það seinna fær alltaf forskeyti. Þess vegna heitir efnið koldíoxíð.',
    ruleId: 'molecular',
  },
  {
    id: 9,
    question: 'Hvernig sérðu hvort efnasamband er jónaefni eða sameindaefni?',
    options: [
      'Jónaefni: málmur og málmleysingi. Sameindaefni: eingöngu málmleysingjar',
      'Jónaefni eru alltaf föst, sameindaefni alltaf gas',
      'Jónaefni hafa fleiri atóm',
      'Það er engin leið að sjá það',
    ],
    correctIndex: 0,
    reasons: {
      'Jónaefni eru alltaf föst, sameindaefni alltaf gas':
        'Vatn og sykur eru sameindaefni og hvorugt er gas. Líttu frekar á hvaða frumefni eru í efninu.',
      'Jónaefni hafa fleiri atóm':
        'Fjöldi atóma segir ekkert um tegundina: NaCl er jónaefni með tvö atóm í formúlunni en C₆H₁₂O₆ er sameindaefni með 24.',
      'Það er engin leið að sjá það':
        'Það sést á formúlunni. Líttu á hvaða frumefni eru í efninu og hvar þau eru í lotukerfinu.',
    },
    solution:
      'Í jónaefni er málmur og málmleysingi (jónatengi). Í sameindaefni eru eingöngu málmleysingjar (samgild tengi).',
    ruleId: 'ionic-simple',
  },
  {
    id: 10,
    question: 'Hvað heitir Ca(OH)₂?',
    formula: 'Ca(OH)₂',
    options: ['Kalsíumhýdroxíð', 'Kalsíumdíhýdroxíð', 'Kalsíum(II)hýdroxíð', 'Díkalsíumhýdroxíð'],
    correctIndex: 0,
    reasons: {
      Kalsíumdíhýdroxíð: 'Grísk forskeyti eru ekki notuð í jónaefnum, þótt jónirnar séu tvær.',
      'Kalsíum(II)hýdroxíð':
        'Rómversk tala er aðeins höfð með málmum sem geta haft fleiri en eina hleðslu. Kalsíum hefur alltaf sömu hleðslu.',
      Díkalsíumhýdroxíð:
        'Grísk forskeyti eru ekki notuð í jónaefnum og kalsíumjónin er aðeins ein.',
    },
    solution:
      'OH⁻ heitir hýdroxíð. Í nafni jónaefnis eru ekki grísk forskeyti, þótt jónirnar séu tvær: kalsíumhýdroxíð.',
    ruleId: 'ionic-polyatomic',
  },
];
