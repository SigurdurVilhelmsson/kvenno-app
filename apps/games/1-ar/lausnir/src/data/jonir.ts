/**
 * Jónir í lausn: how many ions a dissolved salt gives, and so the concentration of one ion. The
 * spring exams of EFNA2MH03 ask it every year; the salts and amounts here are the game's own.
 *
 * An item is a salt, an ion and an amount. The answer, the slips and the working are worked out
 * from the salt's formula, so none can disagree with another (`jonir.test.ts`).
 */
import type { Blank, BlanksItem, NumberItem } from '@shared/components/Sections';
import { threeFigures, workedTarget } from '@shared/components/Sections';
import { formatDecimal } from '@shared/utils';
import { tableMolarMass } from '@shared/utils/labNumbers';
import type { Slip } from '@shared/utils/labRun';

export const JONIR_TITLE = 'Jónir í lausn';

export interface Ion {
  formula: string;
  charge: number;
  /** How many of it one formula unit of the salt gives. */
  count: number;
}
export interface Salt {
  formula: string;
  cation: Ion;
  anion: Ion;
}

const salt = (formula: string, cation: Ion, anion: Ion): Salt => {
  if (cation.count * cation.charge + anion.count * anion.charge !== 0)
    throw new Error(`${formula} does not balance in charge`);
  return { formula, cation, anion };
};
const ion = (formula: string, charge: number, count: number): Ion => ({ formula, charge, count });

/** Every one is auðleyst by the book's rules. */
export const SALTS = {
  MgCl2: salt('MgCl₂', ion('Mg²⁺', 2, 1), ion('Cl⁻', -1, 2)),
  FeCl3: salt('FeCl₃', ion('Fe³⁺', 3, 1), ion('Cl⁻', -1, 3)),
  Al2SO43: salt('Al₂(SO₄)₃', ion('Al³⁺', 3, 2), ion('SO₄²⁻', -2, 3)),
  MgNO32: salt('Mg(NO₃)₂', ion('Mg²⁺', 2, 1), ion('NO₃⁻', -1, 2)),
  NH42SO4: salt('(NH₄)₂SO₄', ion('NH₄⁺', 1, 2), ion('SO₄²⁻', -2, 1)),
  SrCl2: salt('SrCl₂', ion('Sr²⁺', 2, 1), ion('Cl⁻', -1, 2)),
  K3PO4: salt('K₃PO₄', ion('K⁺', 1, 3), ion('PO₄³⁻', -3, 1)),
  K2CO3: salt('K₂CO₃', ion('K⁺', 1, 2), ion('CO₃²⁻', -2, 1)),
} as const;

const HINT = 'Skrifaðu fyrst hvað verður um saltið þegar það leysist upp og teldu hverja jón.';
const GENERAL = 'Teldu jónirnar í einni formúlueiningu af saltinu og notaðu þann fjölda.';

/** `MgCl₂ → Mg²⁺ + 2 Cl⁻`, written as every equation in the games is: no space, no 1. */
export const dissolving = ({ formula, cation, anion }: Salt): string => {
  const part = ({ count, formula: name }: Ion) => `${count === 1 ? '' : count}${name}`;
  return `${formula} → ${part(cation)} + ${part(anion)}`;
};

/** The ion that the question is not about. */
const otherOf = ({ cation, anion }: Salt, asked: Ion): Ion => (asked === cation ? anion : cation);

// ------------------------------------------------------- how many ions of each kind

function splitItem(id: string, one: Salt): BlanksItem {
  const { cation, anion } = one;
  const blank = ({ formula, count }: Ion): Blank => ({ name: `Fjöldi ${formula}`, answer: count });
  return {
    id,
    prompt: `Hve margar af hvorri jón koma úr einni formúlueiningu af ${one.formula}?`,
    line: [`${one.formula} →`, blank(cation), `${cation.formula} +`, blank(anion), anion.formula],
    hint: 'Talan neðan við jón á bara við hana. Tala aftan við sviga á við allt sem er innan hans.',
    slip: ([first, second]) => {
      const charge = first * cation.charge + second * anion.charge;
      if (charge !== 0)
        return `Hleðslurnar jafnast ekki út: samanlagt eru þær ${charge > 0 ? '+' : '−'}${Math.abs(charge)}.`;
      return 'Hleðslurnar jafnast út, en þetta eru jónir úr fleiri en einni formúlueiningu.';
    },
    answer: dissolving(one),
    why: `${cation.count} × (${signed(cation.charge)}) + ${anion.count} × (${signed(anion.charge)}) = 0, svo hleðslurnar jafnast út.`,
  };
}
const signed = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;

