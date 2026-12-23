import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  HintButton,
  OptionList,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import { shuffleArray, useItemTop, useRevealAfterCommit, useScreenTop } from '@shared/utils';

import { ElectrochemicalCell } from './ElectrochemicalCell';
import { HalfReactionBalancer } from './HalfReactionBalancer';
import { OxidationStateDisplay } from './OxidationStateDisplay';
import { questionTypes, reactions } from '../data/redox-reactions';
import { answerTo, reactionReason } from '../utils/slips';

export { reactions } from '../data/redox-reactions';

interface Level2Props {
  /** The game's own strings (`i18n.ts`). The action row's words are the shared parts'. */
  t: (key: string, fallback?: string) => string;
  /**
   * Called once, when the result opens: how many questions were answered right, out of how
   * many. A hint never changes it.
   */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

const TOTAL = reactions.length * questionTypes.length;

export function Level2({ t, onComplete, onBack }: Level2Props) {
  const title = t('levels.level2.name', 'Stig 2: Greina redox-hvörf');
  // Taught before it is asked: half-reactions, the oxidising and the reducing agent.
  const [showIntro, setShowIntro] = useState(true);
  // One question at a time (docs/game-ux-standard.md). A question here has two options, so
  // a second try would be the answer: a wrong pick gets the answer and its reason at once.
  const run = usePracticeRun(TOTAL);
  const { index, answered, done, correctCount, total } = run;
  const [chosen, setChosen] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [round, setRound] = useState(0);

  const currentReaction = Math.floor(index / questionTypes.length);
  const currentQuestion = index % questionTypes.length;
  const reaction = reactions[currentReaction];
  const question = questionTypes[currentQuestion];
  const answer = answerTo(reaction, question.type);

  // In the data the species that is oxidised comes first in six of the eight reactions, so
  // "Hvað oxast?" was answered by the left option three times in four. Shuffle per question;
  // grading compares the option's text, so no answer key moves.
  const options = useMemo(() => {
    const r = reactions[currentReaction];
    const q = questionTypes[currentQuestion];
    const base =
      q.type === 'oxidizing-agent' || q.type === 'reducing-agent'
        ? [r.oxidizingAgent, r.reducingAgent]
        : r.species.map((s) => s.name);
    return shuffleArray(base);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: a new run shuffles again
  }, [currentReaction, currentQuestion, round]);

  // Built once per reaction: an inline array is new on every render, and the diagram replayed
  // its animation each time the student asked for a hint.
  const changes = useMemo(
    () =>
      reactions[currentReaction].species.map((s) => ({
        element: s.name,
        before: s.before,
        after: s.after,
      })),
    [currentReaction]
  );

  // The diagram labels which species is oxidised and which reduced, so it must not do that while
  // "Hvað oxast?" or "Hvað afoxast?" is on screen: an answer shown before it is given does not
  // count (mobile-pass decision 1 (b)). From the second answer on the student has been told
  // both, and the labels are what the oxidising- and reducing-agent questions reason from.
  const verdictShown = (currentQuestion === 1 && answered) || currentQuestion > 1;

  // A screen swap (the teaching page, the questions, the result, a new run) starts at the top
  // with the section's name focused.
  useScreenTop(showIntro ? 'intro' : done ? 'done' : `play-${round}`, { anyWidth: true });
  // Each Næsta brings the new item back if its top is off screen and focuses it. The item is
  // the whole reaction when a new one opens (its first question), and the question alone after
  // that: bringing the diagram back above every question pushed the options off a short
  // screen (the SE) that had them in view.
  const firstQuestion = currentQuestion === 0;
  const itemRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });
  const reactionRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLDivElement>(null);
  const questionBox = useCallback(
    (el: HTMLDivElement | null) => {
      questionRef.current = el;
      if (!firstQuestion) itemRef.current = el;
    },
    [firstQuestion, itemRef]
  );
  const verdictRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  // After Athuga: the reaction and its diagram through Næsta if they fit, else the question,
  // else the verdict at the top; focus moves to the verdict, not to Næsta (design P3).
  useRevealAfterCommit(
    answered,
    () => ({
      bottom: nextRef.current,
      tops: [reactionRef.current, questionRef.current, verdictRef.current],
      focus: verdictRef.current,
    }),
    { anyWidth: true }
  );
  // The hint opens inside the question box and the hint button unmounts: focus the hint, and
  // keep the question, the hint and Athuga on screen together.
  useRevealAfterCommit(
    showHint,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current],
      focus: hintRef.current,
    }),
    { anyWidth: true }
  );

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const handleCheck = () => {
    if (chosen !== null) run.check(chosen === answer);
  };
  const clearItem = () => {
    setChosen(null);
    setShowHint(false);
  };
  const handleNext = () => {
    clearItem();
    run.next();
  };
  const handleAgain = () => {
    clearItem();
    setRound((n) => n + 1);
    run.restart();
  };

  /** The reason under the verdict; a wrong pick gets the answer with it. */
  const reason = (): string => {
    const why = reactionReason(reaction, question.type);
    return run.isRight ? why : `Rétt svar: ${answer}\n${why}`;
  };

  // --- Teaching page ---
  if (showIntro) {
    return (
      <div className={PAGE}>
        <div className="max-w-3xl mx-auto">
          <SectionBar title={title} onBack={onBack} />
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 space-y-5 mb-4 phone:p-3 phone:space-y-3 phone:mb-3">
            <div className="bg-teal-50 border-l-4 border-teal-500 rounded-lg p-4">
              <h2 className="font-bold text-teal-900 mb-2">Hvað eru hálfhvörf?</h2>
              <p className="text-warm-700 text-sm leading-relaxed">
                <strong>Redox-hvarf er alltaf tvö hálfhvörf.</strong> Ein tegund{' '}
                <strong>tapar</strong> rafeindum (oxast), önnur <strong>öðlast</strong> rafeindir
                (afoxast). Þetta gerist alltaf samtímis — rafeindir hverfa ekki, þær færast milli
                tegunda.
              </p>
            </div>

            <div className="bg-white border border-warm-200 rounded-lg p-4">
              <h3 className="font-bold text-warm-800 mb-3">Dæmi: Zn + Cu²⁺ → Zn²⁺ + Cu</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="font-bold text-blue-800 mb-1">Oxun (tap á rafeindum)</p>
                  <p className="font-mono text-blue-900">Zn → Zn²⁺ + 2e⁻</p>
                  <p className="text-xs text-blue-700 mt-1">
                    Sink fer úr 0 í +2 → tapar 2 rafeindum.
                  </p>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <p className="font-bold text-amber-900 mb-1">Afoxun (öðlun rafeinda)</p>
                  <p className="font-mono text-amber-950">Cu²⁺ + 2e⁻ → Cu</p>
                  <p className="text-xs text-amber-800 mt-1">
                    Kopar fer úr +2 í 0 → öðlast 2 rafeindir.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
              <h3 className="font-bold text-purple-800 mb-2">Oxari og afoxari</h3>
              <ul className="space-y-1 text-sm text-warm-700 list-disc list-inside">
                <li>
                  <strong>Oxari</strong> = tegundin sem <em>veldur</em> oxun. Hún sjálf afoxast
                  (tekur til sín rafeindir). Í dæminu: Cu²⁺.
                </li>
                <li>
                  <strong>Afoxari</strong> = tegundin sem <em>veldur</em> afoxun. Hún sjálf oxast
                  (tapar rafeindum). Í dæminu: Zn.
                </li>
              </ul>
              <p className="text-xs text-purple-800 mt-2">
                Mundu: tegundin sem „oxast“ og „afoxari“ er sama tegundin — bara tvö ólík sjónarhorn
                á sama hlutverkið.
              </p>
            </div>
          </div>
          <div className="flex">
            <ActionButton onClick={() => setShowIntro(false)}>Byrja</ActionButton>
          </div>
        </div>
      </div>
    );
  }

  // --- Result ---
  if (done) {
    return (
      <div className={`${PAGE} flex items-center justify-center`}>
        <div className="w-full">
          <ResultScreen
            title={title}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          />
        </div>
      </div>
    );
  }

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className="max-w-3xl lg:max-w-5xl mx-auto">
        <SectionBar title={title} onBack={onBack} position={{ current: index + 1, total }} />

        {/* A laptop, and a phone on its side: the reaction and its diagram | the question, the
            options, the verdict and the action row. A phone held upright stacks them. */}
        <div
          ref={firstQuestion ? itemRef : undefined}
          className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 lg:p-6 phone:p-3 phone-land:grid phone-land:grid-cols-2 phone-land:gap-4 phone-land:items-start lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start"
        >
          <div
            ref={reactionRef}
            className="bg-warm-50 p-3 sm:p-6 lg:p-4 rounded-xl mb-6 lg:mb-0 phone:p-3 phone:mb-2 phone-land:mb-0"
          >
            <div
              data-item-start={firstQuestion ? '' : undefined}
              className="text-center mb-4 phone:mb-2"
            >
              <div className="text-sm text-warm-500 mb-2 phone:mb-1">
                Efnahvarf {currentReaction + 1} af {reactions.length}
              </div>
              <div className="text-2xl md:text-3xl lg:text-2xl font-mono font-bold text-warm-800">
                {reaction.equationDisplay}
              </div>
            </div>

            {/* The oxidation numbers before and after, with the electrons moving once the
                student has been told which way. */}
            <OxidationStateDisplay
              key={`${reaction.id}:${round}`}
              changes={changes}
              animate={verdictShown}
              revealVerdict={verdictShown}
              showElectrons={true}
              size="medium"
            />
          </div>

          <div>
            <div
              ref={questionBox}
              className="bg-warm-50 p-4 rounded-xl mb-4 border-2 border-warm-200 phone:px-3 phone:py-2 phone:mb-2"
            >
              <h2
                data-item-start={firstQuestion ? undefined : ''}
                className="text-xl font-bold text-warm-800"
              >
                {question.label}
              </h2>
              {showHint && (
                <p
                  ref={hintRef}
                  tabIndex={-1}
                  className="text-warm-700 text-sm mt-2 flex items-center gap-2 focus:outline-none"
                >
                  <span aria-hidden="true">💡</span>
                  <span>{question.hint}</span>
                </p>
              )}
            </div>

            {/* Pick, then Athuga. Nothing on an option says which was right: the verdict does. */}
            <OptionList
              options={options.map((option) => ({ id: option, label: option }))}
              selected={chosen}
              onSelect={setChosen}
              disabled={answered}
              label={question.label}
              className="grid-cols-2 mb-4 phone:mb-2"
              optionClassName="justify-center text-center text-lg font-bold"
            />

            {/* Athuga and Næsta are separate elements, never one button relabelled: the row
                after a check mounts with the verdict, and ignores a press for 400 ms. */}
            {!answered && (
              <PracticeActions
                run={run}
                onCheck={handleCheck}
                onRetry={() => {}}
                onNext={handleNext}
                canCheck={chosen !== null}
                checkRef={checkRef}
                secondary={showHint ? undefined : <HintButton onClick={() => setShowHint(true)} />}
              />
            )}

            {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
                `Rétt!` or `Rangt` itself. */}
            {answered && (
              <div
                ref={verdictRef}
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
                run={{ ...run, canRetry: false }}
                onCheck={handleCheck}
                onRetry={() => {}}
                onNext={handleNext}
                nextRef={nextRef}
              />
            )}
          </div>
        </div>

        {/* The four words, to look up while answering. */}
        <div className="mt-4 bg-white/70 p-3 sm:p-4 rounded-xl phone:mt-3">
          <h2 className="font-semibold text-warm-700 mb-2">Lykilhugtök:</h2>
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 text-sm">
            <div className="bg-blue-50 p-2 sm:p-3 rounded-lg">
              <div className="font-bold text-blue-800">{t('concepts.oxidation', 'Oxun')}</div>
              <div className="text-blue-700">Tapa e⁻ • ox# ↑</div>
            </div>
            <div className="bg-amber-50 p-2 sm:p-3 rounded-lg">
              <div className="font-bold text-amber-900">{t('concepts.reduction', 'Afoxun')}</div>
              <div className="text-amber-800">Öðlast e⁻ • ox# ↓</div>
            </div>
            <div className="bg-purple-50 p-2 sm:p-3 rounded-lg">
              <div className="font-bold text-purple-800">
                {t('concepts.oxidizingAgent', 'Oxari')}
              </div>
              <div className="text-purple-700">Veldur oxun • Afoxast sjálft</div>
            </div>
            <div className="bg-teal-50 p-2 sm:p-3 rounded-lg">
              <div className="font-bold text-teal-800">
                {t('concepts.reducingAgent', 'Afoxari')}
              </div>
              <div className="text-teal-700">Veldur afoxun • Oxast sjálft</div>
            </div>
          </div>
        </div>

        {/* Two things to try beside the questions. Nothing in them is graded. */}
        <div className="mt-6">
          <HalfReactionBalancer interactive={true} compact={false} />
        </div>
        <div className="mt-6">
          <ElectrochemicalCell compact={false} interactive={true} />
        </div>
      </div>
    </div>
  );
}
