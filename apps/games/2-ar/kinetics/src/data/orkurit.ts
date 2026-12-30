import type { ChoiceItem } from '@shared/components/Sections';
import { formatDecimal } from '@shared/utils';
import { fixed, type Slip, type Target } from '@shared/utils/labRun';

/**
 * Orkurit með mörgum skrefum: the energy profile of a reaction that goes in more than one step
 * (book ch. 12.6, m68794, and 12.7 on catalysts). Part 1's catalyst demo draws one hump only.
 *
 * A profile is the energies of its turning points in kJ/mól: the reactants, the top of step 1, the
 * intermediate, the top of step 2 and so on to the products. Everything asked is derived from
 * them. The numbers are this game's own: never take a profile from a class test, which is
 * confidential.
 */

/** The section's name, on its menu card, its bar and its result. */
export const ORKURIT_TITLE = 'Orkurit með mörgum skrefum';

export type Profile = readonly number[];

export const PROFILES = {
  teaching: [0, 60, 20, 45, -30],
  threeSteps: [0, 40, 20, 90, 10, 30, -20],
  twoSteps: [0, 80, 30, 55, -40],
  slowMiddle: [0, 50, -10, 75, 40, 60, -30],
  slowSecond: [0, 30, 10, 90, 50],
  uncatalysed: [0, 100, -30],
  catalysed: [0, 60, 10, 40, -30],
  matchRight: [0, 70, 40, 60, -50],
  matchSlowSecond: [0, 35, 15, 80, -40],
  matchEndothermic: [0, 80, 50, 65, 30],
} satisfies Record<string, Profile>;

export const stepsOf = (profile: Profile): number => (profile.length - 1) / 2;

/** What each step climbs, from the bottom before it to its own top. */
export const activationEnergies = (profile: Profile): number[] =>
  Array.from({ length: stepsOf(profile) }, (_, i) => profile[2 * i + 1] - profile[2 * i]);

/** The step with the highest Ea, counted from 1. */
export function slowStep(profile: Profile): number {
  const energies = activationEnergies(profile);
  return energies.indexOf(Math.max(...energies)) + 1;
}

export const deltaH = (profile: Profile): number => profile[profile.length - 1] - profile[0];

export type Place = 'hvarfefni' | 'tindur' | 'milliefni' | 'myndefni';
export const placeAt = (profile: Profile, index: number): Place =>
  index === 0
    ? 'hvarfefni'
    : index === profile.length - 1
      ? 'myndefni'
      : index % 2 === 1
        ? 'tindur'
        : 'milliefni';

export const letterOf = (index: number): string => 'ABCDEFGHI'[index];

/** An energy as the drawing prints it, with a real minus sign. */
export const energyText = (value: number): string => formatDecimal(value, 0).replace('-', '−');

// ------------------------------------------------------------ places on the curve

export interface PlacesItem {
  id: string;
  prompt: string;
  profile: Profile;
  /** The kind of place asked for: every place of that kind is picked. */
  wanted: 'tindur' | 'milliefni';
  hint: string;
  why: string;
}

export const rightPlaces = ({ profile, wanted }: PlacesItem): number[] =>
  profile.map((_, i) => i).filter((i) => placeAt(profile, i) === wanted);

/** What is wrong with the places picked. Never which ones are right. */
export function placesSlip(item: PlacesItem, picked: readonly number[]): string {
  const kinds = picked.map((i) => placeAt(item.profile, i));
  if (kinds.includes('hvarfefni') || kinds.includes('myndefni'))
    return 'Þú valdir annan enda ferilsins. Þar eru hvarfefnin eða myndefnin.';
  if (item.wanted === 'milliefni' && kinds.includes('tindur'))
    return 'Á tindi er virkjaður komplex. Hann er ekki milliefni, því hann brotnar strax niður.';
  if (item.wanted === 'tindur' && kinds.includes('milliefni'))
    return 'Í dal er milliefni. Virkjaður komplex er þar sem orkan er mest í hverju skrefi.';
  return 'Það vantar stað. Fylgdu ferlinum alla leið frá vinstri til hægri.';
}

