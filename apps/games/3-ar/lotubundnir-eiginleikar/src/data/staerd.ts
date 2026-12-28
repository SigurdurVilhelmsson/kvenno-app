import { formatDecimal } from '@shared/utils';

import { atom, ion, simpleCount, speciesText } from '../engine/kjarnhledsla';
import type { Item, OrderItem } from '../items';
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

/** The first two neighbours that stand the wrong way round. */
export function firstSwap(picked: readonly string[], order: readonly string[]): [string, string] {
  for (let i = 0; i + 1 < picked.length; i++) {
    if (order.indexOf(picked[i]) > order.indexOf(picked[i + 1])) return [picked[i], picked[i + 1]];
  }
  return [picked[0], picked[1]];
}

const reversed = (picked: readonly string[], order: readonly string[]) =>
  picked.every((thing, i) => thing === order[order.length - 1 - i]);

function orderItem(
  item: Omit<OrderItem, 'kind' | 'first' | 'last' | 'slip'> & {
    /** What to compare the two by. */
    compare: string;
  }
): OrderItem {
  const { compare, ...rest } = item;
  return {
    ...rest,
    kind: 'order',
    first: 'minnst',
    last: 'stærst',
    slip: (picked) => {
      if (reversed(picked, item.order))
        return `Röðin er öfug: það minnsta á að vera fyrst. ${compare}`;
      const [a, b] = firstSwap(picked, item.order);
      return `Berðu saman ${a} og ${b}. ${compare}`;
    },
  };
}

const ATOMS = ['K', 'Cl', 'Na', 'P'] as const;
const ATOM_ORDER = [...ATOMS].sort((a, b) => COVALENT[a] - COVALENT[b]);

const SAME_18 = ['K⁺', 'S²⁻', 'Ca²⁺', 'Cl⁻'] as const;
const BY_RADIUS = <K extends string>(things: readonly K[], radius: Record<K, number>) =>
  [...things].sort((a, b) => radius[a] - radius[b]);

const OWN_ATOM = { S: BOOK_RADIUS.S, Al: BOOK_RADIUS.Al, 'S²⁻': 170, 'Al³⁺': 68 } as const;
const OWN_THINGS = ['S', 'Al³⁺', 'S²⁻', 'Al'] as const;

const F_ION = ion('F', -1);
const NA_ION = ion('Na', 1);

