import type { OrderItem, PracticeItem } from '@shared/components';
import { FARADAY } from '@shared/engine/cell';
import { printDecimal } from '@shared/utils';

import {
  MOLAR_VOLUME,
  charge,
  chargeFor,
  electronsPerIon,
  gramsDeposited,
  molarMass,
  molesOfElectrons,
  near,
  type Metal,
} from '../engine/rafgreining';

/**
 * 3. Frá straumi til massa: the chain current → charge → moles of electrons → moles → grams,
 * walked both ways. Every key is worked out by `engine/rafgreining.ts`.
 */
export const STRAUMUR_TITLE = '3. Frá straumi til massa';

const minutes = (n: number) => n * 60;
const HOUR = 3600;
const gmol = (metal: Metal) => `{M(${metal}) = ${printDecimal(molarMass(metal), 2)} g/mól}`;
const F_GIVEN = '{F = 96 485 C/mól}';

const Q = charge(1.5, minutes(20));
const N_E = molesOfElectrons(charge(2.5, HOUR));
const CR = gramsDeposited('Cr', charge(4, minutes(45)));
const NI_MINUTES = chargeFor('Ni', 5) / 3 / 60;
const AL_AMPS = chargeFor('Al', 10) / HOUR;
const CL2_LITRES = (molesOfElectrons(charge(5, 2 * HOUR)) / 2) * MOLAR_VOLUME;
/** An unknown gold ion: the charge was picked for Au³⁺ and printed to three figures. */
const GOLD = { coulombs: 5790, grams: 3.94 };
export const GOLD_CHARGE = molesOfElectrons(GOLD.coulombs) / (GOLD.grams / molarMass('Au'));
const CU_FULL = gramsDeposited('Cu', charge(10, HOUR));
const CU_GOT = 9.5;
const SHARE = (CU_GOT / CU_FULL) * 100;

const ION: Record<string, Metal> = { 'Cu²⁺': 'Cu', 'Al³⁺': 'Al', 'Ag⁺': 'Ag', 'Au³⁺': 'Au' };
/** Grams for a mole of electrons, the least first. */
export const MASS_ORDER = Object.keys(ION).sort(
  (a, b) => gramsDeposited(ION[a], FARADAY) - gramsDeposited(ION[b], FARADAY)
);
const massSlip: OrderItem['slip'] = (typed) =>
  typed.every((ion, i) => ion === ['Al³⁺', 'Cu²⁺', 'Ag⁺', 'Au³⁺'][i])
    ? 'Þetta er röðin eftir mólmassa. Hve margar rafeindir þarf hver jón?'
    : 'Deildu mólmassanum með fjölda rafeinda sem hver jón þarf og berðu tölurnar saman.';

