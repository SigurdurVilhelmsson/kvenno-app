import { FischerView, fischerInWords } from '@shared/components/LineDrawing';
import {
  anyTask,
  choiceTask,
  CountedSection,
  OneTask,
  type AnyTask,
  type SectionProps,
  type Task,
} from '@shared/components/Sections';

import {
  AEFING_TITLE,
  ATTACKED,
  CENTRES,
  centresSlip,
  MARKED_RING,
  MIXED_ITEMS,
  RING_CENTRES,
} from '../data/aefing';
import { drawRing } from '../engine/haworth';
import { carbonylCarbon, chainAtoms } from '../engine/sugar';
import { ShapePicture } from './FjolsykrurScreen';
import { RingView } from './RingView';
import { bondTask, buildTask, classTask, Figure, ONE_RING, openTask } from './tasks';
import { ringInWords } from './words';

interface Marks {
  marked: readonly number[];
}
const NOTHING: Marks = { marked: [] };

const listed = (numbers: readonly number[]) =>
  `${numbers.slice(0, -1).join(', ')} og ${numbers[numbers.length - 1]}`;

const centresTask: Task<Marks> = {
  ...CENTRES,
  empty: NOTHING,
  control: ({ entry: { marked }, change, answered, out }) => (
    <div data-marking>
      <RingView
        drawing={drawRing(MARKED_RING)}
        label={ringInWords(MARKED_RING)}
        scale={ONE_RING}
        onTap={
          answered
            ? undefined
            : (carbon) =>
                change({
                  marked: marked.includes(carbon)
                    ? marked.filter((other) => other !== carbon)
                    : [...marked, carbon],
                })
        }
        marked={new Set(out ? [] : marked)}
        starred={new Set(out ? RING_CENTRES : [])}
      />
    </div>
  ),
  ready: ({ marked }) => marked.length > 0,
  right: ({ marked }) =>
    marked.length === RING_CENTRES.length && marked.every((each) => RING_CENTRES.includes(each)),
  slip: ({ marked }) => centresSlip(marked),
  answer: `Kolefni ${listed(RING_CENTRES)}.`,
};

const { chain, name, ...attacked } = ATTACKED;
const ATOMS = chainAtoms(chain);
const HIT = ATOMS[carbonylCarbon(chain) - 1];

const attackedTask: Task<Marks> = {
  ...attacked,
  empty: NOTHING,
  control: ({ entry: { marked }, change, answered, out }) => (
    <div data-marking>
      <Figure name={name}>
        <FischerView
          drawing={chain}
          label={`${name}. ${fischerInWords(chain)}`}
          numbered
          onTap={answered ? undefined : (atom) => change({ marked: [atom] })}
          marked={new Set(out ? [] : marked)}
          starred={new Set(out ? [HIT] : [])}
        />
      </Figure>
    </div>
  ),
  ready: ({ marked }) => marked.length > 0,
  right: ({ marked }) => marked[0] === HIT,
  slip: () => ATTACKED.slip,
  answer: `Kolefni ${carbonylCarbon(chain)}, í C=O.`,
};

const taskOf = (item: (typeof MIXED_ITEMS)[number]): AnyTask => {
  switch (item.kind) {
    case 'centres':
      return anyTask(centresTask);
    case 'attacked':
      return anyTask(attackedTask);
    case 'class':
      return anyTask(classTask(item));
    case 'build':
      return anyTask(buildTask(item));
    case 'bond':
      return anyTask(bondTask(item));
    case 'open':
      return anyTask(openTask(item));
    case 'choice':
      return anyTask(
        choiceTask(
          item.choice,
          item.picture && (
            <div className="mx-auto mt-2 max-w-xs">
              <ShapePicture shape={item.picture} />
            </div>
          )
        )
      );
  }
};
const TASKS = MIXED_ITEMS.map(taskOf);

/** Lestu sykruna: everything the four parts teach, in mixed order. */
export function AefingScreen(props: SectionProps) {
  return (
    <CountedSection {...props} title={AEFING_TITLE} total={TASKS.length}>
      {(run) => <OneTask run={run} task={TASKS[run.index]} />}
    </CountedSection>
  );
}
