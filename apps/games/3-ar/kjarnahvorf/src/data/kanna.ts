import type { PredictionCard } from '@shared/components';
import { isStable } from '@shared/engine/nuclei';

/**
 * Kanna: four elements are given neutrons until each has a stable nucleus, and the belt of
 * stability is drawn once all four are found. Then two predictions on what an unstable nucleus
 * does: one above the belt, and one with more protons than any stable nucleus has.
 */
export const KANNA_TITLE = 'Kanna';

/** Each starts with as many neutrons as protons, which is stable for the first two alone. */
export const ELEMENTS = [
  { z: 6, name: 'Kolefni', range: [2, 16] },
  { z: 20, name: 'Kalsíum', range: [15, 40] },
  { z: 50, name: 'Tin', range: [49, 88] },
  { z: 82, name: 'Blý', range: [82, 138] },
] as const;

/** What the buttons add to the neutrons. */
export const NEUTRON_STEPS = [-10, -1, 1, 10] as const;

export const stableWith = (z: number, neutrons: number): boolean =>
  isStable({ z, a: z + neutrons });

export const BELTI = {
  heading: 'Hve margar nifteindir þarf kjarninn?',
  body: 'Frumefnin fjögur byrja með jafnmargar nifteindir og róteindir. Breyttu fjölda nifteinda þar til hvert þeirra á stöðugan kjarna.',
  found:
    'Léttir kjarnar eru stöðugir með jafnmargar nifteindir og róteindir en þungir þurfa mun fleiri. Róteindirnar hrinda hver annarri frá sér og nifteindirnar bæta við aðdráttinn. Stöðugu kjarnarnir mynda saman stöðugleikabeltið á kortinu.',
};

export const KOLEFNI: PredictionCard = {
  setup:
    'Kolefni-14 hefur 6 róteindir og 8 nifteindir. Það er fyrir ofan beltið, með of margar nifteindir.',
  question: 'Hvernig kemst kjarninn inn á beltið?',
  options: [
    { id: 'missir', label: 'Hann sendir frá sér tvær nifteindir' },
    { id: 'verdur', label: 'Nifteind í honum verður að róteind' },
    { id: 'ofugt', label: 'Róteind í honum verður að nifteind' },
  ],
  outcome: 'verdur',
  explanation:
    'Þegar nifteind verður að róteind fer rafeind úr kjarnanum, svokölluð betaeind. Eftir verður nitur-14 með 7 af hvoru, sem er stöðugt. Þetta heitir betasundrun.',
};

export const URAN: PredictionCard = {
  setup:
    'Enginn kjarni með fleiri en 83 róteindir er stöðugur. Úran-238 sendir frá sér tvær róteindir og tvær nifteindir í einni eind, alfaeind.',
  question: 'Hvað er eftir þegar alfaeindin er farin?',
  options: [
    { id: 'uran', label: 'Úran, aðeins léttara en áður' },
    { id: 'thorium', label: 'Þóríum, annað frumefni' },
    { id: 'tveir', label: 'Tveir jafnstórir kjarnar' },
  ],
  outcome: 'thorium',
  explanation:
    'Fjöldi róteinda segir hvert frumefnið er. Þær eru nú 90, svo kjarninn er þóríum-234. Í kjarnahvörfum getur eitt frumefni orðið að öðru, en í efnahvörfum aldrei.',
};

export const KANNA_SUMMARY =
  'Kjarni er stöðugur þegar hlutfall nifteinda og róteinda er rétt. Óstöðugur kjarni færist nær beltinu með því að breytast og þá verður hann oftast að öðru frumefni.';
