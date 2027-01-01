import { inVersions, type PracticeItem } from '@shared/components';
import { reactionEnthalpy } from '@shared/data/thermo';
import { formatScientific, printDecimal } from '@shared/utils';

import { AVOGADRO, C, energyOf, KG, lost, massOf, near, type Taking } from '../engine/orka';
import { ENERGY_GIVEN, unitSlip } from './bindiorka';
import { ATOM_MASS, type NuclideId } from './masses';

/**
 * 4. Orka úr kjarnahvarfi: the mass that is gone, the energy it stands for, for one event, for a
 * gram and beside a fuel that is burnt. The masses are those of atoms, as in the tables, and the
 * page before the practice says why that is enough here and was not in part 1.
 */
export const ORKAN_TITLE = '4. Orka úr kjarnahvarfi';

const mass = (id: NuclideId, digits: number) => printDecimal(ATOM_MASS[id], digits);

/** Uranium-235 into strontium and xenon. */
export const SPLIT: { equation: string; before: Taking; after: Taking } = {
  equation: '²³⁵₉₂U + ¹₀n → ⁹⁰₃₈Sr + ¹⁴⁴₅₄Xe + 2 ¹₀n',
  before: ['U-235', 'n'],
  after: ['Sr-90', 'Xe-144', 'n', 'n'],
};

interface Splitting {
  equation: string;
  before: Taking;
  after: Taking;
  heavy: NuclideId;
  light: NuclideId;
  /** How many neutrons come out, in words. */
  out: string;
}
/** The same nucleus splits in many ways; each run of the practice takes one of these. */
export const SPLITS: readonly [Splitting, ...Splitting[]] = [
  { ...SPLIT, heavy: 'Xe-144', light: 'Sr-90', out: 'tvær' },
  {
    equation: '²³⁵₉₂U + ¹₀n → ⁹²₃₆Kr + ¹⁴¹₅₆Ba + 3 ¹₀n',
    before: ['U-235', 'n'],
    after: ['Kr-92', 'Ba-141', 'n', 'n', 'n'],
    heavy: 'Ba-141',
    light: 'Kr-92',
    out: 'þrjár',
  },
  {
    equation: '²³⁵₉₂U + ¹₀n → ⁹⁴₃₈Sr + ¹⁴⁰₅₄Xe + 2 ¹₀n',
    before: ['U-235', 'n'],
    after: ['Sr-94', 'Xe-140', 'n', 'n'],
    heavy: 'Xe-140',
    light: 'Sr-94',
    out: 'tvær',
  },
];

/** How the hydrogen-3 of a fusion reactor is to be made. */
export const LITHIUM: { equation: string; before: Taking; after: Taking } = {
  equation: '⁶₃Li + ¹₀n → ³₁H + ⁴₂He',
  before: ['Li-6', 'n'],
  after: ['H-3', 'He-4'],
};
/** With two more reactions of light nuclei that a fusion reactor could run on. */
export const LIGHT: readonly [typeof LITHIUM, ...(typeof LITHIUM)[]] = [
  LITHIUM,
  {
    equation: '²₁H + ³₂He → ⁴₂He + ¹₁H',
    before: ['H-2', 'He-3'],
    after: ['He-4', 'H-1'],
  },
  {
    equation: '⁶₃Li + ²₁H → 2 ⁴₂He',
    before: ['Li-6', 'H-2'],
    after: ['He-4', 'He-4'],
  },
];

const URAN = { energy: 2.8e-11, molar: 235 };
const PER_GRAM = (URAN.energy * AVOGADRO) / URAN.molar / 1000;
/** What splits in `gramm` and is set beside methane in `metan`: the two change together. */
const URAN_GRAMS = [1, 2.5, 0.5] as const;

/** Burning methane to carbon dioxide and liquid water, in kJ/mol. */
export const METHANE_HEAT = -reactionEnthalpy(
  [
    { formula: 'CH₄', phase: 'g', coefficient: 1 },
    { formula: 'O₂', phase: 'g', coefficient: 2 },
  ],
  [
    { formula: 'CO₂', phase: 'g', coefficient: 1 },
    { formula: 'H₂O', phase: 'l', coefficient: 2 },
  ]
);
const METHANE = { molar: 16.04, heat: Math.round(METHANE_HEAT) };

