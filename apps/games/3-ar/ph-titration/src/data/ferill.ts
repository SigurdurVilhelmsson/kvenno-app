/**
 * Every word and item of Teiknaðu ferilinn. The numbers come from `utils/ferill.ts`, so a
 * sentence cannot say another pH than the curve beside it.
 */

import { formatDecimal, formatScientific } from '@shared/utils';

import {
  BEYOND_OH,
  curvePH,
  EQ_ACETATE,
  EQ_OH,
  flaskAt,
  HALF_PH_IF_ALONE,
  KB,
  largestGap,
  particlesAt,
  PLACES,
  START_H,
  START_IONISED,
  START_PH_IF_HALF,
  START_PH_IF_STRONG,
  VOLUME_MAX,
  type CurveId,
  type Particles,
  type PlaceId,
  type Sketch,
} from '../utils/ferill';
import { C_ACID, C_BASE, KA, N_ACID, PARTICLES_PER_MMOL, PKA, V_ACID } from '../utils/naermynd';

const mL = (v: number) => `${formatDecimal(v, 1)} mL`;
const mmol = (n: number) => `${formatDecimal(n, 2)} mmól`;
const ph = (value: number) => formatDecimal(value, 2);
const M = (c: number) => `${formatDecimal(c, 3)} M`;

export const FERILL_TITLE = 'Teiknaðu ferilinn';

export const FERILL_CARD =
  'Teiknaðu títrunarferil áður en þú sérð hann. Finndu svo hvað er í flöskunni á fjórum stöðum á ferlinum og hvernig pH er reiknað þar.';

// ─────────────────────────────────── the two sketches ───────────────────────────────────

export interface SketchTask {
  curve: CurveId;
  question: string;
  setup: string;
  /** What the curve does, said once it is drawn. */
  explanation: string;
}

export const SKETCH_HOW =
  'Settu punkt á hverja lóðrétta línu, þar sem þú heldur að pH verði. Færa má punktana til.';

export const SKETCH_TASKS: readonly SketchTask[] = [
  {
    curve: 'ediksyra',
    question: 'Hvernig breytist pH þegar NaOH er bætt í ediksýru?',
    setup: `Í flöskunni eru ${mL(V_ACID)} af ${M(C_ACID)} CH₃COOH. Í hana fara alls ${formatDecimal(VOLUME_MAX, 0)} mL af ${M(C_BASE)} NaOH.`,
    explanation: `Ferillinn byrjar í ${ph(curvePH('ediksyra', 0))} og rís hægt framan af. Við ${mL(PLACES.equivalence)} stekkur hann upp og svo beygir hann af. Eftir ${formatDecimal(VOLUME_MAX, 0)} mL er pH ${ph(curvePH('ediksyra', VOLUME_MAX))}.`,
  },
  {
    curve: 'saltsyra',
    question: 'Hvernig verður ferillinn ef saltsýra er í flöskunni?',
    setup: `Nú eru í flöskunni ${mL(V_ACID)} af ${M(C_ACID)} HCl. NaOH er það sama og áður. Daufa línan er ferill ediksýru.`,
    explanation: `Ferill saltsýru byrjar neðar, í ${ph(curvePH('saltsyra', 0))}, en stekkur á sama stað, því mólin af sýru eru jafnmörg. Eftir stökkið falla ferlarnir saman. Hvers vegna þeir eru ólíkir fram að því sést á því sem er í flöskunni.`,
  },
];

export const SKETCH_AFTER = 'Skissan þín og ferillinn';
/** Within this many pH units everywhere, the sketch is called close. */
export const CLOSE = 1;

export function sketchSummary(sketch: Sketch, curve: CurveId): string {
  const worst = largestGap(sketch, curve);
  if (!worst) return '';
  if (worst.gap <= CLOSE)
    return 'Allir punktarnir þínir eru innan við eina pH-einingu frá ferlinum.';
  const where =
    worst.volume === 0 ? 'í byrjun' : `eftir ${formatDecimal(worst.volume, 0)} mL af NaOH`;
  return `Mestu munar ${where}: þú settir pH ${formatDecimal(worst.sketched)} en ferillinn er í ${ph(worst.real)}.`;
}

export function placedLine(placed: number, total: number): string {
  return `Punktar komnir: ${placed} af ${total}`;
}

/** The names a screen reader gives the points. */
export const pointName = (volume: number) =>
  volume === 0 ? 'pH í byrjun' : `pH eftir ${formatDecimal(volume, 0)} mL af NaOH`;
export const POINT_UNPLACED = 'ekki sett';

// ───────────────────────────────────── the items ─────────────────────────────────────

export interface FerillOption {
  id: string;
  /** What the option says. A picture's label is made from its particles. */
  label: string;
  /** The glass the option draws. */
  particles?: Particles;
  /** What a first wrong try is told about this pick. Never the answer. */
  look?: string;
}

export interface FerillItem {
  id: string;
  place: PlaceId;
  question: string;
  options: readonly FerillOption[];
  right: string;
  /** The reason, once the answer is out. */
  why: string;
}

