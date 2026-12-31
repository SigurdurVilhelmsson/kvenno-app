/**
 * Makes the review's items. An item is written as an equation, a formula or a profile; the
 * answer, the slips and the working are worked out here, so none can disagree with another.
 * The items are the game's own: the class's tests set the kinds of task, never a question.
 */
import { LineView } from '@shared/components/LineDrawing';
import {
  activationEnergies,
  deltaH,
  energyText,
  Orkurit,
  slowStep,
  type Profile,
} from '@shared/components/Orkurit';
import {
  anyTask,
  choiceTask,
  numberTask,
  threeFigures,
  workedTarget,
  type AnyTask,
  type ChoiceItem,
} from '@shared/components/Sections';
import { reactionEnthalpy, type EnthalpyTerm } from '@shared/data/thermo';
import { atomConfig, ionConfig, shorthand, superscript } from '@shared/engine/electrons';
import { parseSmiles } from '@shared/engine/molecule';
import { formatDecimal } from '@shared/utils';
import { tableMolarMass } from '@shared/utils/labNumbers';
import type { Slip } from '@shared/utils/labRun';

/** A number as it stands in a sentence, with a real minus sign. */
const say = (value: number, decimals: number) => formatDecimal(value, decimals).replace('-', '−');
const three = (value: number) => threeFigures(value).text;

export const choice = (item: ChoiceItem, given?: React.ReactNode): AnyTask =>
  anyTask(choiceTask(item, given));

function number(p: {
  id: string;
  prompt: string;
  label: string;
  unit: string;
  raw: number;
  signed?: boolean;
  slips: Slip[];
  general: string;
  hint: string;
  why: string;
  given?: React.ReactNode;
}): AnyTask {
  const { raw, slips, general, given, ...item } = p;
  return anyTask(numberTask({ ...item, target: workedTarget({ raw, slips, general }) }, given));
}

// ------------------------------------------------------------------ enthalpy

/** `4 Fe(s)` as [4, 'Fe', 's']. */
type Term = readonly [coefficient: number, formula: string, phase: string];
export interface Reaction {
  left: readonly Term[];
  right: readonly Term[];
}
const terms = (side: readonly Term[]): EnthalpyTerm[] =>
  side.map(([coefficient, formula, phase]) => ({ coefficient, formula, phase }) as EnthalpyTerm);
const enthalpy = ({ left, right }: Reaction) => reactionEnthalpy(terms(left), terms(right));
const written = ({ left, right }: Reaction) =>
  [left, right]
    .map((side) =>
      side.map(([n, formula, phase]) => `${n === 1 ? '' : n}${formula}(${phase})`).join(' + ')
    )
    .join(' → ');
const equations = (...reactions: readonly Reaction[]) => (
  <div className="mt-2 space-y-1 text-center font-semibold text-warm-800" data-given>
    {reactions.map((reaction) => (
      <p key={written(reaction)}>
        {written(reaction)}{' '}
        <span className="whitespace-nowrap">ΔH = {say(enthalpy(reaction), 1)} kJ</span>
      </p>
    ))}
  </div>
);

