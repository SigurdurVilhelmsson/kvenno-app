import { formatDecimal, formatScientific } from '@shared/utils';

import { PROCESSES, surroundings, type ProcessId } from '../utils/entropy-account';
import { arrangementsOf } from '../utils/two-boxes';

/**
 * The words of "Gerist það af sjálfu sér?" (`components/SjalfgengiScreen.tsx`), page by page.
 * A part in braces is kept on one line.
 */

export const TITLE = 'Gerist það af sjálfu sér?';

// --- 1: six processes ---------------------------------------------------------------------------

export type Heat = 'out' | 'in' | 'none';

export interface Sorted {
  id: string;
  icon: string;
  name: string;
  /** Whether it happens when nobody pushes it. */
  happens: boolean;
  heat: Heat;
}

/** Four that happen, two that do not. Heat goes out, in or nowhere among those that do. */
export const SORTED: Sorted[] = [
  { id: 'ice', icon: '🧊', name: 'Ís bráðnar við {+10 °C}', happens: true, heat: 'in' },
  { id: 'freeze', icon: '❄️', name: 'Vatn frýs við {+10 °C}', happens: false, heat: 'out' },
  { id: 'rust', icon: '🔩', name: 'Járn ryðgar í röku lofti', happens: true, heat: 'out' },
  { id: 'split', icon: '🫧', name: 'Vatn klofnar í vetni og súrefni', happens: false, heat: 'in' },
  { id: 'coldpack', icon: '🩹', name: 'Salt leysist upp í kælipoka', happens: true, heat: 'in' },
  { id: 'gas', icon: '💨', name: 'Gas streymir í tóma flösku', happens: true, heat: 'none' },
];

const OUTCOME: Record<'yes' | 'no', Record<Heat, string>> = {
  yes: {
    out: 'Gerist og losar varma.',
    in: 'Gerist og tekur til sín varma.',
    none: 'Gerist án þess að varmi flytjist.',
  },
  no: {
    out: 'Gerist ekki. Það myndi losa varma.',
    in: 'Gerist ekki. Það tæki til sín varma.',
    none: 'Gerist ekki.',
  },
};

export const outcomeOf = ({ happens, heat }: Sorted): string =>
  OUTCOME[happens ? 'yes' : 'no'][heat];

export type HeatRule = 'out' | 'in' | 'neither';

export const SORT_WORDS = {
  heading: 'Hvað gerist ef við bíðum?',
  body: 'Merktu við þau ferli sem þú heldur að gerist af sjálfu sér, án þess að nokkur hjálpi til.',
  group: 'Ferlin sex',
  action: 'Sjá hvað gerist',
  outcomes: 'Það sem gerist og spurning um það',
  question: 'Hvað eiga ferlin fjögur sem gerast sameiginlegt?',
  options: [
    { id: 'out', label: 'Þau losa öll varma' },
    { id: 'in', label: 'Þau taka öll til sín varma' },
    { id: 'neither', label: 'Hvorugt á við um þau öll' },
  ] as { id: HeatRule; label: string }[],
  reply: {
    out: 'Ísinn og saltið í kælipokanum taka til sín varma.',
    in: 'Járnið losar varma þegar það ryðgar.',
    neither: '',
  } as Record<HeatRule, string>,
  found: [
    'Ferli sem gerist af sjálfu sér heitir sjálfgengt. Orðið segir ekkert um hraðann: járnið ryðgar á löngum tíma.',
    'Varminn einn sker ekki úr um hvað er sjálfgengt. Næst er gasið skoðað, því þar flyst enginn varmi.',
  ],
};

// --- 2: four particles in two boxes -------------------------------------------------------------

export const BOX_WORDS = {
  heading: 'Fjórar eindir, tveir kassar',
  body: 'Ýttu á eind til að færa hana í hinn kassann. Finndu allar uppsetningar með tvær eindir í hvorum kassa.',
  boxes: ['Vinstri', 'Hægri'] as const,
  particle: (letter: string, left: boolean) =>
    `Eind ${letter}, í ${left ? 'vinstri' : 'hægri'} kassa`,
  table: 'Uppsetningar sem þú hefur fundið, skráðar eftir eindunum í vinstri kassanum',
  letters: 'Eindirnar í vinstri kassanum',
  column: (left: number, right: number) => `${left} | ${right}`,
  nobody: 'engin',
  start: 'Allar fjórar eru vinstra megin.',
  fresh: 'Ný uppsetning.',
  repeat: 'Þessi er þegar í töflunni.',
  left: (found: number) =>
    found === 0
      ? 'Engin með tvær í hvorum kassa enn.'
      : `${found} með tvær í hvorum kassa. Fleiri eru til.`,
  found: [
    'Uppsetningarnar eru {2 · 2 · 2 · 2 = 16} alls. Hver þeirra kallast örástand. Aðeins eitt hefur allar eindirnar vinstra megin, en sex hafa tvær í hvorum kassa.',
    'Eindir á hreyfingu lenda jafn oft í hverju örástandi. Þess vegna er algengast að þær dreifist jafnt.',
    'Óreiða, S, mælir þetta: hún er meiri eftir því sem örástöndin eru fleiri.',
  ],
};

