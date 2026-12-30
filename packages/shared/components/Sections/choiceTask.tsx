import { type ReactNode } from 'react';

import { useKeptMemo } from '../../hooks/useKept';
import { shuffleArray } from '../../utils';
import { OptionList } from '../Practice';
import type { ChoiceItem } from './choice';
import type { ControlProps, Task } from './Task';
import { Words } from './Words';

interface Picked {
  picked: string | null;
}
const NOTHING: Picked = { picked: null };

/** A question answered by choosing. Each option carries its own reason. `given` stands under it. */
export function choiceTask(item: ChoiceItem, given?: ReactNode): Task<Picked> {
  const right = item.options.find(({ correct }) => correct)!;
  return {
    id: item.id,
    question: item.prompt,
    given,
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
  const options = useKeptMemo(
    'Choices.options',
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
