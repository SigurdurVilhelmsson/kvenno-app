import type { PaperSlot, PaperTask } from '@shared/components/PaperTasks';

import { molecular, salt, type Substance } from './enska';
import { kindOf } from './flokkun';
import { ANIONS, CATIONS, formulaOf, ionLabel, lowestCounts } from './ions';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`). The substances are this
 * game's own, and their names and formulas come from its data. Never take a task from a class
 * test, which is confidential.
 */

// ---------------------------------------------------- 1. a name in two languages

const LETTERS = ['a', 'b', 'c', 'd', 'e'];
const KIND = { einfalt: 'jónaefni', fjolatoma: 'jónaefni', sameind: 'sameindaefni' } as const;

const namesTask = (id: string, substances: readonly Substance[]): PaperTask => ({
  id,
  heading: 'Heiti á tveimur málum',
  task: [
    'Skrifaðu við hverja formúlu hvort efnið er jónaefni eða sameindaefni og hvað það heitir á íslensku og ensku.',
  ],
  parts: substances.map(({ formula }) => formula),
  solution: substances.map(
    ({ formula, is, en }, i) =>
      `${LETTERS[i]}) {${formula}}: ${KIND[kindOf(formula)]}, {${is}}, {${en}}`
  ),
  checks: [
    { id: 'flokkun', text: 'Ég flokkaði efnin áður en ég gaf þeim heiti.' },
    { id: 'tala', text: 'Rómversk tala er við málm sem myndar fleiri en eina jón, og aðeins þar.' },
    { id: 'forskeyti', text: 'Forskeyti eru aðeins í heitum sameindaefna.' },
    { id: 'tvo', text: 'Ensku heitin eru tvö orð og enda á -ide eða -ate.' },
  ],
});

const NAMES: readonly PaperTask[] = [
  namesTask('heiti-1', [
    salt('ca', 'cl'),
    salt('fe3', 'no3'),
    molecular('SO₂'),
    salt('nh4', 'no3'),
    molecular('N₂O₅'),
  ]),
  namesTask('heiti-2', [
    salt('li', 'f'),
    salt('cu2', 'so4'),
    molecular('PCl₅'),
    salt('mg', 'no3'),
    molecular('N₂O₄'),
  ]),
  namesTask('heiti-3', [
    salt('ba', 'o'),
    salt('co2', 'no3'),
    molecular('SF₆'),
    salt('nh4', 'so4'),
    molecular('CO₂'),
  ]),
];

// ------------------------------------------------- 2. from the ions to a formula

const ionsTask = (id: string, pairs: readonly (readonly [string, string])[]): PaperTask => {
  const found = pairs.map(([c, a]) => {
    const cation = CATIONS.find((ion) => ion.id === c)!;
    const anion = ANIONS.find((ion) => ion.id === a)!;
    return {
      cation,
      anion,
      counts: lowestCounts(cation, anion),
      formula: formulaOf(cation, anion),
    };
  });
  return {
    id,
    heading: 'Frá jónum til formúlu',
    task: ['Skrifaðu formúlu efnisins sem jónirnar mynda. Sýndu að hleðslurnar jafnast út.'],
    parts: [
      ...found.map(({ cation, anion }) => `{${ionLabel(cation)}} og {${ionLabel(anion)}}`),
      'Hvenær þarf sviga í formúlu og hvers vegna?',
    ],
    solution: [
      ...found.map(({ cation, anion, counts, formula }, i) => {
        const plus = counts.cation * cation.charge;
        return `${LETTERS[i]}) {${counts.cation} · (+${cation.charge}) = +${plus}} og {${counts.anion} · (−${-anion.charge}) = −${plus}}. Formúlan er {${formula}}.`;
      }),
      `${LETTERS[found.length]}) Þegar fleiri en ein fjölatóma jón er í formúlunni. Talan utan við svigann á við allan hópinn. Án sviga ætti hún aðeins við síðasta atómið.`,
    ],
    checks: [
      { id: 'hledslur', text: 'Ég reiknaði samanlagða hleðslu jákvæðu og neikvæðu jónanna.' },
      { id: 'laegstu', text: 'Tölurnar í formúlunum eru eins lágar og hægt er.' },
      { id: 'svigar', text: 'Svigar eru um fjölatóma jón aðeins þegar fleiri en ein er í efninu.' },
      { id: 'hledsluteikn', text: 'Hleðslur jónanna standa ekki í formúlu efnisins.' },
    ],
  };
};

const IONS: readonly PaperTask[] = [
  ionsTask('jonir-1', [
    ['al', 'so4'],
    ['ca', 'po4'],
    ['mg', 'oh'],
  ]),
  ionsTask('jonir-2', [
    ['fe3', 'so4'],
    ['ba', 'po4'],
    ['pb2', 'no3'],
  ]),
];

// ------------------------------------------------------------ 3. why, in words

const WHY: PaperTask = {
  id: 'hvers-vegna',
  heading: 'Þrjár leiðir til að nefna efni',
  task: ['MgCl₂ heitir magnesíumklóríð, FeCl₂ járn(II)klóríð og SCl₂ brennisteinsdíklóríð.'],
  parts: [
    'Hvers vegna þarf enga tölu í heiti MgCl₂?',
    'Hvers vegna þarf rómverska tölu í heiti FeCl₂ og hvað segir hún?',
    'Hvers vegna er forskeytið di í heiti SCl₂ en ekki í heiti MgCl₂?',
  ],
  solution: [
    'a) Magnesíum myndar aðeins jónina Mg²⁺ og klór jónina Cl⁻. Hleðslurnar ráða því hlutfallinu, svo aðeins ein formúla kemur til greina.',
    'b) Járn getur myndað bæði Fe²⁺ og Fe³⁺. Án tölunnar væri ekki ljóst hvort átt er við FeCl₂ eða FeCl₃. Talan II er hleðsla járnjónarinnar, ekki fjöldi klóríðjóna.',
    'c) SCl₂ er sameindaefni, því bæði brennisteinn og klór eru málmleysingjar. Þar eru engar hleðslur sem segja til um hlutfallið, svo heitið þarf að segja fjölda atómanna.',
  ],
  checks: [
    { id: 'hledslur', text: 'Ég skrifaði að hleðslur jónanna ráða hlutfallinu í jónaefni.' },
    { id: 'tvaer', text: 'Ég nefndi báðar járnjónirnar, Fe²⁺ og Fe³⁺.' },
    { id: 'hvad', text: 'Ég skrifaði að rómverska talan er hleðsla en ekki fjöldi.' },
    { id: 'sameind', text: 'Ég skrifaði að í sameindaefni eru engar jónir.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [NAMES, IONS, WHY];