// --- 3: a hundred particles ---------------------------------------------------------------------

const CROWD = 100;

/** `1,3 × 10³⁰`: the arrangements a hundred particles have in two boxes. */
const crowdArrangements = formatScientific(arrangementsOf(CROWD), 2);

export const CROWD_SIZE = CROWD;

export const CROWD_WORDS = {
  setup: 'Fjórar eindir lenda allar vinstra megin í eitt skipti af 16. Nú eru eindirnar 100.',
  question: 'Hversu oft lenda allar 100 vinstra megin?',
  options: [
    { id: 'hundred', label: 'Í um eitt skipti af hundrað' },
    { id: 'million', label: 'Í um eitt skipti af milljón' },
    { id: 'never', label: 'Svo sjaldan að það sést aldrei' },
  ],
  outcome: 'never',
  rows: [4, 10, CROWD].map((particles) => ({
    particles,
    odds:
      particles === CROWD
        ? `{1 af ${crowdArrangements}}`
        : `{1 af ${formatDecimal(arrangementsOf(particles))}}`,
  })),
  head: { particles: 'Eindir', odds: 'Allar vinstra megin' },
  gathered: {
    picture:
      'Hundrað eindir, allar í vinstri kassanum. Hversu oft það gerist er það sem spurt er um.',
    caption: 'Allar 100 vinstra megin: hversu oft?',
  },
  spread: {
    picture: 'Hundrað eindir dreifðar um báða kassana',
    caption: 'Svona eru þær alltaf: dreifðar um báða kassana.',
  },
  explanation: [
    'Enginn kraftur ýtir gasinu yfir í tómu flöskuna. Dreifðu örástöndin eru svo miklu fleiri að gasið er alltaf í einhverju þeirra.',
    'Óreiða gassins vex og þess vegna er ferlið sjálfgengt, þótt enginn varmi flytjist.',
  ],
};

// --- 4: the ice and the room --------------------------------------------------------------------

export const ICE_IDS = ['ice-cold', 'ice-even', 'ice-warm'] as const;
export type IceId = (typeof ICE_IDS)[number];

export const ICE_START: IceId = 'ice-cold';

export type IceRule = 'system' | 'total';

export const ICE_WORDS = {
  heading: 'Ísinn og herbergið',
  body: 'Eitt mól af ís tekur {6,00 kJ} af varma úr herberginu þegar það bráðnar. Óreiða íssins vex og óreiða herbergisins minnkar. Skoðaðu öll þrjú hitastigin.',
  control: 'Hiti í herberginu',
  temperature: {
    'ice-cold': '−10 °C',
    'ice-even': '0 °C',
    'ice-warm': '+10 °C',
  } as Record<IceId, string>,
  state: {
    'ice-cold': 'Ísinn bráðnar ekki.',
    'ice-even': 'Ís og vatn eru í jafnvægi.',
    'ice-warm': 'Ísinn bráðnar.',
  } as Record<IceId, string>,
  rows: { system: 'Ísinn', surroundings: 'Herbergið', total: 'Samtals' },
  left: (names: string[]) => `Þú átt eftir að skoða ${names.join(' og ')}.`,
  question: 'Hvenær bráðnar ísinn af sjálfu sér?',
  options: [
    { id: 'system', label: 'Þegar óreiða íssins vex' },
    { id: 'total', label: 'Þegar óreiðan vex samtals' },
  ] as { id: IceRule; label: string }[],
  reply: `Óreiðubreyting íssins er {+${formatDecimal(PROCESSES[ICE_START].system, 1)} J/K} við öll þrjú hitastigin, líka þar sem hann bráðnar ekki.`,
  found: [
    'Þetta er annað lögmál varmafræðinnar: ferli er sjálfgengt ef óreiða kerfis (hér íssins) og umhverfis (hér herbergisins) vex samtals.',
    'Óreiðubreyting umhverfisins finnst með því að deila varmanum með hitastiginu í kelvinum. Þess vegna vegur sami varmi þyngra í köldu herbergi.',
  ],
};

// --- 5: the cold pack ---------------------------------------------------------------------------

const pack = PROCESSES.coldpack;
const loss = formatDecimal(-surroundings(pack), 1);

