import { type PaperSlot, type PaperTask, toFigures } from '@shared/components/PaperTasks';
import { formatDecimal, formatScientific } from '@shared/utils';

import { electronsPerIon, type Metal, molarMass } from '../engine/rafgreining';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`): a cell with a molten salt
 * drawn, the mass a current gives, and the time a mass takes.
 * The numbers are this game's own, and each step is worked out from the numbers printed before it.
 * Never take a task or a number from a class test, which is confidential.
 */

const F = 96485;
/** `9000` and `12 600`. */
const spaced = (n: number): string =>
  n < 10000 ? String(n) : String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
const MANY = { 1: 'eina rafeind', 2: 'tvær rafeindir', 3: 'þrjár rafeindir' } as Record<
  number,
  string
>;

// ------------------------------------------------- 1. a molten salt

export const BRADID: PaperTask = {
  id: 'bradid',
  heading: 'Teiknaðu rafker',
  task: ['Bráðið kalsíumklóríð, CaCl₂, er rafgreint með tveimur kolefnisstöngum.'],
  parts: [
    'Teiknaðu kerið. Merktu anóðu, katóðu, skautin + og − á aflgjafanum og í hvaða átt jónirnar fara.',
    'Skrifaðu hálfhvarfið við hvort raftroð og heildarhvarfið.',
    'Ef saltið er leyst í vatni í stað þess að bræða það myndast vetni við katóðuna en ekki kalsíum. Hvers vegna?',
  ],
  solution: [
    'a) Ca²⁺ fer að neikvæða raftroðinu og tekur þar við rafeindum. Þar er afoxun, svo það er katóða. Cl⁻ fer að jákvæða raftroðinu og gefur þar rafeindir. Þar er oxun, svo það er anóða. Teikningin er hér fyrir ofan.',
    'b) Katóða: {Ca²⁺ + 2e⁻ → Ca}',
    'Anóða: {2Cl⁻ → Cl₂ + 2e⁻}',
    'Heildarhvarf: {Ca²⁺ + 2Cl⁻ →} {Ca + Cl₂}',
    'c) Í lausninni er líka vatn. Það hefur miklu hærra E° en Ca²⁺ og tekur því við rafeindunum á undan. Þá myndast vetni: {2H₂O + 2e⁻ →} {H₂ + 2OH⁻}. Í bráðnu salti er ekkert vatn, svo Ca²⁺ er eina jónin sem getur tekið við rafeindum.',
  ],
  checks: [
    { id: 'skaut', text: 'Katóðan mín er tengd við − á aflgjafanum og anóðan við +.' },
    {
      id: 'jonir',
      text: 'Ég teiknaði jákvæðu jónirnar á leið að katóðunni og þær neikvæðu að anóðunni.',
    },
    { id: 'halfhvorf', text: 'Afoxunin er við katóðuna og oxunin við anóðuna.' },
    { id: 'stillt', text: 'Jafnmargar rafeindir eru í báðum hálfhvörfunum.' },
    { id: 'vatn', text: 'Í c-lið bar ég saman E° vatns og E° kalsíumjónarinnar.' },
  ],
};

// ------------------------------------------------- 2. the mass a current gives

interface Plating {
  id: string;
  metal: Metal;
  ion: string;
  /** What is done, in a whole sentence up to the current. */
  scene: string;
}

function massTask({
  id,
  metal,
  ion,
  scene,
  amps,
  minutes,
}: Plating & { amps: number; minutes: number }): PaperTask {
  const n = electronsPerIon(metal);
  const seconds = minutes * 60;
  const q = Math.round(amps * seconds);
  const electrons = toFigures(q / F);
  const moles = toFigures(electrons.value / n);
  const grams = toFigures(moles.value * molarMass(metal));
  const current = formatDecimal(amps, 2);
  return {
    id,
    heading: 'Frá straumi til massa',
    task: [
      `${scene} Straumurinn er {${current} A} og rennur í ${minutes} mínútur. {F = 96 485 C/mól}.`,
    ],
    parts: [
      'Skrifaðu hálfhvarfið við katóðuna.',
      'Hve mörg mól af rafeindum fara um kerið?',
      'Hve mörg grömm af málminum setjast á hlutinn?',
      'Hvað verður massinn mikill ef straumurinn er tvöfaldaður en tíminn er sá sami? Rökstyddu án þess að reikna allt aftur.',
    ],
    solution: [
      `a) {${ion} + ${n === 1 ? '' : n}e⁻ → ${metal}}`,
      `b) Tíminn er {${minutes} · 60 = ${spaced(seconds)} s} og hleðslan {Q = I · t}: {${current} · ${spaced(seconds)} = ${spaced(q)} C}.`,
      `Mól rafeinda: {${spaced(q)} / 96 485 = ${electrons.text} mól}`,
      `c) Hver ${ion} tekur við ${n === 1 ? 'einni rafeind, svo mólin af málmi eru jafnmörg' : `${n === 2 ? 'tveimur' : 'þremur'} rafeindum: {${electrons.text} / ${n} = ${moles.text} mól}`}.`,
      `{${moles.text} · ${formatDecimal(molarMass(metal), 2)} = ${grams.text} g}`,
      `d) Hann tvöfaldast og verður {2 · ${grams.text} = ${formatDecimal(2 * grams.value, grams.text.split(',')[1]?.length ?? 0)} g}. Á sama tíma fara þá tvöfalt fleiri rafeindir um kerið og tvöfalt fleiri jónir afoxast.`,
    ],
    checks: [
      { id: 'halfhvarf', text: 'Hálfhvarfið mitt sýnir hve margar rafeindir hver jón þarf.' },
      { id: 'sek', text: 'Ég breytti mínútum í sekúndur.' },
      { id: 'faraday', text: 'Ég deildi í hleðsluna með F til að fá mól rafeinda.' },
      { id: 'hlutfall', text: 'Ég notaði hleðslu jónarinnar til að finna mól af málmi.' },
      { id: 'rok', text: 'Í d-lið rökstuddi ég svarið með fjölda rafeinda.' },
    ],
  };
}

// ------------------------------------------------- 3. the time a mass takes

function timeTask({
  id,
  metal,
  ion,
  scene,
  amps,
  grams,
}: Plating & { amps: number; grams: number }): PaperTask {
  const n = electronsPerIon(metal);
  const moles = toFigures(grams / molarMass(metal));
  const electrons = toFigures(moles.value * n);
  const q = Number((electrons.value * F).toPrecision(3));
  const seconds = Number((q / amps).toPrecision(3));
  const minutes = toFigures(seconds / 60);
  const current = formatDecimal(amps, 2);
  const mass = formatDecimal(grams, 2);
  return {
    id,
    heading: 'Hve lengi þarf straumurinn að renna?',
    task: [
      `${scene} Straumurinn er {${current} A} og {${mass} g} af málminum eiga að setjast á hlutinn. {F = 96 485 C/mól}.`,
    ],
    parts: [
      'Hve margar rafeindir þarf hvert atóm? Skrifaðu hálfhvarfið.',
      'Hve mikil hleðsla þarf að fara um kerið?',
      'Hve margar mínútur tekur þetta?',
    ],
    solution: [
      `a) ${ion} þarf ${MANY[n]}: {${ion} + ${n === 1 ? '' : n}e⁻ → ${metal}}`,
      `b) Mól af málmi: {${mass} / ${formatDecimal(molarMass(metal), 2)} = ${moles.text} mól}`,
      n === 1
        ? `Mól rafeinda eru jafnmörg, {${electrons.text} mól}.`
        : `Mól rafeinda: {${n} · ${moles.text} = ${electrons.text} mól}`,
      `Hleðsla: {${electrons.text} · 96 485 = ${formatScientific(q, 3)} C}`,
      `c) {t = Q / I}: {${formatScientific(q, 3)} / ${current} = ${formatScientific(seconds, 3)} s}`,
      `{${formatScientific(seconds, 3)} / 60 = ${minutes.text}} mínútur`,
    ],
    checks: [
      { id: 'mol', text: 'Ég byrjaði á að breyta grömmum í mól.' },
      { id: 'rafeindir', text: 'Ég margfaldaði mól af málmi með fjölda rafeinda á hverja jón.' },
      { id: 'hledsla', text: 'Ég margfaldaði mól rafeinda með F.' },
      { id: 'timi', text: 'Ég deildi í hleðsluna með straumnum.' },
      { id: 'einingar', text: 'Einingarnar sjást í hverju skrefi.' },
    ],
  };
}

const NICKEL = 'Hringur er nikkelhúðaður í lausn með Ni²⁺.';
const COPPER = 'Lykill er koparhúðaður í lausn með Cu²⁺.';
const CHROME = 'Bjalla er krómhúðuð í lausn með Cr³⁺.';
const SILVER = 'Gaffall er silfurhúðaður í lausn með Ag⁺.';
const GOLD = 'Hálsmen er gullhúðað í lausn með Au³⁺.';

export const PAPER_TASKS: readonly PaperSlot[] = [
  BRADID,
  [
    massTask({ id: 'massi', metal: 'Ni', ion: 'Ni²⁺', scene: NICKEL, amps: 1.25, minutes: 48 }),
    massTask({ id: 'massi-2', metal: 'Cr', ion: 'Cr³⁺', scene: CHROME, amps: 3.5, minutes: 75 }),
    massTask({ id: 'massi-3', metal: 'Cu', ion: 'Cu²⁺', scene: COPPER, amps: 0.85, minutes: 130 }),
  ],
  [
    timeTask({ id: 'timi', metal: 'Au', ion: 'Au³⁺', scene: GOLD, amps: 0.35, grams: 0.28 }),
    timeTask({ id: 'timi-2', metal: 'Ag', ion: 'Ag⁺', scene: SILVER, amps: 0.6, grams: 1.9 }),
    timeTask({ id: 'timi-3', metal: 'Cu', ion: 'Cu²⁺', scene: COPPER, amps: 1.4, grams: 2.35 }),
  ],
];
