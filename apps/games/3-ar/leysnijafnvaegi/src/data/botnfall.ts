import {
  GRID_BORDER,
  MORE_AG,
  MORE_AG_FACTOR,
  SEARCH_AG,
  SEARCH_CL_UNIT,
  chlorideNeeded,
  type QuantityId,
} from '../engine/botnfall';
import { formatScientific } from '../engine/ksp';
import { AGCL } from '../engine/naermynd';

/**
 * Every word of `Hvenær myndast botnfall?`. The numbers in the sentences come from
 * `engine/botnfall.ts`.
 */

export const TITLE = 'Hvenær myndast botnfall?';

/**
 * The spaces inside a number are held by the screen (`Num`), so a line never breaks at the
 * `×`; the sentences here mark a number with braces: `{1,8 × 10⁻¹⁰}`.
 */
const num = (value: number, figures = 2): string => `{${formatScientific(value, figures)}}`;

/** `10⁻⁴`: a bare power of ten, as the grid and the columns are labelled. */
export const power = (exponent: number): string =>
  formatScientific(10 ** exponent, 1).replace('1 × ', '');

export const LOOK = { cloudy: 'skýjað', clear: 'tært' } as const;
export const lookOf = (cloudy: boolean): string => (cloudy ? LOOK.cloudy : LOOK.clear);

/** The opening prediction: the first-year rule read as a law. */
export const OPENING_WORDS = {
  setup:
    'Eftir leysnireglunum er silfurklóríð, AgCl, torleyst. Tveimur tærum lausnum er hellt saman. Í annarri er Ag⁺ og í hinni Cl⁻.',
  question: 'Myndast alltaf botnfall?',
  options: [
    { id: 'alltaf', label: 'Já, AgCl er torleyst og fellur alltaf út' },
    { id: 'jafnt', label: 'Aðeins ef jafnmikið er af Ag⁺ og Cl⁻' },
    { id: 'styrkur', label: 'Aðeins ef nógu mikið er af jónunum' },
  ],
  outcome: 'styrkur',
  explanation:
    'Í báðum glösum er jafnmikið af Ag⁺ og Cl⁻, en botnfall myndast aðeins í öðru þeirra. Styrkur jónanna ræður. En hvernig? Það finnur þú með því að blanda fleiri glös.',
};

/** How many glasses the student mixes one at a time before the rest may be mixed at once. */
export const BY_HAND = 4;

export const GRID_WORDS = {
  heading: 'Blandaðu glösin',
  body: 'Við hvert glas stendur styrkur jónanna í blöndunni, áður en nokkuð fellur út. Giskaðu á útkomuna og ýttu svo á glasið.',
  left: (done: number) => `Blandaðu fjögur glös (${done}/${BY_HAND})`,
  rest: 'Blanda hin glösin',
  done: (cloudy: number, clear: number) =>
    `${cloudy} glös eru skýjuð og ${clear} tær. Skýjuðu glösin eru þar sem mikið er af jónunum, en hvaða tala segir til um hvað er nógu mikið?`,
  drawn:
    'Botnfallið er teiknað eins í öllum skýjuðu glösunum. Í raun sæist það varla þar sem minnst er af jónunum.',
};

export const SORT_WORDS = {
  heading: 'Hvaða tala ræður?',
  body: 'Raðaðu glösunum eftir einni tölu í einu. Talan ræður ef skýjað og tært glas lenda aldrei í sama dálki.',
  label: 'Raða glösunum eftir',
  empty: 'Hér raðast glösin í dálka þegar þú hefur valið tölu.',
  goal: 'Finndu töluna sem skilur skýjuðu glösin frá þeim tæru.',
  mixed: (columns: number) =>
    `Skýjuð og tær glös lenda saman í ${columns} dálkum. Þessi tala ræður ekki.`,
  found: `Enginn dálkur er blandaður. Margfeldið ræður: glasið er skýjað þar sem það er {${power(GRID_BORDER.cloudy)}} eða hærra og tært þar sem það er {${power(GRID_BORDER.clear)}} eða lægra.`,
};

/** Not in an order that gives the answer away: the product stands third. */
export const QUANTITIES: { id: QuantityId; label: string }[] = [
  { id: 'summa', label: '[Ag⁺] + [Cl⁻]' },
  { id: 'ag', label: '[Ag⁺]' },
  { id: 'margfeldi', label: '[Ag⁺] · [Cl⁻]' },
  { id: 'hlutfall', label: '[Ag⁺] / [Cl⁻]' },
];

export const SEARCH_WORDS = {
  heading: 'Hvar eru mörkin?',
  body: `Nú er [Ag⁺] alltaf ${num(SEARCH_AG)} M. Veldu [Cl⁻] og þrengdu bilið þar til ekkert gildi er eftir á milli.`,
  label: `[Cl⁻] í blöndunni, × ${power(Math.log10(SEARCH_CL_UNIT))} M`,
  tested: (product: number, cloudy: boolean) =>
    `[Ag⁺] · [Cl⁻] = ${num(product)}: ${lookOf(cloudy)}.`,
  between: (clear: number, cloudy: number) => `Mörkin eru á milli ${num(clear)} og ${num(cloudy)}.`,
  named: `Nákvæmt gildi er ${num(AGCL.ksp)}. Talan heitir leysnimargfeldi silfurklóríðs, Ksp. Botnfall myndast þegar [Ag⁺] · [Cl⁻] fer yfir hana.`,
};

/** The last prediction: what the product says when one ion is plentiful. */
export const LAST_WORDS = {
  setup: `Þegar [Ag⁺] var ${num(SEARCH_AG)} M byrjaði AgCl að falla út við [Cl⁻] = ${num(chlorideNeeded(SEARCH_AG))} M. Nú er hundrað sinnum meira af Ag⁺ í glasinu, ${num(MORE_AG)} M.`,
  question: 'Við hvaða [Cl⁻] byrjar AgCl að falla út núna?',
  options: [
    { id: 'eins', label: `Sama styrk og áður, ${num(chlorideNeeded(SEARCH_AG))} M` },
    {
      id: 'laegri',
      label: `Hundrað sinnum lægri styrk, ${num(chlorideNeeded(MORE_AG))} M`,
    },
    {
      id: 'haerri',
      label: `Hundrað sinnum hærri styrk, ${num(chlorideNeeded(SEARCH_AG) * MORE_AG_FACTOR)} M`,
    },
  ],
  outcome: 'laegri',
  tableHead: ['[Ag⁺]', '[Cl⁻]', '[Ag⁺] · [Cl⁻]'],
  rows: [SEARCH_AG, MORE_AG].map((ag) => [ag, chlorideNeeded(ag), ag * chlorideNeeded(ag)]),
  explanation:
    'Á mörkunum er margfeldið alltaf Ksp. Þegar hundrað sinnum meira er af annarri jóninni þarf hundrað sinnum minna af hinni. Þess vegna leysist AgCl verr í lausn sem á aðra jónina fyrir. Það skoðar þú næst í Kanna.',
};
