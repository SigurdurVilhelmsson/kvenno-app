import { useMemo } from 'react';

import { OptionList } from '@shared/components';
import { LineView } from '@shared/components/LineDrawing';
import { nameMolecule } from '@shared/engine/iupac';
import { parseSmiles } from '@shared/engine/molecule';
import { shuffleArray } from '@shared/utils';

import type { ChoiceItem } from '../data/choice';
import type { ControlProps, Task } from './Task';
import { Words } from './Words';

interface Picked {
  picked: string | null;
}
const NOTHING: Picked = { picked: null };

/** A question answered by choosing. Each option carries its own reason. */
export function choiceTask(item: ChoiceItem): Task<Picked> {
  const right = item.options.find(({ correct }) => correct)!;
  return {
    id: item.id,
    question: item.prompt,
    given: item.smiles && (
      <div className="mt-2">
        <LineView
          mol={parseSmiles(item.smiles)}
          label={nameMolecule(parseSmiles(item.smiles)).name}
          dots={false}
        />
      </div>
    ),
    hint: item.hint,
    empty: NOTHING,
    control: (props) => <Choices key={item.id} item={item} {...props} />,
    ready: ({ picked }) => picked !== null,
    right: ({ picked }) => picked === right.id,
    slip: ({ picked }) => item.options.find(({ id }) => id === picked)!.why,
    answer: right.text,
    why: right.why,
  };
}

function Choices({ item, entry, change, answered }: { item: ChoiceItem } & ControlProps<Picked>) {
  // The options come in a fresh order each time, unless they stand on a scale.
  const options = useMemo(
    () =>
      (item.inOrder ? item.options : shuffleArray([...item.options])).map(({ id, text }) => ({
        id,
        label: <Words text={text} />,
      })),
    [item]
  );
  return (
    <OptionList
      label={item.prompt}
      options={options}
      selected={entry.picked}
      onSelect={(picked) => change({ picked })}
      disabled={answered}
    />
  );
}
