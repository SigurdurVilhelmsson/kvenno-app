import { inVersions, type PracticeItem } from '@shared/components';
import { NERNST_SLOPE, nernst } from '@shared/engine/cell';
import { E, reads } from '@shared/engine/potentials';
import { formatScientific, printDecimal } from '@shared/utils';

import { ecell2, type HalfId, type TwoHalves } from '../engine/ker';

/**
 * 5. Nernst-jafnan: the voltage when the concentrations are not 1 M, and the same relation read
 * backwards to a concentration or a pH.
 */
export const NERNST_TITLE = '5. Nernst-jafnan';

const ZN_CU: TwoHalves = { anode: 'Zn', cathode: 'Cu' };

const near = (typed: number, value: number, by = 0.006) => Math.abs(typed - value) <= by;

export const NERNST_ITEMS: readonly PracticeItem[] = [
  {
    id: 'yfir-undir',
    kind: 'choice',
    prompt: 'Hver er spennan miðað við E°cell, sem er {1,10 V}?',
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
        why: 'Hvor jónin er myndefni og stendur því ofan við brotastrikið í Q?',
      },
      {
        id: 'jafnt',
        text: 'Jafnt og {1,10 V}, því málmarnir eru þeir sömu',
        why: 'Málmarnir ráða E°cell. Hún á við þegar styrkur beggja jóna er {1 M}.',
      },
    ],
  },
  inVersions(
    'reikna-zn-cu',
    [
      { same: true, zn: '0,10', cu: '1,0', q: 0.1, qText: '0,10', log: '−1' },
      { same: false, zn: '0,010', cu: '1,0', q: 0.01, qText: '0,010', log: '−2' },
      { same: false, zn: '1,0', cu: '0,010', q: 100, qText: '100', log: '2' },
    ],
    ({ same, zn, cu, q, qText, log }) => {
      const standard = ecell2(ZN_CU);
      const answer = nernst(standard, 2, q);
      return {
        prompt: same ? 'Reiknaðu spennu sama kers.' : 'Reiknaðu spennu kersins.',
        given: `${same ? '' : 'Zn + Cu²⁺ → Zn²⁺ + Cu\n'}[Zn²⁺] er {${zn} M}, [Cu²⁺] er {${cu} M} og E°cell er {1,10 V}.`,
        hint: `Hver er log Q þegar Q er ${qText}?`,
        tolerance: 0.01,
        fields: [{ label: 'E', unit: 'V', answer, digits: 2 }],
        slip: ([typed]) => {
          if (near(typed, nernst(standard, 2, 1 / q)))
            return q < 1
              ? 'Hér lækkar spennan. Hvort er log Q jákvæður eða neikvæður þegar Q er minni en 1?'
              : 'Hér hækkar spennan. Hvor jónin er myndefni og stendur því ofan við strikið í Q?';
          if (near(typed, nernst(standard, 1, q)))
            return 'Hér vantar n. Hve margar rafeindir flytjast?';
          return 'Finndu fyrst Q og log Q og settu svo inn í Nernst-jöfnuna.';
        },
        worked: `Q er ${qText} og log Q er ${log}: {1,10 ${q < 1 ? '+' : '−'} 0,0592 / 2${q === 0.1 ? '' : ' · 2'} = ${reads(answer)}}.`,
      };
    }
  ),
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
  inVersions(
    'reikna-zn-ag',
    [
      { anode: 'Zn', ag: 0.01, agText: '0,010', power: '⁴', log: 4 },
      { anode: 'Ni', ag: 0.1, agText: '0,10', power: '²', log: 2 },
      { anode: 'Pb', ag: 0.001, agText: '0,0010', power: '⁶', log: 6 },
    ],
    ({ anode, ag, agText, power, log }: { anode: HalfId } & Record<string, string | number>) => {
      const standard = ecell2({ anode, cathode: 'Ag' });
      const q = 10 ** Number(log);
      const answer = nernst(standard, 2, q);
      return {
        prompt: 'Hver er spenna kersins?',
        given: `${anode} + 2Ag⁺ → ${anode}²⁺ + 2Ag\n[${anode}²⁺] er {1,0 M}, [Ag⁺] er {${agText} M} og E°cell er {${reads(standard)}}.`,
        hint: 'Reiknaðu Q fyrst. Gættu að veldinu.',
        tolerance: 0.01,
        fields: [{ label: 'E', unit: 'V', answer, digits: 2 }],
        slip: ([typed]) => {
          if (near(typed, nernst(standard, 2, 1 / Number(ag))))
            return 'Hér er [Ag⁺] ekki í öðru veldi. Hver er stuðull silfurs í jöfnunni?';
          if (near(typed, nernst(standard, 1, q)))
            return 'Hér vantar n. Hve margar rafeindir flytjast?';
          if (typed > standard)
            return 'Hér hækkar spennan. Lítið er af hvarfefninu Ag⁺. Er Q þá stærri eða minni en 1?';
          return 'Finndu fyrst Q og log Q og settu svo inn í Nernst-jöfnuna.';
        },
        worked: `Q er {1,0 / ${agText}² = 10${power}} og log Q er ${log}: {${printDecimal(standard, 2)} − 0,0592 / 2 · ${log} = ${reads(answer)}}.`,
      };
    }
  ),
  {
    id: 'styrksker',
    kind: 'choice',
    prompt: 'Hvort hálfkerið er anóða?',
    given: 'Bæði raftroðin eru úr nikkeli.',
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
        text: 'Það sterkara, því þar er meira af Ni²⁺',
        why: 'Við anóðuna fjölgar jónunum. Jafnast þá styrkurinn eða eykst munurinn?',
      },
      {
        id: 'thynnra-faekkar',
        text: 'Það þynnra, því þar þarf Ni²⁺ að fækka',
        why: 'Hálfkerið er rétt valið, en hvað verður um styrkinn ef jónum fækkar þar enn meira?',
      },
      {
        id: 'hvorugt',
        text: 'Hvorugt, því málmurinn er sá sami',
        why: 'E°cell er núll, en styrkurinn er ekki sá sami. Hvað er Q þá?',
      },
    ],
  },
  inVersions(
    'styrksker-spenna',
    [
      { metal: 'Ni', ion: 'Ni²⁺', n: 2, thin: '0,0010', log: 3 },
      { metal: 'Cu', ion: 'Cu²⁺', n: 2, thin: '0,010', log: 2 },
      { metal: 'Ag', ion: 'Ag⁺', n: 1, thin: '0,010', log: 2 },
    ],
    ({ metal, ion, n, thin, log }) => {
      const answer = nernst(0, n, 10 ** -log);
      return {
        prompt: 'Hver er spenna þessa styrkskers?',
        given: `${metal} | ${ion} {(${thin} M)} || ${ion} {(1,0 M)} | ${metal}`,
        hint: 'Hver er E°cell þegar bæði raftroðin eru úr sama málmi?',
        tolerance: 0.002,
        fields: [{ label: 'E', unit: 'V', answer, signed: true, digits: 3 }],
        slip: ([typed]) => {
          if (near(typed, -answer, 0.002))
            return 'Talan er rétt en formerkið ekki. Hvor styrkurinn er ofan við strikið í Q?';
          if (n === 2 && near(typed, 2 * answer, 0.002))
            return 'Hér vantar n. Hve margar rafeindir flytjast?';
          if (n === 1 && near(typed, answer / 2, 0.002))
            return `Hér er deilt með tveimur. Hve margar rafeindir missir hvert atóm þegar ${ion} myndast?`;
          return 'E°cell er núll, svo aðeins síðari liður Nernst-jöfnunnar er eftir.';
        },
        worked: `Q er ${thin} og log Q er −${log}: {0 + 0,0592${n === 2 ? ' / 2' : ''} · ${log} = ${reads(answer, 3)}}.`,
      };
    }
  ),
  inVersions(
    'ph',
    [
      { reading: 0.52, gap: '0,18', log: '−6,08', power: '6,08' },
      { reading: 0.46, gap: '0,12', log: '−4,05', power: '4,05' },
      { reading: 0.6, gap: '0,26', log: '−8,78', power: '8,78' },
    ],
    ({ reading, gap, log, power }) => {
      const answer = (reading - E('Cu2+/Cu')) / NERNST_SLOPE;
      return {
        prompt: 'Hvert er pH í hálfkerinu með vetnisraftroðinu?',
        given: `H₂ + Cu²⁺ → 2H⁺ + Cu\nSpennan er {${reads(reading)}} en E°cell er {0,34 V}. Þrýstingur H₂ er {1 atm} og [Cu²⁺] er {1,0 M}.`,
        hint: 'Skrifaðu Q fyrir hvarfið og gættu að stuðlunum.',
        tolerance: 0.1,
        fields: [{ label: 'pH', answer, digits: 2 }],
        slip: ([typed]) => {
          if (near(typed, 2 * answer, 0.1)) return 'Þetta er −log Q. H⁺ er í öðru veldi í Q.';
          if (near(typed, answer / 2, 0.1)) return 'Hér er deilt einu sinni of oft með tveimur.';
          if (typed < 0)
            return 'Talan er neikvæð af því að þetta er log [H⁺]. Hvernig er pH skilgreint?';
          return 'Finndu fyrst log Q út frá muninum á E og E°cell.';
        },
        worked: `{Log Q = −2 · ${gap} / 0,0592 = ${log}}. H⁺ er í öðru veldi, svo pH er {${power} / 2 = ${printDecimal(answer, 2)}}. Þannig vinnur pH-mælir.`,
      };
    }
  ),
  inVersions(
    'cu-styrkur',
    [
      { reading: 1.01, gap: '0,09', log: '3,04', q: '1100' },
      { reading: 1.04, gap: '0,06', log: '2,03', q: '110' },
      { reading: 0.98, gap: '0,12', log: '4,05', q: '11 000' },
    ],
    ({ reading, gap, log, q }) => {
      const left = Math.pow(10, ((reading - ecell2(ZN_CU)) * 2) / NERNST_SLOPE);
      return {
        prompt: 'Hver er styrkur Cu²⁺?',
        given: `Zn + Cu²⁺ → Zn²⁺ + Cu\nSpennan er {${reads(reading)}} en E°cell er {1,10 V}. [Zn²⁺] er {1,0 M}.`,
        hint: 'Hvort er Cu²⁺ hvarfefni eða myndefni? Skrifaðu Q.',
        tolerance: 0,
        fields: [
          { label: '[Cu²⁺]', unit: 'M', answer: left, percent: 15, scientific: true, digits: 2 },
        ],
        slip: ([typed]) => {
          if (near(typed, 1 / left, 0.15 / left)) return 'Þetta er Q. Hvar er [Cu²⁺] í Q?';
          if (typed > 1)
            return 'Spennan er lægri en E°cell. Er þá meira eða minna en {1 M} af hvarfefninu?';
          if (near(typed, Math.sqrt(left), 0.15 * Math.sqrt(left)))
            return 'Hér vantar n. Hve margar rafeindir flytjast?';
          return 'Finndu fyrst log Q út frá muninum á E og E°cell.';
        },
        worked: `{Log Q = 2 · ${gap} / 0,0592 = ${log}}, svo Q er ${q} og [Cu²⁺] er {${formatScientific(left)} M}.`,
      };
    }
  ),
  inVersions(
    'tomt',
    [
      { anode: 'Zn', cathode: 'Cu' },
      { anode: 'Ni', cathode: 'Cu' },
      { anode: 'Zn', cathode: 'Ni' },
    ],
    (halves: TwoHalves) => {
      const { anode, cathode } = halves;
      const standard = ecell2(halves);
      const answer = (2 * standard) / NERNST_SLOPE;
      return {
        prompt: 'Hver er log Q þegar mælirinn sýnir {0 V}?',
        given: `${anode} + ${cathode}²⁺ → ${anode}²⁺ + ${cathode}\nE°cell er {${reads(standard)}}.`,
        hint: 'Hvaða stærð í Nernst-jöfnunni er þá núll?',
        tolerance: 0.3,
        fields: [{ label: 'log Q', answer, digits: 1, signed: true }],
        slip: ([typed]) =>
          near(typed, answer / 2, 0.3)
            ? 'Hér vantar n. Hve margar rafeindir flytjast?'
            : near(typed, -answer, 0.3)
              ? 'Talan er rétt en formerkið ekki. Er þá meira af myndefni eða hvarfefni?'
              : 'Þá eru liðirnir tveir í Nernst-jöfnunni jafnstórir.',
        worked: `{Log Q = 2 · ${printDecimal(standard, 2)} / 0,0592 = ${printDecimal(answer, 1)}}. Þá er hvarfið í jafnvægi og þessi Q er jafnvægisfastinn K.`,
      };
    }
  ),
];
