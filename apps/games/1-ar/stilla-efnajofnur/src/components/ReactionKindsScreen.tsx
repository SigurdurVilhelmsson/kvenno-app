import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef } from 'react';

import {
  EquationText,
  FeedbackPanel,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { useKept } from '@shared/hooks';
import {
  focusTarget,
  revealSpan,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import {
  COMBUSTION_RULE,
  KIND_EXAMPLE,
  KIND_LABEL,
  KIND_ORDER,
  KIND_SIGN,
  REACTION_KIND_ITEMS,
  type Kind,
  type ReactionKindItem,
} from '../data/reaction-kinds';
import { buildUnbalancedDiagnostic, checkBalance } from '../utils/balanceChecker';
import { NOT_REDUCED, STATE_KEY, TASK, balancedReason, writeEquation } from '../utils/balanceWords';
import { AtomCounter } from './AtomCounter';
import { EquationEditor } from './EquationEditor';
import { RightEquation } from './RightEquation';

export const REACTION_KINDS_TITLE = 'Tegundir efnahvarfa';

const sideText = (item: Extract<ReactionKindItem, { reaction: unknown }>) =>
  item.reaction.reactants.map((m) => m.formula).join(' + ');

/** Lower-case, for the middle of a sentence. */
const named = (kind: Kind) => KIND_LABEL[kind].toLowerCase();

const QUESTION: Record<ReactionKindItem['type'], string> = {
  kind: 'Hvers konar efnahvarf er þetta?',
  products: 'Hvað myndast?',
  balance: TASK,
};

interface Props {
  onBack: () => void;
  /** Called once, when the result opens. */
  onComplete: (correct: number, total: number) => void;
}

/**
 * "Tegundir efnahvarfa": practice beside the levels. The student first says
 * which kind each equation is, then, for one reaction of each kind, predicts
 * what forms and balances the equation that follows. Every item runs on the
 * one practice loop: Athuga, one second try, then the answer.
 */
export function ReactionKindsScreen({ onBack, onComplete }: Props) {
  const items = REACTION_KIND_ITEMS;
  // Taught before it is asked: the three kinds, one sentence and one example each.
  const [showIntro, setShowIntro] = useKept('ReactionKindsScreen.showIntro', true);
  const run = usePracticeRun(items.length);
  const { index, answered, done, correctCount, total } = run;
  const item = items[index];

  const [picked, setPicked] = useKept<string | null>('ReactionKindsScreen.picked', null);
  const [rc, setRc] = useKept<number[]>('ReactionKindsScreen.rc', []);
  const [pc, setPc] = useKept<number[]>('ReactionKindsScreen.pc', []);
  const reactionOf = item.type === 'kind' ? null : item.reaction;
  /** Clears the control for `target`: no option picked, every coefficient at 1. */
  const prime = (target: ReactionKindItem | undefined) => {
    setPicked(null);
    if (target?.type === 'balance') {
      setRc(target.reaction.reactants.map(() => 1));
      setPc(target.reaction.products.map(() => 1));
    }
  };
  const balance = useMemo(
    () =>
      item.type === 'balance' &&
      rc.length === item.reaction.reactants.length &&
      pc.length === item.reaction.products.length
        ? checkBalance(item.reaction.reactants, item.reaction.products, rc, pc)
        : null,
    [item, rc, pc]
  );

  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0 });
  useScreenTop(showIntro ? 'intro' : done ? 'done' : 'play', { anyWidth: true });
  const promptRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  useRevealAfterCommit(answered, () => ({
    bottom: nextRef.current,
    tops: [promptRef.current, feedbackRef.current],
    focus: feedbackRef.current,
  }));
  // "Reyna aftur" returns focus to the control, not to <body>.
  const [retries, setRetries] = useKept('ReactionKindsScreen.retries', 0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    revealSpan(checkRef.current, [promptRef.current, controlRef.current]);
    focusTarget(controlRef.current);
  }, [retries]);

  const wide = useIsWide();

  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const isRightNow = (): boolean => {
    if (item.type === 'kind') return picked !== null && item.kinds.includes(picked as Kind);
    if (item.type === 'products') return picked === item.right;
    return Boolean(balance && balance.isBalanced && balance.isReduced);
  };

  const check = () => run.check(isRightNow());
  const retry = () => {
    run.retry();
    if (item.type !== 'balance') setPicked(null);
    setRetries((n) => n + 1);
  };
  const next = () => {
    if (run.nextIndex !== null) prime(items[run.nextIndex]);
    run.next();
  };

  if (showIntro) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-sky-50 to-white px-3 py-4 sm:p-4 phone:pt-2">
        <div className="max-w-lg mx-auto">
          <SectionBar title={REACTION_KINDS_TITLE} onBack={onBack} />
          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6 mb-4 phone:p-3 phone:mb-3">
            <p className="text-sm text-warm-700">
              Mörg efnahvörf falla í fáeina flokka og sum í fleiri en einn. Sá sem þekkir flokkinn
              getur oft sagt fyrir um hvað myndast.
            </p>
            <dl className="mt-3 space-y-3 phone:space-y-2">
              {KIND_ORDER.map((kind) => (
                <div
                  key={kind}
                  className="rounded-lg border-2 border-warm-200 bg-warm-50 p-3 phone:p-2"
                >
                  <dt className="font-bold text-warm-800">{KIND_LABEL[kind]}</dt>
                  <dd className="mt-1 text-sm text-warm-700">
                    {KIND_SIGN[kind]}
                    {kind === 'bruni' ? ` ${COMBUSTION_RULE}` : ''}
                    <span className="mt-1 block font-mono text-sm font-semibold text-warm-800 break-words">
                      <EquationText equation={KIND_EXAMPLE[kind].equation} />
                    </span>
                    <span className="block text-xs text-warm-600">
                      {KIND_EXAMPLE[kind].context}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-warm-600 phone:mt-2">{STATE_KEY}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowIntro(false)}
            className="w-full bg-kvenno-orange-600 hover:bg-kvenno-orange-700 text-white font-bold py-3 rounded-xl transition-colors text-lg"
          >
            Byrja
          </button>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-sky-50 to-white px-3 py-4 sm:p-4 flex items-center justify-center">
        <div className="w-full">
          <ResultScreen
            title={REACTION_KINDS_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={() => prime(items[run.restart().index])}
          />
        </div>
      </div>
    );
  }

  const options =
    item.type === 'kind'
      ? KIND_ORDER.map((kind) => ({ id: kind as string, label: KIND_LABEL[kind] }))
      : item.type === 'products'
        ? item.options.map((option) => ({ id: option, label: option }))
        : [];

  // The panel prints the verdict itself, `Rétt!` or `Rangt`; this is the reason
  // under it. A first wrong try is answered with a question about the choice
  // made, never with the answer.
  const feedback = (): ReactNode => {
    if (item.type === 'kind') {
      const signs = item.kinds.map((kind) => KIND_SIGN[kind]).join(' ');
      const why = [item.kinds.length === 1 ? signs : null, item.note].filter(Boolean).join(' ');
      if (run.isRight) return why;
      if (run.showAnswer) {
        return `Rétt svar: ${item.kinds.map((kind) => KIND_LABEL[kind]).join(' eða ')}. ${why}`;
      }
      return `Þú valdir ${named(picked as Kind)}. ${KIND_SIGN[picked as Kind]} Á það við um þessa jöfnu?`;
    }
    if (item.type === 'products') {
      if (run.isRight) return item.note;
      if (run.showAnswer) return `Rétt svar: ${item.right}. ${item.note}`;
      return `Þetta er ${named(item.kind)}. ${KIND_SIGN[item.kind]} Hvaða efni geta þá myndast?`;
    }
    if (run.isRight) return balancedReason([...rc, ...pc]);
    const { reactants, products } = item.reaction;
    return (
      <>
        {balance?.isBalanced ? NOT_REDUCED : balance && buildUnbalancedDiagnostic(balance.elements)}
        {run.showAnswer && <RightEquation equation={writeEquation(reactants, products)} />}
      </>
    );
  };

  const promptBlock = (
    <div ref={promptRef} data-item-start>
      {item.context && <p className="text-sm text-warm-600">{item.context}</p>}
      {item.type === 'kind' && (
        <p className="mt-1 text-center font-mono text-lg sm:text-xl font-bold text-warm-800 break-words">
          <EquationText equation={item.equation} />
        </p>
      )}
      {item.type === 'products' && (
        <p className="mt-1 text-center font-mono text-lg sm:text-xl font-bold text-warm-800 break-words">
          {sideText(item)} → ?
        </p>
      )}
      <p className="mt-2 font-semibold text-warm-800">{QUESTION[item.type]}</p>
    </div>
  );

  // The verdict always follows the control and comes before the action row.
  const verdict = answered ? (
    <div ref={feedbackRef} role="group" tabIndex={-1} aria-label="Niðurstaða">
      <FeedbackPanel
        feedback={{ isCorrect: run.isRight, explanation: feedback() }}
        config={{ showExplanation: true }}
      />
    </div>
  ) : null;

  const actions = (
    <PracticeActions
      run={run}
      onCheck={check}
      onRetry={retry}
      onNext={next}
      canCheck={item.type === 'balance' || picked !== null}
      checkRef={checkRef}
      nextRef={nextRef}
    />
  );

  const card = 'bg-white rounded-xl shadow-lg p-4 sm:p-6 phone:p-3';
  const page = 'min-h-screen bg-gradient-to-b from-sky-50 to-white px-3 py-4 sm:p-4 phone:pt-2';
  // On a laptop the bar is as wide as a lab bench on every item, so it does not
  // change width when a balancing item follows a choice.
  const frame = wide
    ? 'max-w-4xl mx-auto'
    : 'max-w-lg mx-auto [@media(max-height:500px)]:max-w-2xl';
  const bar = (
    <SectionBar
      title={REACTION_KINDS_TITLE}
      onBack={onBack}
      position={{ current: index + 1, total }}
    />
  );

  if (item.type === 'balance' && reactionOf && balance) {
    const editor = (
      <EquationEditor
        reactants={reactionOf.reactants}
        products={reactionOf.products}
        reactantCoeffs={rc}
        productCoeffs={pc}
        onReactantCoeffChange={(i, v) => setRc((c) => c.map((x, j) => (j === i ? v : x)))}
        onProductCoeffChange={(i, v) => setPc((c) => c.map((x, j) => (j === i ? v : x)))}
        disabled={answered}
      />
    );
    const counter = <AtomCounter elements={balance.elements} />;
    return (
      <div className={page}>
        <div className={frame}>
          {bar}
          <div ref={cardRef} className="space-y-4 phone:space-y-2">
            <div className={card}>{promptBlock}</div>
            {wide ? (
              // The equation beside its atom table, the verdict and the action
              // row: all on screen at 1366 by 768, and Næsta where Athuga was.
              <div className="grid grid-cols-[3fr_2fr] gap-4 items-start">
                <div ref={controlRef} tabIndex={-1} className="outline-none">
                  {editor}
                </div>
                <div className="space-y-4">
                  {counter}
                  {verdict}
                  {actions}
                </div>
              </div>
            ) : (
              <>
                {/* Not inside the prompt's card: at 360 px the equation needs the
                    full width to stay on one row. */}
                <div
                  ref={controlRef}
                  tabIndex={-1}
                  className="space-y-4 outline-none phone:space-y-2"
                >
                  {editor}
                  {counter}
                </div>
                {verdict}
                {actions}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={page}>
      <div className={frame}>
        {bar}
        <div className="max-w-lg mx-auto">
          <div ref={cardRef} className={`${card} mb-4 space-y-3 phone:mb-2 phone:space-y-2`}>
            {promptBlock}
            <div
              ref={controlRef}
              role="radiogroup"
              tabIndex={-1}
              aria-label={QUESTION[item.type]}
              className={`grid gap-2 outline-none ${item.type === 'products' ? 'grid-cols-2' : ''} ${
                answered ? 'phone:hidden' : ''
              }`}
            >
              {options.map((option) => {
                const chosen = picked === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={chosen}
                    disabled={answered}
                    onClick={() => setPicked(option.id)}
                    className={`min-h-11 rounded-lg border-2 px-3 py-2 text-left text-sm sm:text-base font-semibold transition-colors disabled:cursor-not-allowed ${
                      item.type === 'products' ? 'font-mono' : ''
                    } ${
                      chosen
                        ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                        : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            {verdict}
          </div>
          {actions}
        </div>
      </div>
    </div>
  );
}
