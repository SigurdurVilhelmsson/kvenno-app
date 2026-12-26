import type { ReactNode } from 'react';

import { formatDecimal } from '@shared/utils';

import { T_HALF, ZERO_EMPTY_AT, firstOrderAt, zeroOrderAt } from '../engine/naermynd';

/**
 * The scenes of this game's Nærmynd, as data (docs/particle-view-template.md).
 * Every number in the text is computed in `engine/naermynd.ts`.
 */

export interface Step {
  title: string;
  /** Time in klst.; `null` gives the student the slider. */
  t: number | null;
  body: ReactNode;
}

const M = (c: number) => `${formatDecimal(c, 3)} M`;
const h = (t: number) => `${formatDecimal(t, 1)} klst.`;

/**
 * The one prediction the Nærmynd opens on, before its first scene: how much is left after a
 * second half-life. It is asked every time the section opens and is never counted. The slip it
 * is after is the one the second scene names: that the second half goes as fast as the first.
 */
export const PREDICTION = {
  /** Braces keep an equation, or a number and its unit, on one line (`Unbroken`). */
  setup: 'Vetnisperoxíð brotnar niður: {2H₂O₂ → 2H₂O + O₂}.',
  /** What is known of the first half-life; the card's picture says it too. */
  known: `Styrkurinn byrjar í {${M(firstOrderAt(0).concentration)}} og eftir {${h(
    T_HALF
  )}} er helmingurinn eftir, {${M(firstOrderAt(T_HALF).concentration)}}.`,
  question: `Hve mikið er eftir þegar aðrar ${h(T_HALF)} eru liðnar?`,
  options: [
    { id: 'ekkert', label: 'Ekkert, hvarfinu er lokið' },
    { id: 'attundi', label: 'Áttundi hluti af upphafsstyrknum' },
    { id: 'fjordungur', label: 'Fjórðungur af upphafsstyrknum' },
  ],
  outcome: 'fjordungur',
  /** The times the picture draws, in klst.; the last is the one asked about. */
  times: [0, T_HALF, 2 * T_HALF],
  caption:
    'Hver H₂O₂-sameind á myndinni stendur fyrir 1/32 af upphafsstyrknum. Vatnið og súrefnið sem myndast eru ekki teiknuð.',
  explanation: `Fjórðungur er eftir, ${M(
    firstOrderAt(2 * T_HALF).concentration
  )}. Hraði þessa hvarfs er í réttu hlutfalli við styrkinn, svo það hægir á sér eftir því sem efnið eyðist. Á hverjum ${h(
    T_HALF
  )} hverfur því helmingur þess sem eftir er, ekki jafnmikið og síðast.`,
};

export const STEPS: Step[] = [
  {
    title: 'Upphaf',
    t: 0,
    body: (
      <>
        <p>
          Vinstra megin brotnar vetnisperoxíð niður, eins og í bókinni: 2H₂O₂ → 2H₂O + O₂. Það er
          fyrsta stigs hvarf og styrkurinn byrjar í {M(firstOrderAt(0).concentration)}.
        </p>
        <p>
          Hægra megin er hugsað hvarf af núllta stigi, valið svo að það byrji eins og hafi sama
          fyrsta helmingunartíma. Hver ögn stendur fyrir 1/32 af upphafsstyrknum.
        </p>
      </>
    ),
  },
  {
    title: 'Einn helmingunartími',
    t: T_HALF,
    body: (
      <>
        <p>
          Eftir {h(T_HALF)} er helmingurinn eftir í báðum glösum,{' '}
          {M(firstOrderAt(T_HALF).concentration)}. Hingað til er enginn munur að sjá.
        </p>
        <p>
          Margir halda að seinni helmingurinn taki jafnlangan tíma og hvarfinu sé þá lokið. Sjáðu
          hvað gerist í næsta skrefi.
        </p>
      </>
    ),
  },
  {
    title: 'Tveir helmingunartímar',
    t: 2 * T_HALF,
    body: (
      <>
        <p>
          Fyrsta stigs glasið hefur aftur misst helming þess sem var eftir:{' '}
          {M(firstOrderAt(2 * T_HALF).concentration)}, fjórðungur. Hraðinn er í réttu hlutfalli við
          styrkinn, svo hann minnkar með honum.
        </p>
        <p>
          Í núllta stigs glasinu er allt búið eftir {h(ZERO_EMPTY_AT)}: hraðinn er óháður styrknum,
          svo sami fjöldi agna hvarfast á hverri klukkustund þar til ekkert er eftir.
        </p>
      </>
    ),
  },
  {
    title: 'Fjórir helmingunartímar',
    t: 4 * T_HALF,
    body: (
      <p>
        Eftir {h(4 * T_HALF)} er sextándi hluti eftir, {M(firstOrderAt(4 * T_HALF).concentration)}.
        Helmingunartími fyrsta stigs hvarfs er alltaf {h(T_HALF)}, óháður styrknum: t½ = ln 2 / k.
        Fyrsta stigs hvarf klárast því aldrei alveg, það helmingast bara aftur og aftur.
      </p>
    ),
  },
  {
    title: 'Kannaðu sjálf/ur',
    t: null,
    body: (
      <p>
        Dragðu sleðann. Fylgstu með helmingunartímanum frá þeim styrk sem er eftir: hann er fastur í
        fyrsta stigs glasinu, {h(firstOrderAt(0).halfLifeNow)}, en styttist í núllta stigs glasinu,
        úr {h(zeroOrderAt(0).halfLifeNow)} í {h(zeroOrderAt(T_HALF).halfLifeNow)} eftir einn
        helmingunartíma.
      </p>
    ),
  },
];