export const STRAUMUR_ITEMS: readonly PracticeItem[] = [
  {
    id: 'q',
    kind: 'number',
    prompt: 'Hve mikil hleðsla fer um kerið?',
    given: 'Straumurinn er {1,5 A} í {20 mínútur}. {1 A = 1 C/s}.',
    tolerance: 0,
    fields: [{ label: 'Q', unit: 'C', answer: Q, percent: 1 }],
    slip: ([typed]) =>
      near(typed, 30)
        ? 'Hér er margfaldað með mínútum. Amper er kúlomb á sekúndu.'
        : near(typed, Q / 1.5 / 1.5)
          ? 'Hér er deilt með straumnum. Fer meiri eða minni hleðsla um kerið þegar straumurinn er meiri?'
          : 'Hleðslan er straumur sinnum tími í sekúndum.',
    worked: '20 mínútur eru {1200 s}, svo {Q = 1,5 · 1200 = 1800 C}.',
  },
  {
    id: 'mol-e',
    kind: 'number',
    prompt: 'Hve mörg mól af rafeindum fara um kerið?',
    given: `Straumurinn er {2,50 A} í {1,00 klukkustund}. ${F_GIVEN}.`,
    hint: 'F er hleðsla eins móls af rafeindum. Finndu fyrst hleðsluna.',
    tolerance: 0,
    fields: [{ label: 'n(e⁻)', unit: 'mól', answer: N_E, percent: 2, digits: 4 }],
    slip: ([typed]) =>
      near(typed, N_E / 60)
        ? 'Tíminn á að vera í sekúndum. Hve margar eru þær í einni klukkustund?'
        : near(typed, 1 / N_E)
          ? 'Hér er F deilt með hleðslunni. Eiga mólin að vera fleiri eða færri þegar hleðslan er minni en F?'
          : 'Finndu hleðsluna í kúlombum og deildu í hana með F.',
    worked: `{Q = 2,50 · 3600 = 9000 C} og {9000 / 96 485 = ${printDecimal(N_E, 4)} mól}.`,
  },
  {
    id: 'krom',
    kind: 'number',
    prompt: 'Hve mikið af krómi sest á katóðuna?',
    given: `Í lausninni er Cr³⁺ og straumurinn er {4,0 A} í {45 mínútur}. ${F_GIVEN}, ${gmol('Cr')}.`,
    hint: 'Farðu eftir keðjunni: hleðsla, mól af rafeindum, mól af málmi, grömm.',
    tolerance: 0,
    fields: [{ label: 'm', unit: 'g', answer: CR, percent: 2, digits: 2 }],
    slip: ([typed]) =>
      near(typed, CR * electronsPerIon('Cr'))
        ? 'Hér er gert ráð fyrir einni rafeind á atóm. Hve margar þarf hver Cr³⁺?'
        : near(typed, CR * electronsPerIon('Cr') ** 2)
          ? 'Hér er margfaldað með þremur. Gefa þrjú mól af rafeindum fleiri eða færri mól af krómi?'
          : near(typed, CR / 60)
            ? 'Tíminn á að vera í sekúndum.'
            : 'Reiknaðu skref fyrir skref: hleðslu, mól af rafeindum, mól af krómi og loks grömm.',
    worked: `Hleðslan er {4,0 · 2700 = 10 800 C} eða {0,112 mól} af rafeindum. Króm er þriðjungur af því, {0,0373 mól}, sem er {${printDecimal(CR, 2)} g}.`,
  },
  {
    id: 'nikkel',
    kind: 'number',
    prompt: 'Hve margar mínútur tekur að setja {5,00 g} af nikkeli á hlut?',
    given: `Í lausninni er Ni²⁺ og straumurinn er {3,0 A}. ${F_GIVEN}, ${gmol('Ni')}.`,
    hint: 'Nú er keðjan farin öfuga leið, frá grömmum að hleðslu.',
    tolerance: 0,
    fields: [{ label: 't', unit: 'mín', answer: NI_MINUTES, percent: 2, digits: 1 }],
    slip: ([typed]) =>
      near(typed, NI_MINUTES * 60)
        ? 'Þetta er tíminn í sekúndum. Spurt er um mínútur.'
        : near(typed, NI_MINUTES / 2)
          ? 'Hér er gert ráð fyrir einni rafeind á atóm. Hve margar þarf hver Ni²⁺?'
          : near(typed, NI_MINUTES / 60)
            ? 'Þetta er tíminn í klukkustundum. Spurt er um mínútur.'
            : 'Finndu mól af nikkeli, svo mól af rafeindum og hleðsluna. Tíminn er hleðsla deilt með straumi.',
    worked: `{5,00 g} eru {0,0852 mól} af Ni og þurfa {0,170 mól} af rafeindum, {16 440 C}. Það tekur {16 440 / 3,0 = 5480 s}, um {${printDecimal(NI_MINUTES, 0)} mín}.`,
  },
  {
    id: 'al',
    kind: 'number',
    prompt: 'Hve mikinn straum þarf til að mynda {10,0 g} af áli á {1,00 klukkustund}?',
    given: `Al³⁺ er í bráðnu krýólíti. ${F_GIVEN}, ${gmol('Al')}.`,
    tolerance: 0,
    fields: [{ label: 'I', unit: 'A', answer: AL_AMPS, percent: 2, digits: 1 }],
    slip: ([typed]) =>
      near(typed, AL_AMPS / 3)
        ? 'Hér er gert ráð fyrir einni rafeind á atóm. Hve margar þarf hver Al³⁺?'
        : near(typed, AL_AMPS * 60)
          ? 'Tíminn á að vera í sekúndum. Hve margar eru þær í einni klukkustund?'
          : near(typed, AL_AMPS / 9)
            ? 'Hér er deilt með þremur. Þarf fleiri eða færri rafeindir en álatóm?'
            : 'Finndu mól af áli, svo mól af rafeindum og hleðsluna. Straumur er hleðsla deilt með tíma.',
    worked: `{10,0 g} eru {0,371 mól} af Al og þurfa {1,11 mól} af rafeindum, {107 300 C}. Á {3600 s} er það {${printDecimal(AL_AMPS, 1)} A}.`,
  },
  {
    id: 'klorgas',
    kind: 'number',
    prompt: 'Hve margir lítrar af klórgasi myndast við 0 °C og {1 atm}?',
    given: `2Cl⁻ → Cl₂ + 2e⁻\nStraumurinn er {5,0 A} í {2,0 klukkustundir}. ${F_GIVEN}. Eitt mól af gasi er {22,4 L}.`,
    tolerance: 0,
    fields: [{ label: 'V', unit: 'L', answer: CL2_LITRES, percent: 2, digits: 2 }],
    slip: ([typed]) =>
      near(typed, CL2_LITRES * 2)
        ? 'Hér er gert ráð fyrir einni rafeind á sameind. Hve margar losna þegar ein Cl₂ myndast?'
        : near(typed, CL2_LITRES / MOLAR_VOLUME)
          ? 'Þetta eru mólin af klóri. Hve margir lítrar er hvert þeirra?'
          : near(typed, CL2_LITRES / 60)
            ? 'Tíminn á að vera í sekúndum.'
            : 'Finndu mól af rafeindum, svo mól af Cl₂ og loks rúmmálið.',
    worked: `Hleðslan er {36 000 C} eða {0,373 mól} af rafeindum. Það gefur {0,187 mól} af Cl₂, sem er {${printDecimal(CL2_LITRES, 2)} L}.`,
  },
  {
    id: 'gull',
    kind: 'number',
    prompt: 'Hver er hleðsla gulljónarinnar í lausninni?',
    given: `Þegar {5790 C} hafa farið um kerið hafa {3,94 g} af gulli sest á katóðuna. ${F_GIVEN}, ${gmol('Au')}.`,
    hint: 'Hve margar rafeindir fóru um kerið fyrir hvert gullatóm?',
    tolerance: 0.1,
    fields: [{ label: 'Hleðsla', prefix: '+', answer: Math.round(GOLD_CHARGE), digits: 0 }],
    slip: ([typed]) =>
      Math.abs(typed - 1 / GOLD_CHARGE) < 0.02
        ? 'Hér er mólum af gulli deilt með mólum af rafeindum. Snúðu hlutfallinu við.'
        : 'Finndu mól af rafeindum og mól af gulli. Hve margar rafeindir koma á hvert atóm?',
    worked:
      '{5790 / 96 485 = 0,0600 mól} af rafeindum og {3,94 / 196,97 = 0,0200 mól} af gulli. Það eru þrjár rafeindir á atóm: Au³⁺.',
  },
  {
    id: 'hlutur',
    kind: 'number',
    prompt: 'Hve stór hluti rafeindanna fór í að mynda kopar?',
    given: `Straumurinn var {10,0 A} í {1,00 klukkustund} og {9,5 g} af kopar settust á katóðuna úr lausn með Cu²⁺. Einnig sáust loftbólur þar. ${F_GIVEN}, ${gmol('Cu')}.`,
    hint: 'Hve mikill kopar hefði myndast ef hver einasta rafeind hefði farið í hann?',
    tolerance: 0,
    fields: [{ label: 'Hluti', unit: '%', answer: SHARE, percent: 2, digits: 0 }],
    slip: ([typed]) =>
      near(typed, SHARE / 100)
        ? 'Þetta er hlutfallið. Skrifaðu það í prósentum.'
        : near(typed, SHARE / 2)
          ? 'Hér er gert ráð fyrir einni rafeind á atóm. Hve margar þarf hver Cu²⁺?'
          : near(typed, 1e4 / SHARE)
            ? 'Þetta er meira en 100 %. Hvort á massinn sem fékkst að vera í teljara eða nefnara?'
            : 'Reiknaðu fyrst mesta massa sem hleðslan getur gefið og berðu massann sem fékkst saman við hann.',
    worked: `Hleðslan hefði mest gefið {${printDecimal(CU_FULL, 2)} g}, og {9,5 / ${printDecimal(CU_FULL, 2)} = ${printDecimal(SHARE / 100, 2)}}. Hinar rafeindirnar mynduðu vetni úr vatninu.`,
  },
  {
    id: 'thungast',
    kind: 'order',
    prompt: 'Sama hleðsla fer um fjögur ker. Raðaðu jónunum eftir því hve þungur málmurinn verður.',
    given: `Mólmassi í g/mól: Al ${printDecimal(molarMass('Al'), 1)}, Cu ${printDecimal(molarMass('Cu'), 1)}, Ag ${printDecimal(molarMass('Ag'), 1)}, Au ${printDecimal(molarMass('Au'), 1)}`,
    hint: 'Hvort gefur jón með mikla eða litla hleðslu fleiri atóm fyrir jafnmargar rafeindir?',
    first: 'jónina sem gefur minnstan massa',
    last: 'þá sem gefur mestan',
    things: ['Cu²⁺', 'Au³⁺', 'Al³⁺', 'Ag⁺'],
    order: MASS_ORDER,
    slip: massSlip,
    worked:
      'Fyrir hvert mól af rafeindum fást {9,0 g} af áli, {31,8 g} af kopar, {65,7 g} af gulli og {107,9 g} af silfri. Ag⁺ þarf aðeins eina rafeind.',
  },
];

/** The example on the page before the practice, one link of the chain at a time. */
const CU = charge(2, minutes(30));
export const STEPS: readonly { name: string; working: string }[] = [
  { name: 'Hleðsla', working: `{2,0 A · 1800 s} = {${CU} C}` },
  {
    name: 'Mól af rafeindum',
    working: `{${CU} C / 96 485 C/mól} = {${printDecimal(molesOfElectrons(CU), 4)} mól}`,
  },
  {
    name: 'Mól af kopar: Cu²⁺ + 2e⁻ → Cu',
    working: `{${printDecimal(molesOfElectrons(CU), 4)} mól / 2} = {${printDecimal(molesOfElectrons(CU) / 2, 4)} mól}`,
  },
  {
    name: 'Massi',
    working: `{${printDecimal(molesOfElectrons(CU) / 2, 4)} mól · ${printDecimal(molarMass('Cu'), 2)} g/mól} = {${printDecimal(gramsDeposited('Cu', CU), 2)} g}`,
  },
];