const NAMES: Record<keyof Particles, string> = {
  HA: 'CH₃COOH',
  A: 'CH₃COO⁻',
  H: 'H⁺',
  OH: 'OH⁻',
};

/** The lines under a glass, one per species: `10 CH₃COOH`. */
export function particleLines(particles: Particles): string[] {
  return (['HA', 'A', 'H', 'OH'] as const)
    .filter((kind) => (particles[kind] ?? 0) > 0)
    .map((kind) => `${particles[kind]} ${NAMES[kind]}`);
}

export const EMPTY_GLASS = 'Aðeins vatn og Na⁺';

/** `a`, `a og b`, `a, b og c`. */
const listed = (parts: string[]) => parts.join(', ').replace(/, ([^,]*)$/, ' og $1');

const glass = (id: string, particles: Particles, look?: string): FerillOption => ({
  id,
  particles,
  label: listed(particleLines(particles)) || EMPTY_GLASS,
  ...(look ? { look } : {}),
});

const all = N_ACID * PARTICLES_PER_MMOL;
const half = all / 2;
const added = (place: PlaceId) => Math.round(flaskAt(PLACES[place]).added * PARTICLES_PER_MMOL);

const HH = 'Með Henderson-Hasselbalch: pH = pKₐ + log([A⁻]/[HA])';
const WEAK_ACID = 'Með Kₐ og styrk sýrunnar: [H⁺] = √(Kₐ · C)';
const WEAK_BASE = 'Með Kb asetatjónarinnar: [OH⁻] = √(Kb · C)';

export const PLACE_NAMES: Record<PlaceId, string> = {
  start: 'Ediksýra, áður en NaOH er bætt við',
  half: `Ediksýra, eftir ${mL(PLACES.half)} af NaOH`,
  equivalence: `Ediksýra, eftir ${mL(PLACES.equivalence)} af NaOH`,
  beyond: `Ediksýra, eftir ${mL(PLACES.beyond)} af NaOH`,
};

const atHalf = flaskAt(PLACES.half);
const atEq = flaskAt(PLACES.equivalence);
const past = flaskAt(PLACES.beyond);

