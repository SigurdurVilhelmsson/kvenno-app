import { Fragment } from 'react';

import { OptionList } from '@shared/components';
import { LineView } from '@shared/components/LineDrawing';
import { nameMolecule } from '@shared/engine/iupac';
import { parseSmiles } from '@shared/engine/molecule';

import {
  BLANDAD_TITLE,
  KIND_HINT,
  KIND_NAMES,
  kindSlip,
  MIXED,
  type Kind,
  type MixedReaction,
  type ProductStep,
} from '../data/blandad';
import { addTask } from './addTask';
import { choiceTask } from './choiceTask';
import { redoxTask } from './redoxTask';
import { ringTask } from './ringTask';
import { CountedSection, type SectionProps } from './Section';
import { swapTask } from './swapTask';
import { anyTask, OneTask, type AnyTask, type Task } from './Task';
import { Words } from './Words';

function productTask(step: ProductStep): AnyTask {
  switch (step.by) {
    case 'swap':
      return anyTask(swapTask(step.item));
    case 'ring':
      return anyTask(ringTask(step.item));
    case 'add':
      return anyTask(addTask(step.item));
    case 'redox':
      return anyTask(redoxTask(step.item, { askKind: false }));
    case 'choice':
      return anyTask(choiceTask(step.item));
  }
}

const NOTHING: { kind: Kind | null } = { kind: null };

const above = (index: number) => `Hvarf ${index + 1} af ${MIXED.length}`;

/** Two items to a reaction: what kind it is, then what it makes. */
const TASKS: readonly { task: AnyTask; above: string }[] = MIXED.flatMap((reaction, index) => [
  { task: anyTask(kindTask(reaction)), above: above(index) },
  {
    task: productTask(reaction.product),
    above: `${above(index)}: ${KIND_NAMES[reaction.kind].toLowerCase()}`,
  },
]);

/** Hvað myndast?: reactions of every kind, in no order the student can lean on. */
export function BlandadScreen(props: SectionProps) {
  return (
    <CountedSection {...props} title={BLANDAD_TITLE} total={TASKS.length}>
      {(run) => <OneTask run={run} {...TASKS[run.index]} />}
    </CountedSection>
  );
}

function kindTask(reaction: MixedReaction): Task<{ kind: Kind | null }> {
  return {
    id: reaction.id,
    question: 'Hvers konar hvarf er þetta?',
    given: <Mixture reaction={reaction} />,
    hint: KIND_HINT,
    empty: NOTHING,
    control: ({ entry: { kind }, change, answered }) => (
      <OptionList
        className="grid grid-cols-2 gap-2"
        centered
        label="Tegund hvarfs"
        options={(Object.keys(KIND_NAMES) as Kind[]).map((id) => ({ id, label: KIND_NAMES[id] }))}
        selected={kind}
        onSelect={(id) => change({ kind: id as Kind })}
        disabled={answered}
      />
    ),
    ready: ({ kind }) => kind !== null,
    right: ({ kind }) => kind === reaction.kind,
    slip: ({ kind }) => kindSlip(reaction, kind!),
    answer: `${KIND_NAMES[reaction.kind]}.`,
    why: reaction.why,
  };
}

/** What is put together: the molecules drawn, the rest as formulas, and what helps. */
function Mixture({ reaction: { drawn, written, helped } }: { reaction: MixedReaction }) {
  return (
    <div className="mt-2" data-mixture>
      <div className="flex items-center justify-center gap-2">
        {drawn.map((smiles, index) => {
          const mol = parseSmiles(smiles);
          const { name } = nameMolecule(mol);
          return (
            <Fragment key={smiles}>
              {index > 0 && <Plus />}
              <figure className="min-w-0">
                <LineView mol={mol} label={name} dots={false} />
                <figcaption className="text-center text-xs text-warm-600">
                  <Words text={name} />
                </figcaption>
              </figure>
            </Fragment>
          );
        })}
        {written && (
          <>
            <Plus />
            <span className="text-lg font-bold text-warm-800 phone:text-base">{written}</span>
          </>
        )}
      </div>
      {helped && <p className="mt-1 text-center text-sm font-semibold text-warm-700">{helped}</p>}
    </div>
  );
}

const Plus = () => <span className="text-lg font-bold text-warm-600">+</span>;
