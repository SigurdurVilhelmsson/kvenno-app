import type { PracticeItem } from '@shared/components';
import { NERNST_SLOPE, nernst } from '@shared/engine/cell';

import { E, ecell2, type TwoHalves } from '../engine/ker';

/**
 * 5. Nernst-jafnan: the voltage when the concentrations are not 1 M, and the same relation read
 * backwards to a concentration or a pH.
 */
export const NERNST_TITLE = '5. Nernst-jafnan';

const ZN_CU: TwoHalves = { anode: 'Zn', cathode: 'Cu' };
const ZN_AG: TwoHalves = { anode: 'Zn', cathode: 'Ag' };

const near = (typed: number, value: number, by = 0.006) => Math.abs(typed - value) <= by;

/** [Zn²⁺] is 0,10 M and [Cu²⁺] 1,0 M. */
const LIFTED = nernst(ecell2(ZN_CU), 2, 0.1);
/** [Zn²⁺] is 1,0 M and [Ag⁺] 0,010 M: Q = 1 / 0,010². */
const LOWERED = nernst(ecell2(ZN_AG), 2, 1e4);
/** Styrksker of 1,0 M and 0,0010 M. */
const CONCENTRATION = nernst(0, 2, 1e-3);
const PH_READING = 0.52;
const PH = (PH_READING - E('Cu2+/Cu')) / NERNST_SLOPE;
const CU_READING = 1.01;
const CU_LEFT = Math.pow(10, ((CU_READING - ecell2(ZN_CU)) * 2) / NERNST_SLOPE);
const LOG_K = (2 * ecell2(ZN_CU)) / NERNST_SLOPE;

