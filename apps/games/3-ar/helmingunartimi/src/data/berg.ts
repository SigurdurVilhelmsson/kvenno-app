import type { PracticeItem } from '@shared/components';
import { printDecimal } from '@shared/utils';

import { ageOfRock, moles, near, shareLeft, tHalf, timeTo } from '../engine/sundrun';

/**
 * 5. Aldur bergs: the age from the parent left and the product formed. The product is added to
 * what is left before anything goes into the equation, in moles and not in grams.
 */
export const BERG_TITLE = '5. Aldur bergs';

/** Half-lives in thousand million years, as the ages are given. */
const U = tHalf('U-238') / 1e9;
const TH = tHalf('Th-232') / 1e9;

const PERCENT = (100 * 3) / (3 + 1);
const MOL = { uranium: 2.4, lead: 1.1 };
const MOL_AGE = ageOfRock(MOL.uranium, MOL.lead, U);
const MASS = { uranium: 5, lead: 1.2 };
const MASS_AGE = ageOfRock(moles(MASS.uranium, 238), moles(MASS.lead, 206), U);
const TH_AGE = 2.8;
const TH_LEFT = shareLeft(TH_AGE, TH);
const LEAD_PER_100 = (100 * (1 - TH_LEFT)) / TH_LEFT;

export const BERG_ITEMS: readonly PracticeItem[] = [
  {
    id: 'upphaf',
    kind: 'number',
    prompt: 'Hve mörg prósent af upphaflega úraninu eru eftir í bergsýninu?',
    given:
      'Í sýninu eru {3,0 µmól} af úrani-238 og {1,0 µmól} af blýi-206. Allt blýið varð til úr úraninu.',
    tolerance: 0,
    fields: [{ label: 'Eftir', unit: '%', answer: PERCENT, percent: 1, digits: 0 }],
    slip: ([typed]) =>
      near(typed, 100 / 3)
        ? 'Hér er blýinu deilt með úraninu sem er eftir. Hve mikið úran var í upphafi?'
        : near(typed, 25)
          ? 'Þetta er hlutinn sem hefur sundrast.'
          : 'Hvert blýatóm var einu sinni úranatóm. Hve mikið úran var þá í upphafi?',
    worked:
      'Í upphafi voru {3,0 + 1,0 = 4,0 µmól} af úrani og {3,0 / 4,0 = 0,75} af því eru eftir, eða {75 %}.',
  },
  {
    id: 'molaldur',
    kind: 'number',
    prompt: 'Hve gamalt er bergið, í milljörðum ára?',
    given: `Í sýninu eru {${printDecimal(MOL.uranium, 2)} µmól} af úrani-238 og {${printDecimal(MOL.lead, 2)} µmól} af blýi-206, sem allt varð til úr úraninu. {t½ = 4,47 milljarðar ára}.`,
    hint: 'Finndu fyrst hve mikið úran var í upphafi.',
    tolerance: 0,
    fields: [{ label: 'Aldur', unit: 'milljarðar ára', answer: MOL_AGE, percent: 2, digits: 2 }],
    slip: ([typed]) =>
      near(typed, timeTo(MOL.lead / MOL.uranium, U))
        ? 'Hér er hlutfall blýs og úrans sett í jöfnuna. Í henni á að vera það sem er eftir á móti því sem var í upphafi.'
        : near(typed, timeTo(MOL.lead / (MOL.lead + MOL.uranium), U))
          ? 'Hér er hlutinn sem hefur sundrast settur í jöfnuna. Hvor hlutinn á að vera í henni?'
          : typed < 0
            ? 'Aldur getur ekki verið neikvæður. Var meira eða minna úran í upphafi en núna?'
            : 'Leggðu blýið við úranið til að fá N₀. Þá er ln(N/N₀) = −kt.',
    worked: `{N₀ = 2,40 + 1,10 = 3,50 µmól} og {N/N₀ = 0,686}. Með {k = 0,155} á milljarð ára er {t = 0,377 / 0,155 = ${printDecimal(MOL_AGE, 2)}} milljarðar ára.`,
  },
  {
    id: 'massaldur',
    kind: 'number',
    prompt: 'Hve gamalt er þetta berg, í milljörðum ára?',
    given: `Í sýninu eru {${printDecimal(MASS.uranium, 2)} mg} af úrani-238 og {${printDecimal(MASS.lead, 2)} mg} af blýi-206, sem allt varð til úr úraninu. {t½ = 4,47 milljarðar ára}.`,
    hint: 'Eitt úranatóm verður að einu blýatómi, en þau eru ekki jafnþung.',
    tolerance: 0,
    fields: [{ label: 'Aldur', unit: 'milljarðar ára', answer: MASS_AGE, percent: 2, digits: 2 }],
    slip: ([typed]) =>
      near(typed, ageOfRock(MASS.uranium, MASS.lead, U))
        ? 'Hér eru massarnir lagðir saman. Blýatóm er léttara en úranatómið sem það varð til úr, svo atómin þarf að telja í mólum.'
        : near(typed, timeTo(MASS.lead / MASS.uranium, U))
          ? 'Hér er hlutfall blýs og úrans sett í jöfnuna. Í henni á að vera það sem er eftir á móti því sem var í upphafi.'
          : typed < 0
            ? 'Aldur getur ekki verið neikvæður. Var meira eða minna úran í upphafi en núna?'
            : 'Breyttu fyrst báðum mössunum í mól og leggðu saman.',
    worked: `{5,00 / 238 = 0,0210 mmól} af úrani og {1,20 / 206 = 0,0058 mmól} af blýi. Eftir eru {0,0210 / 0,0268 = 0,783} af úraninu, svo bergið er {${printDecimal(MASS_AGE, 2)}} milljarða ára.`,
  },
  {
    id: 'massahlutfall',
    kind: 'choice',
    prompt: 'Í hvaða aldursgreiningu má nota massahlutfallið beint, án þess að reikna mól?',
    options: [
      {
        id: 'u238',
        text: 'Úran-238 → blý-206',
        why: 'Hér hafa átta alfaeindir farið. Er blýatómið jafnþungt og úranatómið var?',
      },
      {
        id: 'th232',
        text: 'Þóríum-232 → blý-208',
        why: 'Hér hafa sex alfaeindir farið. Er blýatómið jafnþungt og þóríumatómið var?',
      },
      {
        id: 'u235',
        text: 'Úran-235 → blý-207',
        why: 'Hér hafa sjö alfaeindir farið. Er blýatómið jafnþungt og úranatómið var?',
      },
      {
        id: 'rb87',
        text: 'Rúbidíum-87 → strontíum-87',
        correct: true,
        why: 'Massatalan breytist ekki við betasundrun, svo atómin eru nærri jafnþung. Þá er hlutfall massanna líka hlutfall atómanna.',
      },
    ],
  },
  {
    id: 'thorium',
    kind: 'number',
    prompt:
      'Berg er {2,8 milljarða} ára gamalt. Hve mörg blýatóm eru í því á hver {100 atóm} af þóríumi-232?',
    given: 'Þóríum-232 verður að blýi-208. {t½ = 14,0 milljarðar ára}.',
    hint: 'Hve stór hluti af upphaflega þóríuminu er eftir?',
    tolerance: 0,
    fields: [{ label: 'Blýatóm', answer: LEAD_PER_100, percent: 2, digits: 1 }],
    slip: ([typed]) =>
      near(typed, 100 * (1 - TH_LEFT))
        ? 'Þetta er hlutinn sem hefur sundrast af hverjum 100 atómum í upphafi. Nú eru færri en 100 þeirra eftir.'
        : near(typed, 100 * TH_LEFT)
          ? 'Þetta er hlutinn sem er eftir af þóríuminu. Hve mikið blý hefur myndast?'
          : 'Reiknaðu hve stór hluti er eftir og hve stór hefur sundrast. Deildu svo í það sem hefur myndast með því sem er eftir.',
    worked: `Eftir eru {87,1} af hverjum 100 atómum og {12,9} eru orðin að blýi. {12,9 / 87,1 = 0,149}, svo blýatómin eru um {${Math.round(LEAD_PER_100)}} á hver 100.`,
  },
  {
    id: 'argon',
    kind: 'choice',
    prompt:
      'Kalíum-40 í bergi verður að gasinu argoni-40, sem lokast inni. Heit kvika bræðir gamalt berg og það storknar svo aftur. Hvað mælir kalíum-argon-aldurinn?',
    options: [
      {
        id: 'fyrst',
        text: 'Tímann síðan bergið varð fyrst til',
        why: 'Hvað verður um gas sem er lokað inni í bergi þegar bergið bráðnar?',
      },
      {
        id: 'storknun',
        text: 'Tímann síðan bergið storknaði aftur',
        correct: true,
        why: 'Argonið slapp út þegar bergið bráðnaði og klukkan byrjaði aftur á núlli þegar það storknaði.',
      },
      {
        id: 'kalium',
        text: 'Tímann síðan kalíumið varð til',
        why: 'Þá þyrfti allt argon sem hefur myndast frá upphafi að vera enn í berginu. Hvað verður um gas þegar berg bráðnar?',
      },
      {
        id: 'ekkert',
        text: 'Ekkert, því kalíumið er horfið',
        why: 'Það er argonið sem er gas. Kalíumið er enn í berginu og heldur áfram að sundrast.',
      },
    ],
  },
  {
    id: 'hentar',
    kind: 'choice',
    prompt:
      'Berg er um {3 milljarða} ára gamalt. Hvaða samsæta hentar best til að aldursgreina það?',
    options: [
      {
        id: 'c14',
        text: 'Kolefni-14, {5730 ár}',
        why: 'Hve margir helmingunartímar eru þetta og hve mikið væri eftir?',
      },
      {
        id: 'ra226',
        text: 'Radíum-226, {1600 ár}',
        why: 'Radíum sem var í berginu í upphafi er löngu horfið. Það sem finnst er nýmyndað.',
      },
      {
        id: 'u238',
        text: 'Úran-238, {4,5 milljarðar ára}',
        correct: true,
        why: 'Helmingunartíminn er af sömu stærðargráðu og aldurinn. Þá er bæði nóg eftir af úraninu og nóg komið af blýi til að mæla.',
      },
      {
        id: 'bi209',
        text: 'Bismút-209, {1,9 × 10¹⁹ ár}',
        why: 'Þetta er milljörðum sinnum lengri tími en aldur bergsins. Hve mikið hefur þá sundrast?',
      },
    ],
  },
];

/** The example on the page before the practice, one line at a time. */
const EX = { uranium: 4, lead: 1 };
const EX_AGE = ageOfRock(EX.uranium, EX.lead, U);
export const STEPS: readonly { name: string; working: string }[] = [
  { name: 'Úranið í upphafi', working: '{N₀ = 4,0 + 1,0} = {5,0 µmól}' },
  { name: 'Hlutfallið sem er eftir', working: '{N/N₀ = 4,0 / 5,0} = {0,80}' },
  {
    name: 'Sundrunarstuðullinn',
    working: `{k = 0,693 / 4,47} = {${printDecimal(Math.LN2 / U, 3)}} á milljarð ára`,
  },
  {
    name: 'Aldurinn',
    working: `{t = −ln 0,80 / ${printDecimal(Math.LN2 / U, 3)}} = {${printDecimal(EX_AGE, 1)} milljarðar ára}`,
  },
];