/** So many of the one ion, how many of the other? A whole number, asked in a sentence. */
function pairItem(id: string, one: Salt, given: number): BlanksItem {
  const { cation, anion } = one;
  const answer = (given / cation.count) * anion.count;
  if (!Number.isInteger(answer) || answer > 99) throw new Error(`${id} has no whole answer`);
  const swapped = (given / anion.count) * cation.count;
  return {
    id,
    prompt: `Í örlitlum dropa af lausn ${one.formula} eru ${given} ${cation.formula}. Hve margar ${anion.formula} eru þar?`,
    line: [
      `${given} ${cation.formula} og`,
      { name: `Fjöldi ${anion.formula}`, answer },
      anion.formula,
    ],
    hint: `Hve margar ${anion.formula} fylgja hverjum ${cation.count} ${cation.formula}? Formúlan segir það.`,
    slip: ([typed]) => {
      if (typed === given) return 'Jónirnar eru ekki jafn margar. Skoðaðu tölurnar í formúlunni.';
      if (Math.abs(typed - swapped) < 1)
        return 'Hlutfallið snýr öfugt. Af hvorri jóninni eru fleiri í formúlunni?';
      if (typed === given * anion.count)
        return `Þú margfaldaðir með ${anion.count}, en í hverri formúlueiningu eru ${cation.count} ${cation.formula}.`;
      return GENERAL;
    },
    answer: `${answer} ${anion.formula}`,
    why: `${dissolving(one)}\n${given} ÷ ${cation.count} × ${anion.count} = ${answer}`,
  };
}

// ----------------------------------------------------------------------- amounts

/** Three figures, as the answers are printed with. */
const concentration = (value: number) => `${threeFigures(value).text} M`;

const SALT_NOT_ION = ({ formula }: Ion) =>
  `Þetta er magnið af saltinu sjálfu. Hve margar ${formula} koma úr hverri formúlueiningu?`;
const WRONG_WAY = 'Hér á að margfalda með fjölda jónanna, ekki deila.';

/** The slips every step from the salt to its ion shares. `salts` is the amount of salt. */
const fromSalt = (one: Salt, asked: Ion, salts: number): Slip[] => [
  { value: salts, text: SALT_NOT_ION(asked) },
  { value: salts / asked.count, text: WRONG_WAY },
  {
    value: salts * otherOf(one, asked).count,
    text: `Þú notaðir fjölda hinnar jónarinnar. Spurt er um ${asked.formula}.`,
  },
  {
    value: salts * (one.cation.count + one.anion.count),
    text: `Þú taldir allar jónirnar. Spurt er bara um ${asked.formula}.`,
  },
];

function ionMolarity(id: string, one: Salt, asked: Ion, molarity: number): NumberItem {
  const raw = molarity * asked.count;
  return {
    id,
    prompt: `Hver er styrkur ${asked.formula} í {${concentration(molarity)}} lausn af ${one.formula}?`,
    label: `Styrkur ${asked.formula}`,
    unit: 'M',
    target: workedTarget({ raw, slips: fromSalt(one, asked, molarity), general: GENERAL }),
    hint: HINT,
    why: `${dissolving(one)}\n{${concentration(molarity)}} × ${asked.count} = {${threeFigures(raw).text} M}`,
  };
}

function saltMolarity(id: string, one: Salt, known: Ion, molarity: number): NumberItem {
  const raw = molarity / known.count;
  return {
    id,
    prompt: `Styrkur ${known.formula} í lausn af ${one.formula} er {${concentration(molarity)}}. Hver er styrkur saltsins?`,
    label: `Styrkur ${one.formula}`,
    unit: 'M',
    target: workedTarget({
      raw,
      slips: [
        {
          value: molarity,
          text: 'Þetta er styrkur jónarinnar. Úr hverri formúlueiningu koma fleiri en ein.',
        },
        {
          value: molarity * known.count,
          text: 'Jónirnar eru fleiri en formúlueiningarnar. Á styrkur saltsins þá að vera hærri?',
        },
      ],
      general: GENERAL,
    }),
    hint: HINT,
    why: `${dissolving(one)}\n{${concentration(molarity)}} ÷ ${known.count} = {${threeFigures(raw).text} M}`,
  };
}

