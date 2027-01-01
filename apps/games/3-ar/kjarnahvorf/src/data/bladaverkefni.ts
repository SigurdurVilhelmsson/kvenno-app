import { type PaperSlot, type PaperTask, toDecimals } from '@shared/components/PaperTasks';
import { STABLE } from '@shared/data/nuclides';
import { after, decayEquation, longName, neutrons, nuclide, written } from '@shared/engine/nuclei';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`): decays written as
 * equations, two isotopes on either side of the stable ones, and a series counted from its ends.
 * The numbers are this game's own, and each step is worked out from the numbers printed before it.
 * Never take a task or a number from a class test, which is confidential.
 */

// ------------------------------------------------- 1. equations

interface Three {
  id: string;
  alfa: string;
  beta: string;
  jaeind: string;
}

function equationTask({ id, alfa, beta, jaeind }: Three): PaperTask {
  const [a, b, j] = [nuclide(alfa), nuclide(beta), nuclide(jaeind)];
  return {
    id,
    heading: 'Skrifaðu kjarnahvörfin',
    task: ['Þrír geislavirkir kjarnar sundrast, hver á sinn hátt.'],
    parts: [
      `{${written(a)}} sendir frá sér alfaeind. Skrifaðu jöfnuna.`,
      `{${written(b)}} sendir frá sér betaeind. Skrifaðu jöfnuna.`,
      `{${written(j)}} sendir frá sér jáeind. Skrifaðu jöfnuna.`,
      'Hvað gerist með róteindir og nifteindir í kjarnanum í b-lið og í c-lið?',
    ],
    solution: [
      `a) {${decayEquation(a, 'alfa')}}`,
      `Massatalan lækkar um 4 og sætistalan um 2: {${a.a} − 4 = ${a.a - 4}} og {${a.z} − 2 = ${a.z - 2}}.`,
      `b) {${decayEquation(b, 'beta')}}`,
      `Massatalan breytist ekki en sætistalan hækkar um 1: {${b.z} + 1 = ${b.z + 1}}.`,
      `c) {${decayEquation(j, 'jaeind')}}`,
      `Massatalan breytist ekki en sætistalan lækkar um 1: {${j.z} − 1 = ${j.z - 1}}.`,
      'd) Í b-lið breytist nifteind í róteind og rafeind, og rafeindin þýtur út úr kjarnanum. Í c-lið breytist róteind í nifteind og jáeind.',
    ],
    checks: [
      { id: 'massatala', text: 'Summa massatalnanna er sú sama báðum megin við örina.' },
      { id: 'hledsla', text: 'Summa hleðslutalnanna niðri er sú sama báðum megin.' },
      { id: 'takn', text: 'Ég fann tákn nýja frumefnisins út frá sætistölunni.' },
      { id: 'eindir', text: 'Ég skrifaði eindina sem fer út með massatölu og hleðslu.' },
      { id: 'ord', text: 'Í d-lið sagði ég hvað breytist í hvað inni í kjarnanum.' },
    ],
  };
}

// ------------------------------------------------- 2. which way two isotopes decay

const capital = (word: string): string => word[0].toUpperCase() + word.slice(1);

interface TwoIsotopes {
  id: string;
  /** Too few neutrons, and too many. */
  light: string;
  heavy: string;
  /** `geislavirk` of natríum, `geislavirkir` of fosfór. */
  active: string;
}

function ratioTask({ id, light, heavy, active }: TwoIsotopes): PaperTask {
  const [few, many] = [nuclide(light), nuclide(heavy)];
  const share = (one: typeof few) => toDecimals(neutrons(one) / one.z, 2);
  const line = (one: typeof few) =>
    `{${one.a} − ${one.z} = ${neutrons(one)}} nifteindir og n/p er {${neutrons(one)} / ${one.z} = ${share(one).text}}`;
  // Both elements have one stable nucleus, and `STABLE` lists mass numbers.
  const [stable] = STABLE[few.z];
  return {
    id,
    heading: 'Of margar nifteindir eða of fáar?',
    task: [
      `${capital(longName(few))} og ${longName(many)} eru ${active}. Eini stöðugi kjarni frumefnisins er ${longName({ z: few.z, a: stable })}.`,
    ],
    parts: [
      'Reiknaðu fjölda nifteinda og hlutfallið n/p í báðum kjörnum.',
      'Hvor kjarninn sendir frá sér betaeind og hvor jáeind? Rökstyddu.',
      'Skrifaðu jöfnurnar. Eru nýju kjarnarnir nær belti stöðugleikans?',
    ],
    solution: [
      `a) ${capital(longName(few))}: ${line(few)}.`,
      `${capital(longName(many))}: ${line(many)}.`,
      `b) Í stöðuga kjarnanum eru {${stable} − ${few.z} = ${stable - few.z}} nifteindir. Í {${written(many)}} eru þær fleiri og n/p er of hátt. Nifteind breytist þá í róteind og kjarninn sendir frá sér betaeind.`,
      `Í {${written(few)}} eru þær færri og n/p er of lágt. Róteind breytist þá í nifteind og kjarninn sendir frá sér jáeind.`,
      `c) {${decayEquation(many, 'beta')}}`,
      `{${decayEquation(few, 'jaeind')}}`,
      `Já. Í {${written(after(many, 'beta'))}} er n/p lægra en áður, {${share(after(many, 'beta')).text}}, og í {${written(after(few, 'jaeind'))}} er það hærra en áður, {${share(after(few, 'jaeind')).text}}. Báðir kjarnarnir eru stöðugir.`,
    ],
    checks: [
      { id: 'nifteindir', text: 'Ég dró sætistöluna frá massatölunni til að fá nifteindirnar.' },
      { id: 'stodugur', text: 'Ég bar kjarnana saman við stöðuga kjarnann.' },
      { id: 'beta', text: 'Ég sagði að nifteind breytist í róteind þegar betaeind fer út.' },
      { id: 'jofnur', text: 'Massatölur og hleðslutölur stemma í báðum jöfnunum.' },
      { id: 'aftur', text: 'Ég reiknaði n/p fyrir nýju kjarnana.' },
    ],
  };
}

// ------------------------------------------------- 3. a series counted from its ends

interface Series {
  id: string;
  from: string;
  to: string;
  /** Another lead nucleus, which the series cannot reach. */
  other: string;
  /** The first nucleus after `frá`. */
  dative: string;
}

function seriesTask({ id, from, to, other, dative }: Series): PaperTask {
  const [a, b, c] = [nuclide(from), nuclide(to), nuclide(other)];
  const alfa = (a.a - b.a) / 4;
  const beta = b.z - (a.z - 2 * alfa);
  return {
    id,
    heading: 'Frá upphafi raðar til enda',
    task: [
      `{${written(a)}} sundrast skref fyrir skref þangað til {${written(b)}} er eftir. Hvert skref er annaðhvort alfa- eða betasundrun.`,
    ],
    parts: [
      'Hve margar alfaeindir fara út á leiðinni?',
      'Hve margar betaeindir fara út?',
      `Getur {${written(c)}} orðið til í röðinni frá ${dative}? Rökstyddu.`,
    ],
    solution: [
      `a) Aðeins alfasundrun breytir massatölunni og þá lækkar hún um 4. Hún lækkar í allt um {${a.a} − ${b.a} = ${a.a - b.a}}, svo alfaeindirnar eru {${a.a - b.a} / 4 = ${alfa}}.`,
      `b) Alfaeindirnar lækka sætistöluna um {${alfa} · 2 = ${2 * alfa}} og hún færi þá niður í {${a.z} − ${2 * alfa} = ${a.z - 2 * alfa}}. Sætistalan á að enda í ${b.z}. Hver betasundrun hækkar hana um 1, svo betaeindirnar eru {${b.z} − ${a.z - 2 * alfa} = ${beta}}.`,
      `c) Nei. Massatalan lækkar alltaf um 4 í einu. Munurinn á ${a.a} og ${c.a} er ${a.a - c.a} og 4 ganga ekki upp í þá tölu.`,
    ],
    checks: [
      { id: 'massi', text: 'Ég fann fjölda alfaeinda út frá massatölunni.' },
      { id: 'tveir', text: 'Ég reiknaði með að hver alfaeind lækkar sætistöluna um 2.' },
      { id: 'beta', text: 'Ég fann fjölda betaeinda út frá því sem vantaði upp á sætistöluna.' },
      { id: 'fjorir', text: 'Í c-lið notaði ég að massatalan breytist um 4 í einu.' },
    ],
  };
}

export const PAPER_TASKS: readonly PaperSlot[] = [
  [
    equationTask({ id: 'jofnur', alfa: 'Po-210', beta: 'Co-60', jaeind: 'P-30' }),
    equationTask({ id: 'jofnur-2', alfa: 'Am-241', beta: 'I-131', jaeind: 'Al-26' }),
    equationTask({ id: 'jofnur-3', alfa: 'Th-230', beta: 'Sr-90', jaeind: 'Ne-19' }),
  ],
  [
    ratioTask({
      id: 'hlutfall',
      light: 'Na-22',
      heavy: 'Na-24',
      active: 'geislavirk',
    }),
    ratioTask({
      id: 'hlutfall-2',
      light: 'P-30',
      heavy: 'P-32',
      active: 'geislavirkir',
    }),
  ],
  [
    seriesTask({ id: 'rod', from: 'Th-232', to: 'Pb-208', other: 'Pb-206', dative: 'þóríumi-232' }),
    seriesTask({ id: 'rod-2', from: 'U-235', to: 'Pb-207', other: 'Pb-208', dative: 'úrani-235' }),
  ],
];
