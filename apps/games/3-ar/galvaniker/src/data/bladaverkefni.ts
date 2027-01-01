import { type PaperSlot, type PaperTask, toDecimals } from '@shared/components/PaperTasks';
import { E } from '@shared/engine/potentials';
import { formatDecimal, formatScientific } from '@shared/utils';

import { ecell2, HALF, type HalfId, kerritun, nOf, type TwoHalves, writeOut } from '../engine/ker';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`): a cell drawn and named, its
 * voltage taken on to ΔG° and K, and why zinc guards iron where tin does not.
 * The numbers are this game's own, and each step is worked out from the numbers printed before it.
 * Never take a task or a number from a class test, which is confidential.
 */

const minus = (value: number, decimals = 2): string =>
  `${value < 0 ? '−' : ''}${formatDecimal(Math.abs(value), decimals)}`;
/** In brackets when it is subtracted and negative. */
const taken = (value: number): string => (value < 0 ? `(${minus(value)})` : minus(value));
const e0 = (id: HalfId): number => E(HALF[id].couple);
const ionOf = (id: HalfId): string => HALF[id].phases.at(-1)![0];
const times = (n: number): string => (n === 1 ? '' : String(n));

// ------------------------------------------------- 1. a cell drawn

export const CELLS = {
  teikning: { anode: 'Zn', cathode: 'Ag' },
  'teikning-2': { anode: 'Fe', cathode: 'Cu' },
  'teikning-3': { anode: 'Mg', cathode: 'Ni' },
} as const satisfies Record<string, TwoHalves>;

const CHARGE: Partial<Record<HalfId, number>> = { Zn: 2, Ag: 1, Fe: 2, Cu: 2, Mg: 2, Ni: 2, Sn: 2 };
/** Each as it stands in the sentences: nominative and dative. */
const WORD: Partial<Record<HalfId, readonly [string, string]>> = {
  Zn: ['sink', 'sinki'],
  Ag: ['silfur', 'silfri'],
  Fe: ['járn', 'járni'],
  Cu: ['kopar', 'kopar'],
  Mg: ['magnesíum', 'magnesíum'],
  Ni: ['nikkel', 'nikkeli'],
  Sn: ['tin', 'tini'],
};

function drawTask(id: keyof typeof CELLS): PaperTask {
  const halves: TwoHalves = CELLS[id];
  const { anode, cathode } = halves;
  const n = nOf(halves);
  const one = n / CHARGE[anode]!;
  const other = n / CHARGE[cathode]!;
  const volt = toDecimals(e0(cathode) - e0(anode), 2);
  const electrons = (charge: number) => `${times(charge)}e⁻`;
  return {
    id,
    heading: 'Teiknaðu galvaníker',
    task: [
      `Galvaníker er gert úr ${WORD[anode]![1]} í lausn með ${ionOf(anode)} og ${WORD[cathode]![1]} í lausn með ${ionOf(cathode)}. Styrkur beggja lausna er {1,0 M}.`,
      `{${ionOf(anode)} + ${electrons(CHARGE[anode]!)} → ${anode}}, {E° = ${minus(e0(anode))} V}`,
      `{${ionOf(cathode)} + ${electrons(CHARGE[cathode]!)} → ${cathode}}, {E° = ${minus(e0(cathode))} V}`,
    ],
    parts: [
      'Teiknaðu kerið. Merktu anóðu, katóðu, saltbrú og í hvaða átt rafeindirnar fara.',
      'Skrifaðu hálfhvarfið við hvort raftroð og heildarhvarfið.',
      'Reiknaðu spennu kersins.',
      'Skrifaðu kerið með kerritun.',
    ],
    solution: [
      `a) ${ionOf(cathode)} er með hærra E° og afoxast. Þess vegna er ${WORD[cathode]![0]} katóða og ${WORD[anode]![0]} anóða. Rafeindirnar fara eftir vírnum frá anóðunni til katóðunnar. Teikningin er hér fyrir ofan.`,
      `b) Anóða: {${anode} → ${ionOf(anode)} + ${electrons(CHARGE[anode]!)}}`,
      `Katóða: {${ionOf(cathode)} + ${electrons(CHARGE[cathode]!)} → ${cathode}}`,
      ...(other > 1
        ? [
            `Hvert atóm í anóðunni gefur ${n === 2 ? 'tvær' : n} rafeindir en hver ${ionOf(cathode)} tekur við einni. Þess vegna margfalda ég katóðuhvarfið með ${other}.`,
          ]
        : []),
      `Heildarhvarf: {${times(one)}${anode} + ${times(other)}${ionOf(cathode)} →} {${times(one)}${ionOf(anode)} + ${times(other)}${cathode}}`,
      `c) {${minus(e0(cathode))} − ${taken(e0(anode))} = ${volt.text} V}${other > 1 ? '. E° breytist ekki þótt hálfhvarfið sé margfaldað.' : ''}`,
      `d) {${writeOut(kerritun(halves))}}`,
    ],
    checks: [
      { id: 'merkt', text: 'Ég merkti anóðu, katóðu og saltbrú á teikninguna.' },
      { id: 'rafeindir', text: 'Ég teiknaði rafeindirnar í vírnum á leið frá anóðu til katóðu.' },
      { id: 'halfhvorf', text: 'Oxunin er við anóðuna og afoxunin við katóðuna.' },
      { id: 'stillt', text: 'Atóm og hleðsla eru jöfn báðum megin í heildarhvarfinu.' },
      { id: 'spenna', text: 'Ég dró E° anóðunnar frá E° katóðunnar og fékk jákvæða spennu.' },
    ],
  };
}

// ------------------------------------------------- 2. from the voltage to K

const F = 96485;

function constantTask(id: string, halves: TwoHalves): PaperTask {
  const { anode, cathode } = halves;
  const n = nOf(halves);
  const other = n / CHARGE[cathode]!;
  const volt = toDecimals(ecell2(halves), 2);
  const joules = Number((n * F * volt.value).toPrecision(3));
  const kilo = toDecimals(joules / 1000, joules >= 1e5 ? 0 : 1);
  const log = toDecimals((n * volt.value) / 0.0592, 1);
  return {
    id,
    heading: 'Frá spennu til jafnvægisfasta',
    task: [
      `{${anode}(s) + ${times(other)}${ionOf(cathode)}(aq) →} {${ionOf(anode)}(aq) + ${times(other)}${cathode}(s)}`,
      `Staðalspenna kersins er {${volt.text} V} við {25 °C} og {F = 96 485 C/mól}.`,
    ],
    parts: [
      'Hve mörg mól af rafeindum flytjast þegar hvarfið gengur einu sinni eins og það er skrifað?',
      'Reiknaðu ΔG° í kJ.',
      'Reiknaðu jafnvægisfastann K.',
      'Hvað segja formerki ΔG° og stærð K um hvarfið?',
    ],
    solution: [
      `a) {n = ${n}}. ${anode} oxast í ${ionOf(anode)} og gefur tvær rafeindir.`,
      `b) {ΔG° = −nFE°}. {${n} · 96 485 · ${volt.text} = ${formatScientific(joules, 3)}} J, svo {ΔG° = −${kilo.text} kJ}.`,
      `c) {log K = nE° / 0,0592}. {${n} · ${volt.text} / 0,0592 = ${log.text}}, svo {K = 10^${log.text}}, eða um {${formatScientific(10 ** log.value, 1)}}.`,
      'd) ΔG° er neikvætt, svo hvarfið er sjálfgengt við staðalaðstæður. K er miklu stærra en 1. Við jafnvægi er því nær eingöngu myndefni í kerinu.',
    ],
    checks: [
      { id: 'n', text: 'Ég fann n út frá hálfhvörfunum.' },
      { id: 'formerki', text: 'ΔG° er neikvætt hjá mér þegar spennan er jákvæð.' },
      { id: 'kj', text: 'Ég breytti J í kJ.' },
      { id: 'logri', text: 'Ég tók 10 í veldinu log K til að fá K.' },
      { id: 'samhengi', text: 'Í d-lið ræddi ég bæði um ΔG° og K.' },
    ],
  };
}

// ------------------------------------------------- 3. zinc guards iron, tin does not

const TAERING: PaperTask = {
  id: 'taering',
  heading: 'Rispa í húðinni',
  task: [
    'Tveir naglar úr járni eru húðaðir, annar með sinki en hinn með tini. Rispa kemur í húðina á báðum svo að skín í járnið. Naglarnir liggja úti í rigningu.',
    `E° er {${minus(e0('Zn'))} V} fyrir Zn²⁺/Zn, {${minus(e0('Fe'))} V} fyrir Fe²⁺/Fe og {${minus(e0('Sn'))} V} fyrir Sn²⁺/Sn.`,
  ],
  parts: [
    'Hvor málmurinn oxast í hvorum nagla? Rökstyddu með E°.',
    'Skrifaðu hálfhvarfið við anóðuna í hvorum nagla.',
    'Hvor naglinn ryðgar? Útskýrðu hvers vegna hinn gerir það ekki þótt járnið sé bert.',
  ],
  solution: [
    'a) Sá málmur oxast sem er með lægra E°. Í sinkhúðaða naglanum er það sinkið. Í tinhúðaða naglanum er það járnið, því E° þess er lægra en E° tins.',
    'b) Sinkhúðaði naglinn: {Zn → Zn²⁺ + 2e⁻}',
    'Tinhúðaði naglinn: {Fe → Fe²⁺ + 2e⁻}',
    'c) Tinhúðaði naglinn ryðgar. Málmarnir snertast og regnvatnið leiðir jónir, svo úr verður lítið galvaníker þar sem járnið er anóða.',
    'Í hinum naglanum er járnið katóða. Rafeindir berast til þess frá sinkinu og súrefni afoxast á yfirborði þess. Sinkið eyðist í staðinn og ver járnið á meðan eitthvað er eftir af því.',
  ],
  checks: [
    { id: 'E', text: 'Ég bar saman E° málmanna í hvorum nagla.' },
    { id: 'anoda', text: 'Ég sagði hvor málmurinn er anóða í hvorum nagla.' },
    { id: 'halfhvorf', text: 'Hálfhvörfin mín sýna oxun, með rafeindirnar hægra megin.' },
    { id: 'rafeindir', text: 'Ég útskýrði að járnið fær rafeindir frá sinkinu.' },
    { id: 'eydist', text: 'Ég nefndi að sinkið eyðist í staðinn.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [
  [drawTask('teikning'), drawTask('teikning-2'), drawTask('teikning-3')],
  [
    constantTask('fasti', { anode: 'Sn', cathode: 'Cu' }),
    constantTask('fasti-2', { anode: 'Zn', cathode: 'Fe' }),
    constantTask('fasti-3', { anode: 'Ni', cathode: 'Sn' }),
  ],
  TAERING,
];