/** The heat given off when so many grams react. */
export function heatOfGrams(p: {
  id: string;
  reaction: Reaction;
  formula: string;
  grams: number;
  /** `5,00 g af eteni brenna`. */
  told: string;
}): AnyTask {
  const { id, reaction, formula, grams, told } = p;
  const coefficient = reaction.left.find(([, f]) => f === formula)![0];
  const total = Math.abs(enthalpy(reaction));
  const M = tableMolarMass(formula);
  const moles = grams / M;
  const slips: Slip[] = [
    { value: (total / coefficient) * grams, text: 'Hér voru grömm notuð eins og þau væru mól.' },
  ];
  if (coefficient > 1)
    slips.push({
      value: total * moles,
      text: `ΔH á við jöfnuna eins og hún er skrifuð. Hve mörg mól af ${formula} eru í henni?`,
    });
  return number({
    id,
    prompt: `${told}. Hve mikill varmi losnar?`,
    label: 'Varmi sem losnar',
    unit: 'kJ',
    raw: (total / coefficient) * moles,
    slips,
    general: 'Breyttu grömmum í mól og notaðu svo ΔH og stuðulinn í jöfnunni.',
    hint: `Hve mörg mól eru þetta af ${formula}? Hve mikill varmi losnar á hvert mól?`,
    why: `n = ${told.match(/[\d,]+ g(?= )/)![0]} / ${say(M, 2)} g/mól = ${three(moles)} mól. ${
      coefficient > 1
        ? `${say(total, 1)} kJ losna þegar ${coefficient} mól hvarfast, `
        : `${say(total, 1)} kJ losna á hvert mól, `
    }svo varminn er ${three((total / coefficient) * moles)} kJ.`,
    given: equations(reaction),
  });
}

/** Hess's law: the asked reaction from two given ones, each times a factor (negative: reversed). */
export function hess(p: {
  id: string;
  target: Reaction;
  given: readonly { reaction: Reaction; times: number }[];
  why: string;
}): AnyTask {
  const { id, target, given, why } = p;
  const raw = enthalpy(target);
  const [a, b] = given.map(({ reaction, times }) => ({ dH: enthalpy(reaction), times }));
  return number({
    id,
    prompt: `Notaðu jöfnurnar tvær til að finna ΔH fyrir ${written(target)}.`,
    label: 'ΔH',
    unit: 'kJ',
    signed: true,
    raw,
    slips: [
      { value: -raw, text: 'Talan er rétt en formerkið ekki. Snýr hvarfið rétt?' },
      { value: a.dH + b.dH, text: 'Hér voru jöfnurnar lagðar saman óbreyttar. Passar summan?' },
      {
        value: a.dH * Math.abs(a.times) + b.dH * Math.abs(b.times),
        text: 'Þegar jöfnu er snúið við breytist formerki ΔH.',
      },
      {
        value: a.dH * Math.sign(a.times) + b.dH * Math.sign(b.times),
        text: 'Þegar jafna er margfölduð margfaldast ΔH líka.',
      },
    ],
    general:
      'Skoðaðu hvort snúa þarf jöfnu við eða margfalda hana, svo að summan verði jafnan sem spurt er um.',
    hint: 'Hvorum megin eiga efnin í jöfnunni að standa, og hve mörg mól af hverju?',
    why: `${why} ΔH = ${say(raw, 1)} kJ.`,
    given: equations(...given.map(({ reaction }) => reaction)),
  });
}

/** q = mcΔT, asked for in kJ. */
export function heating(p: {
  id: string;
  prompt: string;
  grams: number;
  specificHeat: number;
  from: number;
  to: number;
}): AnyTask {
  const { id, prompt, grams, specificHeat: c, from, to } = p;
  const change = to - from;
  const raw = (grams * c * change) / 1000;
  return number({
    id,
    prompt,
    label: 'Varmi',
    unit: 'kJ',
    raw,
    slips: [
      { value: raw * 1000, text: 'Þetta er svarið í J. Spurt er um kJ.' },
      { value: (grams * c * to) / 1000, text: 'Notaðu hitabreytinguna, ekki lokahitann.' },
    ],
    general: 'Notaðu massann, eðlisvarmann og hitabreytinguna.',
    hint: 'Hve mikið breytist hitinn? Athugaðu líka eininguna á svarinu.',
    why: `ΔT = ${change} °C og q = m · c · ΔT = ${grams} g · ${say(c, 3)} J/(g·°C) · ${change} °C = ${three(raw)} kJ.`,
    given: (
      <p className="mt-1 text-sm text-warm-600" data-given>
        c = {say(c, 3)} J/(g·°C)
      </p>
    ),
  });
}

// ------------------------------------------------------------------ names

