import type { PredictionCard } from '@shared/components';
import { neutrons, nuclide } from '@shared/engine/nuclei';
import { formatScientific, printDecimal } from '@shared/utils';

import {
  AVOGADRO,
  bindingEnergy,
  C,
  looseMass,
  NEUTRON,
  nuclearMass,
  PROTON,
} from '../engine/orka';
import { ATOM_MASS, type NuclideId } from './masses';
import { METHANE_HEAT } from './orkan';

/**
 * Kanna: the student lays loose protons and neutrons against three nuclei on a balance, exactly as
 * many as each nucleus holds, and the loose ones are heavier every time. Then where the mass went,
 * and whether the same holds when methane burns.
 */
export const KANNA_TITLE = 'Kanna';

/** The nuclei on the balance, from the lightest. */
export const WEIGHED = ['He-4', 'Li-7', 'O-16'] as const satisfies readonly NuclideId[];
export type Weighed = (typeof WEIGHED)[number];
export const MOST = 9;

export const pileMass = (protons: number, neutronCount: number): number =>
  protons * PROTON + neutronCount * NEUTRON;
export const matches = (id: Weighed, protons: number, neutronCount: number): boolean =>
  protons === nuclide(id).z && neutronCount === neutrons(id);
/** How much heavier the loose particles are, as the table shows it. */
export const missing = (id: Weighed): number => looseMass(id) - nuclearMass(id);

export const VOGIN = {
  heading: 'Hvort vegur meira?',
  body: 'Settu lausar róteindir og nifteindir á vogina, jafnmargar og eru í kjarnanum á móti. Prófaðu alla þrjá kjarnana.',
  found:
    'Lausu eindirnar eru alltaf þyngri en kjarninn sem er gerður úr þeim og munurinn er meiri eftir því sem kjarninn er stærri. Það sem vantar í kjarnann heitir massarýrð.',
};

const HELIUM_GRAMS = ATOM_MASS['He-4'];
/** Energy released when one mole of helium nuclei forms from loose particles, in kJ. */
export const HELIUM_KJ = (bindingEnergy('He-4') * AVOGADRO) / 1000;
/** The methane that gives as much when it burns, in tonnes. */
export const METHANE_TONNES = ((HELIUM_KJ / METHANE_HEAT) * 16.04) / 1e6;

export const HVERT: PredictionCard = {
  setup:
    'Tvær róteindir og tvær nifteindir renna saman í einn helíumkjarna, sem vegur minna en þær.',
  question: 'Hvað varð um massann sem vantar?',
  options: [
    { id: 'eind', label: 'Hann fór burt með lítilli eind sem sést ekki' },
    { id: 'orka', label: 'Hann fór burt sem orka' },
    { id: 'thettari', label: 'Hann er enn í kjarnanum, sem er bara minni um sig' },
  ],
  outcome: 'orka',
  explanation: `Massi og orka eru tvær hliðar á því sama: {E = mc²}. Þegar {${printDecimal(HELIUM_GRAMS, 0)} g} af helíumkjörnum verða til losna {${formatScientific(HELIUM_KJ, 2)} kJ}. Jafnmikil orka fæst úr bruna {${printDecimal(METHANE_TONNES, 0)} tonna} af metani.`,
};

/** What goes missing when a mole of methane burns, in g. */
export const METHANE_LOSS = ((METHANE_HEAT * 1000) / (C * C)) * 1000;
/** Methane and the oxygen it takes, in g. */
export const METHANE_AND_OXYGEN = 16.04 + 2 * 32;

export const BRUNI: PredictionCard = {
  setup: `Eitt mól af metani brennur með tveimur mólum af súrefni. Saman vega efnin {${printDecimal(METHANE_AND_OXYGEN, 2)} g}, og mikil orka losnar.`,
  question: 'Hvað vega koldíoxíðið og vatnið sem verða til?',
  options: [
    { id: 'jafnt', label: 'Nákvæmlega jafnmikið' },
    { id: 'minna', label: 'Örlítið minna' },
    { id: 'miklu', label: 'Miklu minna' },
  ],
  outcome: 'minna',
  explanation: `Þegar orka losnar minnkar massinn alltaf. Hér vantar {${formatScientific(METHANE_LOSS, 2)} g}, sem engin vog mælir. Þess vegna er óhætt að segja að massi varðveitist í efnahvörfum. Í kjarnahvörfum er munurinn milljónum sinnum meiri.`,
};

export const KANNA_SUMMARY =
  'Kjarni er léttari en eindirnar sem hann er gerður úr. Massinn sem vantar fór burt sem orka þegar kjarninn varð til.';
