import { InfoBox } from '@shared/components';
import {
  anyTask,
  choiceTask,
  CountedSection,
  OneTask,
  TeachingPage,
  type AnyTask,
  type SectionProps,
} from '@shared/components/Sections';

import { HRINGUR_TITLE, RING_ITEMS, ringName } from '../data/hringur';
import { GLUCOSE } from '../data/sugars';
import { drawRing } from '../engine/haworth';
import { closed } from '../engine/sugar';
import { RingView } from './RingView';
import { buildTask, ChainFigure, Figure, ONE_RING, sourceTask } from './tasks';
import { ringInWords } from './words';

const taskOf = (item: (typeof RING_ITEMS)[number]): AnyTask => {
  if ('choice' in item)
    return anyTask(
      choiceTask(
        item.choice,
        <div className="mt-2">
          <RingView
            drawing={drawRing(item.ring)}
            label={ringInWords(item.ring)}
            scale={ONE_RING}
            numbered
          />
        </div>
      )
    );
  return 'others' in item ? anyTask(sourceTask(item)) : anyTask(buildTask(item));
};
const TASKS = RING_ITEMS.map(taskOf);

/** Sykrur í hring: from the chain to the ring, and back. */
export function HringurScreen(props: SectionProps) {
  return (
    <CountedSection
      {...props}
      title={HRINGUR_TITLE}
      total={TASKS.length}
      opening={(onDone) => <Teaching onStart={onDone} />}
    >
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}

const EXAMPLE = closed(GLUCOSE, 'α');

function Teaching({ onStart }: { onStart: () => void }) {
  return (
    <TeachingPage
      heading="Úr keðju í hring"
      onStart={onStart}
      words={
        <>
          <p>
            Keðjan leggst á hliðina og lokast. Það sem sneri til hægri snýr þá niður. Hringurinn er
            teiknaður flatur og þykka brúnin er nær þér. Vetnisatómin eru ekki sýnd.
          </p>
          <InfoBox heading="Svona raðast hóparnir í D-sykru">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                OH til <strong>hægri</strong> í keðjunni vísar <strong>niður</strong> í hringnum
              </li>
              <li>
                OH til <strong>vinstri</strong> í keðjunni vísar <strong>upp</strong>
              </li>
              <li>CH₂OH á enda keðjunnar vísar upp.</li>
              <li>
                nýi OH-hópurinn vísar niður í <strong>α</strong> og upp í <strong>β</strong>
              </li>
            </ul>
          </InfoBox>
        </>
      }
      beside={
        <InfoBox heading={`Dæmi: ${ringName(EXAMPLE)}`}>
          <div className="flex items-center justify-center gap-x-1">
            <ChainFigure name="keðjan" chain={GLUCOSE.chain} />
            <Figure name="hringurinn">
              <RingView
                drawing={drawRing(EXAMPLE)}
                label={ringInWords(EXAMPLE)}
                scale={ONE_RING}
                numbered
                lit={1}
              />
            </Figure>
          </div>
          <p className="mt-2">
            Nýi OH-hópurinn er á gulum grunni. OH-hópurinn á kolefni 5 lokaði hringnum og súrefnið
            úr þeim hópi er í hringnum.
          </p>
        </InfoBox>
      }
    />
  );
}
