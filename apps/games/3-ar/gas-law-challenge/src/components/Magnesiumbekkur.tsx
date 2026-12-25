import type { ReactNode } from 'react';

import { LabRun, LabToolRow, type LabRunConfig, type LabRunEvents } from '@shared/components';

import {
  FACTS,
  LABS,
  MAGNESIUMBEKKUR_TITLE,
  PICTURE,
  PREDICTION,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  RESULT_REST,
  SHOWN_STRIP,
  items,
  judge,
  type ItemId,
  type LabId,
  type LineId,
} from '../data/magnesiumbekkur';
import { BurnView, TubeView, type BurnStage, type TubeStage } from './MagnesiumbekkurViews';

/** The page behind every section of this game. */
const SECTION_PAGE = 'min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100';

/** The words read out in place of each drawing. */
const BURN_LABEL: Record<BurnStage, string> = {
  ribbon: PICTURE.ribbon,
  held: PICTURE.held,
  burning: PICTURE.burning,
  ash: PICTURE.ash,
  ashWater: PICTURE.ashWater,
};
const TUBE_LABEL: Record<TubeStage, string> = {
  empty: PICTURE.tubeEmpty,
  cylinder: PICTURE.cylinder,
  acid: PICTURE.tubeAcid,
  ruler: PICTURE.ruler,
  fizz: PICTURE.fizz,
  collected: PICTURE.collected,
  match: PICTURE.match,
};

const burn = (stage: BurnStage) => (
  <LabToolRow>
    <BurnView stage={stage} label={BURN_LABEL[stage]} />
  </LabToolRow>
);
const tube = (stage: TubeStage) => (
  <LabToolRow>
    <TubeView stage={stage} strip={SHOWN_STRIP} label={TUBE_LABEL[stage]} />
  </LabToolRow>
);

/** What the tools show after so many acts at each station. */
const BURNING: BurnStage[] = ['ribbon', 'held', 'burning'];
const MEASURING: TubeStage[] = ['empty', 'cylinder'];
const DISSOLVING: TubeStage[] = ['acid', 'ruler', 'fizz'];

/** The items that stand beside a drawing of what the group saw, and not beside numbers. */
const SEEN: Partial<Record<ItemId, ReactNode>> = {
  vermi: burn('burning'),
  oxun: burn('ashWater'),
  vetni: tube('collected'),
};

const CONFIG: LabRunConfig<ItemId, LabId, LineId> = {
  title: MAGNESIUMBEKKUR_TITLE,
  page: SECTION_PAGE,
  items,
  labs: LABS,
  facts: FACTS,
  record: RECORD,
  predictions: [PREDICTION],
  judge,
  // What is seen or read off a tool is written when it is, what is worked out when it is right.
  written: ({ labDone, resolved, predicted }) => ({
    logi: labDone.brenna >= LABS.brenna.actions.length,
    aska: predicted(PREDICTION.id),
    syra: labDone.syra >= 1,
    lengst: resolved('lengd'),
    butur: labDone.butur >= 1,
    ihvarf: labDone.butur >= LABS.butur.actions.length,
    styrkur: resolved('styrkur'),
    eldspyta: labDone.eldspyta >= LABS.eldspyta.actions.length,
    thynning: resolved('thynning'),
  }),
  // The tools while the group has its hands on them, a drawing of what it saw where the
  // question is about that, and otherwise the numbers the answer is worked out from.
  apparatus: ({ item, inLab, acts, sheet }) => {
    if (item.id === 'bruni') return burn(inLab ? BURNING[acts] : 'ash');
    if (item.id === 'lengd' && inLab) return tube(MEASURING[acts]);
    if (item.id === 'styrkur' && inLab) return tube(DISSOLVING[acts]);
    if (item.id === 'vatn') return tube(inLab ? 'collected' : 'match');
    return SEEN[item.id] ?? sheet;
  },
  usesTools: ({ item, inLab }) =>
    inLab || item.id === 'bruni' || item.id === 'vatn' || item.id in SEEN,
  predictionView: (_id, revealed) => burn(revealed ? 'ashWater' : 'ash'),
  result: (
    <>
      <p>{RESULT_NOTE}</p>
      <p className="mt-2">{RESULT_LINE}</p>
      <p className="mt-2">{RESULT_REST}</p>
    </>
  ),
};

/**
 * Magnesíumtilraunin: the class lab "Upprifjun með athugunum" (Tilraun 1 of EFNA3JL05).
 * A piece of magnesíumborði is burnt in a gas flame, another is dissolved in saltsýra, and
 * the gas is tested with a match. The group works out what the worksheet asks: the
 * equations, the sign of ΔH, what is oxidised, how long a piece the acid can dissolve,
 * [Mg²⁺] in the solution, and how the acid is made up from megn sýra.
 *
 * It is a review of years 1 and 2 at the start of year 3 (Siggi, 2026-12-24), so it is a
 * card of this game and not a game of its own. The prediction, which is not counted, is
 * the worksheet's question on whether the ash dissolves in water.
 */
export function Magnesiumbekkur(events: LabRunEvents) {
  return <LabRun config={CONFIG} {...events} />;
}