export const MILLIEFNI: PlacesItem = {
  id: 'milliefni',
  prompt: 'Hvar á ferlinum er milliefni? Veldu alla staði sem eiga við.',
  profile: PROFILES.twoSteps,
  wanted: 'milliefni',
  hint: 'Milliefni myndast í einu skrefi og eyðist í öðru.',
  why: 'Milliefni er í dal á milli tveggja tinda. Það myndast í skrefinu á undan og eyðist í skrefinu á eftir.',
};

export const KOMPLEX: PlacesItem = {
  id: 'komplex',
  prompt: 'Hvar á ferlinum er virkjaður komplex? Veldu alla staði sem eiga við.',
  profile: PROFILES.threeSteps,
  wanted: 'tindur',
  hint: 'Hvert skref hefur sinn eigin virkjaða komplex.',
  why: 'Virkjaður komplex er efst á hverjum tindi. Skrefin eru þrjú, svo tindarnir eru þrír.',
};

// ------------------------------------------------------------------ choices

export const STEPS: ChoiceItem = {
  id: 'skref',
  prompt: 'Hve mörg skref eru í hvarfinu?',
  inOrder: true,
  hint: 'Hvert skref þarf að komast yfir sína eigin virkjunarorku.',
  options: [
    { id: '1', text: 'Eitt', why: 'Hvarf í einu skrefi hefur aðeins einn tind.' },
    { id: '2', text: 'Tvö', why: 'Þetta er fjöldi dalanna. Hvert skref hefur einn tind.' },
    { id: '3', text: 'Þrjú', correct: true, why: 'Tindarnir eru þrír og hvert skref hefur einn.' },
    {
      id: '5',
      text: 'Fimm',
      why: 'Hér eru bæði tindar og dalir taldir. Hvert skref hefur einn tind.',
    },
  ],
};

export const SLOW: ChoiceItem = {
  id: 'haegt',
  prompt: 'Hvaða skref er hraðatakmarkandi?',
  inOrder: true,
  hint: 'Hraðatakmarkandi skrefið er það hægasta. Það hefur mestu virkjunarorkuna.',
  options: [
    {
      id: '1',
      text: 'Skref 1',
      why: 'Fyrsta skrefið er ekki alltaf hægast. Berðu saman hve hátt þarf að fara í hverju skrefi.',
    },
    {
      id: '2',
      text: 'Skref 2',
      correct: true,
      why: 'Leiðin úr dalnum upp á tindinn er lengst í skrefi 2. Þar er virkjunarorkan mest og skrefið því hægast.',
    },
    {
      id: '3',
      text: 'Skref 3',
      why: 'Mældu frá dalnum á undan tindinum. Hve hátt þarf að fara þaðan í hverju skrefi?',
    },
  ],
};

export interface MatchItem {
  id: string;
  prompt: string;
  hint: string;
  options: readonly { id: string; profile: Profile; why: string; correct?: boolean }[];
}

export const MATCH: MatchItem = {
  id: 'passar',
  prompt:
    'Hvarf fer fram í tveimur skrefum. Fyrra skrefið er hraðatakmarkandi og hvarfið er útvermið. Hvaða orkurit passar?',
  hint: 'Berðu fyrst saman virkjunarorku skrefanna. Athugaðu svo hvort myndefnin eru ofar eða neðar en hvarfefnin.',
  options: [
    {
      id: 'I',
      profile: PROFILES.matchSlowSecond,
      why: 'Hér er seinna skrefið með meiri virkjunarorku.',
    },
    {
      id: 'II',
      profile: PROFILES.matchEndothermic,
      why: 'Fyrra skrefið er hægara hér, en myndefnin eru ofar en hvarfefnin.',
    },
    {
      id: 'III',
      profile: PROFILES.matchRight,
      correct: true,
      why: 'Fyrra skrefið hefur meiri virkjunarorku og myndefnin eru neðar en hvarfefnin.',
    },
  ],
};

// ------------------------------------------------------------------ numbers

const target = (raw: number, slips: Slip[], general: string): Target => ({
  raw,
  printed: { ...fixed(raw, 0), text: energyText(raw) },
  accepts: (value) => Math.abs(value - raw) < 0.5,
  coarse: 'Reiknaðu með tölunum á orkuritinu, án þess að námunda þær.',
  slips,
  general,
});

const second = PROFILES.slowSecond;
const two = PROFILES.twoSteps;
const without = PROFILES.uncatalysed;
const withCatalyst = PROFILES.catalysed;