function ionMoles(id: string, one: Salt, asked: Ion, molarity: number, mL: number): NumberItem {
  const salts = (molarity * mL) / 1000;
  const raw = salts * asked.count;
  return {
    id,
    prompt: `Hve mörg mól af ${asked.formula} eru í {${mL} mL} af {${concentration(molarity)}} lausn af ${one.formula}?`,
    label: `Mól af ${asked.formula}`,
    unit: 'mól',
    target: workedTarget({
      raw,
      slips: [
        ...fromSalt(one, asked, salts),
        {
          value: molarity * asked.count,
          text: 'Þetta er styrkur jónarinnar. Margfaldaðu líka með rúmmálinu í lítrum.',
        },
        { value: raw * 1000, text: 'Rúmmálið á að vera í lítrum.' },
        { value: salts * 1000, text: 'Rúmmálið á að vera í lítrum og svo þarf að telja jónirnar.' },
      ],
      general: 'Finndu fyrst mól af saltinu og teldu svo jónirnar.',
    }),
    hint: 'Finndu fyrst mól af saltinu: styrkur × rúmmál í lítrum. Teldu svo jónirnar.',
    why: `{${concentration(molarity)}} × {${formatDecimal(mL / 1000, 3)} L} = {${threeFigures(salts).text} mól} af ${one.formula}\n${dissolving(one)}\n{${threeFigures(salts).text} mól} × ${asked.count} = {${threeFigures(raw).text} mól}`,
  };
}

function fromGrams(id: string, one: Salt, asked: Ion, grams: number, mL: number): NumberItem {
  const molarMass = tableMolarMass(one.formula);
  const moles = grams / molarMass;
  const salts = moles / (mL / 1000);
  const raw = salts * asked.count;
  const mass = `${threeFigures(grams).text} g`;
  return {
    id,
    prompt: `{${mass}} af ${one.formula} eru leyst upp í vatni og fyllt að {${mL} mL}. Hver er styrkur ${asked.formula}? Mólmassi ${one.formula} er {${formatDecimal(molarMass, 2)} g/mól}.`,
    label: `Styrkur ${asked.formula}`,
    unit: 'M',
    target: workedTarget({
      raw,
      slips: [
        ...fromSalt(one, asked, salts),
        {
          value: moles * asked.count,
          text: 'Þetta eru mól af jóninni. Deildu með rúmmálinu í lítrum til að fá styrkinn.',
        },
        {
          value: moles,
          text: 'Þetta eru mól af saltinu. Þá er eftir að finna styrkinn og telja jónirnar.',
        },
      ],
      general: 'Finndu mól af saltinu, svo styrk þess og teldu loks jónirnar.',
    }),
    hint: 'Finndu mól af saltinu, deildu með rúmmálinu í lítrum og teldu svo jónirnar.',
    why: `{${mass}} ÷ {${formatDecimal(molarMass, 2)} g/mól} = {${threeFigures(moles).text} mól}\n{${threeFigures(moles).text} mól} ÷ {${formatDecimal(mL / 1000, 3)} L} = {${threeFigures(salts).text} M}\n${dissolving(one)}\n{${threeFigures(salts).text} M} × ${asked.count} = {${threeFigures(raw).text} M}`,
  };
}

const { FeCl3, Al2SO43, MgNO32, NH42SO4, SrCl2, K3PO4, K2CO3 } = SALTS;

export type JonirItem = { kind: 'blanks'; item: BlanksItem } | { kind: 'number'; item: NumberItem };

export const JONIR_ITEMS: readonly JonirItem[] = [
  { kind: 'blanks', item: splitItem('jarnklorid', FeCl3) },
  { kind: 'blanks', item: splitItem('alsulfat', Al2SO43) },
  { kind: 'number', item: ionMolarity('nitrat', MgNO32, MgNO32.anion, 0.12) },
  { kind: 'number', item: ionMolarity('ammonium', NH42SO4, NH42SO4.cation, 0.085) },
  { kind: 'blanks', item: pairItem('dropi', Al2SO43, 24) },
  { kind: 'number', item: ionMoles('klorid', SrCl2, SrCl2.anion, 0.22, 300) },
  { kind: 'number', item: saltMolarity('kalium', K3PO4, K3PO4.cation, 0.54) },
  { kind: 'number', item: fromGrams('karbonat', K2CO3, K2CO3.cation, 9, 500) },
];
