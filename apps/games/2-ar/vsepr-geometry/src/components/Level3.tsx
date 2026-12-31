import { useEffect, useRef } from 'react';

import {
  ExtraMark,
  FeedbackPanel,
  HintButton,
  InfoBox,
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
  useIsPhone,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import { arrangementOf, hybridOf, HYBRIDS } from '../data/hybrids';
import {
  LEVEL3_CHALLENGES,
  LEVEL3_EXTRAS,
  LEVEL3_TAUGHT,
  POLARITY_EXAMPLES,
  TYPE_LABEL,
} from '../data/part3';
import { RULE } from '../data/skautun';
import { SummedMolecule } from './DipoleViews';
import { HybridPicture } from './HybridPicture';
import { OrbitalsPage } from './OrbitalsPage';

interface Level3Props {
  /**
   * Called once a run, as the result opens: how many of the counted questions were answered
   * right, out of how many. Ítarefni are never reported. A right second try counts. The hint
   * never changes it.
   */
  onComplete: (correct: number, total: number) => void;
  /**
   * Opened from the Year 3 list: EFNA3LÍ05 teaches the whole part, so all sixteen questions
   * count and nothing is marked. Otherwise the six on skautun count, and the ten on
   * svigrúmablöndun and σ- and π-tengi follow the result as Ítarefni.
   */
  fromYear3?: boolean;
  onBack: () => void;
}

export const LEVEL3_TITLE = '3. Svigrúmablöndun og skautun';

const PAGE =
  'min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-4 md:p-8 phone:px-3 phone:py-2';

export function Level3({ onComplete, fromYear3 = false, onBack }: Level3Props) {
  // Teach before test: orbitals, σ and π and the adding of bond moments come first.
  const [page, setPage] = useKept<'explain' | 'practice'>('Level3.page', 'explain');
  // One item at a time, one second try, then the answer (docs/game-ux-standard.md).
  const counted = fromYear3 ? LEVEL3_CHALLENGES : LEVEL3_TAUGHT;
  const parts = useRunWithExtras(counted.length, fromYear3 ? 0 : LEVEL3_EXTRAS.length);
  const { run, inExtras, showResult } = parts;
  const { index, answered, total } = run;
  const items = inExtras ? LEVEL3_EXTRAS : counted;
  // The Ítarefni open on a page of their own: svigrúmablöndun and σ- and π-tengi.
  const [orbitalsPage, setOrbitalsPage] = useKept('Level3.orbitalsPage', false);
  const extrasIntro = inExtras && orbitalsPage;
  const [selected, setSelected] = useKept<string | null>('Level3.selected', null);
  const [showHint, setShowHint] = useKept('Level3.showHint', false);
  // Set only by the hint button, so the hint takes focus when it is asked for.
  const [hintAsked, setHintAsked] = useKept('Level3.hintAsked', false);
  const [retrying, setRetrying] = useKept('Level3.retrying', false);
  const [round, setRound] = useKept('Level3.round', 0);

  const challenge = items[index];
  const phone = useIsPhone();
  const wide = useIsWide();

  // The data lists the answer at b in half the questions and never at d, so the options are
  // shuffled once per question and hold still while the student answers. Each option's own
  // `correct` flag travels with it.
  const options = useKeptMemo(
    'Level3.options',
    () => shuffleArray(items[index].options),

    [index, round, inExtras]
  );
  const picked = options.find((option) => option.id === selected);
  const right = options.find((option) => option.correct);
  // The verdict on screen is the last one for this question: what draws or names the answer
  // may now show.
  const settled = answered && (run.isRight || run.showAnswer);

  // A screen swap (the questions, the result, a new run) starts at the top with the section's
  // name focused. Each new question brings the card's top back and focuses the question.
  const screenKey =
    page === 'explain' ? page : extrasIntro ? 'orbitals' : `${parts.screenKey}-${round}`;
  useScreenTop(screenKey, { anyWidth: true });
  // On a phone the card's top comes back in one jump, so the reveal below measures the page
  // where it has come to rest and not half-way through a smooth scroll.
  const cardRef = useItemTop<HTMLDivElement>(index, { anyWidth: true, gap: 0, instant: phone });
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
  // The hint opens above the action row and pushes Athuga down: keep the hint and the button
  // on screen together, and focus the hint (the hint button has unmounted).
  useRevealAfterCommit(
    hintAsked,
    () => ({
      bottom: checkRef.current,
      tops: [questionRef.current, hintRef.current],
      focus: hintRef.current,
    }),
    { anyWidth: true }
  );

  // Each question, on a phone: the section bar, the molecule, the question and Athuga can be
  // more than a small screen holds, so the page moves just far enough to show Athuga with the
  // card above it, or with the question above it when the card is too tall. `useItemTop`
  // alone leaves a card whose top is on screen where it is. A laptop stays put.
  useEffect(() => {
    if (page === 'practice' && !showResult && !extrasIntro) {
      revealSpan(checkRef.current, [cardRef.current, questionRef.current]);
    }
  }, [page, round, showResult, inExtras, extrasIntro, index, cardRef]);

  const handleCheck = () => {
    if (answered || !picked) return;
    run.check(picked.correct);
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
    setOrbitalsPage(true);
    parts.openExtras();
  };

  /**
   * The reason under the verdict. A first wrong try is told what is wrong with the option
   * chosen, and the right one is kept back for the second try.
   */
  const reason = (): string => {
    if (!right) return '';
    if (run.isRight) return right.explanation;
    if (!settled) return picked ? picked.explanation : '';
    return `Rétt svar: ${right.text}\n${right.explanation}`;
  };

  // --- The teaching page the level opens on ---
  if (page === 'explain') {
    return (
      <div className={PAGE}>
        <OrbitalsPage
          title={LEVEL3_TITLE}
          shows={fromYear3 ? 'all' : 'polarity'}
          onBack={onBack}
          onStart={() => setPage('practice')}
        />
      </div>
    );
  }

  // --- The page the Ítarefni open on ---
  if (extrasIntro) {
    return (
      <div className={PAGE}>
        <OrbitalsPage
          title={LEVEL3_TITLE}
          shows="orbitals"
          onBack={onBack}
          onStart={() => setOrbitalsPage(false)}
        />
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
            onExtras={parts.extraCount > 0 ? openExtras : undefined}
            onMenu={onBack}
            onAgain={handleAgain}
          />
        </div>
      </div>
    );
  }

  const badge = (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="inline-block px-3 py-1 rounded-full text-sm font-medium bg-warm-100 text-warm-700 phone:px-2 phone:py-0.5 phone:text-xs">
        {TYPE_LABEL[challenge.type]}
      </span>
      {inExtras && <ExtraMark />}
    </span>
  );

  // What the last verdict brings: the blend drawn after a question on svigrúmablöndun, the
  // bond moments drawn and added after one on skautun, and the idea the question rests on. All of
  // it shows the answer, so it waits for that verdict. On a laptop it sits under the molecule,
  // beside the verdict; in one column it follows the action row, so Næsta stays with the verdict.
  const afterword = settled && (
    <div className="space-y-4 phone:space-y-3">
      {challenge.regions !== undefined && (
        <div className="rounded-xl border border-warm-200 p-3 phone:p-2">
          <HybridPicture hybrid={hybridOf(challenge.regions)} />
        </div>
      )}
      {challenge.added && <SummedMolecule molecule={challenge.added} framed narrow />}
      <InfoBox heading="Skýring á hugtakinu">{challenge.conceptExplanation}</InfoBox>
    </div>
  );

  // --- Practice ---
  return (
    <div className={PAGE}>
      <div className={`${wide ? 'max-w-5xl' : 'max-w-3xl'} mx-auto`}>
        <SectionBar title={LEVEL3_TITLE} onBack={onBack} position={{ current: index + 1, total }} />

        {/* A laptop, and a phone on its side: the molecule | the question, the options, the
            verdict and the action row, so the row is on screen with the molecule. */}
        <div
          ref={cardRef}
          className={`bg-white rounded-2xl shadow-lg p-4 sm:p-6 phone:p-3 ${
            wide
              ? 'grid grid-cols-2 gap-6 items-start'
              : 'phone-land:grid phone-land:grid-cols-2 phone-land:gap-x-4 phone-land:items-start'
          }`}
        >
          <div>
            {/* The kind of question. On a phone it runs inline, on the molecule's first line. */}
            {!phone && <div className="mb-4">{badge}</div>}

            <div className="bg-white border border-warm-200 rounded-xl p-3 sm:p-4 mb-6 text-center phone:p-2 phone:mb-3">
              {phone ? (
                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                  {badge}
                  <span className="text-2xl font-bold text-warm-900">{challenge.formula}</span>
                  <span className="text-warm-600">{challenge.name}</span>
                </div>
              ) : (
                <>
                  <div className="text-3xl font-bold text-warm-900">{challenge.formula}</div>
                  <div className="text-warm-600">{challenge.name}</div>
                </>
              )}
              {challenge.lewisStructure && (
                <div className="mt-1 text-xl text-warm-800 phone:mt-0.5 phone:text-lg">
                  {challenge.lewisStructure}
                </div>
              )}
            </div>

            {wide && afterword}
          </div>

          <div>
            <p
              ref={questionRef}
              data-item-start
              className="text-warm-800 text-lg font-medium mb-4 phone:text-base phone:mb-3"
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
              className="mb-4 phone:mb-3"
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
                run={run}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                canCheck={selected !== null}
                checkRef={checkRef}
                secondary={
                  showHint ? undefined : (
                    <HintButton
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
                run={run}
                onCheck={handleCheck}
                onRetry={handleRetry}
                onNext={handleNext}
                nextRef={nextRef}
              />
            )}

            {!wide && afterword && <div className="mt-4 phone:mt-3">{afterword}</div>}
          </div>
        </div>

        {/* Reference tables: on a phone each starts closed behind its own heading (design P9). */}
        <div className="mt-6 grid md:grid-cols-2 gap-4 phone:mt-3 phone:gap-3">
          {(fromYear3 || inExtras) && (
            <PhoneDisclosure
              summary="Tafla um svigrúmablöndun"
              className="bg-white rounded-xl p-4 shadow-sm phone:p-3"
              buttonClassName="text-warm-700"
            >
              <h3 className="font-bold text-warm-700 mb-3 phone:sr-only">
                Tafla um svigrúmablöndun
              </h3>
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-warm-50">
                    <th className="p-2 text-left">Svæði</th>
                    <th className="p-2 text-left">Svigrúmablöndun</th>
                    <th className="p-2 text-left">Rúmfræði rafeindapara</th>
                  </tr>
                </thead>
                <tbody>
                  {HYBRIDS.map((hybrid) => (
                    <tr key={hybrid.name} className="border-t border-warm-200">
                      <td className="p-2">{hybrid.regions}</td>
                      <td className="p-2">{hybrid.name}</td>
                      <td className="p-2">{arrangementOf(hybrid)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </PhoneDisclosure>
          )}

          {!inExtras && (
            <PhoneDisclosure
              summary="Skautun sameinda"
              className="bg-white rounded-xl p-4 shadow-sm phone:p-3"
              buttonClassName="text-warm-700"
            >
              <h3 className="font-bold text-warm-700 mb-3 phone:sr-only">Skautun sameinda</h3>
              <div className="space-y-2 text-sm text-warm-700">
                <p>{RULE}</p>
                <div>
                  <p className="font-bold">Dæmi</p>
                  {/* The molecule on screen is held back until its question is settled:
                    otherwise the card below it gives the answer. */}
                  {POLARITY_EXAMPLES.filter(
                    (example) => settled || example.formula !== challenge.formula
                  ).map((example) => (
                    <p key={example.formula}>{example.text}</p>
                  ))}
                </div>
              </div>
            </PhoneDisclosure>
          )}
        </div>
      </div>
    </div>
  );
}
