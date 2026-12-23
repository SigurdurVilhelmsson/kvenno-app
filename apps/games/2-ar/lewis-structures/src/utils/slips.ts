/**
 * What a verdict says under `Rangt` on a first wrong try in Stig 1, worked out from the
 * count given.
 *
 * A first wrong try says what is wrong with the answer and keeps the right one back
 * (`docs/game-ux-standard.md`). A count is most often wrong in one of a few known ways: the
 * group number instead of the valence electrons, every electron instead of the outer ones,
 * each element counted once, the charge of an ion left out or taken the wrong way. Each of
 * those gives a number that can be computed from the question's own data, so the sentence
 * names the slip only when the answer given is that number. `slips.test.ts` holds every
 * sentence to be true and to leave the answer out.
 */

import type { Level1Challenge } from '../data/level1';

/** The numbers a known slip gives on a molecule or an ion. */
export function totals(challenge: Level1Challenge) {
  const elements = challenge.elements ?? [];
  const charge = challenge.charge ?? 0;
  const sum = (per: (e: (typeof elements)[number]) => number) =>
    elements.reduce((total, e) => total + per(e), 0);
  const neutral = sum((e) => e.count * e.valence);
  return {
    /** The answer: every atom's valence electrons, less the charge. */
    answer: neutral - charge,
    /** Each element counted once, whatever its subscript. */
    once: sum((e) => e.valence) - charge,
    /** The charge left out. */
    neutral,
    /** The charge taken the wrong way. */
    wrongSign: neutral + charge,
    /** Every electron, inner shells too. */
    all: sum((e) => e.count * e.atomicNumber) - charge,
    /** How many atoms there are. */
    atoms: sum((e) => e.count),
  };
}

const GROUP_RULE = 'Í flokkum 13–18 eru gildisrafeindirnar flokksnúmerið mínus 10.';

/** A first wrong try on a count: what the number given is, where that can be told. */
export function countSlip(challenge: Level1Challenge, value: number): string {
  if (challenge.element) {
    const { symbol, group, atomicNumber } = challenge.element;
    if (value === group) {
      return `${value} er flokksnúmerið, ekki fjöldi gildisrafeinda. ${GROUP_RULE}`;
    }
    if (value === atomicNumber) {
      return `${value} er sætistalan. Óhlaðið ${symbol}-atóm hefur jafnmargar rafeindir alls, en gildisrafeindir eru aðeins þær sem eru í ysta hvolfi.`;
    }
    return `Gildisrafeindir eru rafeindirnar í ysta hvolfi. Finndu flokkinn sem ${symbol} er í. ${GROUP_RULE}`;
  }

  if (challenge.elements) {
    const t = totals(challenge);
    const charge = challenge.charge ?? 0;
    const name = challenge.molecule ?? '';
    if (charge !== 0 && value === t.neutral) {
      return `Þú færð ${value} ef hleðslan er ekki talin með. ${name} er jón: neikvæð hleðsla bætir rafeindum við og jákvæð dregur þær frá.`;
    }
    if (charge !== 0 && value === t.wrongSign) {
      return charge < 0
        ? `Þú færð ${value} ef rafeind er dregin frá vegna hleðslunnar. Neikvæð hleðsla þýðir að jónin hefur rafeindir umfram, svo þeim er bætt við.`
        : `Þú færð ${value} ef rafeind er bætt við vegna hleðslunnar. Jákvæð hleðsla þýðir að jónina vantar rafeindir, svo þær eru dregnar frá.`;
    }
    if (value === t.once && t.once !== t.answer) {
      return `Þú færð ${value} ef hvert frumefni er talið einu sinni. Margfaldaðu gildisrafeindir hvers frumefnis með fjölda atóma þess í formúlunni.`;
    }
    if (value === t.all) {
      return `${value} er fjöldi allra rafeinda í ${name}. Teldu aðeins gildisrafeindirnar, þær sem eru í ysta hvolfi hvers atóms.`;
    }
    if (value === t.atoms) {
      return `${value} er fjöldi atóma í ${name}. Spurt er um gildisrafeindir: leggðu saman gildisrafeindir allra atómanna.`;
    }
    const sum =
      'Leggðu saman gildisrafeindir allra atómanna: fjöldi atóma af hverri tegund sinnum gildisrafeindir hennar.';
    return charge === 0 ? sum : `${sum} ${name} er jón, svo hleðslan breytir fjöldanum.`;
  }

  if (challenge.has !== undefined) {
    if (value === challenge.has) {
      return `${value} er fjöldinn sem atómið hefur. Spurt er hve margar rafeindir vantar upp á átta.`;
    }
    if (value === 8) {
      return '8 er fjöldinn sem áttureglan miðar við. Spurt er hve margar rafeindir vantar upp á hann.';
    }
    return 'Áttureglan miðar við 8 rafeindir í ysta hvolfi. Berðu það saman við gildisrafeindirnar sem atómið hefur.';
  }

  return 'Lestu spurninguna aftur og teldu rafeindirnar í ysta hvolfi.';
}
