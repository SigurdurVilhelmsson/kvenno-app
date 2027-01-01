import { inVersions, type OrderItem, type PracticeItem } from '@shared/components';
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

/** A count of coulombs or seconds to the nearest `step`, with the space the page uses: `16 440`. */
const whole = (n: number, step = 1): string => {
  const digits = String(Math.round(n / step) * step);
  return digits.length > 4 ? digits.replace(/\B(?=(\d{3})+$)/g, ' ') : digits;
};
/** Three significant figures. */
const figures = (n: number): string => printDecimal(n, 2 - Math.floor(Math.log10(n)));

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
  inVersions(
    'q',
    [
      { amps: 1.5, time: 20 },
      { amps: 2.5, time: 16 },
      { amps: 0.5, time: 40 },
    ],
    ({ amps, time }) => {
      const answer = charge(amps, minutes(time));
      const current = printDecimal(amps, 1);
      return {
        prompt: 'Hve mikil hleðsla fer um kerið?',
        given: `Straumurinn er {${current} A} í {${time} mínútur}. {1 A = 1 C/s}.`,
        tolerance: 0,
        fields: [{ label: 'Q', unit: 'C', answer, percent: 1 }],
        slip: ([typed]) =>
          near(typed, answer / 60)
            ? 'Hér er margfaldað með mínútum. Amper er kúlomb á sekúndu.'
            : near(typed, answer / amps ** 2)
              ? 'Hér er deilt með straumnum. Fer meiri eða minni hleðsla um kerið þegar straumurinn er meiri?'
              : 'Hleðslan er straumur sinnum tími í sekúndum.',
        worked: `${time} mínútur eru {${minutes(time)} s}, svo {Q = ${current} · ${minutes(time)} = ${answer} C}.`,
      };
    }
  ),
  inVersions(
    'mol-e',
    [
      { amps: 2.5, hours: 1 },
      { amps: 1.5, hours: 2 },
      { amps: 3.2, hours: 1 },
    ],
    ({ amps, hours }) => {
      const coulombs = charge(amps, hours * HOUR);
      const answer = molesOfElectrons(coulombs);
      const current = printDecimal(amps, 2);
      return {
        prompt: 'Hve mörg mól af rafeindum fara um kerið?',
        given: `Straumurinn er {${current} A} í {${hours},00 ${hours === 1 ? 'klukkustund' : 'klukkustundir'}}. ${F_GIVEN}.`,
        hint: 'F er hleðsla eins móls af rafeindum. Finndu fyrst hleðsluna.',
        tolerance: 0,
        fields: [{ label: 'n(e⁻)', unit: 'mól', answer, percent: 2, digits: 4 }],
        slip: ([typed]) =>
          near(typed, answer / 60)
            ? 'Tíminn á að vera í sekúndum. Hve margar eru þær í einni klukkustund?'
            : near(typed, 1 / answer)
              ? 'Hér er F deilt með hleðslunni. Eiga mólin að vera fleiri eða færri þegar hleðslan er minni en F?'
              : 'Finndu hleðsluna í kúlombum og deildu í hana með F.',
        worked: `{Q = ${current} · ${hours * HOUR} = ${whole(coulombs)} C} og {${whole(coulombs)} / 96 485 = ${printDecimal(answer, 4)} mól}.`,
      };
    }
  ),
  inVersions<{ metal: 'Cr' | 'Au'; dative: string; name: string; amps: number; time: number }>(
    'krom',
    [
      { metal: 'Cr', dative: 'krómi', name: 'Króm', amps: 4, time: 45 },
      { metal: 'Cr', dative: 'krómi', name: 'Króm', amps: 6, time: 50 },
      { metal: 'Au', dative: 'gulli', name: 'Gull', amps: 2, time: 30 },
    ],
    ({ metal, dative, name, amps, time }) => {
      const coulombs = charge(amps, minutes(time));
      const answer = gramsDeposited(metal, coulombs);
      const z = electronsPerIon(metal);
      const electrons = molesOfElectrons(coulombs);
      return {
        prompt: `Hve mikið af ${dative} sest á katóðuna?`,
        given: `Í lausninni er ${metal}³⁺ og straumurinn er {${amps},0 A} í {${time} mínútur}. ${F_GIVEN}, ${gmol(metal)}.`,
        hint: 'Farðu eftir keðjunni: hleðsla, mól af rafeindum, mól af málmi, grömm.',
        tolerance: 0,
        fields: [{ label: 'm', unit: 'g', answer, percent: 2, digits: 2 }],
        slip: ([typed]) =>
          near(typed, answer * z)
            ? `Hér er gert ráð fyrir einni rafeind á atóm. Hve margar þarf hver ${metal}³⁺?`
            : near(typed, answer * z ** 2)
              ? `Hér er margfaldað með þremur. Gefa þrjú mól af rafeindum fleiri eða færri mól af ${dative}?`
              : near(typed, answer / 60)
                ? 'Tíminn á að vera í sekúndum.'
                : `Reiknaðu skref fyrir skref: hleðslu, mól af rafeindum, mól af ${dative} og loks grömm.`,
        worked: `Hleðslan er {${amps},0 · ${minutes(time)} = ${whole(coulombs)} C} eða {${figures(electrons)} mól} af rafeindum. ${name} er þriðjungur af því, {${figures(electrons / z)} mól}, sem er {${printDecimal(answer, 2)} g}.`,
      };
    }
  ),
  inVersions<{ metal: 'Ni' | 'Cu'; dative: string; grams: number; amps: number }>(
    'nikkel',
    [
      { metal: 'Ni', dative: 'nikkeli', grams: 5, amps: 3 },
      { metal: 'Cu', dative: 'kopar', grams: 4, amps: 2.5 },
      { metal: 'Ni', dative: 'nikkeli', grams: 6, amps: 5 },
    ],
    ({ metal, dative, grams, amps }) => {
      const coulombs = chargeFor(metal, grams);
      const answer = coulombs / amps / 60;
      const moles = grams / molarMass(metal);
      const current = printDecimal(amps, 1);
      return {
        prompt: `Hve margar mínútur tekur að setja {${grams},00 g} af ${dative} á hlut?`,
        given: `Í lausninni er ${metal}²⁺ og straumurinn er {${current} A}. ${F_GIVEN}, ${gmol(metal)}.`,
        hint: 'Nú er keðjan farin öfuga leið, frá grömmum að hleðslu.',
        tolerance: 0,
        fields: [{ label: 't', unit: 'mín', answer, percent: 2, digits: 1 }],
        slip: ([typed]) =>
          near(typed, answer * 60)
            ? 'Þetta er tíminn í sekúndum. Spurt er um mínútur.'
            : near(typed, answer / 2)
              ? `Hér er gert ráð fyrir einni rafeind á atóm. Hve margar þarf hver ${metal}²⁺?`
              : near(typed, answer / 60)
                ? 'Þetta er tíminn í klukkustundum. Spurt er um mínútur.'
                : `Finndu mól af ${dative}, svo mól af rafeindum og hleðsluna. Tíminn er hleðsla deilt með straumi.`,
        worked: `{${grams},00 g} eru {${figures(moles)} mól} af ${metal} og þurfa {${figures(moles * 2)} mól} af rafeindum, {${whole(coulombs, 10)} C}. Það tekur {${whole(coulombs, 10)} / ${current} = ${whole(coulombs / amps, 10)} s}, um {${printDecimal(answer, 0)} mín}.`,
      };
    }
  ),
  inVersions(
    'al',
    [
      { grams: 10, hours: 1 },
      { grams: 15, hours: 2 },
      { grams: 25, hours: 3 },
    ],
    ({ grams, hours }) => {
      const coulombs = chargeFor('Al', grams);
      const answer = coulombs / (hours * HOUR);
      const moles = grams / molarMass('Al');
      return {
        prompt: `Hve mikinn straum þarf til að mynda {${grams},0 g} af áli á {${hours},00 ${hours === 1 ? 'klukkustund' : 'klukkustundum'}}?`,
        given: `Al³⁺ er í bráðnu krýólíti. ${F_GIVEN}, ${gmol('Al')}.`,
        tolerance: 0,
        fields: [{ label: 'I', unit: 'A', answer, percent: 2, digits: 1 }],
        slip: ([typed]) =>
          near(typed, answer / 3)
            ? 'Hér er gert ráð fyrir einni rafeind á atóm. Hve margar þarf hver Al³⁺?'
            : near(typed, answer * 60)
              ? 'Tíminn á að vera í sekúndum. Hve margar eru þær í einni klukkustund?'
              : near(typed, answer / 9)
                ? 'Hér er deilt með þremur. Þarf fleiri eða færri rafeindir en álatóm?'
                : 'Finndu mól af áli, svo mól af rafeindum og hleðsluna. Straumur er hleðsla deilt með tíma.',
        worked: `{${grams},0 g} eru {${figures(moles)} mól} af Al og þurfa {${figures(moles * 3)} mól} af rafeindum, {${whole(coulombs, 100)} C}. Á {${whole(hours * HOUR)} s} er það {${printDecimal(answer, 1)} A}.`,
      };
    }
  ),
  inVersions(
    'klorgas',
    [
      { amps: 5, hours: 2 },
      { amps: 4, hours: 3 },
      { amps: 8, hours: 1 },
    ],
    ({ amps, hours }) => {
      const coulombs = charge(amps, hours * HOUR);
      const electrons = molesOfElectrons(coulombs);
      const answer = (electrons / 2) * MOLAR_VOLUME;
      return {
        prompt: 'Hve margir lítrar af klórgasi myndast við 0 °C og {1 atm}?',
        given: `2Cl⁻ → Cl₂ + 2e⁻\nStraumurinn er {${amps},0 A} í {${hours},0 ${hours === 1 ? 'klukkustund' : 'klukkustundir'}}. ${F_GIVEN}. Eitt mól af gasi er {22,4 L}.`,
        tolerance: 0,
        fields: [{ label: 'V', unit: 'L', answer, percent: 2, digits: 2 }],
        slip: ([typed]) =>
          near(typed, answer * 2)
            ? 'Hér er gert ráð fyrir einni rafeind á sameind. Hve margar losna þegar ein Cl₂ myndast?'
            : near(typed, answer / MOLAR_VOLUME)
              ? 'Þetta eru mólin af klóri. Hve margir lítrar er hvert þeirra?'
              : near(typed, answer / 60)
                ? 'Tíminn á að vera í sekúndum.'
                : 'Finndu mól af rafeindum, svo mól af Cl₂ og loks rúmmálið.',
        worked: `Hleðslan er {${whole(coulombs)} C} eða {${figures(electrons)} mól} af rafeindum. Það gefur {${figures(electrons / 2)} mól} af Cl₂, sem er {${printDecimal(answer, 2)} L}.`,
      };
    }
  ),
  inVersions<{
    metal: 'Au' | 'Cr';
    compound: string;
    dative: string;
    grams: number;
    coulombs: number;
    words: string;
    ion: string;
  }>(
    'gull',
    [
      {
        metal: 'Au',
        compound: 'gulljónarinnar',
        dative: 'gulli',
        grams: 3.94,
        coulombs: 5790,
        words: 'þrjár',
        ion: 'Au³⁺',
      },
      {
        metal: 'Cr',
        compound: 'krómjónarinnar',
        dative: 'krómi',
        grams: 2.6,
        coulombs: 9650,
        words: 'tvær',
        ion: 'Cr²⁺',
      },
    ],
    ({ metal, compound, dative, grams, coulombs, words, ion }) => {
      const electrons = molesOfElectrons(coulombs);
      const moles = grams / molarMass(metal);
      const found = electrons / moles;
      return {
        prompt: `Hver er hleðsla ${compound} í lausninni?`,
        given: `Þegar {${coulombs} C} hafa farið um kerið hafa {${printDecimal(grams, 2)} g} af ${dative} sest á katóðuna. ${F_GIVEN}, ${gmol(metal)}.`,
        hint: `Hve margar rafeindir fóru um kerið fyrir hvert ${metal === 'Au' ? 'gullatóm' : 'krómatóm'}?`,
        tolerance: 0.1,
        fields: [{ label: 'Hleðsla', prefix: '+', answer: Math.round(found), digits: 0 }],
        slip: ([typed]) =>
          Math.abs(typed - 1 / found) < 0.02
            ? `Hér er mólum af ${dative} deilt með mólum af rafeindum. Snúðu hlutfallinu við.`
            : `Finndu mól af rafeindum og mól af ${dative}. Hve margar rafeindir koma á hvert atóm?`,
        worked: `{${coulombs} / 96 485 = ${figures(electrons)} mól} af rafeindum og {${printDecimal(grams, 2)} / ${printDecimal(molarMass(metal), 2)} = ${figures(moles)} mól} af ${dative}. Það eru ${words} rafeindir á atóm: ${ion}.`,
      };
    }
  ),
  inVersions<{
    metal: 'Cu' | 'Ni';
    amps: number;
    got: number;
    make: string;
    dative: string;
    full: string;
  }>(
    'hlutur',
    [
      {
        metal: 'Cu',
        amps: 10,
        got: 9.5,
        make: 'kopar',
        dative: 'kopar',
        full: 'Hve mikill kopar hefði myndast ef hver einasta rafeind hefði farið í hann?',
      },
      {
        metal: 'Ni',
        amps: 8,
        got: 7.9,
        make: 'nikkel',
        dative: 'nikkeli',
        full: 'Hve mikið nikkel hefði myndast ef hver einasta rafeind hefði farið í það?',
      },
      {
        metal: 'Cu',
        amps: 6,
        got: 5,
        make: 'kopar',
        dative: 'kopar',
        full: 'Hve mikill kopar hefði myndast ef hver einasta rafeind hefði farið í hann?',
      },
    ],
    ({ metal, amps, got, make, dative, full }) => {
      const most = gramsDeposited(metal, charge(amps, HOUR));
      const answer = (got / most) * 100;
      return {
        prompt: `Hve stór hluti rafeindanna fór í að mynda ${make}?`,
        given: `Straumurinn var {${printDecimal(amps, 1)} A} í {1,00 klukkustund} og {${printDecimal(got, 1)} g} af ${dative} settust á katóðuna úr lausn með ${metal}²⁺. Einnig sáust loftbólur þar. ${F_GIVEN}, ${gmol(metal)}.`,
        hint: full,
        tolerance: 0,
        fields: [{ label: 'Hluti', unit: '%', answer, percent: 2, digits: 0 }],
        slip: ([typed]) =>
          near(typed, answer / 100)
            ? 'Þetta er hlutfallið. Skrifaðu það í prósentum.'
            : near(typed, answer / 2)
              ? `Hér er gert ráð fyrir einni rafeind á atóm. Hve margar þarf hver ${metal}²⁺?`
              : near(typed, 1e4 / answer)
                ? 'Þetta er meira en 100 %. Hvort á massinn sem fékkst að vera í teljara eða nefnara?'
                : 'Reiknaðu fyrst mesta massa sem hleðslan getur gefið og berðu massann sem fékkst saman við hann.',
        worked: `Hleðslan hefði mest gefið {${printDecimal(most, 2)} g}, og {${printDecimal(got, 1)} / ${printDecimal(most, 2)} = ${printDecimal(answer / 100, 2)}}. Hinar rafeindirnar mynduðu vetni úr vatninu.`,
      };
    }
  ),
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
