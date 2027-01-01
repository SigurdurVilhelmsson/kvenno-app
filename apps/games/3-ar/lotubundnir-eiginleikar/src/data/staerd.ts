import { inVersions } from '@shared/components';
import { formatDecimal } from '@shared/utils';

import { atom, ion, protons, simpleCount, speciesText, type Species } from '../engine/kjarnhledsla';
import type { Item } from '../items';
import { orderItem } from './order';
import { COVALENT } from './radii';

/**
 * 4. Stærð atóma og jóna.
 *
 * `BOOK_RADIUS`: covalent radii as the school's book prints them (Efnafræði 2e, kafli 6,
 * m68735), and its Al³⁺ and S²⁻. `ION_RADIUS`: crystal radii for six neighbours, R. D. Shannon,
 * Acta Crystallographica A32 (1976) 751–767, by way of Wikipedia's „Ionic radius“ (2026-12-28).
 * The book's 68 for Al³⁺ and 170 for S²⁻ are Shannon's too, so the two lists agree.
 */
export const STAERD_TITLE = '4. Stærð atóma og jóna';

export const BOOK_RADIUS = { F: 64, Cl: 99, Br: 114, I: 133, Al: 118, S: 104 } as const;

export const ION_RADIUS = {
  'O²⁻': 126,
  'F⁻': 119,
  'Na⁺': 116,
  'Mg²⁺': 86,
  'Al³⁺': 68,
  'S²⁻': 170,
  'Cl⁻': 167,
  'K⁺': 152,
  'Ca²⁺': 114,
  /** High spin, as in most salts and in water. */
  'Fe²⁺': 92,
  'Fe³⁺': 78.5,
} as const;

/** NIST Chemistry WebBook: rₑ of ICl, 2,321 Å. */
export const ICL_MEASURED = 232;

const pm = (value: number) => `{${formatDecimal(value)} pm}`;

/** NIST's rₑ for the three: 2,321 Å, 2,469 Å and 2,136 Å. */
const MIXED = [
  {
    formula: 'ICl',
    big: 'I',
    small: 'Cl',
    names: ['joðs', 'klórs'],
    measured: ICL_MEASURED,
  },
  { formula: 'IBr', big: 'I', small: 'Br', names: ['joðs', 'bróms'], measured: 247 },
  { formula: 'BrCl', big: 'Br', small: 'Cl', names: ['bróms', 'klórs'], measured: 214 },
] as const;

/** Two ions of ten electrons each, and what the positive one has lost. */
const SAME_10 = [
  {
    minus: ion('F', -1),
    plus: ion('Na', 1),
    lost: 'Í natríumatómi verður gildisrafeindin fyrir +1. Jónin hefur misst þá rafeind, svo annað hvolfið er yst.',
  },
  {
    minus: ion('O', -2),
    plus: ion('Mg', 2),
    lost: 'Í magnesíumatómi verða gildisrafeindirnar fyrir +2. Jónin hefur misst þær báðar, svo annað hvolfið er yst.',
  },
] as const;

const ionRadius = (species: Species) => ION_RADIUS[speciesText(species) as keyof typeof ION_RADIUS];

const SIZE_ENDS = { first: 'það minnsta', last: 'það stærsta' } as const;

const ATOMS = ['K', 'Cl', 'Na', 'P'] as const;
const ATOM_ORDER = [...ATOMS].sort((a, b) => COVALENT[a] - COVALENT[b]);

const SAME_18 = ['K⁺', 'S²⁻', 'Ca²⁺', 'Cl⁻'] as const;
const BY_RADIUS = <K extends string>(things: readonly K[], radius: Record<K, number>) =>
  [...things].sort((a, b) => radius[a] - radius[b]);

const OWN_ATOM = { S: BOOK_RADIUS.S, Al: BOOK_RADIUS.Al, 'S²⁻': 170, 'Al³⁺': 68 } as const;
const OWN_THINGS = ['S', 'Al³⁺', 'S²⁻', 'Al'] as const;