export const PACK_WORDS = {
  setup: `Saltið í kælipokanum er ammóníumnítrat. Þegar eitt mól af því leysist upp við {25 °C} tekur það {${formatDecimal(pack.heat, 1)} kJ} af varma úr umhverfinu. Óreiða umhverfisins minnkar um {${loss} J/K}.`,
  question: 'Saltið leysist samt upp af sjálfu sér. Hvað gildir þá um óreiðu kerfisins?',
  options: [
    { id: 'less', label: 'Hún minnkar líka' },
    { id: 'small', label: `Hún vex um minna en {${loss} J/K}` },
    { id: 'more', label: `Hún vex um meira en {${loss} J/K}` },
  ],
  outcome: 'more',
  picture: {
    crystal: 'Bikarglas með vatni og kristal úr sex NH₄⁺ og sex NO₃⁻.',
    open: 'Við hlið þess er annað bikarglas. Hvernig óreiðan er þar er það sem spurt er um.',
    dissolved: 'Við hlið þess er annað bikarglas, þar sem sömu jónir eru dreifðar um allt vatnið.',
    before: 'Saltið sett í vatn',
    after: 'Saltið uppleyst',
  },
  rows: { system: 'Saltið og vatnið', surroundings: 'Umhverfið', total: 'Samtals' },
  explanation: [
    'Jónirnar sátu fastar í kristalnum og dreifast nú um allt vatnið. Óreiða kerfisins vex meira en óreiða umhverfisins minnkar.',
  ],
};

// --- 6: one number ------------------------------------------------------------------------------

export const ENERGY_IDS = ['ice-cold', 'ice-warm', 'coldpack', 'rust', 'split'] as const;
export type EnergyId = (typeof ENERGY_IDS)[number];

export type Sign = 'minus' | 'plus';

export const ENERGY_WORDS = {
  heading: 'Ein tala um kerfið',
  body: 'Varminn sem umhverfið fær kemur frá kerfinu. Séu óreiðubreytingarnar margfaldaðar með {−T} stendur eftir varmi kerfisins, ΔH, í stað umhverfisins. Þá er allt reiknað út frá kerfinu. Skoðaðu öll fimm ferlin.',
  control: 'Ferli',
  names: {
    'ice-cold': 'Ís, −10 °C',
    'ice-warm': 'Ís, +10 °C',
    coldpack: 'Kælipoki',
    rust: 'Ryð',
    split: 'Klofnun',
  } as Record<EnergyId, string>,
  equation: {
    'ice-cold': 'H₂O(s) → H₂O(l)',
    'ice-warm': 'H₂O(s) → H₂O(l)',
    coldpack: 'NH₄NO₃(s) → NH₄⁺(aq) + NO₃⁻(aq)',
    rust: '4Fe(s) + 3O₂(g) → 2Fe₂O₃(s)',
    split: '2H₂O(l) → 2H₂(g) + O₂(g)',
  } as Record<EnergyId, string>,
  verdict: {
    happens: 'Sjálfgengt',
    even: 'Í jafnvægi',
    not: 'Ekki sjálfgengt',
  },
  /** The temperature the row `−T` is worked out at, beside the verdict. */
  at: ({ celsius, kelvin }: { celsius: number; kelvin: number }) =>
    `við ${celsius < 0 ? '−' : ''}${Math.abs(celsius)} °C (T = ${kelvin} K)`,
  rows: { system: 'Kerfið', surroundings: 'Umhverfið', total: 'Samtals' } as const,
  head: { entropy: 'Óreiðubreyting', energy: 'Margfaldað með −T', symbol: 'Tákn' },
  symbols: { system: '−TΔS', surroundings: 'ΔH', total: 'ΔG' },
  left: (rest: number) => (rest === 1 ? 'Eitt ferli er eftir.' : `${rest} ferli eru eftir.`),
  question: 'Hvaða formerki hefur ΔG þegar ferlið er sjálfgengt?',
  options: [
    { id: 'minus', label: 'Mínus' },
    { id: 'plus', label: 'Plús' },
  ] as { id: Sign; label: string }[],
  reply: 'Berðu saman ísinn við {−10 °C} og {+10 °C}.',
  found: [
    '{ΔG = ΔH − TΔS}, Gibbs frjáls orka, er sami reikningur og áðan í einni tölu. Neikvætt ΔG er það sama og að óreiða vaxi samtals: ferlið er sjálfgengt.',
    'ΔH er hlutur umhverfisins í reikningnum og {−TΔS} er hlutur kerfisins. Þetta reiknar þú í hlutum 1 til 3.',
  ],
};

/** Every id a page of this file names, so a test can hold them to the account. */
export const PAGE_PROCESSES: ProcessId[] = [...ICE_IDS, ...ENERGY_IDS];
