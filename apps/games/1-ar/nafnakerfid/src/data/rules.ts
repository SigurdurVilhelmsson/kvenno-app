import type { TieredHints } from '@shared/types';

/**
 * Stig 1's teaching and questions: the four naming rules with their worked
 * examples, eight elements to sort into metals and non-metals, and ten
 * questions on the rules.
 */

/** The four naming rules; a question belongs to one. */
export type RuleId = 'ionic-simple' | 'ionic-variable' | 'ionic-polyatomic' | 'molecular';

/** The mistake each rule is most often answered with, shown once the answer is out. */
export const MISCONCEPTIONS: Record<RuleId, string> = {
  'ionic-simple':
    'Jónaefnum og sameindaefnum er oft ruglað saman. Jónaefni eru málmur + málmleysingi og nota ekki grísk forskeyti.',
  'ionic-variable':
    'Rómverska talan sýnir hleðslu málmsins, ekki fjölda atóma. (II) þýðir +2 hleðslu, ekki 2 atóm.',
  'ionic-polyatomic':
    'Fjölatóma jónir hafa föst nöfn sem þarf að læra. Súlfat er SO₄²⁻, ekki SO₃²⁻ (það er súlfít).',
  molecular:
    'Í sameindaefnum notum við grísk forskeyti (mónó, dí, trí...) en fyrra frumefnið fær aldrei "mónó-" forskeytið.',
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
    description: 'Málmur + málmleysingi (flokkar 1, 2, 13)',
    rules: [
      'Málmurinn kemur fyrst og heldur nafni sínu',
      'Málmleysinginn fær endinguna -íð',
      'Dæmi: klór → klóríð, súrefni → oxíð, brennisteinn → súlfíð',
    ],
    examples: [
      { formula: 'NaCl', name: 'Natríumklóríð', explanation: 'Natríum (málmur) + klór → klóríð' },
      { formula: 'MgO', name: 'Magnesíumoxíð', explanation: 'Magnesíum + súrefni → oxíð' },
      { formula: 'CaF₂', name: 'Kalsíumflúoríð', explanation: 'Kalsíum + flúor → flúoríð' },
      { formula: 'Al₂O₃', name: 'Áloxíð', explanation: 'Ál + súrefni → oxíð' },
    ],
    color: 'blue',
  },
  {
    id: 'ionic-variable',
    title: 'Málmar með breytilega hleðslu',
    description: 'Járn, kopar, tin, blý og fleiri',
    rules: [
      'Notaðu rómverskar tölur til að sýna hleðslu málmsins',
      'Talan kemur í sviga á eftir nafni málmsins',
      'Dæmi: Fe²⁺ = járn(II), Fe³⁺ = járn(III), Cu⁺ = kopar(I)',
    ],
    examples: [
      { formula: 'FeCl₂', name: 'Járn(II)klóríð', explanation: 'Fe²⁺ + 2Cl⁻ → járn(II) + klóríð' },
      {
        formula: 'FeCl₃',
        name: 'Járn(III)klóríð',
        explanation: 'Fe³⁺ + 3Cl⁻ → járn(III) + klóríð',
      },
      { formula: 'CuO', name: 'Kopar(II)oxíð', explanation: 'Cu²⁺ + O²⁻ → kopar(II) + oxíð' },
      { formula: 'Cu₂O', name: 'Kopar(I)oxíð', explanation: '2Cu⁺ + O²⁻ → kopar(I) + oxíð' },
    ],
    color: 'purple',
  },
  {
    id: 'ionic-polyatomic',
    title: 'Fjölatóma jónir',
    description: 'Samsettar jónir með sérstök nöfn',
    rules: [
      'Sumar jónir eru samsettar úr mörgum atómum',
      'Þær hafa föst nöfn sem þarf að læra',
      'Algengastar: súlfat (SO₄²⁻), nítrat (NO₃⁻), karbónat (CO₃²⁻), hýdroxíð (OH⁻)',
    ],
    examples: [
      { formula: 'Na₂SO₄', name: 'Natríumsúlfat', explanation: 'Natríum + súlfat (SO₄²⁻)' },
      { formula: 'KNO₃', name: 'Kalíumnítrat', explanation: 'Kalíum + nítrat (NO₃⁻)' },
      { formula: 'CaCO₃', name: 'Kalsíumkarbónat', explanation: 'Kalsíum + karbónat (CO₃²⁻)' },
      { formula: 'NaOH', name: 'Natríumhýdroxíð', explanation: 'Natríum + hýdroxíð (OH⁻)' },
    ],
    color: 'teal',
  },
  {
    id: 'molecular',
    title: 'Sameindaefni (málmleysingjar)',
    description: 'Tveir eða fleiri málmleysingjar',
    rules: [
      'Notaðu grísk forskeyti til að sýna fjölda atóma',
      'Forskeyti: mónó (1), dí (2), trí (3), tetra (4), penta (5), hexa (6)',
      'Fyrra frumefnið fær ekki "mónó-" en það síðara fær alltaf forskeyti',
      'Síðara frumefnið fær endinguna -íð',
    ],
    examples: [
      { formula: 'CO₂', name: 'Koldíoxíð', explanation: 'C (eitt) + O₂ (tvö) = kol + dí + oxíð' },
      {
        formula: 'N₂O₄',
        name: 'Díniturtetraoxíð',
        explanation: 'N₂ (tvö) + O₄ (fjögur) = dí + nitur + tetra + oxíð',
      },
      {
        formula: 'SF₆',
        name: 'Brennisteinshexaflúoríð',
        explanation: 'S (eitt) + F₆ (sex) = brennisteinn + hexa + flúoríð',
      },
      {
        formula: 'PCl₅',
        name: 'Fosfórpentaklóríð',
        explanation: 'P (eitt) + Cl₅ (fimm) = fosfór + penta + klóríð',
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
  hints: TieredHints;
  ruleId: RuleId;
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
    hint: 'Í flokki 1 (alkalímálmar) - alltaf málmur!',
  },
  {
    symbol: 'Cl',
    name: 'Klór',
    isMetal: false,
    hint: 'Í flokki 17 (halógenar) - alltaf málmleysingi!',
  },
  {
    symbol: 'Mg',
    name: 'Magnesíum',
    isMetal: true,
    hint: 'Í flokki 2 (jarðalkalímálmar) - alltaf málmur!',
  },
  { symbol: 'O', name: 'Súrefni', isMetal: false, hint: 'Í flokki 16 - málmleysingi!' },
  { symbol: 'Fe', name: 'Járn', isMetal: true, hint: 'Hliðarmálmur - einn þekktur málmanna!' },
  { symbol: 'S', name: 'Brennisteinn', isMetal: false, hint: 'Í flokki 16 - málmleysingi!' },
  { symbol: 'Ca', name: 'Kalsíum', isMetal: true, hint: 'Í flokki 2 - jarðalkalímálmur!' },
  { symbol: 'N', name: 'Nitur', isMetal: false, hint: 'Í flokki 15 - málmleysingi!' },
];

export const quizQuestions: QuizQuestion[] = [
  {
    id: 1,
    question: 'Hvaða ending fær klór í jónaefnum?',
    options: ['-íð (klóríð)', '-at (klórat)', '-ít (klórít)', '-an (klóran)'],
    correctIndex: 0,
    reasons: {
      '-at (klórat)':
        'Klórat er fjölatóma jón, klór með súrefni (ClO₃⁻). Hér er spurt um klór einan.',
      '-ít (klórít)':
        'Klórít er fjölatóma jón, klór með súrefni (ClO₂⁻). Hér er spurt um klór einan.',
      '-an (klóran)': 'Endingin -an er ekki á jónum. Hún er á lífrænum efnum eins og metani.',
    },
    hints: {
      topic: 'Þetta snýst um endingar málmleysinga í jónaefnum.',
      strategy: 'Einatóma málmleysingjar fá alltaf sömu endinguna í jónaefnum.',
      method: 'Endingin er -íð. Breyttu nafni frumefnisins: klór → klór + íð.',
      solution: 'Klór → klóríð. Einatóma málmleysingjar fá endinguna -íð.',
    },
    ruleId: 'ionic-simple',
  },
  {
    id: 2,
    question: 'Hvað heitir MgO?',
    formula: 'MgO',
    options: ['Magnesíumoxíð', 'Magnesíumoxat', 'Dímagnesíumoxíð', 'Magnesíum(II)oxíð'],
    correctIndex: 0,
    reasons: {
      Magnesíumoxat: 'Endingin -at er á fjölatóma jónum með súrefni. Hér er anjónin eitt atóm.',
      Dímagnesíumoxíð:
        'Grísk forskeyti eru notuð í sameindaefnum. Þetta er málmur og málmleysingi.',
      'Magnesíum(II)oxíð':
        'Rómversk tala er aðeins höfð með málmum sem geta haft fleiri en eina hleðslu. Magnesíum hefur alltaf sömu hleðslu.',
    },
    hints: {
      topic: 'Þetta er jónaefni - málmur og málmleysingi.',
      strategy: 'Mg er í flokki 2 og hefur alltaf sömu hleðslu. Þarf ekki rómverskar tölur.',
      method: 'Nafn málmsins + nafn málmleysingsins með endingu -íð. Súrefni → oxíð.',
      solution: 'Magnesíum + oxíð = Magnesíumoxíð. Ekki þarf grísk forskeyti eða rómverskar tölur.',
    },
    ruleId: 'ionic-simple',
  },
  {
    id: 3,
    question: 'Af hverju heitir FeCl₂ "Járn(II)klóríð" en ekki bara "Járnklóríð"?',
    formula: 'FeCl₂',
    options: [
      'Járn getur haft mismunandi hleðslu',
      'Það eru tvö klóratóm',
      'Járn er í flokki 2',
      'Klór er tvígilt',
    ],
    correctIndex: 0,
    reasons: {
      'Það eru tvö klóratóm':
        'Fjöldi atóma kemur ekki fram í nafni jónaefnis: CaCl₂ heitir kalsíumklóríð þótt klóratómin séu tvö.',
      'Járn er í flokki 2':
        'Járn er hliðarmálmur í flokki 8, og númer flokksins er ekki í nöfnum efna.',
      'Klór er tvígilt': 'Klóríðjónin hefur alltaf hleðsluna −1. Talan í sviganum á við járnið.',
    },
    hints: {
      topic: 'Þetta snýst um málma með breytilega hleðslu.',
      strategy:
        'Sumir málmar geta haft mismunandi jónhleðslu. Við þurfum að tilgreina hvaða hleðslu.',
      method: 'Rómverska talan sýnir hleðslu málmsins: (II) þýðir +2, (III) þýðir +3.',
      solution: 'Járn getur verið Fe²⁺ eða Fe³⁺. Talan (II) segir okkur að þetta er Fe²⁺.',
    },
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
    hints: {
      topic: 'Þetta snýst um málma með breytilega hleðslu.',
      strategy: 'Kopar getur verið Cu⁺ eða Cu²⁺. Þú þarft að finna hleðsluna.',
      method: 'Súrefni er alltaf O²⁻. Heildin þarf að vera hlutlaus. CuO → Cu + O²⁻ = 0.',
      solution: 'O er -2, svo Cu verður að vera +2. Svarið er Kopar(II)oxíð.',
    },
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
    hints: {
      topic: 'Þetta snýst um fjölatóma jónir.',
      strategy: 'Súlfat er fjölatóma jón með sína eigin formúlu og hleðslu.',
      method: 'Súlfat = SO₄²⁻. Natríum = Na⁺. Stilltu hleðslurnar.',
      solution: 'Súlfat er SO₄²⁻. Natríum er Na⁺. Þarf 2 Na⁺ til að stilla -2 hleðsluna: Na₂SO₄.',
    },
    ruleId: 'ionic-polyatomic',
  },
  {
    id: 6,
    question: 'Hvað þýðir "dí-" í nafni sameindar?',
    options: ['Tvö atóm', 'Eitt atóm', 'Þrjú atóm', 'Fjögur atóm'],
    correctIndex: 0,
    reasons: {
      'Eitt atóm': 'Forskeytið fyrir eitt er mónó-.',
      'Þrjú atóm': 'Forskeytið fyrir þrjú er trí-.',
      'Fjögur atóm': 'Forskeytið fyrir fjögur er tetra-.',
    },
    hints: {
      topic: 'Þetta snýst um grísk forskeyti í nöfnum sameindaefna.',
      strategy: 'Grísk forskeyti segja okkur fjölda atóma.',
      method: 'Listi: mónó=1, dí=2, trí=3, tetra=4, penta=5, hexa=6.',
      solution: 'Dí þýðir 2. Dæmi: koldíoxíð hefur 2 súrefnisatóm.',
    },
    ruleId: 'molecular',
  },
  {
    id: 7,
    question: 'Hvað heitir N₂O₅?',
    formula: 'N₂O₅',
    options: ['Díniturpentaoxíð', 'Niturpentaoxíð', 'Dínituroxíð', 'Niturdíoxíð'],
    correctIndex: 0,
    reasons: {
      Niturpentaoxíð: 'Nituratómin eru tvö, og það þarf að koma fram í nafninu.',
      Dínituroxíð: 'Súrefnisatómin eru fimm, og það þarf að koma fram í nafninu.',
      Niturdíoxíð:
        'Þetta nafn segir eitt nituratóm og tvö súrefnisatóm. Teldu atómin í formúlunni.',
    },
    hints: {
      topic: 'Þetta er sameindaefni - tveir málmleysingjar.',
      strategy: 'Sameindaefni nota grísk forskeyti til að sýna fjölda atóma.',
      method: 'N₂ = 2 nitur → "dí" forskeyti. O₅ = 5 súrefni → "penta" forskeyti + oxíð ending.',
      solution: 'N₂ = dínitur, O₅ = pentaoxíð. Saman: Díniturpentaoxíð.',
    },
    ruleId: 'molecular',
  },
  {
    id: 8,
    question: 'Af hverju heitir CO₂ "koldíoxíð" en ekki "mónókoldíoxíð"?',
    formula: 'CO₂',
    options: [
      'Fyrra frumefnið fær ekki "mónó-"',
      'Kol er undantekning',
      'Það er aðeins eitt kol',
      'Dí þýðir líka eitt',
    ],
    correctIndex: 0,
    reasons: {
      'Kol er undantekning':
        'Þetta á ekki bara við um kolefni: SF₆ heitir brennisteinshexaflúoríð, ekki mónóbrennisteinshexaflúoríð.',
      'Það er aðeins eitt kol':
        'Kolefnisatómið er vissulega eitt, en það eitt skýrir þetta ekki: í kolmónoxíði (CO) fær súrefnið mónó- þótt það sé líka eitt.',
      'Dí þýðir líka eitt': 'Dí- þýðir alltaf tvö. Í CO₂ á það við súrefnið.',
    },
    hints: {
      topic: 'Þetta snýst um notkun grísku forskeytanna í nöfnum sameindaefna.',
      strategy: 'Það er sérstök regla um hvenær við notum "mónó-" forskeytið.',
      method:
        'Við sleppum "mónó-" fyrir FYRRA frumefnið, en síðara frumefnið fær alltaf forskeyti.',
      solution:
        'Reglan: Fyrra frumefnið fær ekki "mónó-". Þess vegna koldíoxíð en ekki mónókoldíoxíð.',
    },
    ruleId: 'molecular',
  },
  {
    id: 9,
    question: 'Hvernig þekkir þú hvort efnasamband er jónaefni eða sameindaefni?',
    options: [
      'Jónaefni: málmur + málmleysingi. Sameindaefni: tveir málmleysingjar.',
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
    hints: {
      topic: 'Þetta snýst um greinarmun á jónaefnum og sameindaefnum.',
      strategy: 'Líttu á hvaða frumefni eru í efnasambandinu - málmar eða málmleysingjar.',
      method:
        'Málmar gefa rafeindir, málmleysingjar taka. Ef báðir eru málmleysingjar, deila þeir.',
      solution:
        'Jónaefni: málmur + málmleysingi (jónatengi). Sameindaefni: tveir málmleysingjar (samgild tengi).',
    },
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
        'Grísk forskeyti eru ekki notuð í jónaefnum, og kalsíumjónin er aðeins ein.',
    },
    hints: {
      topic: 'Þetta snýst um fjölatóma jónir í jónaefnum.',
      strategy: 'OH⁻ er fjölatóma jón með sérstakt nafn. Jónaefni nota ekki grísk forskeyti.',
      method: 'Fjölatóma jónin: OH⁻ = hýdroxíð. Nafnið: málmur + nafn jónar.',
      solution:
        'OH⁻ er hýdroxíðjónin. Nafnið er kalsíumhýdroxíð. Ekki grísk forskeyti í jónaefnum.',
    },
    ruleId: 'ionic-polyatomic',
  },
];
