/**
 * Le Chatelier's law: which way an equilibrium shifts, and why.
 *
 * This is the core of the game and must be right for every stress it offers.
 *
 * What a student reads after an answer comes from here in two parts: `explanationIs`, the law
 * applied to this stress in a sentence or two, and `reasoningIs`, the same shift told in three
 * steps by the rates of the forward and the reverse reaction. Until 2026-12-26 the second part
 * repeated the first with capitals and arrows, and a third text told it once more.
 */

import type { Equilibrium, Molecule, ShiftDirection, ShiftResult, Stress } from '../types';
import { deltaHText } from './numbers';

const inK = (molecule: Molecule): boolean => molecule.phase === 'g' || molecule.phase === 'aq';

/** `myndefnisins` where the side holds one substance, else `myndefnanna`. */
const ofProducts = (eq: Equilibrium): string =>
  eq.products.length === 1 ? 'myndefnisins' : 'myndefnanna';
const ofReactants = (eq: Equilibrium): string =>
  eq.reactants.length === 1 ? 'hvarfefnisins' : 'hvarfefnanna';

/** The second step of every shift: what the faster reaction does to the mixture. */
function whileFaster(eq: Equilibrium, direction: 'left' | 'right'): string {
  return direction === 'right'
    ? `Á meðan framhvarfið er hraðara eykst magn ${ofProducts(eq)} og magn ${ofReactants(eq)} minnkar.`
    : `Á meðan bakhvarfið er hraðara eykst magn ${ofReactants(eq)} og magn ${ofProducts(eq)} minnkar.`;
}

const EQUAL_AGAIN = 'Að lokum verða hvörfin aftur jafn hröð. Þá er komið nýtt jafnvægi';

function concentrationShift(eq: Equilibrium, stress: Stress): ShiftResult {
  const target = stress.target ?? '';
  const isReactantStress = stress.type === 'add-reactant' || stress.type === 'remove-reactant';
  const added = stress.type === 'add-reactant' || stress.type === 'add-product';
  const direction = isReactantStress === added ? 'right' : 'left';
  const where = direction === 'right' ? 'til hægri' : 'til vinstri';
  // The reaction that uses the substance up is the one whose rate its amount sets.
  const uses = isReactantStress ? 'framhvarfið' : 'bakhvarfið';
  const others = isReactantStress ? 'bakhvarfsins' : 'framhvarfsins';

  // Where the substance is alone in K (CO₂ over kalksteinn), the new equilibrium has exactly
  // the concentration the old one had.
  const alone = [...eq.reactants, ...eq.products].filter(inK).length === 1;
  const settled = alone
    ? `${EQUAL_AGAIN}. K er hér einfaldlega [${target}], svo styrkurinn verður sá sami og fyrir álagið.`
    : `${EQUAL_AGAIN}, með ${added ? 'meira' : 'minna'} af ${target} en fyrir álagið.`;

  const undone = alone
    ? added
      ? 'eyðir því sem bætt var við'
      : `myndar ${target} í stað þess sem var fjarlægt`
    : added
      ? 'eyðir þannig hluta af því sem bætt var við'
      : 'myndar þannig aftur hluta af því sem var fjarlægt';

  return {
    direction,
    explanationIs: `${target} er ${isReactantStress ? 'hvarfefni' : 'myndefni'}. Kerfið hliðrast ${where} og ${undone}.`,
    reasoningIs: [
      `${added ? 'Meira' : 'Minna'} er af ${target} en áður, svo ${uses} verður ${
        added ? 'hraðara' : 'hægara'
      }. Hraði ${others} er enn sá sami.`,
      whileFaster(eq, direction),
      settled,
    ],
  };
}

function temperatureShift(eq: Equilibrium, stress: Stress): ShiftResult {
  const { deltaH, type } = eq.thermodynamics;
  const endothermic = type === 'endothermic';
  const heating = stress.type === 'increase-temp';
  const direction = endothermic === heating ? 'right' : 'left';
  const where = direction === 'right' ? 'til hægri' : 'til vinstri';

  const kind = endothermic
    ? `Hvarfið er innvermið (${deltaHText(deltaH)}): framhvarfið tekur til sín varma en bakhvarfið gefur hann frá sér.`
    : `Hvarfið er útvermið (${deltaHText(deltaH)}): framhvarfið gefur frá sér varma en bakhvarfið tekur hann til sín.`;
  const law = heating
    ? `Við hitun hliðrast kerfið ${where}, í þá átt sem tekur til sín varma.`
    : `Við kælingu hliðrast kerfið ${where}, í þá átt sem gefur frá sér varma.`;

  // The reaction that takes heat in has the higher activation energy, so its rate answers more
  // to any change of temperature.
  const takesHeat = endothermic ? 'framhvarfið' : 'bakhvarfið';
  const other = endothermic ? 'bakhvarfið' : 'framhvarfið';
  return {
    direction,
    explanationIs: `${kind} ${law}`,
    reasoningIs: [
      heating
        ? `Við hitun verða bæði hvörfin hraðari, en hraði þess sem tekur til sín varma eykst meira. Hér verður því ${takesHeat} hraðara en ${other}.`
        : `Við kælingu verða bæði hvörfin hægari, en hraði þess sem tekur til sín varma minnkar meira. Hér verður því ${takesHeat} hægara en ${other}.`,
      whileFaster(eq, direction),
      `${EQUAL_AGAIN}. K er ${direction === 'right' ? 'stærra' : 'minna'} en áður, því hitastigið er annað.`,
    ],
  };
}