export interface EnergyItem {
  id: string;
  prompt: string;
  label: string;
  target: Target;
  hint: string;
  why: string;
  /** The answer may be negative, so the field has a key that changes the sign. */
  signed?: boolean;
}

export const EA_SLOW: EnergyItem = {
  id: 'ea',
  prompt: 'Hver er virkjunarorka hraðatakmarkandi skrefsins?',
  label: 'Ea',
  target: target(
    activationEnergies(second)[1],
    [
      { value: second[3], text: 'Þú mældir frá hvarfefnunum. Skrefið byrjar í dalnum á undan.' },
      { value: activationEnergies(second)[0], text: 'Þetta er virkjunarorka hins skrefsins.' },
      {
        value: second[3] - second[4],
        text: 'Þú mældir frá myndefnunum. Hvarfið gengur frá vinstri til hægri.',
      },
    ],
    'Finndu skrefið sem fer hæst upp úr dalnum á undan og reiknaðu muninn á orku tindsins og dalsins.'
  ),
  hint: 'Virkjunarorka skrefs er munurinn á orku tindsins og þess sem er á undan honum.',
  why: `Skref 2 er hægara. Það byrjar í ${energyText(second[2])} og tindurinn er í ${energyText(second[3])}, svo Ea = {${energyText(second[3])} − ${energyText(second[2])} = ${energyText(activationEnergies(second)[1])} kJ/mól}.`,
};

export const DELTA_H: EnergyItem = {
  id: 'dh',
  prompt: 'Hvert er ΔH fyrir heildarhvarfið? Skrifaðu líka formerkið ef það er mínus.',
  label: 'ΔH',
  signed: true,
  target: target(
    deltaH(two),
    [
      {
        value: -deltaH(two),
        text: 'Skoðaðu formerkið. Eru myndefnin ofar eða neðar en hvarfefnin?',
      },
      { value: two[4] - two[1], text: 'Þú mældir frá efsta tindinum. ΔH miðast við hvarfefnin.' },
      { value: two[4] - two[3], text: 'Þú mældir frá seinni tindinum. ΔH miðast við hvarfefnin.' },
      { value: two[4] - two[2], text: 'Þú mældir frá milliefninu. ΔH miðast við hvarfefnin.' },
      { value: two[1], text: 'Þetta er virkjunarorka fyrra skrefsins.' },
    ],
    'ΔH fer aðeins eftir endunum tveimur á ferlinum.'
  ),
  hint: 'ΔH er orka myndefnanna mínus orka hvarfefnanna.',
  why: `ΔH = {${energyText(two[4])} − ${energyText(two[0])} = ${energyText(deltaH(two))} kJ/mól}. Tindarnir og dalurinn skipta ekki máli. Hvarfið er útvermið.`,
};

export const CATALYST: EnergyItem = {
  id: 'hvati',
  prompt: 'Með hvatanum fer hvarfið í tveimur skrefum. Um hve mikið lækkar mesta virkjunarorkan?',
  label: 'Lækkun á Ea',
  target: target(
    activationEnergies(without)[0] - Math.max(...activationEnergies(withCatalyst)),
    [
      {
        value: Math.max(...activationEnergies(withCatalyst)),
        text: 'Þetta er virkjunarorkan með hvata. Spurt er hve mikið hún lækkar.',
      },
      { value: activationEnergies(without)[0], text: 'Þetta er virkjunarorkan án hvata.' },
      {
        value: activationEnergies(without)[0] - activationEnergies(withCatalyst)[1],
        text: 'Þú notaðir seinna skrefið. Berðu saman við skrefið sem hefur meiri virkjunarorku.',
      },
    ],
    'Finndu mestu virkjunarorkuna á hvorum ferli og reiknaðu muninn.'
  ),
  hint: 'Hægasta skrefið með hvata er það sem hefur meiri virkjunarorku.',
  why: `Án hvata er Ea = ${energyText(activationEnergies(without)[0])} kJ/mól. Með hvata er hún mest ${energyText(Math.max(...activationEnergies(withCatalyst)))} kJ/mól, í skrefi 1. Lækkunin er {${energyText(activationEnergies(without)[0])} − ${energyText(Math.max(...activationEnergies(withCatalyst)))} = ${energyText(activationEnergies(without)[0] - Math.max(...activationEnergies(withCatalyst)))} kJ/mól}. ΔH er það sama á báðum leiðum.`,
};
