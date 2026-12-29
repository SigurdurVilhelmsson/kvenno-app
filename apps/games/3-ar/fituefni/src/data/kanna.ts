import type { PredictionOption } from '@shared/components';
import type { Rule } from '@shared/components/Sections';

import type { FattyAcid } from '../engine/fat';
import {
  ALPHA_LINOLENIC,
  ARACHIDIC,
  ARACHIDONIC,
  degrees,
  LAURIC,
  LINOLEIC,
  MYRISTIC,
  OLEIC,
  PALMITIC,
  PALMITOLEIC,
  STEARIC,
} from './acids';

export const KANNA_TITLE = 'Hvað bráðnar fyrst?';

export const FIRST = {
  setup:
    'Þessar fitusýrur hafa báðar 18 kolefni. Önnur er með cis-tvítengi í miðri keðju. Þær eru kældar þar til báðar eru fastar og síðan hitaðar hægt.',
  question: 'Hvor bráðnar fyrst?',
  options: [
    { id: STEARIC.id, label: 'Sterínsýra' },
    { id: OLEIC.id, label: 'Olíusýra' },
    { id: 'samtimis', label: 'Báðar við sama hitastig' },
  ] satisfies PredictionOption[],
  outcome: OLEIC.id,
  explanation: `Olíusýra bráðnar við ${degrees(OLEIC.melts!)} en sterínsýra við ${degrees(STEARIC.melts!)}. Beinar keðjur leggjast þétt saman og London-kraftarnir halda þeim fast. Cis-tvítengið beygir keðjuna og þá komast sameindirnar verr hver að annarri.`,
};

/** Every acid the search holds: its carbons and how many double bonds it has. */
export const SEARCHED: readonly FattyAcid[] = [
  LAURIC,
  MYRISTIC,
  PALMITIC,
  STEARIC,
  ARACHIDIC,
  PALMITOLEIC,
  OLEIC,
  LINOLEIC,
  ALPHA_LINOLENIC,
  ARACHIDONIC,
];
export const CARBONS: readonly number[] = [12, 14, 16, 18, 20];
export const withCarbons = (carbons: number): readonly FattyAcid[] =>
  SEARCHED.filter((each) => each.carbons === carbons);

/** Both comparisons have been seen: two lengths with no double bond, and one length with and without. */
export function comparedBoth(seen: readonly FattyAcid[]): boolean {
  const straight = seen.filter(({ double }) => double.length === 0);
  return (
    straight.length >= 2 &&
    straight.some(({ carbons }) =>
      seen.some((other) => other.carbons === carbons && other.double.length > 0)
    )
  );
}

export const ROOM = 20;

export const SEARCH = {
  heading: 'Hvað ræður bræðslumarkinu?',
  body: 'Prófaðu mislangar keðjur án tvítengja. Prófaðu líka jafnlangar keðjur með og án tvítengja. Cis-tvítengi eru í öllum ómettuðu sýrunum.',
  question: 'Hvað ræður bræðslumarkinu?',
  rules: [
    {
      id: 'ofugt',
      text: 'Löng keðja lækkar það og tvítengi hækka það',
      reply: 'Skoðaðu punktana sem eru merktir 0. Hvert stefna þeir þegar kolefnum fjölgar?',
    },
    {
      id: 'rett',
      text: 'Löng keðja hækkar það og tvítengi lækka það',
      reply: null,
    },
    {
      id: 'lengd',
      text: 'Lengd keðjunnar ræður því ein',
      reply: 'Berðu saman tvo punkta með jafnmörgum kolefnum en mismörgum tvítengjum.',
    },
  ] satisfies Rule[],
  found: `Löng keðja snertir nágranna sinn á fleiri stöðum og kraftarnir á milli þeirra verða sterkari. Cis-tvítengi beygir keðjuna og þá komast sameindirnar ekki þétt saman. Mestu munar um fyrsta tvítengið: með {18 kolefnum} fellur bræðslumarkið úr {${degrees(STEARIC.melts!)}} í {${degrees(OLEIC.melts!)}}.`,
};

/**
 * The saturated share of two fats, in percent of their fatty acids, from the composition table of
 * OpenStax Organic Chemistry (table 27.2). Butter's short acids are not in the table's columns;
 * they are saturated too, so its share is what the unsaturated ones leave.
 */
export const BUTTER = { name: 'Smjör', saturated: 100 - (25 + 5) };
export const OLIVE = { name: 'Ólífuolía', saturated: 100 - (80 + 7) };

export const FRIDGE = {
  setup:
    'Smjör er fast við stofuhita en ólífuolía er fljótandi. Fitan í báðum er úr löngum keðjum fitusýra.',
  question: 'Í hvorri fitunni er stærri hluti fitusýranna mettaður, án tvítengja?',
  options: [
    { id: 'smjor', label: 'Smjöri' },
    { id: 'olia', label: 'Ólífuolíu' },
    { id: 'jafnt', label: 'Hlutfallið er svipað' },
  ] satisfies PredictionOption[],
  outcome: 'smjor',
  explanation:
    'Mest er af olíusýru í ólífuolíu og beygðar keðjur hennar halda olíunni fljótandi. Í smjöri eru beinar, mettaðar keðjur í meirihluta.',
};

export const SUMMARY =
  'Beinar keðjur leggjast þétt saman og bráðna við hátt hitastig. Cis-tvítengi beygir keðjuna og lækkar bræðslumarkið. Þess vegna er mettuð fita oftast föst við stofuhita en ómettuð fita fljótandi.';