/** `ekkert gas`, `1 mól af gasi`, `3 mól af gasi`. */
const gas = (moles: number): string => (moles === 0 ? 'ekkert gas' : `${moles} mól af gasi`);

function pressureShift(eq: Equilibrium, stress: Stress): ShiftResult {
  const { reactants, products } = eq.gasMoles;
  const squeezing = stress.type === 'increase-pressure';
  const volume = squeezing
    ? 'Rúmmálið er helmingað, svo styrkur hverrar gastegundar tvöfaldast.'
    : 'Rúmmálið er tvöfaldað, svo styrkur hverrar gastegundar helmingast.';

  if (reactants === 0 && products === 0) {
    return {
      direction: 'none',
      explanationIs:
        'Ekkert gas er í kerfinu. Lausnir, vökvar og föst efni þjappast nánast ekkert saman, svo engin hliðrun verður.',
      reasoningIs: [
        'Þrýstingurinn breytir styrk gastegunda, og hér er engin.',
        'Hraði framhvarfsins og bakhvarfsins er enn sá sami, svo kerfið er áfram í sama jafnvægi.',
      ],
    };
  }

  if (reactants === products) {
    return {
      direction: 'none',
      explanationIs: `Jafnmörg mól af gasi eru hvorum megin í jöfnunni, ${reactants} og ${products}. Þá er engin hlið með færri mól af gasi og engin hliðrun verður.`,
      reasoningIs: [
        volume,
        `Bæði hvörfin nota ${reactants} mól af gasi, svo hraði beggja breytist jafn mikið.`,
        'Hvörfin eru enn jafn hröð. Kerfið er áfram í jafnvægi, aðeins í öðru rúmmáli.',
      ],
    };
  }

  // The side with fewer moles of gas takes up less room.
  const direction: ShiftDirection = squeezing === reactants > products ? 'right' : 'left';
  const where = direction === 'right' ? 'til hægri' : 'til vinstri';
  const more = reactants > products ? 'framhvarfið' : 'bakhvarfið';
  const atMore = reactants > products ? 'framhvarfinu' : 'bakhvarfinu';
  const none = Math.min(reactants, products) === 0;
  return {
    direction,
    explanationIs: `Vinstra megin í jöfnunni ${reactants === 1 || reactants === 0 ? 'er' : 'eru'} ${gas(reactants)} en hægra megin ${gas(products)}. ${
      squeezing ? 'Hærri' : 'Lægri'
    } þrýstingur hliðrar kerfinu til þeirrar hliðar sem hefur ${squeezing ? 'færri' : 'fleiri'} mól af gasi, hér ${where}.`,
    reasoningIs: [
      volume,
      none
        ? `Aðeins ${more} notar gas, svo aðeins hraði þess ${squeezing ? 'eykst' : 'minnkar'}. ${whileFaster(eq, direction)}`
        : `Hraði beggja hvarfa ${squeezing ? 'eykst' : 'minnkar'}, en meira hjá því sem notar fleiri mól af gasi, hér ${atMore}. ${whileFaster(eq, direction)}`,
      `${EQUAL_AGAIN}. K er það sama og áður, því hitastigið breyttist ekki.`,
    ],
  };
}

function catalystShift(): ShiftResult {
  return {
    direction: 'none',
    explanationIs:
      'Hvati flýtir jafn mikið fyrir framhvarfinu og bakhvarfinu. Engin hliðrun verður og K breytist ekki.',
    reasoningIs: [
      'Hvati lækkar virkjunarorku framhvarfsins og bakhvarfsins jafn mikið.',
      'Hraði beggja margfaldast með sömu tölu, svo hvörfin eru enn jafn hröð.',
      'Kerfið er áfram í sama jafnvægi. Hvati styttir aðeins tímann sem tekur að ná jafnvægi.',
    ],
  };
}

/** Which way the equilibrium shifts under a stress, with what the student reads about it. */
export function calculateShift(equilibrium: Equilibrium, stress: Stress): ShiftResult {
  switch (stress.type) {
    case 'add-reactant':
    case 'add-product':
    case 'remove-reactant':
    case 'remove-product':
      return concentrationShift(equilibrium, stress);
    case 'increase-temp':
    case 'decrease-temp':
      return temperatureShift(equilibrium, stress);
    case 'increase-pressure':
    case 'decrease-pressure':
      return pressureShift(equilibrium, stress);
    case 'add-catalyst':
      return catalystShift();
  }
}

/** The stress as its button and the box after it name it. */
export function getStressDescriptionIs({ type, target }: Stress): string {
  switch (type) {
    case 'add-reactant':
      return `Bæta við ${target} (hvarfefni)`;
    case 'add-product':
      return `Bæta við ${target} (myndefni)`;
    case 'remove-reactant':
      return `Fjarlægja ${target} (hvarfefni)`;
    case 'remove-product':
      return `Fjarlægja ${target} (myndefni)`;
    case 'increase-temp':
      return 'Hækka hitastig';
    case 'decrease-temp':
      return 'Lækka hitastig';
    case 'increase-pressure':
      return 'Auka þrýsting: rúmmálið helmingað';
    case 'decrease-pressure':
      return 'Minnka þrýsting: rúmmálið tvöfaldað';
    case 'add-catalyst':
      return 'Bæta við hvata';
  }
}

export const isReactant = (formula: string, equilibrium: Equilibrium): boolean =>
  equilibrium.reactants.some((r) => r.formula === formula);

export const isProduct = (formula: string, equilibrium: Equilibrium): boolean =>
  equilibrium.products.some((p) => p.formula === formula);