export const NERNST_ITEMS: readonly PracticeItem[] = [
  {
    id: 'yfir-undir',
    kind: 'choice',
    prompt: 'Hver er spennan miðað við E°ker, sem er {1,10 V}?',
    given: 'Zn + Cu²⁺ → Zn²⁺ + Cu\n[Zn²⁺] er {0,10 M} og [Cu²⁺] er {1,0 M}.',
    hint: 'Skrifaðu Q fyrir hvarfið. Er hann stærri eða minni en 1?',
    options: [
      {
        id: 'yfir',
        text: 'Yfir {1,10 V}, því Q er minni en 1',
        correct: true,
        why: 'Minna er af myndefni en við staðalaðstæður, svo hvarfið á lengra eftir að jafnvægi.',
      },
      {
        id: 'undir-litid',
        text: 'Undir {1,10 V}, því Q er minni en 1',
        why: 'Q er minni en 1 og log Q því neikvæður. Hvað gerist þegar neikvæð tala er dregin frá?',
      },
      {
        id: 'undir-stort',
        text: 'Undir {1,10 V}, því Q er stærri en 1',
        why: 'Hvor jónin er myndefni, og stendur því ofan við brotastrikið í Q?',
      },
      {
        id: 'jafnt',
        text: 'Jafnt og {1,10 V}, því málmarnir eru þeir sömu',
        why: 'Málmarnir ráða E°ker. Hún á við þegar styrkur beggja jóna er {1 M}.',
      },
    ],
  },
  {
    id: 'reikna-zn-cu',
    kind: 'number',
    prompt: 'Reiknaðu spennu sama kers.',
    given: '[Zn²⁺] er {0,10 M}, [Cu²⁺] er {1,0 M} og E°ker er {1,10 V}.',
    hint: 'Hver er log Q þegar Q er 0,10?',
    tolerance: 0.01,
    fields: [{ label: 'E', unit: 'V', answer: LIFTED, digits: 2 }],
    slip: ([typed]) => {
      if (near(typed, nernst(ecell2(ZN_CU), 2, 10)))
        return 'Hér lækkar spennan. Hvort er log Q jákvæður eða neikvæður þegar Q er minni en 1?';
      if (near(typed, nernst(ecell2(ZN_CU), 1, 0.1)))
        return 'Hér vantar n. Hve margar rafeindir flytjast?';
      return 'Finndu fyrst Q og log Q, og settu svo inn í Nernst-jöfnuna.';
    },
    worked: 'Q er 0,10 og log Q er −1: {1,10 + 0,0592 / 2 = 1,13 V}.',
  },
  {
    id: 'q-ag',
    kind: 'choice',
    prompt: 'Hver er hvarfstuðullinn Q fyrir hvarfið?',
    given: 'Zn + 2Ag⁺ → Zn²⁺ + 2Ag',
    options: [
      {
        id: 'rett',
        text: '[Zn²⁺] / [Ag⁺]²',
        correct: true,
        why: 'Myndefnið er ofan við strikið og stuðullinn 2 verður að veldi. Föst efni eru ekki með.',
      },
      {
        id: 'veldi',
        text: '[Zn²⁺] / [Ag⁺]',
        why: 'Efnin eru rétt. Hvað verður um stuðlana í jöfnunni þegar Q er skrifaður?',
      },
      {
        id: 'hvolft',
        text: '[Ag⁺]² / [Zn²⁺]',
        why: 'Hvort stendur ofan við brotastrikið, hvarfefni eða myndefni?',
      },
      {
        id: 'fost',
        text: '[Zn²⁺][Ag]² / [Zn][Ag⁺]²',
        why: 'Málmarnir eru fastir. Eru föst efni með í Q?',
      },
    ],
  },
  {
    id: 'reikna-zn-ag',
    kind: 'number',
    prompt: 'Hver er spenna kersins?',
    given: 'Zn + 2Ag⁺ → Zn²⁺ + 2Ag\n[Zn²⁺] er {1,0 M}, [Ag⁺] er {0,010 M} og E°ker er {1,56 V}.',
    hint: 'Reiknaðu Q fyrst. Gættu að veldinu.',
    tolerance: 0.01,
    fields: [{ label: 'E', unit: 'V', answer: LOWERED, digits: 2 }],
    slip: ([typed]) => {
      if (near(typed, nernst(ecell2(ZN_AG), 2, 1e2)))
        return 'Hér er [Ag⁺] ekki í öðru veldi. Hver er stuðull silfurs í jöfnunni?';
      if (near(typed, nernst(ecell2(ZN_AG), 1, 1e4)))
        return 'Hér vantar n. Hve margar rafeindir flytjast?';
      if (typed > ecell2(ZN_AG))
        return 'Hér hækkar spennan. Lítið er af hvarfefninu Ag⁺. Er Q þá stærri eða minni en 1?';
      return 'Finndu fyrst Q og log Q, og settu svo inn í Nernst-jöfnuna.';
    },
    worked: 'Q er {1,0 / 0,010² = 10⁴} og log Q er 4: {1,56 − 0,0592 / 2 · 4 = 1,44 V}.',
  },
  {
    id: 'styrksker',
    kind: 'choice',
    prompt: 'Hvort hálfkerið er anóða?',
    given:
      'Bæði raftroðin eru úr nikkel. [Ni²⁺] er {1,0 M} í öðru hálfkerinu og {0,0010 M} í hinu.',
    hint: 'Kerið gengur þar til styrkurinn er jafn báðum megin.',
    options: [
      {
        id: 'thynnra',
        text: 'Það þynnra, því þar þarf Ni²⁺ að fjölga',
        correct: true,
        why: 'Við anóðuna oxast nikkel og Ni²⁺ bætist í lausnina. Styrkurinn jafnast þannig smám saman.',
      },
      {
        id: 'sterkara',
        text: 'Það sterkara, því þar er mest af Ni²⁺',
        why: 'Við anóðuna fjölgar jónunum. Jafnast þá styrkurinn eða eykst munurinn?',
      },
      {
        id: 'thynnra-faekkar',
        text: 'Það þynnra, því þar þarf Ni²⁺ að fækka',
        why: 'Hálfkerið er rétt valið, en hvað verður um styrkinn ef jónum fækkar þar enn meira?',
      },
      {
        id: 'hvorugt',
        text: 'Hvorugt, því raftroðin eru úr sama málmi',
        why: 'E°ker er núll, en styrkurinn er ekki sá sami. Hvað er Q þá?',
      },
    ],
  },
  {
    id: 'styrksker-spenna',
    kind: 'number',
    prompt: 'Hver er spenna þessa styrkskers?',
    given: 'Ni | Ni²⁺ {(0,0010 M)} || Ni²⁺ {(1,0 M)} | Ni',
    hint: 'Hver er E°ker þegar bæði raftroðin eru úr sama málmi?',
    tolerance: 0.002,
    fields: [{ label: 'E', unit: 'V', answer: CONCENTRATION, signed: true, digits: 3 }],
    slip: ([typed]) => {
      if (near(typed, -CONCENTRATION, 0.002))
        return 'Talan er rétt en formerkið ekki. Hvor styrkurinn er ofan við strikið í Q?';
      if (near(typed, 2 * CONCENTRATION, 0.002))
        return 'Hér vantar n. Hve margar rafeindir flytjast?';
      return 'E°ker er núll, svo aðeins síðari liður Nernst-jöfnunnar er eftir.';
    },
    worked: 'Q er 0,0010 og log Q er −3: {0 + 0,0592 / 2 · 3 = 0,089 V}.',
  },
  {
    id: 'ph',
    kind: 'number',
    prompt: 'Hvert er pH í hálfkerinu með vetnisraftroðinu?',
    given:
      'H₂ + Cu²⁺ → 2H⁺ + Cu\nSpennan er {0,52 V} en E°ker er {0,34 V}. Þrýstingur H₂ er {1 atm} og [Cu²⁺] er {1,0 M}.',
    hint: 'Skrifaðu Q fyrir hvarfið og gættu að stuðlunum.',
    tolerance: 0.1,
    fields: [{ label: 'pH', answer: PH, digits: 2 }],
    slip: ([typed]) => {
      if (near(typed, 2 * PH, 0.1)) return 'Þetta er −log Q. H⁺ er í öðru veldi í Q.';
      if (near(typed, PH / 2, 0.1)) return 'Hér er deilt einu sinni of oft með tveimur.';
      if (typed < 0)
        return 'Talan er neikvæð af því að þetta er log [H⁺]. Hvernig er pH skilgreint?';
      return 'Finndu fyrst log Q út frá muninum á E og E°ker.';
    },
    worked:
      '{Log Q = −2 · 0,18 / 0,0592 = −6,08}. H⁺ er í öðru veldi, svo pH er {6,08 / 2 = 3,04}. Þannig vinnur pH-mælir.',
  },
  {
    id: 'cu-styrkur',
    kind: 'number',
    prompt: 'Hver er styrkur Cu²⁺?',
    given: 'Zn + Cu²⁺ → Zn²⁺ + Cu\nSpennan er {1,01 V} en E°ker er {1,10 V}. [Zn²⁺] er {1,0 M}.',
    hint: 'Hvort er Cu²⁺ hvarfefni eða myndefni? Skrifaðu Q.',
    tolerance: 0,
    fields: [
      { label: '[Cu²⁺]', unit: 'M', answer: CU_LEFT, percent: 15, scientific: true, digits: 2 },
    ],
    slip: ([typed]) => {
      if (near(typed, 1 / CU_LEFT, 0.15 / CU_LEFT)) return 'Þetta er Q. Hvar er [Cu²⁺] í Q?';
      if (typed > 1)
        return 'Spennan er lægri en E°ker. Er þá meira eða minna en {1 M} af hvarfefninu?';
      if (near(typed, Math.sqrt(CU_LEFT), 0.15 * Math.sqrt(CU_LEFT)))
        return 'Hér vantar n. Hve margar rafeindir flytjast?';
      return 'Finndu fyrst log Q út frá muninum á E og E°ker.';
    },
    worked: '{Log Q = 2 · 0,09 / 0,0592 = 3,04}, svo Q er 1100 og [Cu²⁺] er {9,1 × 10⁻⁴ M}.',
  },
  {
    id: 'tomt',
    kind: 'number',
    prompt: 'Hver er log Q þegar mælirinn sýnir {0 V}?',
    given: 'Zn + Cu²⁺ → Zn²⁺ + Cu\nE°ker er {1,10 V}.',
    hint: 'Hvaða stærð í Nernst-jöfnunni er þá núll?',
    tolerance: 0.3,
    fields: [{ label: 'log Q', answer: LOG_K, digits: 1, signed: true }],
    slip: ([typed]) =>
      near(typed, LOG_K / 2, 0.3)
        ? 'Hér vantar n. Hve margar rafeindir flytjast?'
        : near(typed, -LOG_K, 0.3)
          ? 'Talan er rétt en formerkið ekki. Er þá meira af myndefni eða hvarfefni?'
          : 'Þá eru liðirnir tveir í Nernst-jöfnunni jafnstórir.',
    worked:
      '{Log Q = 2 · 1,10 / 0,0592 = 37,2}. Þá er hvarfið í jafnvægi, og þessi Q er jafnvægisfastinn K.',
  },
];