/** The seconds of a day. */
const DAY = 86400;
/** A whole number with a space between its thousands, as the course's other games print one. */
const spaced = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');

/** Rutherford's reaction, which needs energy. */
export const RUTHERFORD: { equation: string; before: Taking; after: Taking } = {
  equation: '¹⁴₇N + ⁴₂He → ¹⁷₈O + ¹₁H',
  before: ['N-14', 'He-4'],
  after: ['O-17', 'H-1'],
};
const GAINED = -lost(RUTHERFORD.before, RUTHERFORD.after);

export const ORKAN_ITEMS: readonly PracticeItem[] = [
  inVersions('massi', SPLITS, ({ equation, before, after, heavy, light, out }) => {
    const gone = lost(before, after);
    return {
      prompt: 'Hve mikið minnkar massinn við þessa klofnun?',
      given: `${equation}\nMassar í amu: U-235 {${mass('U-235', 4)}}, ${light} {${mass(light, 4)}}, ${heavy} {${mass(heavy, 4)}}, n {1,0087}.`,
      tolerance: 0,
      fields: [{ label: 'Δm', unit: 'amu', answer: gone, percent: 1, digits: 4 }],
      slip: ([typed]) =>
        near(typed, massOf(['U-235']) - massOf([light, heavy]), 0.005) ||
        near(typed, massOf(before) - massOf([light, heavy]), 0.005)
          ? `Ein nifteind fer inn og ${out} koma út. Eru þær allar taldar með?`
          : near(typed, massOf(['U-235']) - massOf(after), 0.005) || typed < 0
            ? 'Munurinn á að vera jákvæður. Eru öll hvarfefnin talin með og eru myndefnin dregin frá þeim?'
            : 'Leggðu saman massa alls sem fer inn og svo massa alls sem kemur út. Hver er munurinn?',
      worked: `Inn fara {${printDecimal(massOf(before), 4)} amu} og út koma {${printDecimal(massOf(after), 4)} amu}. Munurinn er {${printDecimal(gone, 4)} amu}.`,
    };
  }),
  inVersions('lithium', LIGHT, ({ equation, before, after }) => {
    const gone = lost(before, after);
    const named = [...new Set([...before, ...after])].map((one) =>
      one === 'n' ? 'n {1,008665}' : `${one} {${mass(one, 6)}}`
    );
    return {
      prompt: 'Hve mikil orka losnar í hvert sinn sem þetta hvarf verður, í J?',
      given: `${equation}\nMassar í amu: ${named.join(', ')}.\n${ENERGY_GIVEN}`,
      hint: 'Finndu fyrst hve mikið massinn minnkar.',
      tolerance: 0,
      fields: [
        {
          label: 'E',
          unit: 'J',
          answer: energyOf(gone),
          percent: 1,
          digits: 2,
          scientific: true,
        },
      ],
      slip: ([typed]) =>
        unitSlip(typed, gone) ??
        (typed < 0
          ? 'Massinn minnkar, svo orka losnar. Dragðu myndefnin frá hvarfefnunum.'
          : 'Leggðu saman massana hvorum megin, breyttu muninum í kg og margfaldaðu með c².'),
      worked: `{Δm = ${printDecimal(massOf(before), 6)} − ${printDecimal(massOf(after), 6)}} = {${printDecimal(gone, 6)} amu} = {${formatScientific(gone * KG, 3)} kg} og {E = ${formatScientific(energyOf(gone), 2)} J}.`,
    };
  }),
  inVersions('gramm', URAN_GRAMS, (grams) => {
    const one = grams === 1;
    const taken = printDecimal(grams, 2);
    const answer = PER_GRAM * grams;
    const moles = grams / URAN.molar;
    return {
      prompt: `Hve mikil orka losnar þegar {${taken} g} af úrani-235 ${one ? 'klofnar' : 'klofna'}, í kJ?`,
      given: `Við hverja klofnun losna {${formatScientific(URAN.energy, 2)} J}. Mólmassinn er {${URAN.molar} g/mól} og í einu móli eru {${formatScientific(AVOGADRO, 4)}} kjarnar.`,
      tolerance: 0,
      fields: [{ label: 'E', unit: 'kJ', answer, percent: 2, digits: 2, scientific: true }],
      slip: ([typed]) =>
        near(typed, answer * 1000)
          ? 'Þetta er orkan í J. Spurt er um kJ.'
          : near(typed, PER_GRAM * URAN.molar) || near(typed, PER_GRAM * URAN.molar * 1000)
            ? 'Þetta er orkan úr heilu móli, sem vegur 235 g.'
            : near(typed, answer * URAN.molar ** 2) || near(typed, answer * URAN.molar ** 2 * 1000)
              ? `Hér er margfaldað með mólmassanum. Hve mörg mól eru í ${one ? 'einu grammi' : `{${taken} g}`}?`
              : `Reiknaðu fyrst hve mörg mól eru í ${one ? 'grammi' : `{${taken} g}`}, svo hve margir kjarnar og að lokum orkuna.`,
      worked: `{${taken} / 235 = ${formatScientific(moles, 3)} mól}, eða {${formatScientific(moles * AVOGADRO, 3)}} kjarnar. Úr þeim fást {${formatScientific(answer * 1000, 2)} J} = {${formatScientific(answer, 2)} kJ}.`,
    };
  }),
  inVersions('metan', URAN_GRAMS, (grams) => {
    const needed = Number((PER_GRAM * grams).toPrecision(2));
    const moles = needed / METHANE.heat;
    const kg = (moles * METHANE.molar) / 1000;
    return {
      prompt: 'Hve mörg kg af metani þarf að brenna til að fá jafnmikla orku?',
      given: `Úr ${grams === 1 ? 'einu grammi' : `{${printDecimal(grams, 2)} g}`} af úrani-235 fást {${formatScientific(needed, 2)} kJ}.\nVið bruna metans losna {${METHANE.heat} kJ/mól} og mólmassi þess er {${printDecimal(METHANE.molar, 2)} g/mól}.`,
      tolerance: 0,
      fields: [{ label: 'Metan', unit: 'kg', answer: kg, percent: 2, digits: 0 }],
      slip: ([typed]) =>
        near(typed, kg * 1000)
          ? 'Þetta er massinn í g. Spurt er um kg.'
          : near(typed, moles)
            ? 'Þetta er fjöldi móla af metani. Hvað vega þau?'
            : near(typed, moles / METHANE.molar) || near(typed, moles / METHANE.molar / 1000)
              ? 'Hér er deilt með mólmassanum. Hvernig er fundið hvað ákveðinn fjöldi móla vegur?'
              : 'Reiknaðu fyrst hve mörg mól af metani gefa þessa orku og svo hvað þau vega.',
      worked: `{${formatScientific(needed, 2)} / ${METHANE.heat} = ${formatScientific(moles, 3)} mól}, sem vega {${formatScientific(kg * 1000, 2)} g}. Það er um {${printDecimal(kg / 1000, 1)} tonn}.`,
    };
  }),
  inVersions('solarhringur', [3e9, 3.6e9, 1.5e9], (watts) => {
    const energy = watts * DAY;
    const grams = (energy / (C * C)) * 1000;
    return {
      prompt: 'Hve mikið léttist eldsneytið í kjarnaofni á einum sólarhring, í g?',
      given: `Í ofninum losna {${formatScientific(watts, 3)} J} á hverri sekúndu og í sólarhring eru {${spaced(DAY)} s}. {c = ${formatScientific(C, 4)} m/s}.`,
      hint: 'Reiknaðu fyrst hve mikil orka losnar á sólarhring.',
      tolerance: 0,
      fields: [{ label: 'Δm', unit: 'g', answer: grams, percent: 2, digits: 2 }],
      slip: ([typed]) =>
        near(typed, grams / 1000)
          ? 'Þetta er massinn í kg. Spurt er um g.'
          : near(typed, grams / DAY) || near(typed, grams / DAY / 1000)
            ? 'Þetta er massinn sem hverfur á einni sekúndu.'
            : near(typed, energy / C) || near(typed, (energy / C) * 1000)
              ? 'Hér er deilt með c, en í jöfnunni er c í öðru veldi.'
              : 'Í {E = Δm · c²} er orkan þekkt. Hvernig finnst þá Δm?',
      worked: `{E = ${formatScientific(watts, 3)} · ${spaced(DAY)}} = {${formatScientific(energy, 3)} J} og {Δm = E / c²} = {${formatScientific(grams / 1000, 3)} kg}, eða {${printDecimal(grams, 2)} g}.`,
    };
  }),
  {
    id: 'eldsneyti',
    kind: 'choice',
    prompt:
      'Við eina klofnun úrans losnar tífalt meiri orka en við einn samruna vetnis-2 og vetnis-3. Samt fæst meiri orka úr grammi af vetninu. Hvers vegna?',
    options: [
      {
        id: 'lett',
        text: 'Í grammi af vetni eru miklu fleiri kjarnar',
        correct: true,
        why: 'Í hverjum samruna eru 5 kjarnaeindir en 236 í hverri klofnun. Hver kjarnaeind gefur því meira við samrunann.',
      },
      {
        id: 'hiti',
        text: 'Samruninn verður við mun hærri hita og hitinn bætist við orkuna',
        why: 'Hitinn kemur hvarfinu af stað, en hann er ekki orka sem losnar úr kjörnunum.',
      },
      {
        id: 'nifteindir',
        text: 'Nifteindirnar úr klofnuninni taka orkuna með sér',
        why: 'Við samrunann losnar líka nifteind. Berðu frekar saman hvað þarf mikið af efni.',
      },
      {
        id: 'geislavirkt',
        text: 'Vetni-3 er geislavirkt og gefur orku að auki',
        why: 'Orkan úr þeirri sundrun er örlítil miðað við samrunann. Hvað vega efnin?',
      },
    ],
  },
  {
    id: 'thyngra',
    kind: 'choice',
    prompt: `Myndefnin í þessu hvarfi vega {${printDecimal(GAINED, 4)} amu} meira en hvarfefnin. Hvað þýðir það?`,
    given: RUTHERFORD.equation,
    options: [
      {
        id: 'krefst',
        text: 'Hvarfið tekur til sín orku',
        correct: true,
        why: 'Orkan verður að massa. Hér kemur hún með alfaeindinni, sem þarf að vera nógu hröð.',
      },
      {
        id: 'losnar',
        text: 'Orka losnar við hvarfið',
        why: 'Hvort minnkar massinn eða eykst þegar orka fer burt?',
      },
      {
        id: 'jafna',
        text: 'Jafnan er ekki rétt stillt',
        why: 'Leggðu saman efri tölurnar og svo þær neðri. Stemma þær?',
      },
      {
        id: 'omogulegt',
        text: 'Hvarfið getur ekki orðið, því massi varðveitist alltaf',
        why: 'Massinn og orkan varðveitast saman. Rutherford gerði þessa tilraun árið 1919.',
      },
    ],
  },
];