export const STAERD_ITEMS: readonly Item[] = [
  inVersions<{ symbol: 'Cl' | 'Br' | 'F'; whose: string }>(
    'cl2',
    [
      { symbol: 'Cl', whose: 'klóratóms' },
      { symbol: 'Br', whose: 'brómatóms' },
      { symbol: 'F', whose: 'flúoratóms' },
    ],
    ({ symbol, whose }) => {
      const radius = BOOK_RADIUS[symbol];
      return {
        prompt: `Hver er radíus ${whose}?`,
        given: `Fjarlægðin milli kjarnanna í ${symbol}₂ er ${pm(2 * radius)}.`,
        hint: 'Kjarnarnir eru hvor í sinni miðju og atómin snertast mitt á milli þeirra.',
        tolerance: 0,
        fields: [{ label: 'Radíus', unit: 'pm', answer: radius }],
        slip: ([typed]) =>
          typed === 2 * radius
            ? 'Þetta er öll fjarlægðin milli kjarnanna. Yfir hve mörg atóm nær hún?'
            : typed === 4 * radius
              ? 'Fjarlægðin milli kjarnanna er lengri en radíus eins atóms, ekki styttri.'
              : 'Fjarlægðin milli kjarnanna er radíus annars atómsins og radíus hins samanlagt.',
        worked: `Atómin eru eins, svo radíusinn er helmingur fjarlægðarinnar: {${2 * radius} / 2 = ${radius} pm}.`,
      };
    }
  ),
  inVersions<(typeof MIXED)[number]>(
    'icl',
    MIXED,
    ({ formula, big, small, names: [bigName, smallName], measured }) => {
      const [r1, r2] = [BOOK_RADIUS[big], BOOK_RADIUS[small]];
      return {
        prompt: `Hve langt er tengið í ${formula}, samkvæmt radíusum atómanna?`,
        given: `Radíus ${bigName} er ${pm(r1)} og radíus ${smallName} ${pm(r2)}.`,
        hint: 'Lengd tengis er fjarlægðin milli kjarnanna tveggja.',
        tolerance: 0,
        fields: [{ label: 'Lengd tengis', unit: 'pm', answer: r1 + r2 }],
        slip: ([typed]) =>
          typed === r1 - r2
            ? 'Þetta er munurinn á radíusunum. Kjarnarnir eru hvor sínum megin við snertipunktinn.'
            : typed === 2 * (r1 + r2)
              ? 'Þetta er breidd allrar sameindarinnar. Tengið nær aðeins frá kjarna til kjarna.'
              : 'Tengið nær frá miðju annars atómsins að miðju hins.',
        worked: `{${r1} + ${r2} = ${r1 + r2} pm}. Mæld lengd er ${pm(measured)}.`,
      };
    }
  ),
  orderItem({
    ...SIZE_ENDS,
    id: 'atom-rod',
    prompt: 'Raðaðu atómunum eftir stærð.',
    hint: 'Teldu hvolfin fyrst. Séu þau jafnmörg ræður virka kjarnhleðslan.',
    things: ATOMS,
    order: ATOM_ORDER,
    compare: 'Hvort hefur fleiri hvolf og hvor kjarninn togar fastar ef þau eru jafnmörg?',
    worked:
      'Cl, P og Na hafa þrjú hvolf og virka kjarnhleðslan er {+7}, {+5} og {+1}. K er stærst, því það hefur fjögur hvolf.',
  }),
  {
    id: 'hvarf',
    kind: 'choice',
    prompt: 'Tvö atóm hvarfast og verða að jónum. Hvort þeirra er málmurinn?',
    options: [
      {
        id: 'b-staekkar',
        text: 'B, því það stækkar',
        why: 'Atóm sem stækkar hefur bætt við sig rafeindum. Er það málmur sem gerir það?',
      },
      {
        id: 'a-minnkar',
        text: 'A, því það minnkar',
        correct: true,
        why: 'Málmur missir gildisrafeindirnar og um leið ysta hvolfið, svo jónin er miklu minni en atómið. B er málmleysingi sem tók við rafeind og stækkaði.',
      },
      {
        id: 'b-minna',
        text: 'B, því það er minna í upphafi',
        why: 'Í sömu lotu eru málmarnir stærri en málmleysingjarnir. Skoðaðu líka hvað breytist við hvarfið.',
      },
    ],
  },
  {
    id: 'jarn',
    kind: 'choice',
    prompt: 'Hvor jónin er stærri, Fe²⁺ eða Fe³⁺?',
    given: 'Kjarninn er sá sami, með 26 róteindir.',
    options: [
      {
        id: 'fe2',
        text: 'Fe²⁺, því þar er einni rafeind fleira',
        correct: true,
        why: `Sami kjarni heldur fleiri rafeindum og þær hrinda hver annarri meira frá sér. Radíusinn er ${pm(ION_RADIUS['Fe²⁺'])} í Fe²⁺ og ${pm(ION_RADIUS['Fe³⁺'])} í Fe³⁺.`,
      },
      {
        id: 'fe3',
        text: 'Fe³⁺, því hleðslan er hærri',
        why: 'Hærri jákvæð hleðsla þýðir að fleiri rafeindir eru farnar. Hvaða áhrif hefur það á þær sem eftir eru?',
      },
      {
        id: 'eins',
        text: 'Þær eru jafnstórar, því kjarninn er sá sami',
        why: 'Kjarninn er sá sami en rafeindirnar eru ekki jafnmargar.',
      },
    ],
  },
  inVersions<(typeof SAME_10)[number]>('f-na', SAME_10, ({ minus, plus, lost }) => {
    const [minusText, plusText] = [speciesText(minus), speciesText(plus)];
    return {
      prompt: `Hver er virk kjarnhleðsla ystu rafeindanna í ${minusText} og í ${plusText}?`,
      given: `Báðar jónir hafa rafeindaskipanina {1s² 2s² 2p⁶}. Notaðu einföldu aðferðina.`,
      hint: 'Kjarnarafeindirnar eru jafnmargar í jónunum tveimur, en róteindirnar ekki.',
      tolerance: 0,
      fields: [minus, plus].map((species) => ({
        label: `Í ${speciesText(species)}`,
        prefix: '+',
        answer: simpleCount(species),
      })),
      slip: ([a, b]) =>
        b === simpleCount(atom(plus.symbol))
          ? lost
          : a === b
            ? 'Rafeindirnar eru jafnmargar, en kjarnarnir hafa ekki jafnmargar róteindir.'
            : 'Dragðu fjölda rafeinda á fyrsta hvolfi frá fjölda róteinda í hvorri jón.',
      worked: `${minusText}: {${protons(minus)} − 2 = ${simpleCount(minus)}}. ${plusText}: {${protons(plus)} − 2 = ${simpleCount(plus)}}. ${plusText} togar fastar í jafnmargar rafeindir og er minni, ${pm(ionRadius(plus))} á móti ${pm(ionRadius(minus))}.`,
    };
  }),
  orderItem({
    // Jónir eru kvenkyns: `Ýttu fyrst á þá minnstu`, `sú minnsta á að vera fyrst`.
    first: 'þá minnstu',
    last: 'þá stærstu',
    firstSubject: 'sú minnsta',
    id: 'samrafeinda',
    prompt: 'Raðaðu jónunum eftir stærð.',
    given: 'Þær eru samrafeinda: hver þeirra hefur 18 rafeindir.',
    hint: 'Rafeindirnar eru jafnmargar. Hvað er þá ólíkt með jónunum?',
    things: SAME_18,
    order: BY_RADIUS(SAME_18, ION_RADIUS),
    compare: 'Rafeindirnar eru jafnmargar, svo berðu saman róteindirnar.',
    worked: `Því fleiri róteindir, því minni jón. Radíusarnir eru {Ca²⁺ ${ION_RADIUS['Ca²⁺']}}, {K⁺ ${ION_RADIUS['K⁺']}}, {Cl⁻ ${ION_RADIUS['Cl⁻']}} og {S²⁻ ${ION_RADIUS['S²⁻']} pm}.`,
  }),
  orderItem({
    ...SIZE_ENDS,
    id: 'eigid-atom',
    prompt: 'Raðaðu atómunum og jónum þeirra eftir stærð.',
    hint: 'Berðu hverja jón fyrst saman við sitt eigið atóm og svo atómin tvö hvort við annað.',
    things: OWN_THINGS,
    order: BY_RADIUS(OWN_THINGS, OWN_ATOM),
    compare: 'Hvort missir atómið rafeindir eða bætir þeim við sig þegar það verður að jón?',
    worked: `Al³⁺ hefur misst ysta hvolfið og er minnst, {${OWN_ATOM['Al³⁺']} pm}. S²⁻ hefur bætt við sig tveimur rafeindum og er stærst, {${OWN_ATOM['S²⁻']} pm}. Atómin eru þar á milli: {S ${OWN_ATOM.S}} og {Al ${OWN_ATOM.Al} pm}.`,
  }),
];
