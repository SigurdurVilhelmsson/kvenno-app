import {
  BalanceView,
  LabRun,
  LabToolRow,
  type LabRunConfig,
  type LabRunEvents,
} from '@shared/components';

import {
  AT,
  BLODRUBEKKUR_TITLE,
  FACTS,
  LABS,
  PICTURE,
  PREDICTION,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  RESULT_REST,
  SHOWN,
  items,
  judge,
  type ItemId,
  type LabId,
  type LineId,
} from '../data/blodrubekkur';
import { predictedRadiusRatio } from '../engine/blodrubekkur';
import { BottleView } from './BlodrubekkurViews';

/** The page behind every section of this game. */
const SECTION_PAGE = 'min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100';

const CONFIG: LabRunConfig<ItemId, LabId, LineId> = {
  title: BLODRUBEKKUR_TITLE,
  page: SECTION_PAGE,
  items,
  labs: LABS,
  facts: FACTS,
  record: RECORD,
  predictions: [PREDICTION],
  judge,
  // What is read off a tool is written when it is read, what is worked out when it is right.
  written: ({ index, labDone, resolved }) => ({
    m: labDone.undirbua >= 2,
    mest: resolved('takmarkandi'),
    P: resolved('atm'),
    t: index >= AT.mest,
    C: labDone.maela >= LABS.maela.actions.length,
    Vb: resolved('blodran'),
    n: resolved('mol'),
    pct: resolved('heimtur'),
  }),
  // The tools while the group has its hands on them, and otherwise the numbers the answer
  // is worked out from.
  apparatus: ({ item, inLab, acts, sheet }) => {
    if (item.lab === 'undirbua' && inLab) {
      return (
        <LabToolRow>
          <BottleView
            vinegar={acts >= 1}
            balloon="none"
            label={acts >= 1 ? PICTURE.vinegar : PICTURE.empty}
          />
          <BalanceView
            shown={acts >= 2 ? SHOWN.grams.text : null}
            onPan={acts >= 2 ? 'powder' : 'none'}
          />
        </LabToolRow>
      );
    }
    if (item.lab === 'maela') {
      return (
        <div className="space-y-3 phone:space-y-2">
          <LabToolRow>
            <BottleView
              vinegar
              balloon="full"
              tape={!inLab}
              label={inLab ? PICTURE.full : PICTURE.tape}
            />
          </LabToolRow>
          {!inLab && sheet}
        </div>
      );
    }
    return sheet;
  },
  usesTools: ({ item, inLab }) => inLab || item.lab === 'maela',
  predictionView: (_id, revealed) => (
    <LabToolRow>
      {revealed ? (
        <BottleView
          vinegar
          balloon="full"
          predicted={predictedRadiusRatio()}
          label={PICTURE.predicted}
        />
      ) : (
        <BottleView vinegar balloon="limp" label={PICTURE.limp} />
      )}
    </LabToolRow>
  ),
  result: (
    <>
      <p>{RESULT_NOTE}</p>
      <p className="mt-2">{RESULT_LINE}</p>
      <p className="mt-2">{RESULT_REST}</p>
    </>
  ),
};

/**
 * Blöðrutilraunin: the class lab "Hlutleysing sýru með gasmyndun" (Tilraun 3)
 * as a bench. Matarsódi in a balloon goes into edik in a bottle, the balloon
 * fills with CO₂, and the group measures its ummál. It works out what the
 * worksheet asks: the grams to weigh, the most CO₂ that can form, the
 * balloon's volume as a sphere, the moles in it by the kjörgaslögmál, and the
 * prósentuheimtur.
 *
 * Only the balloon's volume counts as CO₂ (Siggi, 2026-12-23): the air over
 * the edik was in the bottle before the reaction. The prediction, which is not
 * counted, puts that question before the balloon fills.
 */
export function Blodrubekkur(events: LabRunEvents) {
  return <LabRun config={CONFIG} {...events} />;
}
