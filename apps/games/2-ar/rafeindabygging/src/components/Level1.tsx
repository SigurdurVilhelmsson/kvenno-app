import { useEffect, useMemo, useRef, useState } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  OptionList,
  PracticeActions,
  ResultScreen,
  SectionBar,
  usePracticeRun,
} from '@shared/components';
import {
  shuffleArray,
  useArmedSince,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { puzzles } from '../data/quantum-numbers';
import { formatQuantum } from '../utils/electrons';
import { brokenRuleLines, combinationText, missingLine, quantumSlip } from '../utils/slips';

/** The section's name, on its menu card, its bar and its result. */
export const LEVEL1_TITLE = 'Stig 1: Skammtatölur';

interface Level1Props {
  /** Called once, when the result opens, with the run's count. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';
const TEACH_CARD =
  'bg-white rounded-2xl shadow-lg p-4 sm:p-6 space-y-4 mb-4 phone:p-3 phone:space-y-3 phone:mb-3';

export function Level1({ onComplete, onBack }: Level1Props) {
  // Taught before it is asked: three pages, then the questions.
  const [phase, setPhase] = useState<'teach' | 'practice'>('teach');
  const [teachStep, setTeachStep] = useState(0);
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const run = usePracticeRun(puzzles.length);
  const { index, answered, done, correctCount, total } = run;
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [retrying, setRetrying] = useState(false);
  // A new run shuffles the options again.
  const [round, setRound] = useState(0);

  const puzzle = puzzles[index];

  // The data lists every valid combination before every invalid one, so in data
  // order "tick the top two or three" passed all eight questions. Shuffle once
  // per question (the order holds while the student reads it). An option's id
  // is its place in this shuffled list, so grading and the verdict read this
  // list too, never `puzzle.options`.
  const options = useMemo(
    () => shuffleArray(puzzle.options).map((option, i) => ({ ...option, id: String(i) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: re-shuffle when the question or the run changes
    [puzzle, round]
  );
  const chosen = options.filter((option) => selected.has(option.id));
  // Every valid option ticked and every invalid one left alone.
  const allRight = options.every((option) => option.isValid === selected.has(option.id));

  // A screen swap (a teaching page, the questions, the result, a new run) starts at the top
  // with the section's name focused. Each new question brings the card's top back and
  // focuses its n value.
  useScreenTop(phase === 'teach' ? `teach-${teachStep}` : done ? 'done' : `play-${round}`, {
    anyWidth: true,
  });
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true });
  const questionRef = useRef<HTMLHeadingElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  // After Athuga: the question through Næsta if it fits (else the first option ticked, else
  // the verdict at the top), and focus on the verdict, not on Næsta, so a second Enter lands
  // on nothing (design P3). At any width, so a laptop shows the verdict and the action row.
  useRevealAfterCommit(
    answered,
    () => {
      const first = options.findIndex((option) => selected.has(option.id));
      return {
        bottom: nextRef.current,
        tops: [
          questionRef.current,
          first < 0 ? null : (optionsRef.current?.children[first] ?? null),
          feedbackRef.current,
        ],
        focus: feedbackRef.current,
      };
    },
    { anyWidth: true }
  );
  // "Reyna aftur" takes the verdict away: focus returns to the options, not to <body>, and
  // the question shows with Athuga below it.
  useRevealAfterCommit(
    retrying && !answered,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current],
      focus: optionsRef.current,
    }),
    { anyWidth: true }
  );

  // The result is recorded when its screen opens: there is no button to "finish" a level.
  const report = useRef(onComplete);
  report.current = onComplete;
  useEffect(() => {
    if (done) report.current(correctCount, total);
  }, [done, correctCount, total]);

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };
  // The row under the verdict is a second <PracticeActions>, so its guard against a double
  // press does not reach the Athuga that comes back above it. The ticks stay for the second
  // try, so the screen drops a check within 400 ms of "Reyna aftur" itself: it would spend
  // the second try on the ticks just marked wrong.
  const afterRetry = useArmedSince();
  const handleCheck = afterRetry.guard(() => {
    if (selected.size > 0) run.check(allRight);
  });
  // The ticks stay for the second try, to be corrected: the verdict says which of them is
  // invalid and how many valid ones are missing.
  const handleRetry = () => {
    afterRetry.mark();
    run.retry();
    setRetrying(true);
  };
  const clearItem = () => {
    setSelected(new Set());
    setRetrying(false);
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

  /**
   * The reason under the verdict. A first wrong try names each invalid combination ticked,
   * with the rule it breaks, and counts the valid ones left out without naming them. A
   * second wrong try lists the valid ones.
   */
  const reason = (): string => {
    if (run.isRight) return puzzle.explanation_is;
    if (!run.showAnswer) {
      // A first wrong try: the rules broken and how many are missing, never which option.
      const rules = brokenRuleLines(puzzle.n, chosen);
      const missed = options.filter((option) => option.isValid && !selected.has(option.id)).length;
      return [...rules, ...(missed > 0 ? [missingLine(missed, rules.length === 0)] : [])].join(
        '\n'
      );
    }
    const slips = chosen.flatMap((option) => quantumSlip(puzzle.n, option) ?? []);
    const valid = options.filter((option) => option.isValid).map(combinationText);
    return ['Rétt svar:', ...valid, ...slips, puzzle.explanation_is].join('\n');
  };

  // --- Teaching pages ---
  if (phase === 'teach') {
    return (
      <div className={PAGE}>
        <div className="max-w-3xl mx-auto">
          <SectionBar title={LEVEL1_TITLE} onBack={onBack} />

          {teachStep === 0 && (
            <div className={TEACH_CARD}>
              <h2 className="text-xl font-bold text-warm-800">Hvað eru skammtatölur?</h2>
              <p className="text-warm-700">
                <strong>Rafeindabygging</strong> lýsir því hvernig rafeindir dreifast í svigrúmum
                (orbitals) atómsins. Hver rafeind í atómi hefur fjórar <strong>skammtatölur</strong>{' '}
                sem lýsa stöðu hennar og hegðun. Saman virka þær eins og „heimilisfang"
                rafeindarinnar.
              </p>
              <div className="space-y-3">
                <div className="bg-blue-50 p-3 rounded-lg">
                  <strong className="text-blue-800">n</strong>{' '}
                  <span className="text-blue-600">(aðalskammtatala)</span>
                  <p className="text-sm text-blue-700 mt-1">
                    Ákvarðar hvolfið / orkustigið. n = 1, 2, 3, ...
                  </p>
                </div>
                <div className="bg-teal-50 p-3 rounded-lg">
                  <strong className="text-teal-800">l</strong>{' '}
                  <span className="text-teal-600">(aukaskammtatala)</span>
                  <p className="text-sm text-teal-700 mt-1">
                    Ákvarðar lögun svigrúmsins. l = 0 til n−1
                  </p>
                  <p className="text-xs text-teal-600 mt-1">l=0 → s, l=1 → p, l=2 → d, l=3 → f</p>
                </div>
                <div className="bg-purple-50 p-3 rounded-lg">
                  <strong className="text-purple-800">mₗ</strong>{' '}
                  <span className="text-purple-600">(segulskammtatala)</span>
                  <p className="text-sm text-purple-700 mt-1">
                    Stefna svigrúmsins í rúminu. mₗ = −l til +l
                  </p>
                </div>
                <div className="bg-amber-50 p-3 rounded-lg">
                  <strong className="text-amber-800">mₛ</strong>{' '}
                  <span className="text-amber-600">(spunaskammtatala)</span>
                  <p className="text-sm text-amber-700 mt-1">
                    Spuni rafeindarinnar. mₛ = +½ eða −½
                  </p>
                </div>
              </div>
            </div>
          )}

          {teachStep === 1 && (
            <div className={TEACH_CARD}>
              <h2 className="text-xl font-bold text-warm-800">Dæmi: n = 2</h2>
              <p className="text-warm-700">Hvaða gildi eru leyfileg þegar n = 2?</p>

              <div className="bg-warm-50 p-4 rounded-lg space-y-3">
                <div>
                  <p className="font-semibold text-warm-800">l getur verið 0 eða 1</p>
                  <p className="text-sm text-warm-600 ml-4">Reglan: l = 0 til n−1, þ.e. 0 til 1</p>
                  <p className="text-sm text-warm-600 ml-4">
                    l=0 → 2s svigrúm &bull; l=1 → 2p svigrúm
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-warm-800">Fyrir l = 1 (2p): mₗ = −1, 0, +1</p>
                  <p className="text-sm text-warm-600 ml-4">
                    Þrjár stefnur → þrjú 2p svigrúm (2px, 2py, 2pz)
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-warm-800">mₛ = +½ eða −½ alltaf</p>
                  <p className="text-sm text-warm-600 ml-4">
                    Tvær rafeindir í hverju svigrúmi (gagnstæður spuni)
                  </p>
                </div>
              </div>

              <div className="bg-amber-50 border-2 border-amber-200 p-3 rounded-lg">
                <p className="text-sm text-amber-800">
                  <strong>Ógilt:</strong> l = 2 þegar n = 2 — l getur aldrei verið jafn eða stærri
                  en n!
                </p>
              </div>
            </div>
          )}

          {teachStep === 2 && (
            <div className={TEACH_CARD}>
              <h2 className="text-xl font-bold text-warm-800">Dæmi: n = 3</h2>

              <div className="bg-warm-50 p-4 rounded-lg space-y-2">
                <p className="text-sm text-warm-700">
                  <strong>l</strong> getur verið 0, 1, eða 2 → 3s, 3p, 3d svigrúm
                </p>
                <p className="text-sm text-warm-700">
                  <strong>Fyrir l = 2 (3d):</strong> mₗ = −2, −1, 0, +1, +2 → fimm svigrúm
                </p>
                <p className="text-sm text-warm-700">
                  <strong>Samtals:</strong> 1 + 3 + 5 = 9 svigrúm, allt að 18 rafeindir
                </p>
              </div>

              <div className="bg-teal-50 p-4 rounded-lg">
                <h3 className="font-bold text-teal-800 mb-2">Reglurnar í stuttu máli</h3>
                <div className="text-sm text-teal-700 space-y-1 font-mono">
                  <p>l: 0 til n−1 (aldrei ≥ n)</p>
                  <p>mₗ: −l til +l</p>
                  <p>mₛ: +½ eða −½ (alltaf)</p>
                </div>
              </div>
            </div>
          )}

          {/* One orange button a page: Áfram while another page follows, Byrja before the
              questions (docs/game-ux-standard.md). */}
          <div className="flex">
            {teachStep < 2 ? (
              <ActionButton key={teachStep} onClick={() => setTeachStep(teachStep + 1)}>
                Áfram
              </ActionButton>
            ) : (
              <ActionButton key="start" onClick={() => setPhase('practice')}>
                Byrja
              </ActionButton>
            )}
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
            title={LEVEL1_TITLE}
            correct={correctCount}
            total={total}
            onMenu={onBack}
            onAgain={handleAgain}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={PAGE}>
      <div className="max-w-3xl mx-auto">
        <SectionBar title={LEVEL1_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        <div ref={cardRef} className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 md:p-8 phone:p-3">
          {/* The n value. It stays on a phone, only smaller: it is the only place n appears
              in most of the questions. */}
          <div data-item-start className="text-center mb-6 lg:mb-4 phone:mb-2 phone-land:mb-1">
            <div className="inline-block bg-teal-100 px-6 py-3 lg:py-2 rounded-xl phone:px-4 phone:py-1">
              <span className="text-3xl font-bold text-teal-800 phone:text-2xl">
                n = {puzzle.n}
              </span>
            </div>
          </div>

          <h2
            ref={questionRef}
            className="text-lg font-semibold text-warm-800 mb-4 text-center phone:text-base phone:mb-2 phone-land:mb-1"
          >
            {puzzle.description_is}
          </h2>

          {/* Rules reminder */}
          <div className="bg-blue-50 p-3 rounded-lg mb-6 lg:mb-4 text-sm text-blue-800 phone:p-2 phone:mb-3 phone-land:mb-2">
            <strong>Reglur:</strong> l: 0 til n−1 &bull; mₗ: −l til +l &bull; mₛ: +½ eða −½
          </div>

          {/* Every valid combination is to be ticked, so the options are tick boxes. Nothing
              on them says which was right: the verdict below does. */}
          <OptionList
            multiple
            groupRef={optionsRef}
            options={options.map((option) => ({
              id: option.id,
              label: (
                <span className="font-mono phone-land:text-sm">
                  <span className="whitespace-nowrap">l = {option.l},</span>{' '}
                  <span className="whitespace-nowrap">mₗ = {formatQuantum(option.ml)},</span>{' '}
                  <span className="whitespace-nowrap">
                    mₛ = {formatQuantum(option.ms, { signed: true })}
                  </span>
                </span>
              ),
            }))}
            selected={selected}
            onSelect={toggle}
            disabled={answered}
            label={puzzle.description_is}
            className="sm:grid-cols-2 mb-6 lg:mb-4 phone:mb-3 phone-land:grid-cols-3"
          />

          {!answered && (
            <PracticeActions
              run={run}
              onCheck={handleCheck}
              onRetry={handleRetry}
              onNext={handleNext}
              canCheck={selected.size > 0}
              checkRef={checkRef}
            />
          )}

          {/* The verdict: the region focus moves to after Athuga (P3). The panel prints
              `Rétt!` or `Rangt` itself; under it is what is wrong with the ticks made. */}
          {answered && (
            <div
              ref={feedbackRef}
              tabIndex={-1}
              role="group"
              aria-label="Niðurstaða"
              className="mb-4 phone:mb-3"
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
              run={run}
              onCheck={handleCheck}
              onRetry={handleRetry}
              onNext={handleNext}
              nextRef={nextRef}
            />
          )}
        </div>
      </div>
    </div>
  );
}