/** Deuterium and tritium, on the page before the practice. */
export const DT: { equation: string; before: Taking; after: Taking } = {
  equation: '²₁H + ³₁H → ⁴₂He + ¹₀n',
  before: ['H-2', 'H-3'],
  after: ['He-4', 'n'],
};
const DT_LOST = lost(DT.before, DT.after);
export const ORKAN_STEPS: readonly { name: string; working: string }[] = [
  {
    name: 'Massinn sem fer inn',
    working: `{${mass('H-2', 6)} + ${mass('H-3', 6)}} = {${printDecimal(massOf(DT.before), 6)} amu}`,
  },
  {
    name: 'Massinn sem kemur út',
    working: `{${mass('He-4', 6)} + 1,008665} = {${printDecimal(massOf(DT.after), 6)} amu}`,
  },
  {
    name: 'Massinn sem hverfur',
    working: `{Δm = ${printDecimal(DT_LOST, 6)} amu} = {${formatScientific(DT_LOST * KG, 4)} kg}`,
  },
  {
    name: 'Orkan í hvert sinn og á hvert mól',
    working: `{${formatScientific(energyOf(DT_LOST), 3)} J}, eða {${formatScientific((energyOf(DT_LOST) * AVOGADRO) / 1000, 3)} kJ/mól}`,
  },
];
