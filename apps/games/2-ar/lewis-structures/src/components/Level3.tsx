import { useEffect, useRef } from 'react';

import {
  ExtraMark,
  FeedbackPanel,
  HintButton,
  OptionList,
  PhoneDisclosure,
  PracticeActions,
  ResultScreen,
  SectionBar,
  useRunWithExtras,
} from '@shared/components';
import { useKept, useKeptMemo } from '@shared/hooks';
import {
  revealSpan,
  shuffleArray,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import {
  HINT_COSTS,
  HINT_SETTLED,
  LEVEL3_EXTRAS,
  LEVEL3_TAUGHT,
  type AtomCharge,
  type HintSettles,
  type Level3Challenge,
} from '../data/level3';
import type { LewisDrawing } from '../utils/lewisLayout';
import { ChargeFormula } from './ChargeFormula';
import { FormalChargeExample } from './FormalChargeExample';
import { LewisStructure } from './LewisStructure';
import { VokExample } from './VokExample';

export { challenges, HINT_SETTLED } from '../data/level3';

interface Level3Props {
  /**
   * Called once a run, as the result opens: how many of the five taught questions were answered
   * right, out of how many. The three on vokmyndir are Ítarefni and are never reported. A right
   * second try counts. A hint costs nothing, except that a right answer given with a hint open
   * that left no chemistry to do is not counted (REVIEW-QUEUE C3).
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export const LEVEL3_TITLE = '3. Formleg hleðsla og vokmyndir';

// The smallest phone (375 by 548, in the wider font some systems draw `system-ui` with): the
// tallest molecule, NH₄⁺, with its question and Athuga is some 60 px more than the screen
// holds. There the picture is drawn a little smaller and its box loses its visible heading,
// so the loop fits. Written out in full, since Tailwind reads class names from the source.
const SHORT_PHONE_PICTURE = '[@media(max-width:639.98px)_and_(max-height:600px)]:max-h-[150px]';
const SHORT_PHONE_SR_ONLY = '[@media(max-width:639.98px)_and_(max-height:600px)]:sr-only';

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

export function Level3({ onComplete, onBack }: Level3Props) {
  // Teach before test (docs/REVIEW-QUEUE.md C6): the level opens on a worked example, and
  // the first question follows it.
  const [page, setPage] = useKept<'example' | 'practice'>('Level3.page', 'example');
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  // The questions on vokmyndir come after the result, marked and not counted.
  const parts = useRunWithExtras(LEVEL3_TAUGHT.length, LEVEL3_EXTRAS.length);
  const { run, inExtras, showResult } = parts;
  const { index, answered, total } = run;
  const items = inExtras ? LEVEL3_EXTRAS : LEVEL3_TAUGHT;
  // They open on a page of their own, since the worked example says nothing of vokmyndir.
  const [vokPage, setVokPage] = useKept('Level3.vokPage', false);
  const vokIntro = inExtras && vokPage;
  const [selected, setSelected] = useKept<string | null>('Level3.selected', null);
  const [showHint, setShowHint] = useKept('Level3.showHint', false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useKept('Level3.hintAsked', false);
  // The right answer on screen was one the open hint had settled: said, and not counted.
  const [settledByHint, setSettledByHint] = useKept<HintSettles | null>(
    'Level3.settledByHint',
    null
  );
  const [retrying, setRetrying] = useKept('Level3.retrying', false);
  const [round, setRound] = useKept('Level3.round', 0);

  const challenge = items[index];
  const wide = useIsWide();

  // The data holds the correct option second on most questions, so "the middle one" beat
  // reading the question. Shuffled once per question, so the list holds still while the student
  // answers; each option's own `correct` flag travels with it.
  const options = useKeptMemo(
    'Level3.options',
    () => shuffleArray(items[index].options),

    [index, round, inExtras]
  );
  const picked = options.find((option) => option.id === selected);
  const right = options.find((option) => option.correct);
  // Two options leave nothing to try again with: a wrong pick is told the answer at once.
  const oneTry = options.length === 2;
  const actionsRun = oneTry ? { ...run, canRetry: false } : run;
  // The verdict on screen is the last one for this question: what draws or names the
  // answer may now show.
  const settled = answered && (run.isRight || run.showAnswer || oneTry);
  const asksForFormula = challenge.correctAnswer === 'fc_formula';

  // A screen swap (the worked example, the questions, the result, a new run) starts at the
  // top with the section's name focused. Each new question brings the card's top back and
  // focuses its title.
  const screenKey = page === 'example' ? page : vokIntro ? 'vok' : `${parts.screenKey}-${round}`;
  useScreenTop(screenKey, { anyWidth: true });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0 });
  const questionRef = useRef<HTMLParagraphElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the question through Næsta if it fits, else the verdict at the top, and
  // focus on the verdict, never on Næsta, so a second Enter lands on nothing (design P3).
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [questionRef.current, feedbackRef.current],
      focus: feedbackRef.current,
    }),
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away and clears the wrong choice: focus returns to the
  // options.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current],
      focus: optionsRef.current,
    }),
    { anyWidth: true }
  );
  // The hint opens above the action row and pushes Athuga down: keep the hint and the
  // button on screen together, and focus the hint (the hint button has unmounted).
  useRevealAfterCommit(
    hintAsked,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current, hintRef.current],
      focus: hintRef.current,
    }),
    { anyWidth: true }
  );

  // The first question, on a phone: the section bar, the question and Athuga are more than a
  // small screen holds, so the page moves just far enough to show Athuga with the card above
  // it. Later questions get the same from `useItemTop`. A laptop stays at the top.
  useEffect(() => {
    if (page === 'practice' && !showResult && !vokIntro) {
      revealSpan(checkRef.current, [cardRef.current]);
    }
  }, [page, round, showResult, inExtras, vokIntro, cardRef]);

  const handleCheck = () => {
    if (answered || !picked) return;
    // The hint stays open through a second try, so an answer put right with it is read off it too.
    const settledBy = (!inExtras && picked.correct && showHint && challenge.hintSettles) || null;
    setSettledByHint(settledBy);
    run.check(picked.correct, settledBy !== null);
  };
  const handleRetry = () => {
    setSelected(null);
    setRetrying(true);
    setHintAsked(false);
    run.retry();
  };
  const clearItem = () => {
    setSelected(null);
    setShowHint(false);
    setHintAsked(false);
    setSettledByHint(null);
    setRetrying(false);
  };
  const handleNext = () => {
    // The result is recorded as its screen opens. The Ítarefni come back to the same result
    // and change nothing.
    if (run.isLast && !inExtras) onComplete(run.correctCount, total);
    clearItem();
    run.next();
  };
  const handleAgain = () => {
    clearItem();
    setRound((n) => n + 1);
    parts.restart();
  };
  const openExtras = () => {
    clearItem();
    setVokPage(true);
    parts.openExtras();
  };

  /**
   * The reason under the verdict. A first wrong try is told what is wrong with the option
   * chosen, and the right one is kept back for the second try.
   */
  const reason = (): string => {
    if (run.isRight) {
      return settledByHint
        ? `${HINT_SETTLED[settledByHint]}\n${challenge.explanation}`
        : challenge.explanation;
    }
    if (!settled) return picked?.explanation ?? '';
    return `Rétt svar: ${right?.text ?? ''}\n${challenge.explanation}`;
  };

  // Every structure here is drawn as the rest of the game draws one
  // (components/LewisStructure).

  // The molecule a formal-charge question is about, with the counts beside it. The atom's
  // charge is drawn only with the last verdict, since it is the answer.
  const formalChargeProblem = (drawing: LewisDrawing, atom: AtomCharge) => (
    <div className="flex items-center justify-center gap-4 py-2 phone:py-1">
      <LewisStructure
        drawing={drawing}
        label={`Lewis-mynd ${challenge.molecule}`}
        showFormalCharges={settled}
        maxWidth={220}
        className={SHORT_PHONE_PICTURE}
      />
      <div className="text-xs text-warm-600 text-left whitespace-nowrap shrink-0">
        <div className="font-bold text-warm-700 mb-1">{atom.symbol}:</div>
        <div>Gildisrafeindir: {atom.valenceElectrons}</div>
        <div>Ótengdar: {atom.lonePairElectrons}</div>
        <div>Tengdar: {atom.bondingElectrons}</div>
      </div>
    </div>
  );

  // Candidate structures for a best-structure question, charges drawn: they are the data
  // the question asks the student to weigh. The preferred one is marked with the last
  // verdict, in teal: green and red belong to the verdict panel.
  const structureComparison = (structures: NonNullable<Level3Challenge['structures']>) => (
    <div className="flex flex-wrap justify-center gap-6 py-4 phone:grid phone:grid-cols-2 phone:gap-2 phone:py-1">
      {structures.map((struct) => {
        const preferred = settled && struct.isPreferred;
        return (
          <div
            key={struct.id}
            className={`p-4 phone:px-1 phone:py-2 phone:min-w-0 rounded-xl border-2 ${
              preferred ? 'border-teal-600 bg-teal-50' : 'border-warm-200 bg-white'
            }`}
          >
            <div className="flex justify-center mb-2 phone:mb-1">
              <LewisStructure
                drawing={struct.drawing}
                label={`Lewis-mynd: ${struct.description}`}
                maxWidth={170}
              />
            </div>
            <div className="text-center text-sm font-mono font-bold text-warm-700">
              {struct.description}
            </div>
            <div className="text-center text-xs text-warm-500 mt-1">
              {struct.formalCharges
                .map(
                  (fc) =>
                    `${fc.atom}: ${fc.charge > 0 ? '+' : fc.charge < 0 ? '−' : ''}${Math.abs(fc.charge)}`
                )
                .join(', ')}
            </div>
            {preferred && (
              <div className="text-center mt-2">
                <span className="bg-teal-700 text-white text-xs px-2 py-1 rounded-full">
                  Æskilegri
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  // Resonance forms, shown with the last verdict: the question asks how many there are.
  const resonanceStructures = (forms: NonNullable<Level3Challenge['resonanceForms']>) => (
    <div className="flex flex-wrap justify-center items-center gap-3 py-2 phone:flex-col phone:gap-1 phone:py-1">
      {forms.map((form, idx) => (
        <div key={form.id} className="flex items-center gap-2 phone:flex-col phone:gap-1">
          <div className="w-52 phone:w-56">
            <LewisStructure
              drawing={form.drawing}
              label={`Vokmynd ${idx + 1} af ${forms.length} fyrir ${challenge.molecule}`}
              maxWidth={208}
            />
          </div>
          {idx < forms.length - 1 && (
            <div className="text-2xl text-warm-500 font-bold phone:rotate-90" aria-hidden="true">
              ⟷
            </div>
          )}
        </div>
      ))}
    </div>
  );

  // --- Worked example ---
  if (page === 'example') {
    return (
      <div className={PAGE}>
        <div className="max-w-3xl mx-auto">
          <SectionBar title={LEVEL3_TITLE} onBack={onBack} />
          <FormalChargeExample onDone={() => setPage('practice')} />
        </div>
      </div>
    );
  }

  // --- The page the Ítarefni open on ---
  if (vokIntro) {
    return (
      <div className={PAGE}>
        <div className="max-w-3xl mx-auto">
          <SectionBar title={LEVEL3_TITLE} onBack={onBack} />
          <VokExample onDone={() => setVokPage(false)} />
        </div>
      </div>
    );
  }

  // --- Result ---
  if (showResult) {
    return (
      <div className={`${PAGE} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen
            title={LEVEL3_TITLE}
            correct={parts.correctCount}
            total={parts.total}
            onMenu={onBack}
            onAgain={handleAgain}
            onExtras={openExtras}
          />
        </div>
      </div>
    );
  }

  // Options that are only a signed number (the formal charges −1, 0, +1) sit side by side.
  const shortOptions = options.every((option) => option.text.length <= 3);

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className={`${wide ? 'max-w-5xl' : 'max-w-3xl'} mx-auto`}>
        <SectionBar title={LEVEL3_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        {/* A laptop, and a phone on its side: the molecule and its picture | the question, the
            options, the verdict and the action row, so the row is on screen with the picture. */}
        <div
          ref={cardRef}
          className={`bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 ${
            wide
              ? 'grid grid-cols-2 gap-6 items-start'
              : 'phone-land:grid phone-land:grid-cols-2 phone-land:gap-x-4 phone-land:items-start'
          }`}
        >
          <div>
            {/* On a phone the molecule chip sits beside the title where both fit. */}
            <div className="phone:flex phone:flex-wrap phone:items-center phone:gap-x-3 phone:gap-y-1 phone:mb-2">
              <h2
                data-item-start
                className="text-xl sm:text-2xl font-bold text-warm-800 mb-2 phone:mb-0 phone:min-w-0"
              >
                {challenge.title}
                {inExtras && <ExtraMark afterWords className="ml-2 align-middle" />}
              </h2>
              {challenge.molecule && (
                <div className="inline-block bg-warm-50 px-4 py-2 rounded-lg mb-4 phone:mb-0 phone:px-3 phone:py-1">
                  <span
                    className="font-mono text-2xl font-bold text-warm-800 phone:text-xl"
                    role="img"
                    aria-label={`Sameind: ${challenge.molecule}`}
                  >
                    {challenge.molecule}
                  </span>
                </div>
              )}
            </div>

            <p className="text-warm-600 mb-4 phone:mb-3">{challenge.description}</p>

            {challenge.atoms && challenge.drawing && (
              <div className="bg-warm-50 p-4 rounded-xl mb-4 phone:p-3 phone:mb-3">
                <h3 className={`font-bold text-warm-700 mb-3 phone:mb-0 ${SHORT_PHONE_SR_ONLY}`}>
                  Lewis-myndin:
                </h3>
                {formalChargeProblem(challenge.drawing, challenge.atoms[0])}
              </div>
            )}

            {challenge.structures && (
              <div className="bg-warm-50 p-4 rounded-xl mb-4 phone:p-3 phone:mb-3">
                <h3 className="font-bold text-warm-700 mb-3 phone:mb-2">
                  Tvær myndir og formlegar hleðslur þeirra:
                </h3>
                {structureComparison(challenge.structures)}
              </div>
            )}
          </div>

          <div>
            <p
              ref={questionRef}
              className="text-lg font-medium text-warm-800 mb-4 phone:text-base phone:mb-2"
            >
              {challenge.question}
            </p>

            <OptionList
              options={options.map((option) => ({ id: option.id, label: option.text }))}
              label={challenge.question}
              selected={selected}
              onSelect={setSelected}
              disabled={answered}
              groupRef={optionsRef}
              className={`mb-4 phone:mb-3 ${shortOptions ? 'grid-cols-3' : ''}`}
              centered={shortOptions}
              large={shortOptions}
              optionClassName={shortOptions ? 'font-mono' : ''}
            />

            {showHint && !answered && (
              <div
                ref={hintRef}
                tabIndex={-1}
                className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl mb-4 focus:outline-none phone:p-3 phone:mb-3"
              >
                <span className="font-bold text-yellow-800">Vísbending: </span>
                <span className="text-yellow-900">{challenge.hint}</span>
              </div>
            )}

            {/* Athuga and Næsta are separate elements, never one button relabelled: the row
                after a check mounts with the verdict, and ignores a press for 400 ms. */}
            {!answered && (
              <PracticeActions
                run={actionsRun}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                canCheck={selected !== null}
                checkRef={checkRef}
                secondary={
                  showHint ? undefined : (
                    <HintButton
                      // A hint that settles the answer says so before it opens
                      // (Siggi, 2026-12-24): the verdict's sentence used to be the first word
                      // of it. `HINT_SETTLED` and these two labels name the same two cases.
                      // Nothing in the Ítarefni counts, so no hint costs anything there.
                      costs={
                        inExtras
                          ? undefined
                          : challenge.hintSettles && HINT_COSTS[challenge.hintSettles]
                      }
                      onClick={() => {
                        setShowHint(true);
                        setHintAsked(true);
                      }}
                    />
                  )
                }
              />
            )}

            {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
                `Rétt!` or `Rangt` itself. */}
            {answered && (
              <div
                ref={feedbackRef}
                tabIndex={-1}
                role="group"
                aria-label="Niðurstaða"
                className="mb-4 focus:outline-none phone:mb-3"
              >
                <FeedbackPanel
                  feedback={{ isCorrect: run.isRight, explanation: reason() }}
                  config={{
                    showExplanation: true,
                    showMisconceptions: false,
                    showRelatedConcepts: false,
                    showNextSteps: false,
                  }}
                />
              </div>
            )}

            {answered && (
              <PracticeActions
                run={actionsRun}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                nextRef={nextRef}
              />
            )}

            {/* The forms themselves, under the action row so Næsta stays with the verdict. */}
            {settled && challenge.resonanceForms && (
              <div className="bg-warm-50 p-4 rounded-xl mt-4 phone:p-3 phone:mt-3">
                <h3 className="font-bold text-warm-700 mb-3 phone:mb-1">Vokmyndir:</h3>
                {resonanceStructures(challenge.resonanceForms)}
              </div>
            )}
          </div>
        </div>

        {/* Reference card: closed on a phone until opened (P9), always open elsewhere. Held
            back while question 1 is open, since question 1 asks for this formula. */}
        {!(asksForFormula && !settled) && (
          <PhoneDisclosure
            summary="Hvernig er formleg hleðsla reiknuð?"
            className="mt-6 bg-white rounded-xl p-4 shadow-sm phone:mt-3 phone:p-2"
            buttonClassName="text-warm-700 border-transparent"
          >
            <h3 className="font-bold text-warm-700 mb-3 phone:sr-only">
              Hvernig er formleg hleðsla reiknuð?
            </h3>
            <ChargeFormula />
          </PhoneDisclosure>
        )}
      </div>
    </div>
  );
}
