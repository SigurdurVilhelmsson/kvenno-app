import {
  type PaperSlot,
  type PaperTask,
  toDecimals,
  toFigures,
} from '@shared/components/PaperTasks';
import { FORMATION_ENTHALPY, STANDARD_ENTROPY } from '@shared/data/thermo';
import { formatScientific } from '@shared/utils';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`). Every ΔfH° and S° is the
 * book's own (`@shared/data/thermo`) and each step is worked out from the numbers printed before
 * it. Never take a task or a number from a class test, which is confidential.
 */
const minus = (text: string) => text.replace('-', '−');
const signed = (value: number, decimals: number) => minus(toDecimals(value, decimals).text);
/** In a sum: `(−45,9)` for a negative number. */
const term = (value: number, decimals: number) =>
  value < 0 ? `(${signed(value, decimals)})` : signed(value, decimals);

type Species = readonly [coefficient: number, formula: string, phase: 'g' | 'l' | 's'];

// ------------------------------------------- 1. from the table to a temperature

const tableTask = (
  id: string,
  p: { left: readonly Species[]; right: readonly Species[]; what: string }
): PaperTask => {
  const key = ([, formula, phase]: Species) => `${formula}(${phase})`;
  const side = (species: readonly Species[]) =>
    species.map((one) => `${one[0] === 1 ? '' : one[0]}${key(one)}`).join(' + ');
  const sum = (species: readonly Species[], of: Record<string, number>) =>
    species.reduce((total, one) => total + one[0] * of[key(one)], 0);
  const written = (species: readonly Species[], of: Record<string, number>, decimals: number) =>
    species
      .map((one) => `${one[0] === 1 ? '' : `${one[0]} · `}${term(of[key(one)], decimals)}`)
      .join(' + ');
  const dh = toDecimals(sum(p.right, FORMATION_ENTHALPY) - sum(p.left, FORMATION_ENTHALPY), 1);
  const ds = toDecimals(sum(p.right, STANDARD_ENTROPY) - sum(p.left, STANDARD_ENTROPY), 1);
  const dskj = toDecimals(ds.value / 1000, 4);
  const dg = toDecimals(dh.value - 298 * dskj.value, 1);
  const turn = toFigures(dh.value / dskj.value);
  const species = [...p.left, ...p.right];
  const warm = ds.value > 0;
  return {
    id,
    heading: 'Við hvaða hita snýst hvarfið við?',
    task: [
      `{${side(p.left)} ⇌ ${side(p.right)}}`,
      `ΔfH° í kJ/mól og S° í J/(mól·K): ${species
        .map(
          (one) =>
            `{${key(one)} ${signed(FORMATION_ENTHALPY[key(one)], 1)} og ${signed(STANDARD_ENTROPY[key(one)], 1)}}`
        )
        .join(', ')}.`,
    ],
    parts: [
      'Reiknaðu ΔH° og ΔS°.',
      'Reiknaðu ΔG° við 298 K. Er hvarfið sjálfgengt við staðalaðstæður?',
      'Við hvaða hita er ΔG° = 0? Gerðu ráð fyrir að ΔH° og ΔS° breytist ekki með hita.',
      'Er hvarfið sjálfgengt ofan við þann hita eða neðan við hann? Útskýrðu með formerkjunum.',
    ],
    solution: [
      `a) {ΔH° = [${written(p.right, FORMATION_ENTHALPY, 1)}]} {− [${written(p.left, FORMATION_ENTHALPY, 1)}]} {= ${signed(dh.value, 1)} kJ}`,
      `{ΔS° = [${written(p.right, STANDARD_ENTROPY, 1)}]} {− [${written(p.left, STANDARD_ENTROPY, 1)}]} {= ${signed(ds.value, 1)} J/K} {= ${signed(dskj.value, 4)} kJ/K}`,
      `b) {ΔG° = ΔH° − TΔS°} {= ${signed(dh.value, 1)} kJ} {− 298 K · ${term(dskj.value, 4)} kJ/K} {= ${signed(dg.value, 1)} kJ}. ${dg.value < 0 ? 'ΔG° er neikvætt, svo hvarfið er sjálfgengt.' : 'ΔG° er jákvætt, svo hvarfið er ekki sjálfgengt.'}`,
      `c) {T = ΔH° / ΔS°} {= ${term(dh.value, 1)} kJ / ${term(dskj.value, 4)} kJ/K} {= ${turn.text} K}`,
      warm
        ? 'd) Ofan við hann. ΔH° og ΔS° eru bæði jákvæð. ΔH° vinnur á móti hvarfinu en −TΔS° með því, og sá liður stækkar þegar hitinn hækkar.'
        : 'd) Neðan við hann. ΔH° og ΔS° eru bæði neikvæð. ΔH° vinnur með hvarfinu en −TΔS° á móti því, og sá liður stækkar þegar hitinn hækkar.',
    ],
    checks: [
      { id: 'studlar', text: 'Stuðlarnir eru með í báðum summunum.' },
      { id: 'rod', text: 'Ég dró hvarfefnin frá myndefnunum.' },
      { id: 'kj', text: 'Ég breytti ΔS° úr J í kJ áður en ég notaði það með ΔH°.' },
      { id: 'mat', text: p.what },
      { id: 'formerki', text: 'Ég rökstuddi d) með formerkjum ΔH° og ΔS°.' },
    ],
  };
};
const TABLE: readonly PaperTask[] = [
  tableTask('tafla-nh3', {
    left: [
      [1, 'N₂', 'g'],
      [3, 'H₂', 'g'],
    ],
    right: [[2, 'NH₃', 'g']],
    what: 'Ég gáði hvort formerki ΔS° passar við fjölda móla af gasi: fjögur verða að tveimur.',
  }),
  tableTask('tafla-n2o4', {
    left: [[1, 'N₂O₄', 'g']],
    right: [[2, 'NO₂', 'g']],
    what: 'Ég gáði hvort formerki ΔS° passar við fjölda móla af gasi: eitt verður að tveimur.',
  }),
];

// -------------------------------------------------------------- 2. ΔG° and K

const constantTask = (id: string, p: { dg: number; factor: number; of: string }): PaperTask => {
  const dg = toDecimals(p.dg, 1);
  const rt = toDecimals(0.008314 * 298, 3);
  const power = toDecimals(-dg.value / rt.value, 2);
  const k = {
    value: Number(Math.exp(power.value).toExponential(1)),
    text:
      power.value > 0
        ? toFigures(Math.exp(power.value), 2).text
        : formatScientific(Math.exp(power.value), 2),
  };
  const q = formatScientific(p.factor, 1);
  const log = toDecimals(Math.log(p.factor), 2);
  const now = toDecimals(dg.value + toDecimals(rt.value * log.value, 1).value, 1);
  const shift = toDecimals(rt.value * log.value, 1);
  return {
    id,
    heading: 'Hvað segir ΔG° um jafnvægið?',
    task: [
      `Fyrir ${p.of} er {ΔG° = ${signed(dg.value, 1)} kJ/mól} við 298 K. {R = 8,314 J/(mól·K)}.`,
    ],
    parts: [
      'Reiknaðu K við 298 K.',
      'Hvort er meira af hvarfefnum eða myndefnum við jafnvægi?',
      `Í blöndu er {Q = ${q}}. Reiknaðu ΔG og segðu í hvora átt hvarfið er sjálfgengt.`,
      'Hvers vegna þýðir jákvætt ΔG° ekki að ekkert myndist af myndefnum?',
    ],
    solution: [
      `a) {RT = 0,008314 kJ/(mól·K) · 298 K} {= ${rt.text} kJ/mól}`,
      `{ln K = −ΔG° / RT = ${power.value < 0 ? '−' : ''}${toDecimals(Math.abs(dg.value), 1).text} / ${rt.text}} {= ${signed(power.value, 2)}} og K er e í veldinu {${signed(power.value, 2)}}, sem er {${k.text}}`,
      `b) Meira af ${k.value > 1 ? 'myndefnum, því K er hærra en 1' : 'hvarfefnum, því K er lægra en 1'}.`,
      `c) {ΔG = ΔG° + RT ln Q}. {RT ln Q = ${rt.text} · ${term(log.value, 2)}} {= ${signed(shift.value, 1)} kJ/mól}, svo {ΔG = ${term(dg.value, 1)} + ${term(shift.value, 1)}} {= ${signed(now.value, 1)} kJ/mól}. Hvarfið er sjálfgengt til ${now.value < 0 ? 'hægri, því ΔG < 0' : 'vinstri, því ΔG > 0'}.`,
      'd) ΔG° á við þegar allur styrkur er 1 M og allur þrýstingur 1 atm. Ef lítið eða ekkert er af myndefnum er Q lágt og ΔG neikvætt, svo eitthvað myndast alltaf, þar til Q = K.',
    ],
    checks: [
      { id: 'kj', text: 'R og ΔG° eru í sömu einingu, bæði með kJ eða bæði með J.' },
      {
        id: 'formerki',
        text: 'Ég gáði hvort K er lægra en 1 þegar ΔG° er jákvætt og hærra þegar það er neikvætt.',
      },
      { id: 'ln', text: 'Ég notaði ln en ekki log.' },
      { id: 'munur', text: 'Ég greindi á milli ΔG° og ΔG.' },
    ],
  };
};
const CONSTANT: readonly PaperTask[] = [
  constantTask('fasti-plus', { dg: 12.4, factor: 1e-4, of: 'hvarfið {A ⇌ B}' }),
  constantTask('fasti-minus', { dg: -9.6, factor: 1e3, of: 'hvarfið {C ⇌ D}' }),
];

// ------------------------------------------------- 3. cold, and still by itself

const COLD: PaperTask = {
  id: 'kaldur-poki',
  heading: 'Kælipoki sem kólnar af sjálfu sér',
  task: [
    '{NH₄NO₃(s) → NH₄⁺(aq) + NO₃⁻(aq)}',
    'Í kælipoka fyrir meiðsli er fast ammóníumnítrat og vatn hvort í sínu hólfi. Þegar pokinn er kreistur blandast efnin, saltið leysist upp og pokinn verður ískaldur.',
  ],
  parts: [
    'Hvert er formerki ΔH? Hvernig sést það?',
    'Hvert er formerki ΔS? Rökstyddu.',
    'Hvert er formerki ΔG? Hvernig sést það?',
    'Nemandi segir: „Hvarf sem þarf varma getur ekki verið sjálfgengt.“ Hvað svarar þú?',
  ],
  solution: [
    'a) ΔH > 0. Pokinn kólnar, svo hvarfið tekur varma úr umhverfinu.',
    'b) ΔS > 0. Jónir sem sátu fastar í kristalli dreifast um alla lausnina, svo þær geta raðast á miklu fleiri vegu.',
    'c) ΔG < 0. Saltið leysist upp af sjálfu sér um leið og efnin blandast.',
    'd) Það er ΔG sem ræður en ekki ΔH eitt. {ΔG = ΔH − TΔS}. Hér er TΔS stærra en ΔH, svo ΔG er neikvætt þótt varma þurfi.',
  ],
  checks: [
    { id: 'varmi', text: 'Ég skrifaði hvaðan varminn kemur þegar pokinn kólnar.' },
    { id: 'oreida', text: 'Rökin fyrir ΔS nefna jónirnar í kristalli og í lausn.' },
    { id: 'jafna', text: 'Ég notaði ΔG = ΔH − TΔS í svarinu til nemandans.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [TABLE, CONSTANT, COLD];
