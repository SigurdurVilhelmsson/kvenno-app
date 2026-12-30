import { useEffect, useRef } from 'react';

import {
  EquationText,
  FeedbackPanel,
  HintButton,
  OptionList,
  PracticeActions,
  PracticeFrame,
  ResultScreen,
  SectionBar,
  Unbroken,
  usePracticeRun,
  type PracticeRun,
} from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
import { shuffleArray, useArmedSince, useScreenTop } from '@shared/utils';

import type { Medium, Reaction } from '../data/heildarjofnur';
import {
  add,
  ELECTRON,
  HYDROXIDE,
  isBalanced,
  PROTON,
  times,
  WATER,
  write,
  type Equation,
} from '../engine/heildarjafna';
import {
  agentSlip,
  agentWorked,
  answerLine,
  baseWorked,
  equationSlip,
  halfWorked,
  HINTS,
  sumWorked,
  timesSlip,
  timesWorked,
  unfinished,
  type Step,
} from '../utils/heildarjafna-texti';
import { CountTable } from './CountTable';
import { HalfBox } from './HalfBox';
import { Stepper, TermSteppers, type TermRow } from './TermSteppers';

/** The steps of one equation. In base the two halves are balanced as in acid, and OH⁻ comes last. */
export const STEPS_OF: Readonly<Record<Medium, readonly Step[]>> = {
  syra: ['oxari', 'oxun', 'afoxun', 'margfaldarar', 'summa'],
  basi: ['oxun', 'afoxun', 'margfaldarar', 'summa', 'basi'],
};

const TASK: Readonly<Record<Step, string>> = {
  oxari: 'Hvaða efni er oxari í hvarfinu?',
  oxun: 'Stilltu oxunarhálfhvarfið.',
  afoxun: 'Stilltu afoxunarhálfhvarfið.',
  margfaldarar:
    'Með hvaða tölu þarf að margfalda hvort hálfhvarf, svo að oxunin gefi jafnmargar rafeindir og afoxunin tekur við?',
  summa: 'Leggðu hálfhvörfin saman. Hve mikið verður eftir af {H₂O} og {H⁺} og hvorum megin?',
  basi: 'Færðu jöfnuna yfir í basíska lausn. Hve mikið verður eftir af {H₂O} og {OH⁻} og hvorum megin?',
};

/** What the student has set for the step on screen. */
interface Entry {
  agent: string | null;
  equation: Equation;
  oxidation: number | null;
  reduction: number | null;
}

const NOTHING: Equation = { left: {}, right: {} };

/** The substances whose numbers are settled before the step, and are not set in it. */
function settled({ oxidation, reduction, solved }: Reaction): Equation {
  const part = (half: Equation, from: string, to: string, by: number): Equation => ({
    left: { [from]: half.left[from] * by },
    right: { [to]: half.right[to] * by },
  });
  return add(
    part(solved.oxidation, oxidation.from, oxidation.to, solved.times.oxidation),
    part(solved.reduction, reduction.from, reduction.to, solved.times.reduction)
  );
}

const same = (formula: string): TermRow => ({ left: formula, right: formula, least: 0 });

/** The rows of steppers a step has, and the part of its equation that stands from the start. */
function board(reaction: Reaction, step: Step): { rows: TermRow[]; fixed: Equation } {
  if (step === 'oxun' || step === 'afoxun') {
    const { from, to } = step === 'oxun' ? reaction.oxidation : reaction.reduction;
    return {
      rows: [{ left: from, right: to, least: 1 }, same(WATER), same(PROTON), same(ELECTRON)],
      fixed: NOTHING,
    };
  }
  return {
    rows: [same(WATER), same(step === 'basi' ? HYDROXIDE : PROTON)],
    fixed: settled(reaction),
  };
}

function emptyEntry(reaction: Reaction, step: Step): Entry {
  const { from, to } = step === 'afoxun' ? reaction.reduction : reaction.oxidation;
  const half = step === 'oxun' || step === 'afoxun';
  return {
    agent: null,
    equation: half ? { left: { [from]: 1 }, right: { [to]: 1 } } : NOTHING,
    oxidation: null,
    reduction: null,
  };
}

/** The equation a step comes to, for the steps that end on one. */
function goal({ solved }: Reaction, step: Step): Equation {
  if (step === 'oxun') return solved.oxidation;
  if (step === 'afoxun') return solved.reduction;
  return step === 'basi' ? solved.basic : solved.acid;
}

/** `Cu + NO₃⁻ → Cu²⁺ + NO₂`, before anything is balanced. */
export const skeletonOf = ({ oxidation, reduction }: Reaction) =>
  `${oxidation.from} + ${reduction.from} → ${oxidation.to} + ${reduction.to}`;

