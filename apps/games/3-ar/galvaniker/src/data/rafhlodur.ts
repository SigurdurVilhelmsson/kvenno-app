import { inVersions, type PracticeItem } from '@shared/components';
import { E, givenE } from '@shared/engine/potentials';
import { printDecimal } from '@shared/utils';

/**
 * 7. Rafhlöður og efnarafalar: the same cell, built to be used (17.5 in the Icelandic book, whose
 * voltages and half-reactions these are). Siggi asked for it on 2027-01-01; the course sets no
 * calculation on it, so there are only two, and both are short.
 */
export const RAFHLODUR_TITLE = '7. Rafhlöður og efnarafalar';

export const ALKALINE_ANODE = 'Zn + 2OH⁻ → ZnO + H₂O + 2e⁻';
export const ALKALINE_CATHODE = '2MnO₂ + H₂O + 2e⁻ → Mn₂O₃ + 2OH⁻';
export const LEAD_ANODE = 'Pb + HSO₄⁻ → PbSO₄ + H⁺ + 2e⁻';

/** A hydrogen fuel cell, both halves written in acid. */
export const FUEL_CELL = Math.round((E('O2/H2O') - E('H+/H2')) * 100) / 100;

const near = (a: number, b: number) => Math.abs(a - b) < 0.011;

