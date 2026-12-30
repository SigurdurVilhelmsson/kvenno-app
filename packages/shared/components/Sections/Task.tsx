import { useRef, type ReactNode } from 'react';

import { useKept } from '../../hooks/useKept';
import { FeedbackPanel } from '../FeedbackPanel';
import {
  EntryAlert,
  HintButton,
  PracticeActions,
  PracticeFrame,
  type PracticeRun,
} from '../Practice';
import { usePerItem, verdictLines } from './Section';
import { Words } from './Words';

/** What the control of a task is given to draw itself with. */
export interface ControlProps<E> {
  entry: E;
  change: (part: Partial<E>) => void;
  /** A verdict is on screen, so nothing can be changed. */
  answered: boolean;
  /** The answer may be shown: after a right one, or a second wrong one. */
  out: boolean;
  /** Does what `Athuga` does, for the Enter key in a field. */
  enter: () => void;
}

/**
 * One item of a practice: what it asks, the control it is answered with and what a verdict says.
 * Each kind of reaction makes its own from an item of its data, and the mixed practice at the end
 * takes them all, so a control looks and works the same in both places.
 */
export interface Task<E extends object> {
  id: string;
  question: string;
  /** Under the question: what is given. */
  given?: ReactNode;
  hint: string;
  /** The entry an item starts with. One object, the same at every call. */
  empty: E;
  control: (props: ControlProps<E>) => ReactNode;
  ready: (entry: E) => boolean;
  /** Said under the control in place of a verdict, for an entry that cannot be read. No try. */
  ask?: (entry: E) => string | null;
  right: (entry: E) => boolean;
  /** What is wrong with this entry. Never the answer. */
  slip: (entry: E) => string;
  /** The right answer in words, for after a second wrong try. */
  answer: string;
  /** Why it is right. */
  why: string;
  /** What `Reyna aftur` changes in the entry. */
  onRetry?: (entry: E) => Partial<E>;
}

/** A task whose entry only its own functions know. */
export type AnyTask = Task<object>;

/**
 * Lets tasks of different kinds stand in one list. A task is only ever given the entry it made
 * itself, from its own `empty` and its own `change`, which is what makes the cast safe.
 */
export const anyTask = <E extends object>(task: Task<E>): AnyTask => task as unknown as AnyTask;

const NOTHING_SAID: { hint: boolean; asking: string | null } = { hint: false, asking: null };

/** A task in the practice loop. It stays mounted from one item to the next. */
export function OneTask({ run, task, above }: { run: PracticeRun; task: AnyTask; above?: string }) {
  const [entry, change] = usePerItem(run.index, task.empty);
  const [{ hint, asking }, say] = usePerItem(run.index, NOTHING_SAID, 'said');
  const [retries, setRetries] = useKept('OneTask.retries', 0);
  const controlRef = useRef<HTMLDivElement>(null);
  const { answered } = run;
  const out = answered && (run.isRight || run.showAnswer);
  const ready = task.ready(entry);
  const check = () => {
    const again = task.ask?.(entry) ?? null;
    say({ asking: again });
    if (again === null) run.check(task.right(entry));
  };
  const edit = (part: Partial<object>) => {
    change(part);
    if (asking !== null) say({ asking: null });
  };

  return (
    <PracticeFrame
      itemKey={String(run.index)}
      answered={answered}
      retries={retries}
      retryFocus={() =>
        controlRef.current?.querySelector<HTMLElement>('[aria-checked="true"]') ??
        controlRef.current?.querySelector<HTMLElement>('[data-retry-focus], input') ??
        null
      }
      prompt={
        <div data-item={task.id}>
          {above && <p className="text-sm font-semibold text-warm-600">{above}</p>}
          <p className="text-lg font-bold leading-snug text-warm-800 phone:text-base phone:leading-snug">
            <Words text={task.question} />
          </p>
          {task.given}
          {hint && !out && (
            <p
              className="mt-3 rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900 phone:mt-2 phone:p-2"
              data-hint
            >
              <Words text={task.hint} />
            </p>
          )}
        </div>
      }
      control={
        <div ref={controlRef}>
          {task.control({
            entry,
            change: edit,
            answered,
            out,
            enter: () => {
              if (ready && !answered) check();
            },
          })}
          {asking !== null && !answered && (
            <div className="mt-3 [&>div]:mb-0" data-entry-alert>
              <EntryAlert reason="olaesilegt" empty={asking} unreadable={asking} />
            </div>
          )}
        </div>
      }
      verdict={
        answered ? (
          <FeedbackPanel
            key={run.attempts}
            feedback={{
              isCorrect: run.isRight,
              explanation: (
                <Words
                  text={
                    out
                      ? verdictLines(!run.isRight && `Rétt svar: ${task.answer}`, task.why)
                      : task.slip(entry)
                  }
                />
              ),
            }}
            config={{ showExplanation: true }}
          />
        ) : null
      }
      actions={
        <PracticeActions
          run={run}
          onCheck={check}
          onRetry={() => {
            const back = task.onRetry?.(entry);
            if (back) change(back);
            run.retry();
            setRetries((n) => n + 1);
          }}
          onNext={run.next}
          canCheck={ready}
          secondary={hint ? undefined : <HintButton onClick={() => say({ hint: true })} />}
        />
      }
    />
  );
}