export interface SectionProps {
  medium: Medium;
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

interface Props extends SectionProps {
  title: string;
  reactions: readonly Reaction[];
}

/**
 * Whole redox equations, one after another, in the five steps the half-reaction method has. Each
 * step is one item of the shared practice loop. What a step came to, the student's or the printed
 * answer, stands over the next one, so a slip in one step does not follow into the rest.
 */
export function HeildarjafnaPractice({ title, medium, reactions, onComplete, onBack }: Props) {
  const steps = STEPS_OF[medium];
  const run = usePracticeRun(reactions.length * steps.length, { group: steps.length });
  const { done, correctCount, total } = run;

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  useScreenTop(done ? 'result' : 'play', { anyWidth: true });

  if (done) {
    return (
      <ResultScreen
        title={title}
        correct={correctCount}
        total={total}
        onMenu={onBack}
        onAgain={run.restart}
      />
    );
  }

  const number = Math.floor(run.index / steps.length);
  return (
    <div className="mx-auto max-w-5xl">
      <SectionBar title={title} onBack={onBack} position={{ current: run.index + 1, total }} />
      <div className="rounded-xl bg-white p-4 shadow-md sm:p-6 phone:p-3">
        <OneStep
          run={run}
          reaction={reactions[number]}
          step={steps[run.index % steps.length]}
          first={run.index % steps.length === 0}
          where={`Dæmi ${number + 1} af ${reactions.length}, skref ${(run.index % steps.length) + 1} af ${steps.length}`}
        />
      </div>
    </div>
  );
}

function OneStep({
  run,
  reaction,
  step,
  first,
  where,
}: {
  run: PracticeRun;
  reaction: Reaction;
  step: Step;
  /** The first step of its equation, which also says where the reaction is met. */
  first: boolean;
  where: string;
}) {
  const { answered, index } = run;
  const [shown, setShown] = useKept('OneStep.shown', index);
  const [entry, setEntry] = useKept<Entry>('OneStep.entry', () => emptyEntry(reaction, step));
  const [again, setAgain] = useKept<string | null>('OneStep.again', null);
  const [hint, setHint] = useKept('OneStep.hint', false);
  const [retries, setRetries] = useKept('OneStep.retries', 0);
  const controlRef = useRef<HTMLDivElement>(null);
  // A new step starts empty in the same render, so none is drawn with the last one's numbers.
  if (shown !== index) {
    setShown(index);
    setEntry(emptyEntry(reaction, step));
    setAgain(null);
    setHint(false);
  }

  const { solved, oxidation, reduction } = reaction;
  const writes = step !== 'oxari' && step !== 'margfaldarar';
  const { rows, fixed } = board(reaction, step);
  const equation = add(fixed, entry.equation);

  const change = (part: Partial<Entry>) => {
    setAgain(null);
    setEntry((now) => ({ ...now, ...part }));
  };

  // H⁺ is the third option: it takes part in the reaction and neither gives nor takes electrons.
  const agents = useKeptMemo(
    'OneStep.agents',
    () =>
      shuffleArray([oxidation.from, reduction.from, PROTON]).map((formula) => ({
        id: formula,
        label: formula,
      })),
    [oxidation, reduction]
  );

  const canCheck =
    step === 'oxari'
      ? entry.agent !== null
      : step !== 'margfaldarar' || (entry.oxidation !== null && entry.reduction !== null);

  const afterRetry = useArmedSince();
  const check = afterRetry.guard(() => {
    if (answered || !canCheck) return;
    if (step === 'oxari') {
      run.check(entry.agent === reduction.from);
      return;
    }
    if (step === 'margfaldarar') {
      const given = entry.oxidation! * solved.electrons.oxidation;
      const taken = entry.reduction! * solved.electrons.reduction;
      const reduced = entry.oxidation === solved.times.oxidation;
      if (given === taken && !reduced) {
        setAgain('Rafeindirnar stemma, en til eru lægri tölur. Finndu þær og ýttu aftur á Athuga.');
        return;
      }
      run.check(given === taken);
      return;
    }
    const left = unfinished(equation);
    if (left) {
      setAgain(left);
      return;
    }
    run.check(isBalanced(equation));
  });

  const slip = () => {
    if (step === 'oxari') return agentSlip(reaction, entry.agent!);
    if (step === 'margfaldarar') return timesSlip(reaction, entry.oxidation!, entry.reduction!);
    return equationSlip(equation);
  };
  const worked = () => {
    switch (step) {
      case 'oxari':
        return agentWorked(reaction);
      case 'oxun':
      case 'afoxun':
        return halfWorked(goal(reaction, step));
      case 'margfaldarar':
        return timesWorked(reaction);
      case 'summa':
        return sumWorked(reaction);
      case 'basi':
        return baseWorked(reaction);
    }
  };
  /** The answer in a word or a line, for the second wrong try. */
  const answer = () => {
    if (step === 'oxari') return `Rétt svar: {${reduction.from}}`;
    if (step === 'margfaldarar') {
      return `Rétt svar: oxun × {${solved.times.oxidation}} og afoxun × {${solved.times.reduction}}`;
    }
    return answerLine(goal(reaction, step));
  };
  const explanation = () => {
    if (run.isRight) return worked();
    return run.showAnswer ? `${answer()}\n${worked()}` : slip();
  };

  return (
    <PracticeFrame
      itemKey={String(index)}
      answered={answered}
      retries={retries}
      retryFocus={() =>
        controlRef.current?.querySelector<HTMLElement>(
          '[aria-checked="true"], button:not([aria-disabled="true"])'
        ) ?? null
      }
      prompt={
        <div data-step={step}>
          <p className="text-xs text-warm-600">{where}</p>
          <p className="font-bold text-warm-800">
            <EquationText equation={skeletonOf(reaction)} />
          </p>
          {first && (
            <p className="mt-1 text-sm text-warm-700">
              <Unbroken text={reaction.about} />
            </p>
          )}
          <p className="mt-2 text-lg font-bold leading-snug text-warm-800 phone:mt-1 phone:text-base phone:leading-snug">
            <Unbroken text={TASK[step]} />
          </p>
          <Known reaction={reaction} step={step} />
          {hint && !(answered && (run.isRight || run.showAnswer)) && (
            <p
              className="mt-3 rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900 phone:mt-2 phone:p-2"
              data-hint
            >
              <Unbroken text={HINTS[step]} />
            </p>
          )}
        </div>
      }
      control={
        <div ref={controlRef}>
          {step === 'oxari' && (
            <OptionList
              label={TASK.oxari}
              options={agents}
              selected={entry.agent}
              onSelect={(agent) => change({ agent })}
              disabled={answered}
              centered
              large
            />
          )}
          {step === 'margfaldarar' && (
            <div className="grid gap-2">
              {(['oxidation', 'reduction'] as const).map((half) => (
                <div key={half} className="grid grid-cols-[1fr_9rem] items-center gap-3">
                  <span className="text-sm text-warm-800">
                    <strong>{half === 'oxidation' ? 'Oxun' : 'Afoxun'}</strong>
                    {half === 'oxidation' ? ' gefur ' : ' tekur við '}
                    <span className="whitespace-nowrap">
                      {solved.electrons[half] === 1 ? '' : solved.electrons[half]}e⁻
                    </span>
                  </span>
                  <Stepper
                    name={half === 'oxidation' ? 'oxun margfölduð með' : 'afoxun margfölduð með'}
                    text=""
                    times
                    value={entry[half]}
                    least={1}
                    onChange={(n) => change({ [half]: n })}
                    disabled={answered}
                  />
                </div>
              ))}
            </div>
          )}
          {writes && (
            <div>
              <p
                className="mb-2 text-center font-semibold text-warm-900 phone:mb-1"
                data-written
                aria-live="polite"
              >
                <EquationText equation={write(equation)} />
              </p>
              <TermSteppers
                rows={rows}
                value={entry.equation}
                onChange={(next) => change({ equation: next })}
                disabled={answered}
              />
            </div>
          )}
          {again && (
            <p role="alert" className="mt-2 text-sm font-semibold text-amber-800">
              <Unbroken text={again} />
            </p>
          )}
        </div>
      }
      verdict={
        answered ? (
          <>
            <FeedbackPanel
              key={`${index}-${run.attempts}`}
              feedback={{ isCorrect: run.isRight, explanation: <Unbroken text={explanation()} /> }}
              config={{ showExplanation: true }}
            />
            {writes && run.canRetry && (
              <div className="mt-2">
                <CountTable equation={equation} />
              </div>
            )}
          </>
        ) : null
      }
      actions={
        <PracticeActions
          run={run}
          onCheck={check}
          onRetry={() => {
            afterRetry.mark();
            run.retry();
            setRetries((n) => n + 1);
          }}
          onNext={run.next}
          canCheck={canCheck}
          secondary={hint ? undefined : <HintButton onClick={() => setHint(true)} />}
        />
      }
    />
  );
}

/** What the steps before this one came to: the skeleton of a half, or the halves themselves. */
function Known({ reaction, step }: { reaction: Reaction; step: Step }) {
  const { solved } = reaction;
  const by = step === 'summa' ? solved.times : { oxidation: 1, reduction: 1 };
  if (step === 'oxari') return null;
  if (step === 'basi') {
    return (
      <p className="mt-2 rounded-lg border border-warm-200 bg-warm-50 p-3 text-sm text-warm-800 phone:p-2">
        <span className="block text-xs text-warm-600">Jafnan eins og hún er í súrri lausn</span>
        <strong>
          <EquationText equation={write(solved.acid)} />
        </strong>
      </p>
    );
  }
  if (step === 'oxun' || step === 'afoxun') return null;
  const heading = (half: 'oxidation' | 'reduction') =>
    `${half === 'oxidation' ? 'Oxun' : 'Afoxun'}${by[half] > 1 ? `, margfölduð með ${by[half]}` : ''}`;
  return (
    <div className="mt-2 grid gap-2">
      <HalfBox half="oxun" heading={heading('oxidation')}>
        <EquationText equation={write(times(solved.oxidation, by.oxidation))} />
      </HalfBox>
      <HalfBox half="afoxun" heading={heading('reduction')}>
        <EquationText equation={write(times(solved.reduction, by.reduction))} />
      </HalfBox>
    </div>
  );
}
