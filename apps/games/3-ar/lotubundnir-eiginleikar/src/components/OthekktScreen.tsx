import { useEffect, useRef } from 'react';

import {
  ElementTable,
  FeedbackPanel,
  HintButton,
  PracticeActions,
  ResultScreen,
  SectionBar,
  TableFrame,
  TableSteps,
  Unbroken,
  usePracticeRun,
  type SectionProps,
} from '@shared/components';
import { capitalName, elementAt } from '@shared/data/periodic-table';
import { useKept } from '@shared/hooks';
import { useArmedSince, useScreenTop } from '@shared/utils';

import { firstMiss, fitting, OTHEKKT_ITEMS, OTHEKKT_TITLE } from '../data/othekkt';

/** `rúbidíum (Rb), sesíum (Cs) eða fransíum (Fr)` */
function anyOf(zs: readonly number[]): string {
  const names = zs.map((z) => `{${elementAt(z).name} (${elementAt(z).symbol})}`);
  return names.length < 2 ? names[0] : `${names.slice(0, -1).join(', ')} eða ${names.at(-1)}`;
}

/** Óþekkt frumefni: each one is found on the periodic table from what is said of it. */
export function OthekktScreen({ onComplete, onBack }: SectionProps) {
  const run = usePracticeRun(OTHEKKT_ITEMS.length);
  const { index, answered, correctCount, total } = run;
  const [picked, setPicked] = useKept<number | null>('OthekktScreen.picked', null);
  const [hint, setHint] = useKept('OthekktScreen.hint', false);
  const [retries, setRetries] = useKept('OthekktScreen.retries', 0);
  const tableRef = useRef<HTMLDivElement>(null);

  // The result is recorded as its screen opens, once.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (run.done) report.current(correctCount, total);
  }, [run.done, correctCount, total]);

  useScreenTop(run.done ? 'result' : 'play', { anyWidth: true });

  // The table takes focus back after `Reyna aftur`, so a held Enter there spends no try.
  const afterRetry = useArmedSince();

  if (run.done) {
    return (
      <ResultScreen
        title={OTHEKKT_TITLE}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={run.restart}
      />
    );
  }

  const item = OTHEKKT_ITEMS[index];
  const answers = fitting(item);
  const out = answered && (run.isRight || run.showAnswer);

  const slip = () => {
    const miss = firstMiss(item, picked!);
    const which = item.statements.length > 1 ? `Setning ${miss + 1} á ekki við. ` : '';
    return `${which}${item.statements[miss].why(picked!)}`;
  };
  const others = answers.filter((z) => z !== picked);
  const reason = () => {
    if (!out) return slip();
    if (!run.isRight) return `Rétt svar: ${anyOf(answers)}\n${item.note}`;
    if (others.length === 0) return item.note;
    return `${item.note} ${capitalNameOf(others)} ${others.length === 1 ? 'passar' : 'passa'} líka.`;
  };

  return (
    <div className="mx-auto max-w-6xl">
      <SectionBar
        title={OTHEKKT_TITLE}
        onBack={onBack}
        position={{ current: index + 1, total: run.total }}
      />
      <TableFrame
        itemKey={String(index)}
        answered={answered}
        retries={retries}
        retryFocus={() =>
          tableRef.current?.querySelector<HTMLElement>('[aria-checked="true"]') ?? null
        }
        picked={picked === null ? null : String(picked)}
        tableShrinks
        prompt={
          <div data-item={item.id} className="text-left">
            <h2 className="text-lg font-bold text-warm-800 phone:text-base">
              Hvaða frumefni getur þetta verið?
            </h2>
            {item.statements.length > 1 ? (
              <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-warm-700 phone:text-sm">
                {item.statements.map((s) => (
                  <li key={s.text}>
                    <Unbroken text={s.text} />
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-1 text-warm-700 phone:text-sm">
                <Unbroken text={item.statements[0].text} />
              </p>
            )}
          </div>
        }
        hint={hint ? <Unbroken text={item.hint} /> : undefined}
        control={
          <div className="space-y-2">
            <p className="text-center text-sm text-warm-700" aria-live="polite" data-picked>
              {picked === null ? (
                'Ýttu á reit í lotukerfinu.'
              ) : (
                <>
                  Valið:{' '}
                  <strong>
                    {elementAt(picked).name} ({elementAt(picked).symbol})
                  </strong>
                  , sætistala {picked}
                </>
              )}
            </p>
            {!answered && <TableSteps z={picked} onPick={setPicked} />}
          </div>
        }
        table={
          <div ref={tableRef}>
            <ElementTable
              label="Lotukerfið: veldu reit"
              painted={() => true}
              picked={picked}
              onPick={answered ? undefined : setPicked}
              answers={out ? answers : []}
            />
          </div>
        }
        verdict={
          answered ? (
            <FeedbackPanel
              key={`${index}-${run.attempts}`}
              feedback={{ isCorrect: run.isRight, explanation: <Unbroken text={reason()} /> }}
              config={{ showExplanation: true }}
            />
          ) : null
        }
        actions={
          <PracticeActions
            run={run}
            onCheck={afterRetry.guard(() => {
              if (!answered && picked !== null) run.check(answers.includes(picked));
            })}
            onRetry={() => {
              afterRetry.mark();
              run.retry();
              setRetries((n) => n + 1);
            }}
            onNext={() => {
              setPicked(null);
              setHint(false);
              run.next();
            }}
            canCheck={picked !== null}
            secondary={hint ? undefined : <HintButton onClick={() => setHint(true)} />}
          />
        }
      />
    </div>
  );
}

/** `Rúbidíum (Rb) eða …` at the start of a sentence. */
const capitalNameOf = (zs: readonly number[]) => {
  const [first, ...rest] = zs;
  const start = `{${capitalName(elementAt(first))} (${elementAt(first).symbol})}`;
  return rest.length > 0 ? `${start} og ${anyOf(rest)}` : start;
};