export const ITEMS: readonly FerillItem[] = [
  {
    id: 'byrjun-flaska',
    place: 'start',
    question: 'Hvað er í flöskunni?',
    options: [
      glass(
        'klofin',
        { A: all, H: all },
        `Hér er öll sýran klofnuð. Þá væri pH ${ph(START_PH_IF_STRONG)}, eins og í saltsýrunni.`
      ),
      glass('sameindir', particlesAt(PLACES.start)),
      glass(
        'halfklofin',
        { HA: half, A: half, H: half },
        `Hér er helmingur sýrunnar klofnaður. Þá væri pH ${ph(START_PH_IF_HALF)}. Berðu það saman við ferilinn.`
      ),
    ],
    right: 'sameindir',
    why: `Ediksýra er veik sýra. Aðeins ${formatDecimal(START_IONISED * 100, 1)} % hennar klofna, minna en ein eind af þeim ${all} sem hér eru teiknaðar.`,
  },
  {
    id: 'byrjun-ph',
    place: 'start',
    question: 'Hvernig er pH reiknað hér?',
    options: [
      {
        id: 'sterk',
        label: 'Beint af styrk sýrunnar: [H⁺] = C',
        look: `Þetta á við um sterka sýru og gæfi pH ${ph(START_PH_IF_STRONG)}.`,
      },
      {
        id: 'hh',
        label: HH,
        look: 'Jafnan þarf bæði sýru og samoka basa í flöskunni. Enn hefur ekkert NaOH breytt sýru í asetat.',
      },
      { id: 'ka', label: WEAK_ACID },
    ],
    right: 'ka',
    why: `[H⁺] = √(${formatScientific(KA)} · ${formatDecimal(C_ACID, 3)}) = ${formatScientific(START_H, 3)} M, svo pH = ${ph(-Math.log10(START_H))}.`,
  },
  {
    id: 'halft-flaska',
    place: 'half',
    question: 'Hvað er í flöskunni?',
    options: [
      glass(
        'ohvarfad',
        { HA: all, OH: added('half') },
        'Hér hefur ekkert hvarfast. OH⁻ tekur róteind af ediksýru um leið og lausnirnar blandast.'
      ),
      glass(
        'horfid',
        { HA: half },
        'Hér vantar það sem varð til. Hvað verður um CH₃COOH-sameind þegar OH⁻ tekur af henni róteind?'
      ),
      glass('bland', particlesAt(PLACES.half)),
    ],
    right: 'bland',
    why: `Í flöskuna eru komin ${mmol(atHalf.added)} af OH⁻. Þau hafa breytt helmingnum af ${mmol(N_ACID)} sýrunnar í asetat, CH₃COO⁻. Þetta er hálfjafngildispunktur.`,
  },
  {
    id: 'halft-ph',
    place: 'half',
    question: 'Hvernig er pH reiknað hér?',
    options: [
      { id: 'hh', label: HH },
      {
        id: 'ka',
        label: WEAK_ACID,
        look: `Þessi jafna á við þegar allt asetatið kemur úr klofnun sýrunnar. Hér gæfi hún pH ${ph(HALF_PH_IF_ALONE)}. Berðu það saman við ferilinn.`,
      },
      {
        id: 'oh',
        label: 'Úr styrk OH⁻ sem bætt var við',
        look: 'Allt OH⁻ sem bætt var við hefur hvarfast við sýruna, svo ekkert er eftir af því til að reikna með.',
      },
    ],
    right: 'hh',
    why: `Jafnmikið er af CH₃COOH og CH₃COO⁻. Þá er log(1) = 0 og pH = pKₐ = ${ph(PKA)}.`,
  },
  {
    id: 'jafngildi-flaska',
    place: 'equivalence',
    question: 'Hvað er í flöskunni?',
    options: [
      glass('asetat', particlesAt(PLACES.equivalence)),
      glass(
        'jafnt',
        { HA: half, A: half },
        `Svona var flaskan eftir ${mL(PLACES.half)}. Nú er komið tvöfalt meira NaOH.`
      ),
      glass(
        'tomt',
        {},
        'Hér vantar það sem varð til. Hvað verður um CH₃COOH-sameind þegar OH⁻ tekur af henni róteind?'
      ),
    ],
    right: 'asetat',
    why: `Í flöskuna eru komin ${mmol(atEq.added)} af OH⁻, jafnmikið og var af sýrunni. Öll ediksýran er orðin að asetati. Þetta er jafngildispunktur.`,
  },
  {
    id: 'jafngildi-ph',
    place: 'equivalence',
    question: 'Hvernig er pH reiknað hér?',
    options: [
      {
        id: 'sjo',
        label: 'Ekkert þarf að reikna: pH er alltaf 7 í jafngildispunktinum',
        look: 'Þetta á við um sterka sýru og sterkan basa. Lestu pH af ferlinum hér.',
      },
      { id: 'kb', label: WEAK_BASE },
      {
        id: 'hh',
        label: HH,
        look: 'Engin CH₃COOH er eftir, svo deilt væri með núlli í hlutfallinu [A⁻]/[HA].',
      },
    ],
    right: 'kb',
    why: `Asetat er veikur basi: Kb = Kw ÷ Kₐ = ${formatScientific(KB)}. Styrkur þess er ${mmol(atEq.A)} í ${mL(atEq.volume)}, eða ${formatDecimal(EQ_ACETATE, 4)} M. Þá er [OH⁻] = ${formatScientific(EQ_OH)} M og pH = ${ph(curvePH('ediksyra', PLACES.equivalence))}.`,
  },
  {
    id: 'afgangur-flaska',
    place: 'beyond',
    question: 'Hvað er í flöskunni?',
    options: [
      glass(
        'allt-oh',
        { A: all, OH: added('beyond') },
        'Hér er allt OH⁻ sem bætt var við enn í flöskunni. Hluti þess hvarfaðist við sýruna.'
      ),
      glass(
        'fleiri-asetat',
        { A: added('beyond') },
        `Hér eru fleiri CH₃COO⁻ en CH₃COOH-sameindirnar voru í byrjun. Þær voru ${all}.`
      ),
      glass('afgangur', particlesAt(PLACES.beyond)),
    ],
    right: 'afgangur',
    why: `Í flöskuna eru komin ${mmol(past.added)} af OH⁻. Af þeim hvörfuðust ${mmol(N_ACID)} við sýruna og ${mmol(past.OH)} eru afgangs.`,
  },
  {
    id: 'afgangur-ph',
    place: 'beyond',
    question: 'Hvernig er pH reiknað hér?',
    options: [
      { id: 'heild', label: 'Úr OH⁻ sem er afgangs, í öllu rúmmálinu í flöskunni' },
      {
        id: 'vidbot',
        label: 'Úr OH⁻ sem er afgangs, í rúmmálinu sem bætt var við',
        look: 'OH⁻ dreifist um alla lausnina í flöskunni, líka um það sem var þar fyrir.',
      },
      {
        id: 'kb',
        label: WEAK_BASE,
        look: 'Asetat er mjög veikur basi. Í flöskunni er líka sterkur basi og hann ræður pH.',
      },
    ],
    right: 'heild',
    why: `[OH⁻] = ${mmol(past.OH)} ÷ ${mL(past.volume)} = ${formatDecimal(BEYOND_OH, 4)} M. Þá er pOH = ${ph(-Math.log10(BEYOND_OH))} og pH = ${ph(curvePH('ediksyra', PLACES.beyond))}.`,
  },
];

/** Under the glasses: what they leave out, and what one particle stands for. */
export const GLASS_NOTE = `Hver eind táknar ${formatDecimal(1 / PARTICLES_PER_MMOL, 3)} mmól. Vatn og Na⁺ eru ekki teiknuð og ekki heldur efni sem minna er af en hálf eind.`;

/** The answer as a sentence prints it after a second wrong try. */
export function answerOf(item: FerillItem): string {
  return item.options.find((option) => option.id === item.right)?.label ?? '';
}

export const CLOSING =
  'Í 3. hluta er spurt um pH-gildin sjálf á fjórum slíkum stöðum í annarri títrun. Í Nærmynd sjást eindirnar hvarfast.';