export const RAFHLODUR_ITEMS: readonly PracticeItem[] = [
  {
    id: 'skaut',
    kind: 'choice',
    prompt: 'Hvort er sinkið í alkalínrafhlöðu anóða eða katóða, og hvor póll er það?',
    given: `${ALKALINE_ANODE}\n${ALKALINE_CATHODE}`,
    hint: 'Hvort oxast sinkið eða afoxast?',
    options: [
      {
        id: 'anoda-minus',
        text: 'Anóða og mínuspóll',
        correct: true,
        why: 'Sinkið oxast og lætur rafeindir af hendi. Þær fara þaðan út í tækið, svo þar er mínuspóllinn.',
      },
      {
        id: 'anoda-plus',
        text: 'Anóða og plúspóll',
        why: 'Hlutverkið er rétt. En hvaðan koma rafeindirnar út úr rafhlöðunni?',
      },
      {
        id: 'katoda-minus',
        text: 'Katóða og mínuspóll',
        why: 'Póllinn er réttur. En hvað heitir raftroðið þar sem oxunin verður?',
      },
      {
        id: 'katoda-plus',
        text: 'Katóða og plúspóll',
        why: 'Hvorum megin í sinkjöfnunni standa rafeindirnar?',
      },
    ],
  },
  {
    id: 'staerd',
    kind: 'choice',
    prompt:
      'AA-rafhlaða er miklu stærri en AAA-rafhlaða af sömu gerð. Hvað er meira í þeirri stærri?',
    hint: 'Hvað ræður spennu kersins? Breytist það með magni efnanna?',
    options: [
      {
        id: 'hledsla',
        text: 'Hleðslan sem hún getur skilað, en ekki spennan',
        correct: true,
        why: 'Sömu efni gefa sömu spennu. Meira af þeim gefur fleiri rafeindir, svo rafhlaðan endist lengur.',
      },
      {
        id: 'spenna',
        text: 'Spennan, en ekki hleðslan sem hún getur skilað',
        why: 'Í báðum eru sömu hálfhvörf. Er E°cell margfaldað með stuðlunum?',
      },
      {
        id: 'baedi',
        text: 'Bæði spennan og hleðslan',
        why: 'Hleðslan er rétt. En í báðum eru sömu hálfhvörf. Hvernig er spennan þá?',
      },
      {
        id: 'hvorugt',
        text: 'Hvorki spennan né hleðslan',
        why: 'Spennan er rétt. En hvor rafhlaðan hefur meira sink til að oxast?',
      },
    ],
  },
  inVersions<{ one: number; all: number; what: string; kind: string }>(
    'rod',
    [
      { one: 2, all: 12, what: '{12 V} bílarafgeymi', kind: 'blýsýruker' },
      { one: 3.7, all: 11.1, what: '{11,1 V} rafhlöðu í fartölvu', kind: 'liþíumjónaker' },
    ],
    ({ one, all, what, kind }) => {
      const cells = Math.round(all / one);
      return {
        prompt: `Hve mörg ker þarf að raðtengja til að fá ${what}?`,
        given: `Hvert ${kind} gefur {${printDecimal(one)} V}.`,
        tolerance: 0,
        fields: [{ label: 'Fjöldi', unit: 'ker', answer: cells, percent: 0.1, digits: 0 }],
        slip: ([typed]) =>
          near(typed, one * all)
            ? 'Hér er margfaldað. Hve oft kemst spenna eins kers fyrir í heildarspennunni?'
            : near(typed, 1)
              ? 'Eitt ker gefur aðeins sína eigin spennu. Hvað verður um spennuna þegar ker eru raðtengd?'
              : 'Spennur kera sem eru raðtengd leggjast saman.',
        worked: `Spennurnar leggjast saman: {${printDecimal(all)} V / ${printDecimal(one)} V = ${cells}} ker.`,
      };
    }
  ),
  {
    id: 'hlada',
    kind: 'choice',
    prompt: 'Bílvélin hleður rafgeyminn. Hvað verður þá um PbSO₄ á raftroðinu úr blýi?',
    given: `Þegar rafgeymirinn gefur straum:\n${LEAD_ANODE}`,
    hint: 'Við hleðslu fer hvarfið í hina áttina.',
    options: [
      {
        id: 'afoxast',
        text: 'Það afoxast í Pb',
        correct: true,
        why: 'Rafeindunum er ýtt til baka inn í raftroðið og hvarfið snýst við. Það krefst orku, því það gerist ekki af sjálfu sér.',
      },
      {
        id: 'oxast',
        text: 'Það oxast í Pb',
        why: 'Myndefnið er rétt. En hvort tekur Pb²⁺ við rafeindum eða lætur þær af hendi þegar það verður Pb?',
      },
      {
        id: 'meira',
        text: 'Meira af því myndast úr Pb',
        why: 'Það gerist þegar rafgeymirinn gefur straum. Í hvora átt fer hvarfið við hleðslu?',
      },
      {
        id: 'ekkert',
        text: 'Ekkert, því aðeins rafeindir safnast fyrir',
        why: 'Rafhlaða geymir ekki rafeindir heldur efni. Hvaða efni þarf að verða til aftur?',
      },
    ],
  },
  {
    id: 'vetni',
    kind: 'number',
    prompt: 'Hver er staðalkerspenna vetnisefnarafals?',
    given: `2H₂ + O₂ → 2H₂O\n${givenE('H+/H2', 'O2/H2O')}`,
    hint: 'Hvort efnið afoxast?',
    tolerance: 0.02,
    fields: [{ label: 'E°cell', unit: 'V', answer: FUEL_CELL, signed: true, digits: 2 }],
    slip: ([typed]) =>
      Math.abs(typed + FUEL_CELL) < 0.021
        ? 'Talan er rétt en formerkið ekki. Efnarafallinn gefur straum af sjálfu sér, svo hvert er formerkið?'
        : Math.abs(typed - 2 * FUEL_CELL) < 0.021
          ? 'Hér er margfaldað með stuðli. Breyta stuðlarnir E°?'
          : 'Dragðu E° þess sem oxast frá E° þess sem afoxast. Stuðlarnir breyta engu.',
    worked: `Súrefni afoxast og vetni oxast: {${printDecimal(E('O2/H2O'), 2)} − 0 = ${printDecimal(FUEL_CELL, 2)} V}.`,
  },
  {
    id: 'daud',
    kind: 'choice',
    prompt: 'Rafhlaða tæmist en efnarafall ekki á meðan hann fær eldsneyti. Hvers vegna?',
    options: [
      {
        id: 'inn',
        text: 'Í efnarafalinn koma stöðugt ný hvarfefni',
        correct: true,
        why: 'Rafhlaða er lokuð og hefur aðeins þau hvarfefni sem voru sett í hana. Þegar þau eyðast tæmist hún.',
      },
      {
        id: 'hvati',
        text: 'Í efnarafalnum er hvati sem gerir hvarfið óendanlegt',
        why: 'Hvati flýtir hvarfi. Getur hann búið til hvarfefni þegar þau eru búin?',
      },
      {
        id: 'hledur',
        text: 'Efnarafallinn hleður sig sjálfur',
        why: 'Hleðsla krefst orku utan frá. Hvað fer inn í efnarafal á meðan hann er í gangi?',
      },
      {
        id: 'engin',
        text: 'Í efnarafalnum oxast ekkert',
        why: 'Efnarafall er galvaníker. Hvað verður um vetnið við anóðuna?',
      },
    ],
  },
];