/** The name of a molecule drawn as lines. */
export const nameOf = (
  id: string,
  smiles: string,
  label: string,
  options: ChoiceItem['options']
): AnyTask =>
  choice(
    {
      id,
      prompt: 'Hvað heitir sameindin?',
      hint: 'Finndu lengstu kolefniskeðjuna. Númeraðu hana frá þeim enda sem gefur lægri tölu.',
      options,
    },
    <LineView mol={parseSmiles(smiles)} label={label} dots={false} compact />
  );

// ------------------------------------------------------------------ rates

export type Orders = readonly [x: number, y: number];
const power = (order: number) => (order === 1 ? '' : superscript(String(order)));
export const lawText = ([x, y]: Orders): string =>
  `hraði = k${x ? `[X]${power(x)}` : ''}${y ? `[Y]${power(y)}` : ''}`;

export interface RateData {
  id: string;
  equation: string;
  orders: Orders;
  k: number;
  /** The start, and what X and then Y is multiplied by. */
  start: readonly [x: number, y: number];
  times: readonly [x: number, y: number];
}
export function runsOf({ orders, k, start, times }: RateData) {
  const [x, y] = start;
  return [
    [x, y],
    [x * times[0], y],
    [x, y * times[1]],
  ].map(([a, b]) => ({ x: a, y: b, rate: k * a ** orders[0] * b ** orders[1] }));
}
/** A rate as the table prints it: enough decimals for what it holds. */
const rateText = (rate: number) => formatDecimal(Number(rate.toPrecision(4)));

const FOLD: Record<number, string> = {
  2: 'tvöfaldast',
  3: 'þrefaldast',
  4: 'fjórfaldast',
};

