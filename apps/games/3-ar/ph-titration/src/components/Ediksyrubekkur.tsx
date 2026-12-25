import {
  BalanceView,
  FlaskView,
  LabRun,
  LabToolRow,
  type LabRunConfig,
  type LabRunEvents,
} from '@shared/components';

import {
  CURVE_TO,
  EDIKSYRUBEKKUR_TITLE,
  FACTS,
  LABS,
  LIQUID,
  MARKS,
  PICTURE,
  PREDICTIONS,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  RESULT_REST,
  SHOWN,
  STRIPS,
  curveLabel,
  curveUpTo,
  items,
  judge,
  type ItemId,
  type LabId,
  type LineId,
} from '../data/ediksyrubekkur';
import { READINGS, WORKSHEET, buretteEndMl, type MeterReading } from '../utils/ediksyrubekkur';
import {
  CurveView,
  MeterView,
  ReadingStrip,
  TitrationView,
  type MeterStage,
  type TitrationStage,
} from './EdiksyrubekkurViews';

/** The game's own page, since each of its sections brings one. */
const PAGE = 'min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100';

/** What the tools show after so many acts at each station; the last stays for the question. */
const TITRATING: TitrationStage[] = ['empty', 'filled', 'sample', 'pink'];
const MEASURING: MeterStage[] = ['empty', 'sample', 'reading'];
/** How far the curve is drawn before each act of the second titration. */
const DRAWN = [CURVE_TO.flat, CURVE_TO.jump];

const TITRATION_LABEL: Record<TitrationStage, string> = {
  empty: PICTURE.buretteEmpty,
  filled: PICTURE.buretteFilled,
  sample: PICTURE.buretteSample,
  pink: PICTURE.burettePink,
};
const METER_LABEL: Record<MeterStage, string> = {
  empty: PICTURE.meterEmpty,
  sample: PICTURE.meterSample,
  reading: PICTURE.meterReading,
};

/**
 * The NaOH solution being made: the balance, and the mæliflaska the NaOH goes into next.
 * Once the flask is filled the numbers of the sum stand where the tools were, so it is
 * never drawn full.
 */
const making = (weighed: boolean) => (
  <LabToolRow>
    <BalanceView
      shown={weighed ? SHOWN.weighedGrams.text : null}
      onPan={weighed ? 'powder' : 'none'}
    />
    <FlaskView
      stage="tom"
      liquid={LIQUID.clear}
      capacity={`${WORKSHEET.flaskMl} mL`}
      label={PICTURE.flaskEmpty}
    />
  </LabToolRow>
);

const titration = (stage: TitrationStage) => (
  <LabToolRow>
    <TitrationView
      stage={stage}
      drained={(stage === 'pink' ? buretteEndMl() : READINGS.buretteStartMl) / WORKSHEET.buretteMl}
      label={TITRATION_LABEL[stage]}
    />
  </LabToolRow>
);

const meter = (stage: MeterStage) => (
  <LabToolRow>
    <MeterView stage={stage} shown={SHOWN.startPH.text} label={METER_LABEL[stage]} />
  </LabToolRow>
);

// The readings stand under the curve on a phone and beside it on a laptop (`lg`, as the
// shared lab screen sets its two columns), where the verdict under the drawing must fit too.
const curve = (upTo: number, mark?: number, strip?: readonly MeterReading[]) => (
  <div className="lg:flex lg:items-center lg:justify-center lg:gap-6" data-curve-readings>
    <CurveView points={curveUpTo(upTo)} mark={mark} label={curveLabel(upTo)} />
    {strip && <ReadingStrip rows={strip} />}
  </div>
);

const CONFIG: LabRunConfig<ItemId, LabId, LineId> = {
  title: EDIKSYRUBEKKUR_TITLE,
  page: PAGE,
  items,
  labs: LABS,
  facts: FACTS,
  record: RECORD,
  predictions: PREDICTIONS,
  judge,
  // What is read off a tool is written when it is read, what is worked out when it is right.
  written: ({ labDone, resolved }) => ({
    tharf: resolved('naoh'),
    vigtad: labDone.lausn >= 1,
    styrkur: resolved('styrkur'),
    byrjun: labDone.litvisir >= 1,
    lok: labDone.litvisir >= LABS.litvisir.actions.length,
    notad: resolved('notad'),
    syra1: resolved('syra1'),
    upphaf: labDone.byrja >= LABS.byrja.actions.length,
    jafngildi: resolved('jafngildi'),
    syra2: resolved('syra2'),
    fravik: resolved('fravik'),
    pka: resolved('pka'),
  }),
  // The tools while the group works with them, the curve where a question reads it, and
  // otherwise the numbers the answer is worked out from.
  apparatus: ({ item, inLab, acts, sheet }) => {
    if (item.id === 'styrkur' && inLab) return making(acts > 0);
    if (item.id === 'notad') return titration(TITRATING[acts]);
    if (item.id === 'upphaf') return meter(MEASURING[acts]);
    if (item.id === 'jafngildi') {
      return inLab ? curve(DRAWN[acts]) : curve(CURVE_TO.all, undefined, STRIPS.jafngildi);
    }
    if (item.id === 'halft') return curve(CURVE_TO.all);
    if (item.id === 'pka') return curve(CURVE_TO.all, MARKS.half, STRIPS.pka);
    if (item.id === 'basisk') return curve(CURVE_TO.all, MARKS.equivalence);
    return sheet;
  },
  usesTools: ({ item, inLab }) =>
    item.id === 'notad' || item.id === 'upphaf' || (item.id === 'styrkur' && inLab),
  // The first two additions before the prediction, every whole millilitre after it.
  predictionView: (_id, revealed) => curve(revealed ? CURVE_TO.flat : CURVE_TO.first),
  result: (
    <>
      <p>{RESULT_NOTE}</p>
      <p className="mt-2">{RESULT_LINE}</p>
      <p className="mt-2">{RESULT_REST}</p>
    </>
  ),
};

/**
 * Ediksýrutilraunin: the class's lab "Títrun ediksýru með NaOH" (Tilraun 4 of EFNA3JL05).
 * The group makes its own NaOH solution and works out its exact strength from what the
 * balance showed, titrates an ediksýrulausn of unknown strength with a litvísir, and
 * titrates a second sample with a pH-mælir, a reading at a time. The student works out the
 * numbers of the worksheet, predicts how flat the curve stays before it is seen, reads the
 * jafngildispunktur and pKₐ off the curve, and says what is in the solution at its start, at
 * its half-way point and at the jafngildispunktur.
 *
 * The levels' own apparatus and curve are untouched: the screen draws small ones of its own,
 * from the same function for pH that the levels use.
 */
export function Ediksyrubekkur(events: LabRunEvents) {
  return <LabRun config={CONFIG} {...events} />;
}
