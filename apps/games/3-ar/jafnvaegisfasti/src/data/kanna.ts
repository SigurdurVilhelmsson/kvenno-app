import { equationOf } from '@shared/engine/equilibrium';
import { formatDecimal } from '@shared/utils';

import { IODIDE, K_IODIDE, K_NITROGEN, NITROGEN, OPENING } from '../engine/kanna';

/**
 * The words of Kanna. A part in braces is kept on one line. Every number comes from
 * `engine/kanna.ts`; the words are drafts for Siggi (review queue C69).
 */

/** A number to two significant figures, the precision of the book's constants: `2,6`, `160`. */
export const twoFigures = (value: number): string => {
  const rounded = Number(value.toPrecision(2));
  const decimals = Math.max(0, 1 - Math.floor(Math.log10(rounded)));
  return formatDecimal(rounded, decimals);
};

/** An equilibrium concentration as the tables print it. */
export const molar = (value: number): string => formatDecimal(value, 4);

const celsiusOf = (reaction: typeof NITROGEN): string => {
  const celsius = reaction.constant?.temperatureC;
  if (celsius == null) throw new Error(`Kanna needs the temperature of ${reaction.id}`);
  return `${celsius} °C`;
};

const [fromNo2] = OPENING;

export const OPENING_WORDS = {
  setup: `Tvær lokaðar flöskur við {${celsiusOf(NITROGEN)}}. Í flösku 1 er aðeins NO₂, sem er brúnt, og í flösku 2 aðeins N₂O₄, sem er litlaust. Jafnmörg N- og O-atóm eru í báðum. Hvarfið er {${equationOf(NITROGEN)}}.`,
  question: 'Í hvorri flöskunni er meira af N₂O₄ þegar jafnvægi hefur náðst?',
  options: [
    { id: 'no2', label: 'Flösku 1, sem byrjaði með NO₂' },
    { id: 'jafnt', label: 'Jafnmikið í báðum' },
    { id: 'n2o4', label: 'Flösku 2, sem byrjaði með N₂O₄' },
  ],
  outcome: 'jafnt',
  explanation: `Hvarfið gengur í báðar áttir. Í flösku 1 myndast N₂O₄ úr NO₂ og í flösku 2 klofnar N₂O₄ í NO₂. Báðar enda eins: {${molar(fromNo2.end['NO₂'])} M} af NO₂ og {${molar(fromNo2.end['N₂O₄'])} M} af N₂O₄.`,
};

export const SEARCH_WORDS = {
  heading: 'Hvaða stæða gefur alltaf sömu töluna?',
  body: `Fimm flöskur við {${celsiusOf(NITROGEN)}}, hver með sína blöndu. Þær enda ekki eins. Veldu stæðu og sjáðu hvað hún gefur í hverri flösku.`,
  controls: 'Stæður',
  table: 'Flöskurnar fimm',
  start: 'Í upphafi (M)',
  end: 'Í jafnvægi (M)',
  value: 'Útkoma',
  goal: 'Finndu stæðuna sem gefur sömu töluna í öllum fimm.',
  mixed: (spread: number) =>
    `Ekki sama talan: sú stærsta er {${twoFigures(spread)} sinnum} stærri en sú minnsta.`,
  found: `Sama talan, {${twoFigures(K_NITROGEN)}}, í öllum fimm.`,
  named:
    'Hún heitir {jafnvægisfasti, K}. Styrkur myndefnisins er uppi, styrkur hvarfefnisins niðri, og stuðullinn 2 í jöfnunni verður veldisvísir.',
};

export const LAST_WORDS = {
  setup: `Annað hvarf, við {${celsiusOf(IODIDE)}}: {${equationOf(IODIDE)}}. Þrjár flöskur hafa náð jafnvægi, hver með sína blöndu.`,
  flask: 'Flaska',
  question: 'Hvaða stæða gefur sömu töluna í öllum þremur?',
  outcome: 'veldi' as const,
  expression: 'Stæða',
  explanation: `Stuðullinn 2 við HI verður veldisvísir, og styrkir hvarfefnanna tveggja margfaldast saman. Talan er K þessa hvarfs, {${twoFigures(K_IODIDE)}} við {${celsiusOf(IODIDE)}}. Hvert hvarf á sér sitt K.`,
};