export function rateLaw(data: RateData, wrong: readonly Orders[]): AnyTask {
  const { orders, times } = data;
  const words = (name: string, order: number, by: number) =>
    `Þegar [${name}] ${FOLD[by]} ${order === 0 ? 'breytist hraðinn ekki' : `${FOLD[by ** order]} hraðinn`}, svo stigið er ${order}.`;
  const slip = (picked: Orders) =>
    picked[0] !== orders[0]
      ? 'Berðu saman tilraunir 1 og 2. Þar breytist aðeins [X]. Hvað verður um hraðann?'
      : 'Berðu saman tilraunir 1 og 3. Þar breytist aðeins [Y]. Hvað verður um hraðann?';
  return choice(
    {
      id: data.id,
      prompt: `Hraði hvarfsins ${data.equation} var mældur í þremur tilraunum. Hvert er hraðalögmálið?`,
      hint: 'Veldu tvær tilraunir þar sem styrkur aðeins annars efnisins breytist.',
      options: [
        {
          id: 'right',
          text: lawText(orders),
          correct: true,
          why: `${words('X', orders[0], times[0])} ${words('Y', orders[1], times[1])}`,
        },
        ...wrong.map((o) => ({ id: o.join('-'), text: lawText(o), why: slip(o) })),
      ],
    },
    <table className="mx-auto mt-2 text-center text-sm" data-given>
      <thead>
        <tr className="border-b border-warm-300 text-warm-700">
          {['Tilraun', '[X] (M)', '[Y] (M)', 'Hraði (M/s)'].map((head) => (
            <th key={head} className="px-3 py-1 font-semibold phone:px-2">
              {head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {runsOf(data).map(({ x, y, rate }, i) => (
          <tr key={i}>
            <td>{i + 1}</td>
            <td>{formatDecimal(x, 2)}</td>
            <td>{formatDecimal(y, 2)}</td>
            <td>{rateText(rate)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const K_UNITS = ['M/s', 's⁻¹', 'M⁻¹s⁻¹', 'M⁻²s⁻¹'];
/** k with its unit, from the rate law and one experiment. */
export function rateConstant(p: { id: string; orders: Orders; k: number; at: Orders }): AnyTask {
  const { id, orders, k, at } = p;
  const rate = k * at[0] ** orders[0] * at[1] ** orders[1];
  const overall = orders[0] + orders[1];
  const unit = K_UNITS[overall];
  const text = (value: number, of: string) => `${rateText(value)} ${of}`;
  const others = K_UNITS.filter((u) => u !== unit && u !== K_UNITS[(overall + 2) % 4]);
  return choice(
    {
      id,
      prompt: `Í einni tilraun er [X] = ${formatDecimal(at[0], 2)} M, [Y] = ${formatDecimal(at[1], 2)} M og hraðinn ${rateText(rate)} M/s. Hver er hraðafastinn k?`,
      hint: 'Einangraðu k. Settu einingarnar inn með tölunum og styttu þær út.',
      options: [
        {
          id: 'right',
          text: text(k, unit),
          correct: true,
          why: `k er hraðinn deilt með styrkjunum í hraðalögmálinu: ${rateText(k)}. Heildarstigið er ${overall}, svo einingin er ${unit}.`,
        },
        ...others.map((u) => ({
          id: u,
          text: text(k, u),
          why: 'Talan er rétt en ekki einingin. Hvað verður eftir þegar M/s er deilt með styrkjunum?',
        })),
        {
          id: 'product',
          text: text(rate / (at[0] * at[1]) / at[0] ** 2, unit),
          why: 'Settu styrkina inn í hraðalögmálið með réttum veldisvísum og einangraðu k.',
        },
      ],
    },
    <p className="mt-2 text-center font-semibold text-warm-800" data-given>
      {lawText(orders)}
    </p>
  );
}

const picture = (profile: Profile) => (
  <div className="mt-2">
    <Orkurit profile={profile} marks="energies" />
  </div>
);

export function slowBarrier(id: string, profile: Profile): AnyTask {
  const energies = activationEnergies(profile);
  const step = slowStep(profile);
  const raw = energies[step - 1];
  return number({
    id,
    prompt: 'Hver er virkjunarorka hraðatakmarkandi skrefsins?',
    label: 'Virkjunarorka',
    unit: 'kJ/mól',
    raw,
    slips: [
      {
        value: profile[2 * step - 1],
        text: 'Þetta er hæð tindsins frá núlli. Virkjunarorka skrefs er mæld frá dalnum á undan.',
      },
      ...energies
        .filter((_, i) => i !== step - 1)
        .map((value) => ({
          value,
          text: 'Þetta er virkjunarorka annars skrefs. Hvort skrefið er hægara?',
        })),
    ],
    general: 'Virkjunarorka skrefs er munurinn á tindinum og dalnum á undan honum.',
    hint: 'Reiknaðu virkjunarorku hvors skrefs. Hvað einkennir hægasta skrefið?',
    why: `Skrefin hafa virkjunarorkuna ${energies.join(' og ')} kJ/mól. Skref ${step} er með þá mestu, svo það er hægast.`,
    given: picture(profile),
  });
}

export function profileEnthalpy(id: string, profile: Profile): AnyTask {
  const raw = deltaH(profile);
  return number({
    id,
    prompt: 'Hvert er ΔH fyrir hvarfið í heild?',
    label: 'ΔH',
    unit: 'kJ/mól',
    signed: true,
    raw,
    slips: [
      { value: -raw, text: 'Talan er rétt en formerkið ekki. Fer orkan upp eða niður?' },
      { value: profile[1] - profile[0], text: 'Þetta er virkjunarorka fyrsta skrefsins.' },
    ],
    general: 'Berðu saman orku myndefna og hvarfefna. Tindarnir skipta ekki máli.',
    hint: 'ΔH fer aðeins eftir endunum tveimur á ferlinum.',
    why: `Myndefnin eru í ${energyText(profile[profile.length - 1])} og hvarfefnin í ${energyText(profile[0])} kJ/mól, svo ΔH = ${energyText(raw)} kJ/mól.`,
    given: picture(profile),
  });
}

export function whichIsSlow(id: string, profile: Profile): AnyTask {
  const energies = activationEnergies(profile);
  const slow = slowStep(profile);
  return choice(
    {
      id,
      prompt: 'Hvaða skref er hraðatakmarkandi?',
      inOrder: true,
      hint: 'Reiknaðu hve hátt þarf að fara í hverju skrefi, frá dalnum á undan.',
      options: energies.map((_, i) => ({
        id: String(i + 1),
        text: `Skref ${i + 1}`,
        correct: i + 1 === slow,
        why:
          i + 1 === slow
            ? `Virkjunarorkan er ${energies.join(', ')} kJ/mól í þessari röð. Hún er mest í skrefi ${slow}.`
            : 'Mældu hvert skref frá dalnum á undan tindinum, ekki frá núlli.',
      })),
    },
    picture(profile)
  );
}

// ------------------------------------------------------------------ electrons

export const atom = (z: number) => shorthand(atomConfig(z));
export const ion = (z: number, charge: number) => shorthand(ionConfig(z, charge));

export const configuration = (
  id: string,
  of: string,
  right: string,
  why: string,
  wrong: readonly { text: string; why: string }[]
): AnyTask =>
  choice({
    id,
    prompt: `Hver er rafeindaskipan ${of} í grunnástandi?`,
    hint: 'Teldu rafeindirnar fyrst. Mundu að fylla 4s á undan 3d, en taka fyrst úr 4s þegar jón myndast.',
    options: [
      { id: 'right', text: right, correct: true, why },
      ...wrong.map((option, i) => ({ id: `wrong-${i}`, ...option })),
    ],
  });

export interface IonOption {
  symbol: string;
  z: number;
  charge: number;
}
/** Which ion has a noble gas's configuration. */
export function likeNoble(
  id: string,
  noble: { name: string; z: number },
  ions: readonly IonOption[]
): AnyTask {
  return choice({
    id,
    prompt: `Hvaða jón hefur sömu rafeindaskipan og ${noble.name}?`,
    hint: `Hve margar rafeindir hefur ${noble.name}? Teldu svo rafeindir hverrar jónar.`,
    options: ions.map(({ symbol, z, charge }) => {
      const right = z - charge === noble.z;
      return {
        id: symbol,
        text: symbol,
        correct: right,
        why: right
          ? `Sætistalan er ${z}, svo jónin hefur ${z - charge} rafeindir, jafnmargar og ${noble.name}.`
          : `Jónin hefur ${z - charge} rafeindir. Hve margar hefur ${noble.name}?`,
      };
    }),
  });
}

// ------------------------------------------------------------------ redox

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
/** The oxidation number of the atom left when the others' and the charge are known. */
export function oxidationNumber(p: {
  id: string;
  /** In the genitive: `króms`. */
  of: string;
  formula: string;
  charge: number;
  known: readonly { symbol: string; count: number; number: number }[];
  wrong: readonly number[];
}): AnyTask {
  const { id, of, formula, charge, known, wrong } = p;
  const right = charge - known.reduce((sum, { count, number: n }) => sum + count * n, 0);
  const others = known.map(({ symbol, count, number: n }) => `${count} ${symbol} með ${signed(n)}`);
  return choice({
    id,
    prompt: `Hver er oxunartala ${of} í ${formula}?`,
    inOrder: true,
    hint: 'Súrefni er oftast −2, vetni +1 og alkalímálmar +1. Summan á að vera jöfn hleðslunni.',
    options: [right, ...wrong]
      .sort((a, b) => a - b)
      .map((n) => ({
        id: String(n),
        text: signed(n),
        correct: n === right,
        why:
          n === right
            ? `Hér eru ${others.join(' og ')}. Summan á að vera ${signed(charge)}, svo oxunartalan er ${signed(right)}.`
            : `Með ${signed(n)} verður summan ${signed(charge - right + n)}. Hver á hún að vera?`,
      })),
  });
}
