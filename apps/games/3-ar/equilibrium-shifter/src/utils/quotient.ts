/**
 * What a stress does to Q and to K, in the words and the picture of the panel `Q borið saman
 * við K`.
 *
 * **The whole topic is one distinction:** every stress but a change of temperature moves Q and
 * leaves K alone, and a change of temperature moves K and leaves the mixture alone. So the story
 * is told from the reaction's own fraction: which part of it the stress changed, and what that
 * does to Q. Nothing here needs a number for K, so it holds for the systems the book gives none.
 */

import {
  activeProducts,
  activeReactants,
  kcExpression,
  omittedFromK,
  type Species,
} from '@shared/engine/equilibrium';

import { asReaction, VOLUME_FACTOR } from '../engine/stress';
import type { Equilibrium, ShiftDirection, Stress } from '../types';

export interface QuotientStory {
  /** `Q = [NH₃]² / ([N₂]·[H₂]³)`, the fraction of this reaction. */
  expression: string;
  /** Which substances the fraction leaves out, and why; null where it leaves out none. */
  leftOut: string | null;
  /** Which of the two the stress moved. */
  moved: 'Q' | 'K' | 'none';
  relation: 'Q < K' | 'Q > K' | 'Q = K';
  /** What the stress did to Q, and what it did to K. */
  q: string;
  k: string;
  /** What follows from the two. */
  conclusion: string;
}

const listed = (formulas: string[]): string =>
  formulas.length < 2
    ? formulas.join('')
    : `${formulas.slice(0, -1).join(', ')} og ${formulas[formulas.length - 1]}`;

function leftOutOf(species: Species[]): string | null {
  const solids = species.filter((s) => s.phase === 's').map((s) => s.formula);
  const liquids = species.filter((s) => s.phase === 'l').map((s) => s.formula);
  const parts: string[] = [];
  if (solids.length === 1) parts.push(`${solids[0]} er fast efni og er því ekki í Q.`);
  if (solids.length > 1) parts.push(`${listed(solids)} eru föst efni og eru því ekki í Q.`);
  if (liquids.length) parts.push(`${listed(liquids)} er leysirinn og er því ekki í Q.`);
  return parts.length ? parts.join(' ') : null;
}

/** The moles of gas a side has in the fraction, which is the power its concentrations carry. */
const gasPower = (species: Species[]): number =>
  species.filter((s) => s.phase === 'g').reduce((sum, s) => sum + s.coefficient, 0);

const K_STANDS = 'K breytist ekki, því hitastigið er það sama.';

/** Q after one substance was added or taken away. */
function concentrationLine(stress: Stress, top: Species[], bottom: Species[]): string {
  const formula = `[${stress.target}]`;
  const added = stress.type === 'add-reactant' || stress.type === 'add-product';
  const change = added ? 'stækkar' : 'minnkar';
  if (bottom.length === 0) {
    return top.length === 1
      ? `Q er hér einfaldlega ${formula}, svo Q ${change} með því.`
      : `Q er hér margfeldi og ${formula} er annar þátturinn. Hann ${change}, svo Q ${change} líka.`;
  }
  return bottom.some((s) => s.formula === stress.target)
    ? `${formula} er í nefnara brotsins. Nefnarinn ${change}, svo Q ${added ? 'minnkar' : 'stækkar'}.`
    : `${formula} er í teljara brotsins. Teljarinn ${change}, svo Q ${change} líka.`;
}

/** `4 sinnum stærri`, `helmingi minni`. */
const times = (factor: number, squeezing: boolean): string =>
  factor === 2
    ? squeezing
      ? 'tvöfalt stærri'
      : 'helmingi minni'
    : `${factor} sinnum ${squeezing ? 'stærri' : 'minni'}`;

/** Q after the vessel was made half or twice the size. */
function pressureLine(stress: Stress, top: Species[], bottom: Species[]): string {
  const squeezing = stress.type === 'increase-pressure';
  const volume = squeezing
    ? 'Styrkur hverrar gastegundar tvöfaldast.'
    : 'Styrkur hverrar gastegundar helmingast.';
  const above = VOLUME_FACTOR ** gasPower(top);
  if (bottom.length === 0) {
    return `${volume} Q er hér einfaldlega ${top.map((s) => `[${s.formula}]`).join('·')}, svo Q ${
      squeezing ? 'stækkar' : 'minnkar'
    } líka.`;
  }
  const below = VOLUME_FACTOR ** gasPower(bottom);
  if (above === below) {
    return `${volume} Teljarinn og nefnarinn verða báðir ${times(above, squeezing)}, svo Q breytist ekki.`;
  }
  const grows = squeezing === above > below;
  return `${volume} Teljarinn verður ${times(above, squeezing)} en nefnarinn ${times(below, squeezing)}, svo Q ${
    grows ? 'stækkar' : 'minnkar'
  }.`;
}

const CONCLUSION: Record<ShiftDirection, string> = {
  right:
    'Nú er Q < K. Kerfið hliðrast til hægri og við það stækkar Q þar til það er aftur jafnt K.',
  left: 'Nú er Q > K. Kerfið hliðrast til vinstri og við það minnkar Q þar til það er aftur jafnt K.',
  none: 'Q er enn jafnt K, svo engin hliðrun verður.',
};

export function quotientStory(
  equilibrium: Equilibrium,
  stress: Stress,
  direction: ShiftDirection
): QuotientStory {
  const reaction = asReaction(equilibrium);
  const top = activeProducts(reaction);
  const bottom = activeReactants(reaction);
  const story = {
    expression: kcExpression(reaction).replace(/^Kc/, 'Q'),
    leftOut: leftOutOf(omittedFromK(reaction)),
    relation: ({ right: 'Q < K', left: 'Q > K', none: 'Q = K' } as const)[direction],
    conclusion: CONCLUSION[direction],
  };

  if (stress.type === 'add-catalyst') {
    return {
      ...story,
      moved: 'none',
      q: 'Hvati kemur hvergi fyrir í Q, svo Q breytist ekki.',
      k: K_STANDS,
    };
  }

  if (stress.type === 'increase-temp' || stress.type === 'decrease-temp') {
    const heating = stress.type === 'increase-temp';
    return {
      ...story,
      moved: 'K',
      q: 'Q breytist ekki í fyrstu, því blandan er sú sama og áður.',
      k: `K ${direction === 'right' ? 'stækkar' : 'minnkar'} við ${heating ? 'hitun' : 'kælingu'}, því hvarfið er ${
        equilibrium.thermodynamics.type === 'endothermic' ? 'innvermið' : 'útvermið'
      }.`,
    };
  }

  const pressure = stress.type === 'increase-pressure' || stress.type === 'decrease-pressure';
  return {
    ...story,
    moved: direction === 'none' ? 'none' : 'Q',
    q: pressure ? pressureLine(stress, top, bottom) : concentrationLine(stress, top, bottom),
    k: K_STANDS,
  };
}
