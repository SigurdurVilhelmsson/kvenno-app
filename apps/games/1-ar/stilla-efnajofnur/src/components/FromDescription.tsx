import { useLayoutEffect, useMemo, useRef } from 'react';

import {
  ActionButton,
  EquationText,
  FeedbackPanel,
  PracticeActions,
  ResultScreen,
  SectionBar,
  useRunRecord,
} from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
import {
  focusTarget,
  revealSpan,
  shuffleArray,
  useArmedAfter,
  useArmedSince,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import {
  DESCRIBED_REACTIONS,
  STATE_DECOY,
  label,
  type DescribedReaction,
  type Species,
} from '../data/descriptions';
import type { Molecule } from '../data/reactions';
import {
  buildUnbalancedDiagnostic,
  checkBalance,
  diagnoseMisconception,
} from '../utils/balanceChecker';
import { NOT_REDUCED, STATE_KEY, TASK, writeEquation } from '../utils/balanceWords';
import { AtomCounter } from './AtomCounter';
import { EquationEditor } from './EquationEditor';
import { RightEquation } from './RightEquation';

/** Items per run, from the twelve described reactions. */
export const DESCRIPTION_ITEMS = 6;

type Side = 'reactants' | 'products';

/** The chips offered on one side: the right ones, each in its likeliest wrong state, and a decoy. */
export function chipsFor(reaction: DescribedReaction, side: Side): string[] {
  const right = reaction[side].map((s) => label(s.formula, s.state));
  const wrongState = reaction[side].map((s) => label(s.formula, STATE_DECOY[s.state]));
  const decoys = reaction.decoys
    .filter((d) => d.side === side)
    .map((d) => label(d.formula, d.state));
  return shuffleArray([...new Set([...right, ...wrongState, ...decoys])]);
}

/**
 * What is wrong with the picked substances, the first side that is wrong:
 * a substance missing or extra, or one in the wrong state. Says which formula
 * has the wrong state, never which state is right.
 */
export function judgePick(
  reaction: DescribedReaction,
  picked: Record<Side, Set<string>>
): string | null {
  for (const side of ['reactants', 'products'] as const) {
    const right = reaction[side];
    const rightLabels = new Set(right.map((s) => label(s.formula, s.state)));
    const chosen = [...picked[side]];
    const word = side === 'reactants' ? 'Hvarfefnin' : 'Myndefnin';
    if (chosen.length === rightLabels.size && chosen.every((c) => rightLabels.has(c))) continue;
    const formulaOf = (l: string) => l.replace(/\((s|l|g|aq)\)$/, '');
    const rightFormulas = new Set(right.map((s) => s.formula));
    const chosenFormulas = chosen.map(formulaOf);
    const sameFormulas =
      chosenFormulas.length === rightFormulas.size &&
      chosenFormulas.every((f) => rightFormulas.has(f));
    if (sameFormulas) {
      const off = chosen.find((c) => !rightLabels.has(c))!;
      return `${word} eru rétt efni, en hamur ${formulaOf(off)} passar ekki við lýsinguna. Lestu aftur hvort það er fast, fljótandi, gas eða leyst í vatni.`;
    }
    const again = `Lestu aftur hvað ${side === 'reactants' ? 'hvarfast' : 'myndast'}.`;
    // A substance picked in two states: the count is off, but no substance is. Every one is
    // named, since one left out would read as right.
    const twice = chosenFormulas.filter((f, i) => chosenFormulas.indexOf(f) !== i);
    if (twice.length > 0) {
      const which = twice.length > 1 ? `bæði ${twice.join(' og ')}` : twice[0];
      return `${word} passa ekki við lýsinguna: þú valdir ${which} í tvenns konar ham. Veldu þann ham sem lýsingin segir.`;
    }
    const wrongFormula = chosenFormulas.some((f) => !rightFormulas.has(f));
    const slip = wrongFormula
      ? 'að minnsta kosti ein formúla á ekki við'
      : 'þig vantar efni sem lýsingin nefnir';
    return `${word} passa ekki við lýsinguna: ${slip}. ${again}`;
  }
  return null;
}

const asMolecules = (species: Species[]): Molecule[] =>
  species.map((s) => ({
    formula: label(s.formula, s.state),
    elements: s.elements,
    coefficient: s.coefficient,
  }));

/** The balanced equation, as a student writes it. */
export function equationText(reaction: DescribedReaction): string {
  return writeEquation(asMolecules(reaction.reactants), asMolecules(reaction.products));
}

const TITLE = 'Frá lýsingu til jöfnu';
/** The first step's task; the second step's is every balancing screen's. */
const PICK_TASK = 'Veldu öll hvarfefnin og öll myndefnin, hvert í réttum ham.';

interface Props {
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

/**
 * "Frá lýsingu til jöfnu" (year-1 plan item 17): read a reaction told in
 * words, pick its substances with their states, then balance it with the same
 * steppers and atom counter as the levels. Each step has one second try, as
 * every practice loop has (docs/game-ux-standard.md): the item counts when the
 * substances were right within two tries and the coefficients were right
 * before the equation was printed. The substances are never printed, since
 * the next step shows them: that step opens only on the right ones.
 */
export function FromDescription({ onComplete, onBack }: Props) {
  const draw = () => shuffleArray(DESCRIBED_REACTIONS).slice(0, DESCRIPTION_ITEMS);
  const [items, setItems] = useKept('FromDescription.items', draw);
  const total = items.length;
  const [idx, setIdx] = useKept('FromDescription.idx', 0);
  const [done, setDone] = useKept('FromDescription.done', false);
  const reaction = items[idx];
  const chips = useKeptMemo(
    'FromDescription.chips',
    () => ({
      reactants: chipsFor(reaction, 'reactants'),
      products: chipsFor(reaction, 'products'),
    }),
    [reaction]
  );

  const [picked, setPicked] = useKept<Record<Side, Set<string>>>('FromDescription.picked', {
    reactants: new Set(),
    products: new Set(),
  });
  const [pickMessage, setPickMessage] = useKept<string | null>('FromDescription.pickMessage', null);
  const [pickTries, setPickTries] = useKept('FromDescription.pickTries', 0);
  const [balancing, setBalancing] = useKept('FromDescription.balancing', false);
  const reactants = useMemo(() => asMolecules(reaction.reactants), [reaction]);
  const products = useMemo(() => asMolecules(reaction.products), [reaction]);
  const [rc, setRc] = useKept<number[]>('FromDescription.rc', []);
  const [pc, setPc] = useKept<number[]>('FromDescription.pc', []);
  const [answered, setAnswered] = useKept('FromDescription.answered', false);
  const [balanceTries, setBalanceTries] = useKept('FromDescription.balanceTries', 0);
  const notes = useRunRecord(total, { question: () => reaction.description });
  const { correctCount } = notes;

  const balance = balancing ? checkBalance(reactants, products, rc, pc) : null;
  const right = balance ? balance.isBalanced && balance.isReduced : false;

  const cardRef = useItemTop<HTMLDivElement>(idx, { anyWidth: true, gap: 0 });
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });
  const promptRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const committed = answered || pickMessage !== null;
  useRevealAfterCommit(committed, () => ({
    bottom: actionsRef.current,
    tops: [promptRef.current, feedbackRef.current],
    focus: feedbackRef.current,
  }));
  const armKey = `${idx}:${answered}:${pickTries}:${balanceTries}`;
  const armed = useArmedAfter(400, armKey);
  // Athuga comes back where "Reyna aftur" was: the second tap of a double tap
  // must not check the same substances again.
  const afterRetry = useArmedSince(400);
  // The second try at the coefficients is open after one wrong check; the
  // second wrong check prints the equation.
  const canRetryBalance = answered && !right && balanceTries === 1;
  const showEquation = answered && !right && balanceTries >= 2;
  // "Reyna aftur" brings the chips back: focus moves to them, not to <body>,
  // and a phone shows them with the button below.
  const chipsRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const [retries, setRetries] = useKept('FromDescription.retries', 0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    const control = chipsRef.current ?? editorRef.current;
    revealSpan(actionsRef.current, [control]);
    focusTarget(control);
  }, [retries]);

  const toggle = (side: Side, chip: string) => {
    if (balancing) return;
    setPickMessage(null);
    setPicked((prev) => {
      const next = new Set(prev[side]);
      if (next.has(chip)) next.delete(chip);
      else next.add(chip);
      return { ...prev, [side]: next };
    });
  };

  const checkPick = () => {
    setPickTries((n) => n + 1);
    const message = judgePick(reaction, picked);
    if (message) {
      setPickMessage(message);
      notes.note(idx, { right: false });
      return;
    }
    setRc(reaction.reactants.map(() => 1));
    setPc(reaction.products.map(() => 1));
    setBalancing(true);
  };

  const checkBalanceAnswer = () => {
    setAnswered(true);
    setBalanceTries((n) => n + 1);
    // Right within two tries at each step; the equation is printed only after
    // the second wrong check, and then Næsta is the one button left.
    notes.note(idx, {
      right: right && pickTries <= 2,
      tried: notes.record.items[idx] !== undefined,
    });
  };

  const retryBalance = () => {
    setAnswered(false);
    setRetries((n) => n + 1);
  };

  const clearItem = () => {
    setPicked({ reactants: new Set(), products: new Set() });
    setPickMessage(null);
    setPickTries(0);
    setBalancing(false);
    setAnswered(false);
    setBalanceTries(0);
  };

  const next = () => {
    const to = notes.following(idx);
    if (to === null) {
      // The result is recorded as its screen opens.
      onComplete(correctCount, total);
      setDone(true);
      return;
    }
    setIdx(to);
    clearItem();
  };

  const again = () => {
    const { fresh, index } = notes.restart();
    if (fresh) setItems(draw());
    setIdx(index);
    clearItem();
    setDone(false);
  };

  const chipRow = (side: Side, heading: string) => (
    <div>
      <div className="text-xs text-warm-600 mb-1">{heading}</div>
      <div role="group" aria-label={heading} className="flex flex-wrap gap-2">
        {chips[side].map((chip) => {
          const on = picked[side].has(chip);
          return (
            <button
              key={chip}
              aria-pressed={on}
              disabled={balancing}
              onClick={() => toggle(side, chip)}
              className={`px-3 py-2 min-h-[44px] rounded-lg font-mono text-base font-semibold border-2 transition-colors disabled:cursor-not-allowed ${
                on
                  ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                  : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
              }`}
            >
              {chip}
            </button>
          );
        })}
      </div>
    </div>
  );

  const misconception =
    answered && balance && !right
      ? diagnoseMisconception(reactants, products, rc, pc, balance)
      : undefined;

  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-sky-50 to-white p-3 sm:p-4 flex items-center justify-center">
        <div className="w-full">
          <ResultScreen
            title={TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={again}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 to-white p-3 sm:p-4 phone:pt-2">
      <div className="max-w-2xl mx-auto">
        <SectionBar title={TITLE} onBack={onBack} position={{ current: idx + 1, total }} />

        <div
          ref={cardRef}
          className="bg-white rounded-xl shadow-lg p-4 sm:p-6 mb-4 phone:p-3 phone:mb-3 space-y-3"
        >
          <div ref={promptRef} data-item-start>
            <p className="text-lg text-warm-800 font-medium">{reaction.description}</p>
            <p className="mt-1 text-xs text-warm-500">{STATE_KEY}</p>
            <p className="mt-2 font-semibold text-warm-800 phone:text-sm" data-task>
              {balancing ? TASK : PICK_TASK}
            </p>
          </div>

          {(pickMessage || answered) && (
            <div ref={feedbackRef} role="group" tabIndex={-1} aria-label="Niðurstaða">
              {pickMessage ? (
                <FeedbackPanel
                  feedback={{ isCorrect: false, explanation: pickMessage }}
                  config={{ showExplanation: true }}
                />
              ) : (
                <FeedbackPanel
                  feedback={{
                    isCorrect: right,
                    explanation: right ? (
                      <EquationText equation={equationText(reaction)} />
                    ) : (
                      <>
                        {balance && !balance.isBalanced
                          ? buildUnbalancedDiagnostic(balance.elements)
                          : NOT_REDUCED}
                        {showEquation && <RightEquation equation={equationText(reaction)} />}
                      </>
                    ),
                    misconception,
                  }}
                  config={{ showExplanation: true }}
                />
              )}
            </div>
          )}

          {!balancing ? (
            <div
              ref={chipsRef}
              tabIndex={-1}
              aria-label="Veldu efnin"
              className={`space-y-3 outline-none ${pickMessage ? 'phone:hidden' : ''}`}
            >
              {chipRow('reactants', 'Hvarfefni (vinstra megin)')}
              {chipRow('products', 'Myndefni (hægra megin)')}
            </div>
          ) : (
            <div ref={editorRef} tabIndex={-1} className="space-y-3 outline-none">
              {pickTries === 1 && balanceTries === 0 && !answered && (
                <p className="text-sm text-green-700 font-semibold">
                  Efnin og hamur þeirra eru rétt.
                </p>
              )}
              <EquationEditor
                embedded
                reactants={reactants}
                products={products}
                reactantCoeffs={rc}
                productCoeffs={pc}
                onReactantCoeffChange={(i, v) => setRc((c) => c.map((x, j) => (j === i ? v : x)))}
                onProductCoeffChange={(i, v) => setPc((c) => c.map((x, j) => (j === i ? v : x)))}
                disabled={answered}
              />
              {balance && <AtomCounter elements={balance.elements} />}
            </div>
          )}
        </div>

        <div ref={actionsRef}>
          {!balancing ? (
            // The substances must be right before the equation opens, so this
            // step has no Næsta: a wrong pick is tried again.
            <div className="flex gap-3 phone:gap-2">
              {pickMessage ? (
                <ActionButton
                  key="retry"
                  kind="help"
                  onClick={armed(() => {
                    afterRetry.mark();
                    setPickMessage(null);
                    setRetries((n) => n + 1);
                  })}
                >
                  Reyna aftur
                </ActionButton>
              ) : (
                <ActionButton
                  key="pick"
                  onClick={afterRetry.guard(checkPick)}
                  disabled={picked.reactants.size === 0 || picked.products.size === 0}
                >
                  Athuga
                </ActionButton>
              )}
            </div>
          ) : (
            <PracticeActions
              run={{
                answered,
                canRetry: canRetryBalance,
                isLast: notes.following(idx) === null,
                armKey,
              }}
              onCheck={checkBalanceAnswer}
              onRetry={retryBalance}
              onNext={next}
            />
          )}
        </div>
      </div>
    </div>
  );
}
