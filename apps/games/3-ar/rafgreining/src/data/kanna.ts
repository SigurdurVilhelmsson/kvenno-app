import type { PredictionCard } from '@shared/components';

/**
 * Kanna: a power supply set against a sink-kopar cell until the electrons turn round, and then
 * two predictions on what forms where they are pumped in, without water and with it.
 */
export const KANNA_TITLE = 'Kanna';

/** What the cell gives on its own, in volts (its E°ker in the book's table, to two decimals). */
export const OWN_VOLTAGE = 1.1;

/** The settings of the supply, in volts. */
export const SETTINGS = [0, 0.5, 1, 1.1, 1.2, 1.5] as const;

/** Which way the electrons go through the wire: from sink to kopar until the supply is stronger. */
export const flow = (supply: number): 'right' | 'left' | undefined =>
  supply < OWN_VOLTAGE ? 'right' : supply > OWN_VOLTAGE ? 'left' : undefined;

/** The turn is found once it is hit, or once the settings on both sides of it have been tried. */
export const turnFound = (tried: ReadonlySet<number>): boolean =>
  tried.has(OWN_VOLTAGE) || (tried.has(1) && tried.has(1.2));

export const TURN = {
  heading: 'Hvenær snýst straumurinn við?',
  body: 'Ker úr sinki og kopar gefur sjálft {1,10 V}. Hér er spennugjafi settur á móti því. Hækkaðu spennuna og finndu hvenær rafeindirnar snúa við.',
  found:
    'Rafeindirnar snúa við þegar spennugjafinn fer yfir {1,10 V}, spennu kersins sjálfs. Þá oxast kopar og Zn²⁺ verður að sinki, sem gerist aldrei af sjálfu sér. Það heitir rafgreining.',
};

/** What happens in the cell at a setting, in words. */
export const HAPPENS = {
  right: 'Sinkið oxast og leysist upp, og kopar sest á koparinn. Kerið gengur af sjálfu sér.',
  none: 'Engar rafeindir eru á ferð. Spennurnar vega hvor á móti annarri.',
  left: 'Sink sest á sinkið og koparinn oxast og leysist upp. Hvarfið gengur öfugt.',
};

export const MOLTEN: PredictionCard = {
  setup:
    'Salt er hitað þar til það bráðnar. Í kerinu er þá aðeins Na⁺ og Cl⁻, ekkert vatn. Spennugjafinn dælir rafeindum í raftroðið til vinstri.',
  question: 'Hvað myndast við raftroðið til vinstri?',
  options: [
    { id: 'natrium', label: 'Natríummálmur' },
    { id: 'klor', label: 'Klórgas' },
    { id: 'ekkert', label: 'Ekkert, því salt er stöðugt efni' },
  ],
  outcome: 'natrium',
  explanation:
    'Na⁺ tekur við rafeindunum og verður að málmi: {Na⁺ + e⁻ → Na}. Við hitt raftroðið missir Cl⁻ rafeindir og klórgas myndast. Þannig er natríum framleitt.',
};

export const SALTWATER: PredictionCard = {
  setup:
    'Nú er sama salt leyst í vatni. E° er {−2,71 V} þegar Na⁺ tekur við rafeind og {−0,83 V} þegar vatn gerir það.',
  question: 'Hvað myndast við raftroðið til vinstri?',
  options: [
    { id: 'natrium', label: 'Natríummálmur, eins og áður' },
    { id: 'surefni', label: 'Súrefnisgas' },
    { id: 'vetni', label: 'Vetnisgas' },
  ],
  outcome: 'vetni',
  explanation:
    'Vatn tekur mun auðveldar við rafeindum en Na⁺: {2H₂O + 2e⁻ → H₂ + 2OH⁻}. Natríum fæst því ekki úr saltvatni, aðeins úr bráðnu salti.',
};

export const KANNA_SUMMARY =
  'Spennugjafi getur knúið hvarf sem gerist ekki af sjálfu sér. Það efni hvarfast sem þarf til þess minnsta spennu, og í lausn getur það verið vatnið sjálft.';
