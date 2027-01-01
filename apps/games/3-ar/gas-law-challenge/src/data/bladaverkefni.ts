import {
  molarMass,
  type PaperSlot,
  type PaperTask,
  toDecimals,
  toFigures,
} from '@shared/components/PaperTasks';

import { R } from '../types';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`). The substances and the
 * numbers are this game's own, and each step is worked out from the numbers printed before it.
 * Never take a task or a number from a class test, which is confidential.
 */
const R_TEXT = '0,08206 L·atm/(mól·K)';
const kelvin = (celsius: number) => toDecimals(celsius + 273.15, 0);

// -------------------------------------------- 1. from grams to a volume of gas

const volumeTask = (given: {
  id: string;
  story: string;
  solid: string;
  gas: string;
  equation: string;
  /** Moles of the gas for each mole of the solid, as the equation's two coefficients. */
  ratio: readonly [gas: number, solid: number];
  grams: number;
  celsius: number;
  atm: number;
}): PaperTask => {
  const { solid, gas, ratio } = given;
  const grams = toFigures(given.grams);
  const mass = molarMass(solid);
  const moles = toFigures(grams.value / mass.value);
  const gasMoles = toFigures((moles.value * ratio[0]) / ratio[1]);
  const t = kelvin(given.celsius);
  const p = toFigures(given.atm);
  const volume = toFigures((gasMoles.value * R * t.value) / p.value);
  return {
    id: given.id,
    heading: 'Hve mikið gas myndast?',
    task: [
      given.story.replace('#', `{${grams.text} g}`),
      given.equation.replace(/^(.*?) (→ .*)$/, '{$1} {$2}'),
      `Hitinn er ${given.celsius} °C og þrýstingurinn {${p.text} atm}.`,
    ],
    parts: [
      `Hve mörg mól af ${gas} myndast ef allt efnið hvarfast?`,
      `Hvert er rúmmál ${gas}?`,
      'Hvernig breytist rúmmálið ef sama hvarf fer fram við hærri hita og sama þrýsting? Útskýrðu.',
    ],
    solution: [
      `a) {n(${solid}) = ${grams.text} g / ${mass.text} g/mól} {= ${moles.text} mól}`,
      `{n(${gas}) = ${moles.text} mól × ${ratio[0]} / ${ratio[1]}} {= ${gasMoles.text} mól}`,
      `b) {T = ${given.celsius} + 273 = ${t.text} K} og {V = nRT / P}`,
      `{V = ${gasMoles.text} mól} {× ${R_TEXT}} {× ${t.text} K / ${p.text} atm} {= ${volume.text} L}`,
      'c) Rúmmálið verður meira. Sameindirnar hreyfast hraðar við hærri hita, svo gasið þenst út þar til þrýstingurinn er aftur sá sami og úti. V er í réttu hlutfalli við T í kelvin.',
    ],
    checks: [
      { id: 'hlutfall', text: 'Ég notaði stuðlana í jöfnunni til að fara á milli efnanna.' },
      { id: 'kelvin', text: 'Hitinn er í kelvin.' },
      { id: 'jafna', text: 'Jafnan V = nRT / P er á blaðinu áður en tölurnar eru settar inn.' },
      { id: 'einingar', text: 'Einingarnar í R passa við einingarnar á P og V.' },
      { id: 'skyring', text: 'Skýringin nefnir hraða sameindanna, ekki aðeins jöfnuna.' },
    ],
  };
};

const VOLUME: readonly PaperTask[] = [
  volumeTask({
    id: 'gas-sink',
    story: '# af sinki eru settar í saltsýru sem nóg er af.',
    solid: 'Zn',
    gas: 'H₂',
    equation: 'Zn(s) + 2HCl(aq) → ZnCl₂(aq) + H₂(g)',
    ratio: [1, 1],
    grams: 3.2,
    celsius: 21,
    atm: 0.985,
  }),
  volumeTask({
    id: 'gas-klorat',
    story: '# af kalíumklórati eru hituð þar til allt saltið er klofnað.',
    solid: 'KClO₃',
    gas: 'O₂',
    equation: '2KClO₃(s) → 2KCl(s) + 3O₂(g)',
    ratio: [3, 2],
    grams: 4.5,
    celsius: 27,
    atm: 1.02,
  }),
  volumeTask({
    id: 'gas-al',
    story: '# af áli eru settar í saltsýru sem nóg er af.',
    solid: 'Al',
    gas: 'H₂',
    equation: '2Al(s) + 6HCl(aq) → 2AlCl₃(aq) + 3H₂(g)',
    ratio: [3, 2],
    grams: 0.81,
    celsius: 18,
    atm: 0.97,
  }),
];

// ------------------------------------------------------- 2. partial pressures

const mixtureTask = (given: {
  id: string;
  litres: number;
  celsius: number;
  gases: readonly [formula: string, name: string, grams: number][];
}): PaperTask => {
  const t = kelvin(given.celsius);
  const litres = toFigures(given.litres);
  const gases = given.gases.map(([formula, name, g]) => {
    const grams = toFigures(g);
    const mass = molarMass(formula);
    const moles = toFigures(grams.value / mass.value);
    const pressure = toFigures((moles.value * R * t.value) / litres.value);
    return { formula, name, grams, mass, moles, pressure };
  });
  const [one, other] = gases;
  const total = toFigures(one.pressure.value + other.pressure.value);
  const share = toFigures(one.moles.value / (one.moles.value + other.moles.value));
  return {
    id: given.id,
    heading: 'Tvær lofttegundir í einni flösku',
    task: [
      `Í {${litres.text} L} flösku við ${given.celsius} °C eru {${one.grams.text} g} af ${one.formula} og {${other.grams.text} g} af ${other.formula}.`,
    ],
    parts: [
      'Reiknaðu hlutþrýsting hvorrar lofttegundar.',
      'Hver er heildarþrýstingurinn?',
      `Hvert er mólhlutfall ${one.formula}?`,
      `Hvað verður um hlutþrýsting ${one.formula} ef meira af ${other.formula} er dælt í flöskuna við sama hita? Útskýrðu.`,
    ],
    solution: [
      `a) {n(${one.formula}) = ${one.grams.text} g / ${one.mass.text} g/mól} {= ${one.moles.text} mól} og {n(${other.formula}) = ${other.grams.text} g / ${other.mass.text} g/mól} {= ${other.moles.text} mól}`,
      ...gases.map(
        ({ formula, moles, pressure }) =>
          `{P(${formula}) = ${moles.text} mól} {× ${R_TEXT}} {× ${t.text} K / ${litres.text} L} {= ${pressure.text} atm}`
      ),
      `b) {P = ${one.pressure.text} atm + ${other.pressure.text} atm} {= ${total.text} atm}`,
      `c) {X = ${one.moles.text} / (${one.moles.text} + ${other.moles.text})} {= ${share.text}}`,
      `d) Hann breytist ekki. Sameindir ${one.formula} eru jafn margar í sama rúmmáli við sama hita, svo þær rekast jafn oft á veggina. Heildarþrýstingurinn hækkar og mólhlutfall ${one.formula} lækkar.`,
    ],
    checks: [
      { id: 'mol', text: 'Ég breytti grömmum í mól fyrir hvora lofttegund.' },
      { id: 'rummal', text: 'Ég notaði allt rúmmál flöskunnar fyrir báðar lofttegundirnar.' },
      { id: 'hlutfall', text: 'Mólhlutfallið er á milli 0 og 1 og án einingar.' },
      { id: 'skyring', text: 'Ég útskýrði með árekstrum sameindanna hvers vegna ekkert breytist.' },
    ],
  };
};

const MIXTURE: readonly PaperTask[] = [
  mixtureTask({
    id: 'blanda-he',
    litres: 5,
    celsius: 20,
    gases: [
      ['He', 'helín', 1.2],
      ['N₂', 'nitur', 5.6],
    ],
  }),
  mixtureTask({
    id: 'blanda-o2',
    litres: 8,
    celsius: 25,
    gases: [
      ['O₂', 'súrefni', 6.4],
      ['CO₂', 'koldíoxíð', 11],
    ],
  }),
];

// --------------------------------------------------------- 3. find the mistake

const MISTAKE: PaperTask = (() => {
  const [cold, hot] = [kelvin(20), kelvin(40)];
  const ratio = toFigures(hot.value / cold.value);
  return {
    id: 'villa-hiti',
    heading: 'Tvöfaldast þrýstingurinn?',
    task: [
      'Loft er í lokuðum stálkút. Þrýstingurinn er {1,50 atm} við 20 °C. Kúturinn hitnar í 40 °C. Nemandi segir: „Hitinn tvöfaldast, svo þrýstingurinn verður {3,00 atm}.“',
    ],
    parts: [
      'Hvað er rangt við þetta?',
      'Reiknaðu réttan þrýsting.',
      'Útskýrðu með sameindum hvers vegna þrýstingurinn hækkar.',
    ],
    solution: [
      'a) Hitinn tvöfaldast ekki, því núllið á Celsíuskvarðanum er ekki enginn hiti. Hlutfallið gildir aðeins í kelvin, þar sem 0 K er alkul.',
      `b) {T₁ = 20 + 273 = ${cold.text} K} og {T₂ = 40 + 273 = ${hot.text} K}. Rúmmál og mól eru föst, svo {P₁ / T₁ = P₂ / T₂}.`,
      `{P₂ = 1,50 atm × ${hot.text} K / ${cold.text} K} {= ${toFigures((1.5 * hot.value) / cold.value).text} atm}`,
      'c) Við hærri hita hreyfast sameindirnar hraðar. Þær rekast oftar og fastar á veggi kútsins og þrýstingurinn er einmitt það.',
    ],
    checks: [
      { id: 'kelvin', text: 'Ég skrifaði hvers vegna hitinn þarf að vera í kelvin.' },
      { id: 'fast', text: 'Ég tók fram hvaða stærðir breytast ekki.' },
      {
        id: 'mat',
        text: `Svarið er aðeins ${toFigures((ratio.value - 1) * 100, 1).text} % hærra en 1,50 atm, ekki tvöfalt.`,
      },
      { id: 'sameindir', text: 'Skýringin nefnir bæði hve oft og hve fast sameindirnar rekast á.' },
    ],
  };
})();

export const PAPER_TASKS: readonly PaperSlot[] = [VOLUME, MIXTURE, MISTAKE];
