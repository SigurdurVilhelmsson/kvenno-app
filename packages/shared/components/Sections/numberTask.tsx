import type { ReactNode } from 'react';

import { judgeTarget, type Target } from '../../utils/labRun';
import { LabField } from '../Practice';
import type { Task } from './Task';

interface Typed {
  typed: string;
}
const NOTHING: Typed = { typed: '' };

export interface NumberItem {
  id: string;
  prompt: string;
  /** What the field is called and the unit after it. */
  label: string;
  unit: string;
  target: Target;
  /** The answer can be negative (`LabField`). */
  signed?: boolean;
  hint: string;
  /** The working, for after a right answer or a second wrong one. */
  why: string;
}

/**
 * A question answered with one number. What counts as right, and what each known slip is told,
 * is the lab screens' own `Target`. An entry that is no number, or one rounded too far to mark,
 * is asked for again and spends no try.
 */
export const numberTask = (item: NumberItem, given?: ReactNode): Task<Typed> => ({
  id: item.id,
  question: item.prompt,
  given,
  hint: item.hint,
  empty: NOTHING,
  control: ({ entry, change, answered, enter }) => (
    <div className="mx-auto max-w-md">
      <LabField
        label={item.label}
        unit={item.unit}
        value={entry.typed}
        onChange={(typed) => change({ typed })}
        onEnter={enter}
        disabled={answered}
        signed={item.signed}
      />
    </div>
  ),
  ready: ({ typed }) => typed.trim() !== '',
  ask({ typed }) {
    const verdict = judgeTarget(item.target, typed);
    return verdict.ask ? verdict.hint : null;
  },
  right: ({ typed }) => judgeTarget(item.target, typed).right,
  slip: ({ typed }) => judgeTarget(item.target, typed).hint,
  answer: `${item.target.printed.text} ${item.unit}`,
  why: item.why,
});