export const STAERD_ITEMS: readonly Item[] = [
  {
    id: 'cl2',
    kind: 'number',
    prompt: 'Hver er radíus klóratóms?',
    given: `Fjarlægðin milli kjarnanna í Cl₂ er ${pm(2 * BOOK_RADIUS.Cl)}.`,
    hint: 'Kjarnarnir eru hvor í sinni miðju, og atómin snertast mitt á milli þeirra.',
    tolerance: 0,
    fields: [{ label: 'Radíus', unit: 'pm', answer: BOOK_RADIUS.Cl }],
    slip: ([typed]) =>
      typed === 2 * BOOK_RADIUS.Cl
        ? 'Þetta er öll fjarlægðin milli kjarnanna. Hvað nær hún yfir mörg atóm?'
        : typed === 4 * BOOK_RADIUS.Cl
          ? 'Fjarlægðin milli kjarnanna er lengri en radíus eins atóms, ekki styttri.'
          : 'Fjarlægðin milli kjarnanna er radíus annars atómsins og radíus hins samanlagt.',
    worked: `Atómin eru eins, svo radíusinn er helmingur fjarlægðarinnar: {${2 * BOOK_RADIUS.Cl} / 2 = ${BOOK_RADIUS.Cl} pm}.`,
  },
  {
    id: 'icl',
    kind: 'number',
    prompt: 'Hve langt er tengið í ICl, samkvæmt radíusum atómanna?',
    given: `Radíus joðs er ${pm(BOOK_RADIUS.I)} og radíus klórs ${pm(BOOK_RADIUS.Cl)}.`,
    hint: 'Lengd tengis er fjarlægðin milli kjarnanna tveggja.',
    tolerance: 0,
    fields: [{ label: 'Lengd tengis', unit: 'pm', answer: BOOK_RADIUS.I + BOOK_RADIUS.Cl }],
    slip: ([typed]) =>
      typed === BOOK_RADIUS.I - BOOK_RADIUS.Cl
        ? 'Þetta er munurinn á radíusunum. Kjarnarnir eru hvor sínum megin við snertipunktinn.'
        : typed === 2 * (BOOK_RADIUS.I + BOOK_RADIUS.Cl)
          ? 'Þetta er breidd allrar sameindarinnar. Tengið nær aðeins frá kjarna til kjarna.'
          : 'Tengið nær frá miðju annars atómsins að miðju hins.',
    worked: `{${BOOK_RADIUS.I} + ${BOOK_RADIUS.Cl} = ${BOOK_RADIUS.I + BOOK_RADIUS.Cl} pm}. Mæld lengd er ${pm(ICL_MEASURED)}.`,
  },
  orderItem({
    id: 'atom-rod',
    prompt: 'Raðaðu atómunum eftir stærð.',
    hint: 'Teldu hvolfin fyrst. Séu þau jafnmörg ræður virka kjarnhleðslan.',
    things: ATOMS,
    order: ATOM_ORDER,
    compare: 'Hvort hefur fleiri hvolf, og hvor kjarninn togar fastar ef þau eru jafnmörg?',
    worked:
      'Cl, P og Na hafa þrjú hvolf, og virka kjarnhleðslan er {+7}, {+5} og {+1}. K er stærst, því það hefur fjögur hvolf.',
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
        text: 'Fe²⁺, því þar er einni rafeind meira',
        correct: true,
        why: `Sami kjarni heldur fleiri rafeindum, og þær hrinda hver annarri meira frá sér. Radíusinn er ${pm(ION_RADIUS['Fe²⁺'])} í Fe²⁺ og ${pm(ION_RADIUS['Fe³⁺'])} í Fe³⁺.`,
      },
      {
        id: 'fe3',
        text: 'Fe³⁺, því hleðslan er hærri',
        why: 'Hærri plúshleðsla þýðir að fleiri rafeindir eru farnar. Hvaða áhrif hefur það á þær sem eftir eru?',
      },
      {
        id: 'eins',
        text: 'Þær eru jafnstórar, því kjarninn er sá sami',
        why: 'Kjarninn er sá sami en rafeindirnar eru ekki jafnmargar.',
      },
    ],
  },
  {
    id: 'f-na',
    kind: 'number',
    prompt: 'Hver er virk kjarnhleðsla ystu rafeindanna í F⁻ og í Na⁺?',
    given: `Báðar jónir hafa rafeindaskipanina {1s² 2s² 2p⁶}. Notaðu einföldu aðferðina.`,
    hint: 'Kjarnarafeindirnar eru jafnmargar í jónunum tveimur, en róteindirnar ekki.',
    tolerance: 0,
    fields: [F_ION, NA_ION].map((species) => ({
      label: `Í ${speciesText(species)}`,
      prefix: '+',
      answer: simpleCount(species),
    })),
    slip: ([f, na]) =>
      na === simpleCount(atom('Na'))
        ? 'Natríumatóm finnur +1. Jónin hefur misst þá rafeind, svo annað hvolfið er yst.'
        : f === na
          ? 'Rafeindirnar eru jafnmargar, en kjarnarnir hafa ekki jafnmargar róteindir.'
          : 'Dragðu fjölda rafeinda á fyrsta hvolfi frá fjölda róteinda í hvorri jón.',
    worked: `F⁻: {9 − 2 = 7}. Na⁺: {11 − 2 = 9}. Na⁺ togar fastar í jafnmargar rafeindir og er minni, ${pm(ION_RADIUS['Na⁺'])} á móti ${pm(ION_RADIUS['F⁻'])}.`,
  },
  orderItem({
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
    id: 'eigid-atom',
    prompt: 'Raðaðu atómunum og jónum þeirra eftir stærð.',
    hint: 'Berðu hverja jón fyrst saman við sitt eigið atóm, og svo atómin tvö hvort við annað.',
    things: OWN_THINGS,
    order: BY_RADIUS(OWN_THINGS, OWN_ATOM),
    compare: 'Hvort missir atómið rafeindir eða bætir þeim við sig þegar það verður að jón?',
    worked: `Al³⁺ hefur misst ysta hvolfið og er minnst, {${OWN_ATOM['Al³⁺']} pm}. S²⁻ hefur bætt við sig tveimur rafeindum og er stærst, {${OWN_ATOM['S²⁻']} pm}. Atómin eru þar á milli: {S ${OWN_ATOM.S}} og {Al ${OWN_ATOM.Al} pm}.`,
  }),
];
