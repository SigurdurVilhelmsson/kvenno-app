import { type PaperSlot, type PaperTask, toDecimals } from '@shared/components/PaperTasks';
import { longName, neutrons, nuclide, written } from '@shared/engine/nuclei';
import { formatDecimal, formatScientific } from '@shared/utils';

import { AVOGADRO, C, ELECTRON, KG, NEUTRON, PROTON } from '../engine/orka';
import { ATOM_MASS, type NuclideId } from './masses';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`): the binding energy of a
 * nucleus from its mass, the energy of a reaction, and the curve drawn and explained.
 * The numbers are this game's own, and each step is worked out from the numbers printed before it.
 * Never take a task or a number from a class test, which is confidential.
 */

const figures = (value: number, n = 4): { value: number; text: string } => {
  const kept = Number(value.toPrecision(n));
  return { value: kept, text: formatScientific(kept, n) };
};
const amu = (value: number, decimals = 5) => toDecimals(value, decimals);
const CONSTANTS = '{1 amu = 1,6605 × 10⁻²⁷ kg}, {c = 2,998 × 10⁸ m/s}';

/** From a loss in amu to joules, each step from the one printed before it. */
function energyLines(lost: { value: number; text: string }) {
  const kg = figures(lost.value * KG);
  const joules = figures(kg.value * C * C);
  return {
    joules,
    lines: [
      `Í kg: {${lost.text} · 1,6605 × 10⁻²⁷ = ${kg.text} kg}`,
      `{E = Δm · c²}: {${kg.text} · (2,998 × 10⁸)²} {= ${joules.text} J}`,
    ],
  };
}

// ------------------------------------------------- 1. the binding energy of a nucleus

function bindingTask(id: string, of: NuclideId): PaperTask {
  const { z, a } = nuclide(of);
  const n = neutrons(of);
  const atomMass = amu(ATOM_MASS[of]);
  const nucleus = amu(atomMass.value - z * ELECTRON);
  const loose = amu(z * PROTON + n * NEUTRON);
  const lost = amu(loose.value - nucleus.value);
  const { joules, lines } = energyLines(lost);
  const each = figures(joules.value / a, 3);
  return {
    id,
    heading: 'Frá massarýrð til bindiorku',
    task: [
      `Atómmassi {${written(of)}} er {${atomMass.text} amu}.`,
      `Róteind vegur {${formatDecimal(PROTON, 6)} amu}, nifteind {${formatDecimal(NEUTRON, 6)} amu} og rafeind {${formatDecimal(ELECTRON, 6)} amu}. ${CONSTANTS}.`,
    ],
    parts: [
      'Reiknaðu massa kjarnans.',
      'Reiknaðu massarýrðina.',
      'Reiknaðu bindiorku kjarnans og bindiorku á kjarnaeind.',
      'Hvað varð um massann sem vantar?',
    ],
    solution: [
      `a) Ég dreg ${z} rafeindir frá massa atómsins: {${atomMass.text} − ${z} · ${formatDecimal(ELECTRON, 6)} = ${nucleus.text} amu}`,
      `b) Lausar eindir, ${z} róteindir og ${n} nifteindir: {${z} · ${formatDecimal(PROTON, 6)} + ${n} · ${formatDecimal(NEUTRON, 6)} = ${loose.text} amu}`,
      `Massarýrð: {${loose.text} − ${nucleus.text} = ${lost.text} amu}`,
      'c) Hún er bindiorkan þegar henni er breytt í orku.',
      ...lines,
      `Á kjarnaeind: {${joules.text} / ${a} = ${each.text} J}`,
      'd) Hann fór burt sem orka þegar kjarninn varð til. Jafnmikla orku þarf til að slíta kjarnann aftur í lausar eindir.',
    ],
    checks: [
      { id: 'rafeindir', text: 'Ég dró massa rafeindanna frá massa atómsins.' },
      { id: 'eindir', text: 'Ég taldi bæði róteindir og nifteindir í lausu eindunum.' },
      { id: 'kg', text: 'Ég breytti amu í kg áður en ég margfaldaði með c².' },
      { id: 'deilt', text: 'Ég deildi með fjölda allra kjarnaeinda, ekki bara róteinda.' },
      { id: 'rok', text: 'Í d-lið sagði ég að massinn fór burt sem orka.' },
    ],
  };
}

// ------------------------------------------------- 2. the energy of a reaction

type Side = readonly (NuclideId | 'n')[];

interface Reaction {
  id: string;
  scene: string;
  before: Side;
  after: Side;
  equation: string;
  kind: string;
}

const massAt = (one: NuclideId | 'n') => amu(one === 'n' ? NEUTRON : ATOM_MASS[one], 6);
const nameOf = (one: NuclideId | 'n') => (one === 'n' ? 'nifteind' : longName(one));

function reactionTask({ id, scene, before, after, equation, kind }: Reaction): PaperTask {
  const total = (side: Side) =>
    amu(
      side.reduce((sum, one) => sum + massAt(one).value, 0),
      6
    );
  const added = (side: Side) => side.map((one) => massAt(one).text).join(' + ');
  const [left, right] = [total(before), total(after)];
  const lost = amu(left.value - right.value, 6);
  const { joules, lines } = energyLines(lost);
  const perMole = figures(joules.value * AVOGADRO);
  const inKilo = figures(perMole.value / 1000, 3);
  const given = [...new Set([...before, ...after])];
  return {
    id,
    heading: 'Orka úr kjarnahvarfi',
    task: [
      `${scene} {${equation}}`,
      `Massar í amu: ${given.map((one) => `{${nameOf(one)} ${massAt(one).text}}`).join('; ')}.`,
      `${CONSTANTS}, {Nₐ = 6,022 × 10²³}.`,
    ],
    parts: [
      'Er þetta klofnun eða samruni? Hvernig sérðu það?',
      'Hve mikill massi hverfur í hvarfinu?',
      'Hve mikil orka losnar í einu hvarfi?',
      'Hve mörg kJ losna þegar eitt mól af hvarfinu gengur? Berðu það saman við bruna á einu móli af metani, sem gefur um {890 kJ}.',
    ],
    solution: [
      `a) ${kind}`,
      `b) Fyrir hvarf: {${added(before)}} {= ${left.text} amu}`,
      `Eftir hvarf: {${added(after)}} {= ${right.text} amu}`,
      `Munurinn: {${left.text} − ${right.text} = ${lost.text} amu}`,
      'Tölurnar eru massar heilla atóma, en rafeindirnar eru jafnmargar fyrir og eftir hvarf og styttast því út.',
      `c) ${lines[0]}`,
      lines[1],
      `d) {${joules.text} · 6,022 × 10²³ = ${perMole.text} J}, eða {${inKilo.text} kJ}`,
      `Það er um {${formatScientific(inKilo.value / 890, 1)}} sinnum meira en úr metaninu.`,
    ],
    checks: [
      { id: 'heiti', text: 'Ég rökstuddi hvort hvarfið er klofnun eða samruni.' },
      { id: 'badar', text: 'Ég lagði saman massann báðum megin við örina.' },
      { id: 'kg', text: 'Ég breytti amu í kg áður en ég margfaldaði með c².' },
      { id: 'mol', text: 'Ég margfaldaði með tölu Avogadros til að fá orku á mól.' },
      { id: 'metan', text: 'Ég bar svarið saman við metanið.' },
    ],
  };
}

const MERGED =
  'Samruni. Tveir léttir kjarnar renna saman og annar nýju kjarnanna er þyngri en hvor þeirra um sig.';

const HVARF = reactionTask({
  id: 'hvarf',
  scene: 'Tveir kjarnar af tvívetni rekast saman við mjög háan hita.',
  before: ['H-2', 'H-2'],
  after: ['He-3', 'n'],
  equation: '²₁H + ²₁H → ³₂He + ¹₀n',
  kind: MERGED,
});
const HVARF_2 = reactionTask({
  id: 'hvarf-2',
  scene: 'Kjarni af úrani-235 tekur við nifteind.',
  before: ['U-235', 'n'],
  after: ['Xe-140', 'Sr-94', 'n', 'n'],
  equation: '²³⁵₉₂U + ¹₀n → ¹⁴⁰₅₄Xe + ⁹⁴₃₈Sr + 2 ¹₀n',
  kind: 'Klofnun. Einn þungur kjarni verður að tveimur meðalþungum kjörnum og nokkrum nifteindum.',
});
const HVARF_3 = reactionTask({
  id: 'hvarf-3',
  scene: 'Kjarnar tvívetnis og helíum-3 rekast saman við mjög háan hita.',
  before: ['H-2', 'He-3'],
  after: ['He-4', 'H-1'],
  equation: '²₁H + ³₂He → ⁴₂He + ¹₁H',
  kind: MERGED,
});

// ------------------------------------------------- 3. the curve drawn and explained

export const FERILLINN: PaperTask = {
  id: 'ferillinn',
  heading: 'Teiknaðu bindiorkuferilinn',
  task: [
    'Bindiorka á kjarnaeind fer eftir massatölu kjarnans. Hæst er hún nálægt massatölunni 60.',
  ],
  parts: [
    'Teiknaðu ferilinn í grófum dráttum, með massatölu á lárétta ásnum. Merktu H-2, He-4, Fe-56 og U-235.',
    'Notaðu ferilinn til að útskýra hvers vegna orka losnar bæði þegar úran klofnar og þegar vetni rennur saman.',
    'Hvers vegna losnar ekki orka þegar járn-56 klofnar í tvennt?',
  ],
  solution: [
    'a) Ferillinn rís bratt frá H-2, er hæstur við járn og nikkel og lækkar svo hægt að úrani. He-4 er á litlum toppi fyrir ofan ferilinn. Teikningin er hér fyrir ofan.',
    'b) Orka losnar þegar kjarnaeindirnar verða fastar bundnar en áður, það er þegar farið er upp ferilinn. Þungur kjarni eins og úran er til hægri við toppinn. Þegar hann klofnar verða til tveir meðalþungir kjarnar sem eru ofar á ferlinum. Vetni er neðst til vinstri og helíum er miklu ofar.',
    'c) Járn er við toppinn. Ef það klofnar verða til léttari kjarnar sem eru neðar á ferlinum. Kjarnaeindirnar eru þá lausar bundnar en áður og til þess þarf að leggja orku.',
  ],
  checks: [
    { id: 'form', text: 'Ferillinn minn rís bratt fyrst og lækkar svo hægt.' },
    { id: 'merkt', text: 'Ég merkti kjarnana fjóra, járnið nálægt toppnum.' },
    { id: 'upp', text: 'Ég sagði að orka losnar þegar farið er upp ferilinn.' },
    { id: 'badar', text: 'Ég útskýrði bæði klofnun og samruna.' },
    { id: 'jarn', text: 'Í c-lið nefndi ég að myndefnin væru neðar á ferlinum.' },
  ],
};

/** A long sum breaks before `=` and `+`, since seven-digit masses do not fit a phone in one line. */
const fitted = (line: string) =>
  line.replace(/\{([^}]+)\}/g, (whole, inner: string) =>
    inner.length <= 32
      ? whole
      : inner
          .split(/ (?=[=+→] )/)
          .map((part) => `{${part}}`)
          .join(' ')
  );
const fit = (task: PaperTask): PaperTask => ({
  ...task,
  task: task.task.map(fitted),
  solution: task.solution.map(fitted),
});

export const PAPER_TASKS: readonly PaperSlot[] = [
  [
    fit(bindingTask('massaryrd', 'O-16')),
    fit(bindingTask('massaryrd-2', 'Mg-24')),
    fit(bindingTask('massaryrd-3', 'Ne-20')),
  ],
  [fit(HVARF), fit(HVARF_2), fit(HVARF_3)],
  FERILLINN,
];
