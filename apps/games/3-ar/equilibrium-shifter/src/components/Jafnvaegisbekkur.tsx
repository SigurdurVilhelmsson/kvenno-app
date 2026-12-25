import { LabRun, LabToolRow, type LabRunConfig, type LabRunEvents } from '@shared/components';

import {
  FACTS,
  JAFNVAEGISBEKKUR_TITLE,
  LABS,
  PICTURE,
  PREDICTIONS,
  RECORD,
  RESULT_LINE,
  RESULT_NOTE,
  RESULT_REST,
  items,
  judge,
  rackLabel,
  type ItemId,
  type LabId,
  type LineId,
} from '../data/jafnvaegisbekkur';
import { GLASSES, WORKSHEET, type Shade } from '../engine/jafnvaegisbekkur';
import { BeakerView, KeptView, RackView, type BeakerStage } from './JafnvaegisbekkurViews';

const BEAKER_LABEL: Record<BeakerStage, string> = {
  empty: PICTURE.beakerEmpty,
  clear: PICTURE.beakerClear,
  kept: PICTURE.beakerKept,
  red: PICTURE.beakerRed,
};

const beaker = (stage: BeakerStage) => (
  <LabToolRow>
    <BeakerView stage={stage} label={BEAKER_LABEL[stage]} />
  </LabToolRow>
);
const kept = (cloudy: boolean) => (
  <LabToolRow>
    <KeptView cloudy={cloudy} label={cloudy ? PICTURE.keptCloudy : PICTURE.keptClear} />
  </LabToolRow>
);

/** The glass a prediction is about: `glas4` is glass 4. */
const glassOf = (prediction: string): number => Number(prediction.replace('glas', ''));

/**
 * The five glasses once the changes up to a glass have been made. Glass 1 is the reference;
 * the others are changed in order, so every glass after `changed` still looks like it.
 */
function rack(changed: number, inBath: boolean) {
  const reference: Shade = GLASSES[0].after;
  const shades = GLASSES.map((glass) => (glass.number <= changed ? glass.after : reference));
  const cloudy = GLASSES.map((glass) => glass.number <= changed && glass.precipitate);
  return (
    <LabToolRow>
      <RackView
        shades={shades}
        cloudy={cloudy}
        bath={inBath ? WORKSHEET.glasses : null}
        label={rackLabel(shades, cloudy)}
      />
    </LabToolRow>
  );
}

/** What the tools show after so many acts at each station. */
const MAKING: BeakerStage[] = ['empty', 'clear'];
const MIXING: BeakerStage[] = ['kept', 'red'];

const CONFIG: LabRunConfig<ItemId, LabId, LineId> = {
  title: JAFNVAEGISBEKKUR_TITLE,
  items,
  labs: LABS,
  facts: FACTS,
  record: RECORD,
  predictions: PREDICTIONS,
  judge,
  // What is seen is written when it is seen, what is worked out when it is right.
  written: ({ labDone, resolved, predicted }) => ({
    kscn: resolved('kscn'),
    jarn: resolved('jarn'),
    blanda: labDone.blanda >= 1,
    glas1: labDone.blanda >= LABS.blanda.actions.length,
    glas2: predicted('glas2'),
    glas3: predicted('glas3'),
    geymt: labDone.geymt >= LABS.geymt.actions.length,
    glas4: predicted('glas4'),
    glas5: predicted('glas5'),
  }),
  // The glasses while the group works with them and where a question is about what they
  // showed, and otherwise the numbers the answer is worked out from.
  apparatus: ({ item, inLab, acts, sheet }) => {
    if (item.id === 'jonir') return beaker(inLab ? MAKING[acts] : 'kept');
    if (item.id === 'raud') return inLab ? beaker(MIXING[acts]) : rack(1, false);
    if (item.id === 'fall') return kept(!inLab);
    if (item.id === 'silfur') return rack(4, false);
    if (item.id === 'vermi') return rack(5, true);
    return sheet;
  },
  usesTools: ({ item }) => !(item.id in FACTS),
  // Before the change the glass looks like the reference; glass 5 already stands in the water.
  predictionView: (id, revealed) => {
    const glass = glassOf(id);
    return rack(revealed ? glass : glass - 1, glass === WORKSHEET.glasses);
  },
  result: (
    <>
      <p>{RESULT_NOTE}</p>
      <p className="mt-2">{RESULT_LINE}</p>
      <p className="mt-2">{RESULT_REST}</p>
    </>
  ),
};

/**
 * Jafnvægistilraunin: the class's demonstration "Jafnvægi í efnahvörfum" (Tilraun 2 of
 * EFNA3JL05). Fe³⁺ and SCN⁻ are mixed and reach equilibrium with the red FeSCN²⁺, the
 * solution is split into five tilraunaglös, and four of them are disturbed: more of each
 * reactant, a silver salt that takes SCN⁻ away, and heat. The student works out the masses
 * the worksheet opens on, predicts each glass before it is seen, and says what the colours
 * show: which ion is red, where Q stands against K, what the precipitate is, why a salt
 * that is not in the equation shifts it, and whether the reaction gives off heat.
 *
 * It opens the game (Siggi, 2026-12-24): the class sees the shifts here before it is asked
 * to predict them in Æfingahamur. The game frames its own screens, so the run has no page.
 */
export function Jafnvaegisbekkur(events: LabRunEvents) {
  return <LabRun config={CONFIG} {...events} />;
}
